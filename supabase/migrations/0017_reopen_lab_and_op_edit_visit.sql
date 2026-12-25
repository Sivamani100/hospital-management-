-- ============================================================================
-- Migration 0017: Reopen Lab Orders (Undo Mistakes) & OP Visit Doctor Editing
-- ============================================================================

CREATE OR REPLACE FUNCTION public.reopen_lab_order(
  p_lab_order_id uuid,
  p_item_id uuid DEFAULT NULL,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
declare
  v_actor uuid;
  v_order public.lab_orders%rowtype;
  v_pending integer;
  v_completed integer;
  v_new_status text;
  v_prev_status text;
begin
  v_actor := private.assert_staff_role(array['admin', 'lab_tech']);

  select * into v_order
  from public.lab_orders
  where id = p_lab_order_id
  for update;

  if not found then
    raise exception 'Lab order not found';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'Cancelled lab orders cannot be reopened';
  end if;

  v_prev_status := v_order.status;

  if p_item_id is not null then
    update public.lab_order_items
    set status = 'pending',
        completed_at = null,
        completed_by = null
    where id = p_item_id
      and lab_order_id = p_lab_order_id;
  else
    update public.lab_order_items
    set status = 'pending',
        completed_at = null,
        completed_by = null
    where lab_order_id = p_lab_order_id;
  end if;

  select
    count(*) filter (where status <> 'completed'),
    count(*) filter (where status = 'completed')
  into v_pending, v_completed
  from public.lab_order_items
  where lab_order_id = p_lab_order_id;

  v_new_status := case
    when v_pending = 0 then 'completed'
    when v_completed > 0 or v_order.sample_collected_at is not null then 'in_progress'
    else 'sent'
  end;

  update public.lab_orders
  set status = v_new_status,
      completed_at = case when v_pending = 0 then v_order.completed_at else null end,
      completed_by = case when v_pending = 0 then v_order.completed_by else null end,
      updated_at = now()
  where id = p_lab_order_id
  returning * into v_order;

  if v_pending > 0 and v_order.visit_id is not null then
    update public.visits
    set status = 'lab_ordered',
        updated_at = now()
    where id = v_order.visit_id
      and status = 'reports_ready';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_actor,
    'reopen_lab_order',
    'lab_order',
    v_order.id,
    jsonb_build_object(
      'item_id', p_item_id,
      'previous_status', v_prev_status,
      'new_status', v_new_status,
      'reason', nullif(trim(coalesce(p_reason, '')), '')
    )
  );

  return to_jsonb(v_order);
end;
$function$;

CREATE OR REPLACE FUNCTION public.op_update_visit_details(
  p_visit_id uuid,
  p_doctor_id uuid DEFAULT NULL,
  p_chief_complaint text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
declare
  v_actor uuid;
  v_visit public.visits%rowtype;
  v_old_doc public.doctors%rowtype;
  v_new_doc public.doctors%rowtype;
  v_bill public.bills%rowtype;
  v_new_token integer;
  v_new_subtotal numeric;
  v_new_grand numeric;
  v_doctor_changed boolean := false;
  v_old_status text;
  v_new_status text;
  v_fee_diff numeric := 0;
begin
  v_actor := private.assert_staff_role(array['admin', 'op_staff']);

  select * into v_visit
  from public.visits
  where id = p_visit_id
  for update;

  if not found then
    raise exception 'Visit not found';
  end if;

  select * into v_old_doc from public.doctors where id = v_visit.doctor_id;
  v_new_token := v_visit.token_no;
  v_old_status := v_visit.status;

  if p_status is not null and p_status not in ('registered', 'lab_ordered', 'reports_ready', 'completed', 'cancelled') then
    raise exception 'Invalid visit status: %', p_status;
  end if;

  v_new_status := coalesce(p_status, v_visit.status);

  if p_doctor_id is not null and p_doctor_id <> v_visit.doctor_id then
    select * into v_new_doc
    from public.doctors
    where id = p_doctor_id and is_active = true;

    if not found then
      raise exception 'Selected doctor not found or inactive';
    end if;

    v_doctor_changed := true;

    perform pg_advisory_xact_lock(hashtext(v_new_doc.id::text || v_visit.visit_date::text));
    select coalesce(max(token_no), 0) + 1 into v_new_token
    from public.visits
    where doctor_id = v_new_doc.id
      and visit_date = v_visit.visit_date
      and id <> v_visit.id;

    -- Keep active/draft prescriptions aligned with the reassigned doctor
    update public.prescriptions
    set doctor_id = v_new_doc.id,
        updated_at = now()
    where visit_id = v_visit.id
      and deleted_at is null
      and status <> 'dispensed';

    -- Sync OP consultation bill item & totals safely
    if v_visit.op_bill_id is not null then
      select * into v_bill
      from public.bills
      where id = v_visit.op_bill_id
      for update;

      if found and v_bill.payment_status <> 'void' then
        update public.bill_items
        set item_ref_id = v_new_doc.id,
            description = 'Consultation Fee — ' || v_new_doc.name,
            unit_price = v_new_doc.consultation_fee,
            line_total = v_new_doc.consultation_fee * quantity
        where bill_id = v_bill.id
          and item_type = 'consultation';

        select coalesce(sum(line_total), 0) into v_new_subtotal
        from public.bill_items
        where bill_id = v_bill.id;

        v_new_grand := greatest(0, v_new_subtotal - v_bill.discount + v_bill.tax_total);
        v_fee_diff := v_new_grand - v_bill.grand_total;

        update public.bills
        set subtotal = v_new_subtotal,
            grand_total = v_new_grand,
            notes = 'OP Consultation — ' || v_new_doc.name || ' (MR #' || v_new_token || ', reassigned from ' || coalesce(v_old_doc.name, 'Previous Doctor') || ')',
            updated_at = now()
        where id = v_bill.id;
      end if;
    end if;
  end if;

  -- Void unpaid OP consultation bill if wrong visit is cancelled
  if v_new_status = 'cancelled' and v_visit.op_bill_id is not null then
    update public.bills
    set payment_status = 'void',
        notes = trim(both ' ' from coalesce(notes, '') || ' [Visit Cancelled]'),
        updated_at = now()
    where id = v_visit.op_bill_id
      and payment_status = 'pending';
  end if;

  update public.visits
  set doctor_id = case when v_doctor_changed then v_new_doc.id else v_visit.doctor_id end,
      token_no = v_new_token,
      chief_complaint = case
        when p_chief_complaint is not null then nullif(trim(p_chief_complaint), '')
        else v_visit.chief_complaint
      end,
      status = v_new_status,
      updated_at = now()
  where id = v_visit.id
  returning * into v_visit;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_actor,
    'op_update_visit_details',
    'visit',
    v_visit.id,
    jsonb_build_object(
      'old_doctor_id', v_old_doc.id,
      'old_doctor_name', v_old_doc.name,
      'new_doctor_id', v_visit.doctor_id,
      'new_doctor_name', coalesce(v_new_doc.name, v_old_doc.name),
      'new_token_no', v_new_token,
      'old_status', v_old_status,
      'new_status', v_new_status,
      'fee_difference', v_fee_diff,
      'reason', nullif(trim(coalesce(p_reason, '')), '')
    )
  );

  return jsonb_build_object(
    'visit', to_jsonb(v_visit),
    'doctor_changed', v_doctor_changed,
    'new_doctor_name', coalesce(v_new_doc.name, v_old_doc.name),
    'fee_difference', v_fee_diff
  );
end;
$function$;

GRANT EXECUTE ON FUNCTION public.reopen_lab_order(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.op_update_visit_details(uuid, uuid, text, text, text) TO authenticated;
