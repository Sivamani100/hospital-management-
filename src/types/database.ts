export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      abuse_reports: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          reason: string
          reporter_id: string | null
          resolution_notes: string
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          reason: string
          reporter_id?: string | null
          resolution_notes?: string
          resolved_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          reason?: string
          reporter_id?: string | null
          resolution_notes?: string
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "abuse_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abuse_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_acknowledgements: {
        Row: {
          acknowledged_at: string
          alert_key: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string
          alert_key: string
          staff_id: string
        }
        Update: {
          acknowledged_at?: string
          alert_key?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alert_acknowledgements_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "app_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          doctor_id: string
          id: string
          notes: string
          patient_id: string | null
          reason: string
          scheduled_date: string
          scheduled_time: string
          status: string
          updated_at: string
          version: number
          visit_id: string | null
          walk_in_name: string
          walk_in_phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id: string
          id?: string
          notes?: string
          patient_id?: string | null
          reason?: string
          scheduled_date: string
          scheduled_time?: string
          status?: string
          updated_at?: string
          version?: number
          visit_id?: string | null
          walk_in_name?: string
          walk_in_phone?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id?: string
          id?: string
          notes?: string
          patient_id?: string | null
          reason?: string
          scheduled_date?: string
          scheduled_time?: string
          status?: string
          updated_at?: string
          version?: number
          visit_id?: string | null
          walk_in_name?: string
          walk_in_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_requests: {
        Row: {
          branch_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          payload: NonNullable<Json>
          reason: string
          request_type: string
          requested_by: string | null
          review_reason: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          payload?: NonNullable<Json>
          reason: string
          request_type: string
          requested_by?: string | null
          review_reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          payload?: NonNullable<Json>
          reason?: string
          request_type?: string
          requested_by?: string | null
          review_reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_requests_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attachments: {
        Row: {
          bucket: string
          created_at: string
          deleted_at: string | null
          entity_id: string
          entity_type: string
          file_name: string
          file_path: string
          id: string
          mime_type: string
          size_bytes: number | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          bucket: string
          created_at?: string
          deleted_at?: string | null
          entity_id: string
          entity_type: string
          file_name: string
          file_path: string
          id?: string
          mime_type: string
          size_bytes?: number | null
          uploaded_by?: string | null
        }
        Update: {
          bucket?: string
          created_at?: string
          deleted_at?: string | null
          entity_id?: string
          entity_type?: string
          file_name?: string
          file_path?: string
          id?: string
          mime_type?: string
          size_bytes?: number | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      beds: {
        Row: {
          bed_code: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          notes: string
          status: string
          updated_at: string
          version: number
          ward_id: string
        }
        ComputedFields: never
        Insert: {
          bed_code: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          notes?: string
          status?: string
          updated_at?: string
          version?: number
          ward_id: string
        }
        Update: {
          bed_code?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          notes?: string
          status?: string
          updated_at?: string
          version?: number
          ward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beds_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beds_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_items: {
        Row: {
          bill_id: string
          code: string | null
          created_at: string
          description: string
          gst_percent: number
          id: string
          item_ref_id: string | null
          item_type: string
          line_total: number
          quantity: number
          tax_amount: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          bill_id: string
          code?: string | null
          created_at?: string
          description: string
          gst_percent?: number
          id?: string
          item_ref_id?: string | null
          item_type: string
          line_total: number
          quantity?: number
          tax_amount?: number
          unit_price: number
        }
        Update: {
          bill_id?: string
          code?: string | null
          created_at?: string
          description?: string
          gst_percent?: number
          id?: string
          item_ref_id?: string | null
          item_type?: string
          line_total?: number
          quantity?: number
          tax_amount?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "bill_items_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_payments: {
        Row: {
          amount: number
          bill_id: string
          collected_by: string | null
          id: string
          is_refund: boolean
          notes: string
          paid_at: string
          payment_method: string
          reference_no: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bill_id: string
          collected_by?: string | null
          id?: string
          is_refund?: boolean
          notes?: string
          paid_at?: string
          payment_method: string
          reference_no?: string
        }
        Update: {
          amount?: number
          bill_id?: string
          collected_by?: string | null
          id?: string
          is_refund?: boolean
          notes?: string
          paid_at?: string
          payment_method?: string
          reference_no?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_payments_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_payments_collected_by_fkey"
            columns: ["collected_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          bill_number: string
          bill_type: string
          created_at: string
          created_by: string | null
          currency_code: string
          deleted_at: string | null
          deleted_by: string | null
          discount: number
          discount_paise: number | null
          grand_total: number
          grand_total_paise: number | null
          id: string
          notes: string | null
          paid_at: string | null
          patient_id: string
          payment_method: string
          payment_status: string
          refund_reason: string | null
          refunded_amount: number
          refunded_paise: number | null
          subtotal: number
          subtotal_paise: number | null
          tax_total: number
          tax_total_paise: number | null
          updated_at: string
          version: number
          visit_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          bill_number: string
          bill_type: string
          created_at?: string
          created_by?: string | null
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          discount?: number
          discount_paise?: number | null
          grand_total?: number
          grand_total_paise?: number | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          patient_id: string
          payment_method?: string
          payment_status?: string
          refund_reason?: string | null
          refunded_amount?: number
          refunded_paise?: number | null
          subtotal?: number
          subtotal_paise?: number | null
          tax_total?: number
          tax_total_paise?: number | null
          updated_at?: string
          version?: number
          visit_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          bill_number?: string
          bill_type?: string
          created_at?: string
          created_by?: string | null
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          discount?: number
          discount_paise?: number | null
          grand_total?: number
          grand_total_paise?: number | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          patient_id?: string
          payment_method?: string
          payment_status?: string
          refund_reason?: string | null
          refunded_amount?: number
          refunded_paise?: number | null
          subtotal?: number
          subtotal_paise?: number | null
          tax_total?: number
          tax_total_paise?: number | null
          updated_at?: string
          version?: number
          visit_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bills_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_clients: {
        Row: {
          blocked_by: string | null
          client_key: string
          created_at: string
          expires_at: string | null
          id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          blocked_by?: string | null
          client_key: string
          created_at?: string
          expires_at?: string | null
          id?: string
          reason: string
        }
        Update: {
          blocked_by?: string | null
          client_key?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_clients_blocked_by_fkey"
            columns: ["blocked_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      branch_memberships: {
        Row: {
          branch_id: string
          created_at: string
          is_default: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          is_default?: boolean
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          is_default?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_memberships_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address_line_1: string
          address_line_2: string
          address_line_3: string
          code: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          drug_license_no: string
          email: string
          gstin: string
          id: string
          is_active: boolean
          name: string
          organization_id: string
          phone: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string
          address_line_2?: string
          address_line_3?: string
          code: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          drug_license_no?: string
          email?: string
          gstin?: string
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          phone?: string
          updated_at?: string
          version?: number
        }
        Update: {
          address_line_1?: string
          address_line_2?: string
          address_line_3?: string
          code?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          drug_license_no?: string
          email?: string
          gstin?: string
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          phone?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "branches_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_shifts: {
        Row: {
          closed_at: string | null
          counted_cash: number | null
          department: string
          expected_card: number | null
          expected_cash: number | null
          expected_upi: number | null
          id: string
          notes: string
          opened_at: string
          opening_float: number
          staff_id: string
          status: string
          variance: number | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          counted_cash?: number | null
          department: string
          expected_card?: number | null
          expected_cash?: number | null
          expected_upi?: number | null
          id?: string
          notes?: string
          opened_at?: string
          opening_float?: number
          staff_id: string
          status?: string
          variance?: number | null
        }
        Update: {
          closed_at?: string | null
          counted_cash?: number | null
          department?: string
          expected_card?: number | null
          expected_cash?: number | null
          expected_upi?: number | null
          id?: string
          notes?: string
          opened_at?: string
          opening_float?: number
          staff_id?: string
          status?: string
          variance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_shifts_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consents: {
        Row: {
          accepted_at: string
          id: string
          policy_type: string
          policy_version: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          id?: string
          policy_type: string
          policy_version: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          id?: string
          policy_type?: string
          policy_version?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          discount_type: string
          id: string
          is_active: boolean
          label: string
          max_discount_paise: number
          requires_approval: boolean
          valid_until: string | null
          value_num: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_type: string
          id?: string
          is_active?: boolean
          label: string
          max_discount_paise?: number
          requires_approval?: boolean
          valid_until?: string | null
          value_num: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_type?: string
          id?: string
          is_active?: boolean
          label?: string
          max_discount_paise?: number
          requires_approval?: boolean
          valid_until?: string | null
          value_num?: number
        }
        Relationships: []
      }
      daily_stats: {
        Row: {
          bill_type: string
          branch_id: string
          record_count: number
          stat_date: string
          total_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bill_type: string
          branch_id: string
          record_count?: number
          stat_date: string
          total_paise?: number
          updated_at?: string
        }
        Update: {
          bill_type?: string
          branch_id?: string
          record_count?: number
          stat_date?: string
          total_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_stats_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      deletion_requests: {
        Row: {
          created_at: string
          email: string
          id: string
          reason: string
          review_notes: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          reason?: string
          review_notes?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          reason?: string
          review_notes?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deletion_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deletion_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          code: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
          version?: number
        }
        Update: {
          code?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "departments_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      discharge_summaries: {
        Row: {
          admission_id: string
          advice_and_diet: string
          chief_complaints: string
          condition_at_discharge: string
          created_at: string
          created_by: string | null
          discharge_medications: string
          doctor_id: string | null
          final_diagnosis: string
          follow_up_date: string | null
          hospital_course: string
          id: string
          patient_id: string
          procedures_done: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          advice_and_diet?: string
          chief_complaints?: string
          condition_at_discharge?: string
          created_at?: string
          created_by?: string | null
          discharge_medications?: string
          doctor_id?: string | null
          final_diagnosis?: string
          follow_up_date?: string | null
          hospital_course?: string
          id?: string
          patient_id: string
          procedures_done?: string
          updated_at?: string
        }
        Update: {
          admission_id?: string
          advice_and_diet?: string
          chief_complaints?: string
          condition_at_discharge?: string
          created_at?: string
          created_by?: string | null
          discharge_medications?: string
          doctor_id?: string | null
          final_diagnosis?: string
          follow_up_date?: string | null
          hospital_course?: string
          id?: string
          patient_id?: string
          procedures_done?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "discharge_summaries_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: true
            referencedRelation: "ip_admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discharge_summaries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discharge_summaries_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discharge_summaries_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_leaves: {
        Row: {
          created_at: string
          created_by: string | null
          doctor_id: string
          id: string
          leave_date: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          doctor_id: string
          id?: string
          leave_date: string
          reason?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          doctor_id?: string
          id?: string
          leave_date?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_leaves_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_leaves_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_schedules: {
        Row: {
          created_at: string
          day_of_week: number
          doctor_id: string
          end_time: string
          id: string
          is_active: boolean
          max_patients: number
          start_time: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          doctor_id: string
          end_time: string
          id?: string
          is_active?: boolean
          max_patients?: number
          start_time: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          doctor_id?: string
          end_time?: string
          id?: string
          is_active?: boolean
          max_patients?: number
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_schedules_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          consultation_fee: number
          consultation_fee_paise: number | null
          created_at: string
          currency_code: string
          deleted_at: string | null
          deleted_by: string | null
          department_id: string | null
          id: string
          is_active: boolean
          max_daily_tokens: number
          name: string
          phone: string | null
          qualifications: string
          registration_no: string
          sort_order: number
          specialization: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          consultation_fee: number
          consultation_fee_paise?: number | null
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          id?: string
          is_active?: boolean
          max_daily_tokens?: number
          name: string
          phone?: string | null
          qualifications?: string
          registration_no?: string
          sort_order?: number
          specialization?: string
          updated_at?: string
          version?: number
        }
        Update: {
          consultation_fee?: number
          consultation_fee_paise?: number | null
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          id?: string
          is_active?: boolean
          max_daily_tokens?: number
          name?: string
          phone?: string | null
          qualifications?: string
          registration_no?: string
          sort_order?: number
          specialization?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "doctors_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctors_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      drafts: {
        Row: {
          draft_key: string
          id: string
          payload: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          draft_key: string
          id?: string
          payload?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          draft_key?: string
          id?: string
          payload?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drafts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_comments: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          entity_id: string
          entity_type: string
          id: string
          is_internal: boolean
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          is_internal?: boolean
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          is_internal?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "entity_comments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_tags: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          tag_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_tags_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          props: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      events_2026_12: {
        Row: {
          created_at: string
          event_name: string
          id: string
          props: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      events_2027_01: {
        Row: {
          created_at: string
          event_name: string
          id: string
          props: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      events_default: {
        Row: {
          created_at: string
          event_name: string
          id: string
          props: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      export_jobs: {
        Row: {
          created_at: string
          created_by: string | null
          export_type: string
          file_path: string | null
          format: string
          id: string
          row_count: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          export_type: string
          file_path?: string | null
          format: string
          id?: string
          row_count?: number
          status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          export_type?: string
          file_path?: string | null
          format?: string
          id?: string
          row_count?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "export_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          description: string
          enabled: boolean
          key: string
          label: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string
          enabled?: boolean
          key: string
          label: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string
          enabled?: boolean
          key?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feature_flags_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          feedback_type: string
          id: string
          message: string
          page_url: string
          rating: number | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback_type?: string
          id?: string
          message: string
          page_url?: string
          rating?: number | null
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          feedback_type?: string
          id?: string
          message?: string
          page_url?: string
          rating?: number | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          expense_date: string
          id: string
          notes: string
          payment_method: string
          recorded_by: string | null
          reference_no: string
          title: string
          updated_at: string
          vendor: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          expense_date?: string
          id?: string
          notes?: string
          payment_method?: string
          recorded_by?: string | null
          reference_no?: string
          title: string
          updated_at?: string
          vendor?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          expense_date?: string
          id?: string
          notes?: string
          payment_method?: string
          recorded_by?: string | null
          reference_no?: string
          title?: string
          updated_at?: string
          vendor?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_expenses_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_holidays: {
        Row: {
          created_at: string
          holiday_date: string
          holiday_type: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          holiday_date: string
          holiday_type?: string
          id?: string
          title: string
        }
        Update: {
          created_at?: string
          holiday_date?: string
          holiday_type?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      hospital_settings: {
        Row: {
          address_line_1: string
          address_line_2: string
          address_line_3: string
          bill_footer: string
          default_bill_format: string
          drug_license_no: string
          email: string
          gstin: string
          hospital_name: string
          id: number
          phone: string
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string
          address_line_2?: string
          address_line_3?: string
          bill_footer?: string
          default_bill_format?: string
          drug_license_no?: string
          email?: string
          gstin?: string
          hospital_name?: string
          id?: number
          phone?: string
          tagline?: string
          updated_at?: string
        }
        Update: {
          address_line_1?: string
          address_line_2?: string
          address_line_3?: string
          bill_footer?: string
          default_bill_format?: string
          drug_license_no?: string
          email?: string
          gstin?: string
          hospital_name?: string
          id?: number
          phone?: string
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      hospital_staff_roster: {
        Row: {
          base_salary_paise: number
          created_at: string
          created_by: string | null
          currency_code: string
          deleted_at: string | null
          deleted_by: string | null
          department_id: string | null
          designation: string
          doctor_id: string | null
          email: string
          emergency_contact: string
          employee_code: string
          employment_type: string
          expected_hours: number
          full_name: string
          id: string
          is_active: boolean
          join_date: string
          leave_quota_annual: number
          leave_quota_casual: number
          leave_quota_sick: number
          notes: string
          phone: string
          role_category: string
          shift_template: string
          staff_profile_id: string | null
          status: string
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          base_salary_paise?: number
          created_at?: string
          created_by?: string | null
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          designation?: string
          doctor_id?: string | null
          email?: string
          emergency_contact?: string
          employee_code: string
          employment_type?: string
          expected_hours?: number
          full_name: string
          id?: string
          is_active?: boolean
          join_date?: string
          leave_quota_annual?: number
          leave_quota_casual?: number
          leave_quota_sick?: number
          notes?: string
          phone?: string
          role_category: string
          shift_template?: string
          staff_profile_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          base_salary_paise?: number
          created_at?: string
          created_by?: string | null
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          designation?: string
          doctor_id?: string | null
          email?: string
          emergency_contact?: string
          employee_code?: string
          employment_type?: string
          expected_hours?: number
          full_name?: string
          id?: string
          is_active?: boolean
          join_date?: string
          leave_quota_annual?: number
          leave_quota_casual?: number
          leave_quota_sick?: number
          notes?: string
          phone?: string
          role_category?: string
          shift_template?: string
          staff_profile_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "hospital_staff_roster_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_staff_roster_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_staff_roster_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_staff_roster_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_staff_roster_staff_profile_id_fkey"
            columns: ["staff_profile_id"]
            isOneToOne: true
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_staff_roster_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      import_jobs: {
        Row: {
          created_at: string
          created_by: string | null
          entity_type: string
          error_report: NonNullable<Json>
          failed_rows: number
          file_name: string
          id: string
          status: string
          success_rows: number
          total_rows: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_type: string
          error_report?: NonNullable<Json>
          failed_rows?: number
          file_name: string
          id?: string
          status?: string
          success_rows?: number
          total_rows?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_type?: string
          error_report?: NonNullable<Json>
          failed_rows?: number
          file_name?: string
          id?: string
          status?: string
          success_rows?: number
          total_rows?: number
        }
        Relationships: [
          {
            foreignKeyName: "import_jobs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          branch_id: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          organization_id: string | null
          role_code: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          branch_id?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by?: string | null
          organization_id?: string | null
          role_code?: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          branch_id?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string | null
          role_code?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_admissions: {
        Row: {
          admitted_at: string
          bed_id: string | null
          bed_no: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          diagnosis: string
          discharged_at: string | null
          doctor_id: string | null
          id: string
          notes: string | null
          patient_id: string
          status: string
          updated_at: string
          version: number
          ward_room: string
        }
        ComputedFields: never
        Insert: {
          admitted_at?: string
          bed_id?: string | null
          bed_no?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          diagnosis?: string
          discharged_at?: string | null
          doctor_id?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          status?: string
          updated_at?: string
          version?: number
          ward_room: string
        }
        Update: {
          admitted_at?: string
          bed_id?: string | null
          bed_no?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          diagnosis?: string
          discharged_at?: string | null
          doctor_id?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          status?: string
          updated_at?: string
          version?: number
          ward_room?: string
        }
        Relationships: [
          {
            foreignKeyName: "ip_admissions_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ip_admissions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ip_admissions_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ip_admissions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ip_admissions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_order_items: {
        Row: {
          category_snapshot: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          lab_order_id: string
          lab_test_id: string | null
          price_snapshot: number
          status: string
          test_code_snapshot: string
          test_name_snapshot: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_snapshot?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          lab_order_id: string
          lab_test_id?: string | null
          price_snapshot: number
          status?: string
          test_code_snapshot: string
          test_name_snapshot: string
          updated_at?: string
        }
        Update: {
          category_snapshot?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          lab_order_id?: string
          lab_test_id?: string | null
          price_snapshot?: number
          status?: string
          test_code_snapshot?: string
          test_name_snapshot?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_order_items_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_order_items_lab_order_id_fkey"
            columns: ["lab_order_id"]
            isOneToOne: false
            referencedRelation: "lab_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_order_items_lab_test_id_fkey"
            columns: ["lab_test_id"]
            isOneToOne: false
            referencedRelation: "lab_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_orders: {
        Row: {
          bill_id: string | null
          clinical_notes: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          id: string
          order_number: string
          patient_id: string
          payment_status: string
          sample_collected_at: string | null
          sample_collected_by: string | null
          sent_at: string | null
          status: string
          updated_at: string
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          bill_id?: string | null
          clinical_notes?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          order_number: string
          patient_id: string
          payment_status?: string
          sample_collected_at?: string | null
          sample_collected_by?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          visit_id?: string | null
        }
        Update: {
          bill_id?: string | null
          clinical_notes?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          order_number?: string
          patient_id?: string
          payment_status?: string
          sample_collected_at?: string | null
          sample_collected_by?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_orders_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_sample_collected_by_fkey"
            columns: ["sample_collected_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_package_items: {
        Row: {
          id: string
          lab_test_id: string
          package_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          lab_test_id: string
          package_id: string
        }
        Update: {
          id?: string
          lab_test_id?: string
          package_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_package_items_lab_test_id_fkey"
            columns: ["lab_test_id"]
            isOneToOne: false
            referencedRelation: "lab_tests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_package_items_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "lab_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_packages: {
        Row: {
          bundle_price: number
          code: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          bundle_price: number
          code: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          version?: number
        }
        Update: {
          bundle_price?: number
          code?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "lab_packages_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_reports: {
        Row: {
          clinical_summary: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          extraction_source: string | null
          file_name: string | null
          file_path: string | null
          file_size: number | null
          id: string
          is_critical: boolean
          lab_order_id: string
          lab_order_item_id: string | null
          mime_type: string | null
          notes: string | null
          patient_id: string
          report_date: string
          structured_results: Json | null
          title: string
          uploaded_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          clinical_summary?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          extraction_source?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          is_critical?: boolean
          lab_order_id: string
          lab_order_item_id?: string | null
          mime_type?: string | null
          notes?: string | null
          patient_id: string
          report_date?: string
          structured_results?: Json | null
          title: string
          uploaded_by?: string | null
          version?: number
        }
        Update: {
          clinical_summary?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          extraction_source?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          is_critical?: boolean
          lab_order_id?: string
          lab_order_item_id?: string | null
          mime_type?: string | null
          notes?: string | null
          patient_id?: string
          report_date?: string
          structured_results?: Json | null
          title?: string
          uploaded_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "lab_reports_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_reports_lab_order_id_fkey"
            columns: ["lab_order_id"]
            isOneToOne: false
            referencedRelation: "lab_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_reports_lab_order_item_id_fkey"
            columns: ["lab_order_item_id"]
            isOneToOne: false
            referencedRelation: "lab_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_reports_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_reports_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_tests: {
        Row: {
          aliases: string[]
          category: string
          created_at: string
          currency_code: string
          deleted_at: string | null
          deleted_by: string | null
          full_name: string
          id: string
          is_active: boolean
          price: number
          price_paise: number | null
          sample_type: string
          short_code: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          category?: string
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          full_name: string
          id?: string
          is_active?: boolean
          price: number
          price_paise?: number | null
          sample_type?: string
          short_code: string
          updated_at?: string
          version?: number
        }
        Update: {
          aliases?: string[]
          category?: string
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          price?: number
          price_paise?: number | null
          sample_type?: string
          short_code?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "lab_tests_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      login_history: {
        Row: {
          created_at: string
          email_hash: string
          event: string
          id: string
          ip_hash: string
          user_agent: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_hash?: string
          event: string
          id?: string
          ip_hash?: string
          user_agent?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email_hash?: string
          event?: string
          id?: string
          ip_hash?: string
          user_agent?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "login_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      medicine_stock_movements: {
        Row: {
          balance_after: number
          batch_no: string
          created_at: string
          created_by: string | null
          id: string
          medicine_id: string
          movement_type: string
          qty_change: number
          reason: string
          reference_bill_id: string | null
          supplier_id: string | null
          unit_cost: number | null
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          batch_no?: string
          created_at?: string
          created_by?: string | null
          id?: string
          medicine_id: string
          movement_type: string
          qty_change: number
          reason?: string
          reference_bill_id?: string | null
          supplier_id?: string | null
          unit_cost?: number | null
        }
        Update: {
          balance_after?: number
          batch_no?: string
          created_at?: string
          created_by?: string | null
          id?: string
          medicine_id?: string
          movement_type?: string
          qty_change?: number
          reason?: string
          reference_bill_id?: string | null
          supplier_id?: string | null
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "medicine_stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medicine_stock_movements_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medicine_stock_movements_reference_bill_id_fkey"
            columns: ["reference_bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medicine_stock_movements_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      medicines: {
        Row: {
          batch_no: string
          created_at: string
          currency_code: string
          deleted_at: string | null
          deleted_by: string | null
          expiry_date: string | null
          form: string
          generic_name: string
          gst_bp: number | null
          gst_percent: number
          id: string
          is_active: boolean
          manufacturer: string
          mrp: number
          mrp_paise: number | null
          name: string
          reorder_level: number
          stock_qty: number
          strength: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          batch_no?: string
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          expiry_date?: string | null
          form?: string
          generic_name?: string
          gst_bp?: number | null
          gst_percent?: number
          id?: string
          is_active?: boolean
          manufacturer?: string
          mrp: number
          mrp_paise?: number | null
          name: string
          reorder_level?: number
          stock_qty?: number
          strength?: string
          updated_at?: string
          version?: number
        }
        Update: {
          batch_no?: string
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          deleted_by?: string | null
          expiry_date?: string | null
          form?: string
          generic_name?: string
          gst_bp?: number | null
          gst_percent?: number
          id?: string
          is_active?: boolean
          manufacturer?: string
          mrp?: number
          mrp_paise?: number | null
          name?: string
          reorder_level?: number
          stock_qty?: number
          strength?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "medicines_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          body: string
          channel: string
          code: string
          created_at: string
          id: string
          is_active: boolean
          subject: string
          updated_at: string
          variables: string[]
        }
        ComputedFields: never
        Insert: {
          body: string
          channel: string
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          subject?: string
          updated_at?: string
          variables?: string[]
        }
        Update: {
          body?: string
          channel?: string
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          subject?: string
          updated_at?: string
          variables?: string[]
        }
        Relationships: []
      }
      messaging_integrations: {
        Row: {
          id: number
          updated_at: string
          updated_by: string | null
          virtual_caller_id: string
          voice_enabled: boolean
          voice_provider: string
          whatsapp_business_phone: string
          whatsapp_enabled: boolean
          whatsapp_phone_number_id: string
          whatsapp_provider: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          updated_at?: string
          updated_by?: string | null
          virtual_caller_id?: string
          voice_enabled?: boolean
          voice_provider?: string
          whatsapp_business_phone?: string
          whatsapp_enabled?: boolean
          whatsapp_phone_number_id?: string
          whatsapp_provider?: string
        }
        Update: {
          id?: number
          updated_at?: string
          updated_by?: string | null
          virtual_caller_id?: string
          voice_enabled?: boolean
          voice_provider?: string
          whatsapp_business_phone?: string
          whatsapp_enabled?: boolean
          whatsapp_phone_number_id?: string
          whatsapp_provider?: string
        }
        Relationships: [
          {
            foreignKeyName: "messaging_integrations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_actions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          reason: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "moderation_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_active: boolean
          priority: string
          target_role: string
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_active?: boolean
          priority?: string
          target_role?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_active?: boolean
          priority?: string
          target_role?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "notices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notices_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          critical_lab_alerts: boolean
          email_enabled: boolean
          in_app_enabled: boolean
          low_stock_alerts: boolean
          ticket_updates: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          critical_lab_alerts?: boolean
          email_enabled?: boolean
          in_app_enabled?: boolean
          low_stock_alerts?: boolean
          ticket_updates?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          critical_lab_alerts?: boolean
          email_enabled?: boolean
          in_app_enabled?: boolean
          low_stock_alerts?: boolean
          ticket_updates?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          href: string
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          href?: string
          id?: string
          read_at?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          href?: string
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          default_currency: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_currency?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_currency?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizations_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_campaigns: {
        Row: {
          audience_segment: string
          campaign_type: string
          channel: string
          created_at: string
          created_by: string | null
          id: string
          message_template: string
          recipient_count: number
          recipients: NonNullable<Json>
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          audience_segment?: string
          campaign_type: string
          channel: string
          created_at?: string
          created_by?: string | null
          id?: string
          message_template: string
          recipient_count?: number
          recipients?: NonNullable<Json>
          status?: string
          title: string
        }
        Update: {
          audience_segment?: string
          campaign_type?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          message_template?: string
          recipient_count?: number
          recipients?: NonNullable<Json>
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_allergies: {
        Row: {
          allergen: string
          allergy_type: string
          created_at: string
          id: string
          is_active: boolean
          patient_id: string
          reaction: string
          recorded_by: string | null
          severity: string
        }
        ComputedFields: never
        Insert: {
          allergen: string
          allergy_type?: string
          created_at?: string
          id?: string
          is_active?: boolean
          patient_id: string
          reaction?: string
          recorded_by?: string | null
          severity?: string
        }
        Update: {
          allergen?: string
          allergy_type?: string
          created_at?: string
          id?: string
          is_active?: boolean
          patient_id?: string
          reaction?: string
          recorded_by?: string | null
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_allergies_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_allergies_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_followups: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string | null
          doctor_id: string | null
          due_date: string
          id: string
          notes: string
          patient_id: string
          reason: string
          status: string
          updated_at: string
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          doctor_id?: string | null
          due_date: string
          id?: string
          notes?: string
          patient_id: string
          reason?: string
          status?: string
          updated_at?: string
          visit_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          doctor_id?: string | null
          due_date?: string
          id?: string
          notes?: string
          patient_id?: string
          reason?: string
          status?: string
          updated_at?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_followups_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_followups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_followups_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_followups_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_followups_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_merges: {
        Row: {
          created_at: string
          id: string
          merged_by: string | null
          moved_counts: NonNullable<Json>
          source_patient_id: string
          target_patient_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          merged_by?: string | null
          moved_counts?: NonNullable<Json>
          source_patient_id: string
          target_patient_id: string
        }
        Update: {
          created_at?: string
          id?: string
          merged_by?: string | null
          moved_counts?: NonNullable<Json>
          source_patient_id?: string
          target_patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_merges_merged_by_fkey"
            columns: ["merged_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_merges_source_patient_id_fkey"
            columns: ["source_patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_merges_target_patient_id_fkey"
            columns: ["target_patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_vitals: {
        Row: {
          blood_sugar: number | null
          bp_diastolic: number | null
          bp_systolic: number | null
          height_cm: number | null
          id: string
          notes: string | null
          patient_id: string
          pulse: number | null
          recorded_at: string
          recorded_by: string | null
          spo2: number | null
          temperature: number | null
          visit_id: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          blood_sugar?: number | null
          bp_diastolic?: number | null
          bp_systolic?: number | null
          height_cm?: number | null
          id?: string
          notes?: string | null
          patient_id: string
          pulse?: number | null
          recorded_at?: string
          recorded_by?: string | null
          spo2?: number | null
          temperature?: number | null
          visit_id?: string | null
          weight_kg?: number | null
        }
        Update: {
          blood_sugar?: number | null
          bp_diastolic?: number | null
          bp_systolic?: number | null
          height_cm?: number | null
          id?: string
          notes?: string | null
          patient_id?: string
          pulse?: number | null
          recorded_at?: string
          recorded_by?: string | null
          spo2?: number | null
          temperature?: number | null
          visit_id?: string | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_vitals_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_vitals_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_vitals_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          age: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          gender: string
          id: string
          name: string
          phone: string
          ref_no: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          age: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          gender: string
          id?: string
          name: string
          phone: string
          ref_no: string
          updated_at?: string
          version?: number
        }
        Update: {
          address?: string | null
          age?: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          gender?: string
          id?: string
          name?: string
          phone?: string
          ref_no?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "patients_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          created_at: string
          id: string
          key: string
          label: string
          module: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          label: string
          module: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          label?: string
          module?: string
        }
        Relationships: []
      }
      pharmacy_sale_items: {
        Row: {
          batch_no_snapshot: string
          created_at: string
          form_snapshot: string
          gst_percent_snapshot: number
          id: string
          line_total: number
          medicine_id: string | null
          medicine_name_snapshot: string
          pharmacy_sale_id: string
          quantity: number
          strength_snapshot: string
          tax_amount: number
          unit_price_snapshot: number
        }
        ComputedFields: never
        Insert: {
          batch_no_snapshot?: string
          created_at?: string
          form_snapshot: string
          gst_percent_snapshot?: number
          id?: string
          line_total: number
          medicine_id?: string | null
          medicine_name_snapshot: string
          pharmacy_sale_id: string
          quantity: number
          strength_snapshot?: string
          tax_amount?: number
          unit_price_snapshot: number
        }
        Update: {
          batch_no_snapshot?: string
          created_at?: string
          form_snapshot?: string
          gst_percent_snapshot?: number
          id?: string
          line_total?: number
          medicine_id?: string | null
          medicine_name_snapshot?: string
          pharmacy_sale_id?: string
          quantity?: number
          strength_snapshot?: string
          tax_amount?: number
          unit_price_snapshot?: number
        }
        Relationships: [
          {
            foreignKeyName: "pharmacy_sale_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pharmacy_sale_items_pharmacy_sale_id_fkey"
            columns: ["pharmacy_sale_id"]
            isOneToOne: false
            referencedRelation: "pharmacy_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      pharmacy_sales: {
        Row: {
          bill_id: string | null
          created_at: string
          dispensed_by: string | null
          id: string
          notes: string | null
          patient_id: string
          prescribing_doctor: string | null
          sale_number: string
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          bill_id?: string | null
          created_at?: string
          dispensed_by?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          prescribing_doctor?: string | null
          sale_number: string
          visit_id?: string | null
        }
        Update: {
          bill_id?: string | null
          created_at?: string
          dispensed_by?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          prescribing_doctor?: string | null
          sale_number?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pharmacy_sales_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pharmacy_sales_dispensed_by_fkey"
            columns: ["dispensed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pharmacy_sales_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pharmacy_sales_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          permission_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          permission_id: string
          role_id: string
        }
        Update: {
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_items: {
        Row: {
          created_at: string
          dosage_form: string
          dose_regimen: string
          duration_days: number
          id: string
          instructions: string | null
          medicine_id: string | null
          medicine_name: string
          prescription_id: string
          quantity: number
          sort_order: number
          strength: string
          timing: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dosage_form?: string
          dose_regimen?: string
          duration_days?: number
          id?: string
          instructions?: string | null
          medicine_id?: string | null
          medicine_name: string
          prescription_id: string
          quantity?: number
          sort_order?: number
          strength?: string
          timing?: string
        }
        Update: {
          created_at?: string
          dosage_form?: string
          dose_regimen?: string
          duration_days?: number
          id?: string
          instructions?: string | null
          medicine_id?: string | null
          medicine_name?: string
          prescription_id?: string
          quantity?: number
          sort_order?: number
          strength?: string
          timing?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_items_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          advice: string | null
          clinical_notes: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          diagnosis: string | null
          doctor_id: string
          follow_up_date: string | null
          follow_up_notes: string | null
          id: string
          lab_advice: string | null
          patient_id: string
          rx_number: string
          status: string
          updated_at: string
          updated_by: string | null
          version: number
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          advice?: string | null
          clinical_notes?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          diagnosis?: string | null
          doctor_id: string
          follow_up_date?: string | null
          follow_up_notes?: string | null
          id?: string
          lab_advice?: string | null
          patient_id: string
          rx_number: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
          visit_id: string
        }
        Update: {
          advice?: string | null
          clinical_notes?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          diagnosis?: string | null
          doctor_id?: string
          follow_up_date?: string | null
          follow_up_notes?: string | null
          id?: string
          lab_advice?: string | null
          patient_id?: string
          rx_number?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          is_system: boolean
          name: string
          organization_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          is_system?: boolean
          name: string
          organization_id?: string | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_filters: {
        Row: {
          created_at: string
          filter_json: NonNullable<Json>
          id: string
          is_shared: boolean
          name: string
          screen_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filter_json?: NonNullable<Json>
          id?: string
          is_shared?: boolean
          name: string
          screen_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          filter_json?: NonNullable<Json>
          id?: string
          is_shared?: boolean
          name?: string
          screen_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_filters_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      security_events: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          event_type: string
          id: string
          ip_hash: string
          severity: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          event_type: string
          id?: string
          ip_hash?: string
          severity?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          event_type?: string
          id?: string
          ip_hash?: string
          severity?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_attendance: {
        Row: {
          attendance_date: string
          check_in_time: string | null
          check_out_time: string | null
          created_at: string
          id: string
          late_minutes: number
          marked_by: string | null
          overtime_hours: number
          remarks: string
          shift_template: string
          staff_id: string
          status: string
          updated_at: string
          worked_hours: number
        }
        ComputedFields: never
        Insert: {
          attendance_date: string
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          id?: string
          late_minutes?: number
          marked_by?: string | null
          overtime_hours?: number
          remarks?: string
          shift_template?: string
          staff_id: string
          status?: string
          updated_at?: string
          worked_hours?: number
        }
        Update: {
          attendance_date?: string
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          id?: string
          late_minutes?: number
          marked_by?: string | null
          overtime_hours?: number
          remarks?: string
          shift_template?: string
          staff_id?: string
          status?: string
          updated_at?: string
          worked_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "staff_attendance_marked_by_fkey"
            columns: ["marked_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_attendance_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "hospital_staff_roster"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_leaves: {
        Row: {
          admin_remarks: string
          created_at: string
          created_by: string | null
          day_part: string
          end_date: string
          id: string
          leave_type: string
          reason: string
          reviewed_at: string | null
          reviewed_by: string | null
          staff_id: string
          start_date: string
          status: string
          total_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_remarks?: string
          created_at?: string
          created_by?: string | null
          day_part?: string
          end_date: string
          id?: string
          leave_type?: string
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          staff_id: string
          start_date: string
          status?: string
          total_days: number
          updated_at?: string
        }
        Update: {
          admin_remarks?: string
          created_at?: string
          created_by?: string | null
          day_part?: string
          end_date?: string
          id?: string
          leave_type?: string
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          staff_id?: string
          start_date?: string
          status?: string
          total_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_leaves_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_leaves_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_leaves_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "hospital_staff_roster"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_messages: {
        Row: {
          body: string
          created_at: string
          deleted_at: string | null
          id: string
          parent_id: string | null
          priority: string
          recipient_role: string | null
          recipient_user_id: string | null
          sender_id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          parent_id?: string | null
          priority?: string
          recipient_role?: string | null
          recipient_user_id?: string | null
          sender_id: string
          subject?: string
        }
        Update: {
          body?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          parent_id?: string | null
          priority?: string
          recipient_role?: string | null
          recipient_user_id?: string | null
          sender_id?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_messages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "staff_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_messages_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          doctor_id: string | null
          email: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: string
          status: string
          suspended_until: string | null
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id?: string | null
          email: string
          full_name: string
          id: string
          is_active?: boolean
          phone?: string | null
          role: string
          status?: string
          suspended_until?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id?: string | null
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: string
          status?: string
          suspended_until?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "staff_profiles_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_status: string
          old_status: string | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_status: string
          old_status?: string | null
          reason?: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_status?: string
          old_status?: string | null
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string
          contact_person: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          doctor_id: string | null
          email: string
          gstin: string
          id: string
          is_active: boolean
          name: string
          phone: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          address?: string
          contact_person?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id?: string | null
          email?: string
          gstin?: string
          id?: string
          is_active?: boolean
          name: string
          phone?: string
          updated_at?: string
          version?: number
        }
        Update: {
          address?: string
          contact_person?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id?: string | null
          email?: string
          gstin?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          color_token: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color_token?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          color_token?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      ticket_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          is_internal: boolean
          sender_id: string | null
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_internal?: boolean
          sender_id?: string | null
          ticket_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          sender_id?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          assigned_to: string | null
          branch_id: string | null
          category: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          description: string
          id: string
          priority: string
          sla_due_at: string | null
          status: string
          subject: string
          ticket_number: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          branch_id?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          priority?: string
          sla_due_at?: string | null
          status?: string
          subject: string
          ticket_number: string
          updated_at?: string
          version?: number
        }
        Update: {
          assigned_to?: string | null
          branch_id?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          priority?: string
          sla_due_at?: string | null
          status?: string
          subject?: string
          ticket_number?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "tickets_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_devices: {
        Row: {
          created_at: string
          device_label: string
          id: string
          ip_hash: string
          is_blocked: boolean
          last_seen_at: string
          revoked_at: string | null
          user_agent: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_label?: string
          id?: string
          ip_hash?: string
          is_blocked?: boolean
          last_seen_at?: string
          revoked_at?: string | null
          user_agent?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_label?: string
          id?: string
          ip_hash?: string
          is_blocked?: boolean
          last_seen_at?: string
          revoked_at?: string | null
          user_agent?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_devices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_by: string | null
          branch_id: string | null
          created_at: string
          id: string
          role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          branch_id?: string | null
          created_at?: string
          id?: string
          role_id: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          branch_id?: string | null
          created_at?: string
          id?: string
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          default_bill_format: string
          language: string
          sidebar_collapsed: boolean
          theme: string
          tour_completed: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          default_bill_format?: string
          language?: string
          sidebar_collapsed?: boolean
          theme?: string
          tour_completed?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          default_bill_format?: string
          language?: string
          sidebar_collapsed?: boolean
          theme?: string
          tour_completed?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          chief_complaint: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          doctor_id: string
          id: string
          op_bill_id: string | null
          patient_id: string
          status: string
          token_no: number | null
          updated_at: string
          version: number
          visit_date: string
          visit_number: string
        }
        ComputedFields: never
        Insert: {
          chief_complaint?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id: string
          id?: string
          op_bill_id?: string | null
          patient_id: string
          status?: string
          token_no?: number | null
          updated_at?: string
          version?: number
          visit_date?: string
          visit_number: string
        }
        Update: {
          chief_complaint?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          doctor_id?: string
          id?: string
          op_bill_id?: string | null
          patient_id?: string
          status?: string
          token_no?: number | null
          updated_at?: string
          version?: number
          visit_date?: string
          visit_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_op_bill_id_fkey"
            columns: ["op_bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      wards: {
        Row: {
          created_at: string
          daily_rate: number
          deleted_at: string | null
          deleted_by: string | null
          floor: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
          version: number
          ward_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_rate?: number
          deleted_at?: string | null
          deleted_by?: string | null
          floor?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          version?: number
          ward_type?: string
        }
        Update: {
          created_at?: string
          daily_rate?: number
          deleted_at?: string | null
          deleted_by?: string | null
          floor?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          version?: number
          ward_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "wards_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      doctor_save_prescription: {
        Args: {
          p_advice?: string
          p_chief_complaint?: string
          p_clinical_notes?: string
          p_diagnosis?: string
          p_follow_up_date?: string
          p_follow_up_notes?: string
          p_items?: Json
          p_lab_advice?: string
          p_prescription_id?: string
          p_status?: string
          p_visit_id: string
          p_visit_status?: string
        }
        Returns: Json
      }
      adjust_pharmacy_stock: {
        Args: {
          p_medicine_id: string
          p_movement_type: string
          p_qty_change: number
          p_reason: string
        }
        Returns: Json
      }
      admin_bulk_mark_attendance: {
        Args: { p_date: string; p_entries: Json }
        Returns: Json
      }
      admin_review_staff_leave: {
        Args: { p_decision: string; p_leave_id: string; p_remarks?: string }
        Returns: Json
      }
      admit_patient_to_bed: {
        Args: {
          p_bed_id: string
          p_diagnosis?: string
          p_doctor_id?: string
          p_notes?: string
          p_patient_id: string
        }
        Returns: Json
      }
      check_in_appointment: {
        Args: {
          p_appointment_id: string
          p_payment_method?: string
          p_payment_status?: string
        }
        Returns: Json
      }
      close_cash_shift: {
        Args: { p_counted_cash: number; p_notes?: string; p_shift_id: string }
        Returns: Json
      }
      create_lab_order_and_bill: {
        Args: {
          p_clinical_notes?: string
          p_discount?: number
          p_patient_id: string
          p_payment_method?: string
          p_payment_status?: string
          p_send_now?: boolean
          p_test_ids?: string[]
          p_visit_id?: string
        }
        Returns: Json
      }
      create_pharmacy_bill: {
        Args: {
          p_discount?: number
          p_items?: Json
          p_notes?: string
          p_patient_id: string
          p_payment_method?: string
          p_payment_status?: string
          p_prescribing_doctor?: string
          p_visit_id?: string
        }
        Returns: Json
      }
      create_repeat_op_visit: {
        Args: {
          p_chief_complaint?: string
          p_doctor_id: string
          p_patient_id: string
          p_payment_method?: string
          p_payment_status?: string
        }
        Returns: Json
      }
      discharge_ip_patient: { Args: { p_admission_id: string }; Returns: Json }
      get_next_ref_preview: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_public_hospital_showcase: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      mark_bill_paid: {
        Args: { p_bill_id: string; p_payment_method?: string }
        Returns: Json
      }
      mark_lab_order_completed: {
        Args: { p_item_id?: string; p_lab_order_id: string }
        Returns: Json
      }
      mark_lab_sample_collected: {
        Args: { p_lab_order_id: string }
        Returns: Json
      }
      open_cash_shift: {
        Args: {
          p_department: string
          p_notes?: string
          p_opening_float?: number
        }
        Returns: Json
      }
      op_update_visit_details: {
        Args: {
          p_chief_complaint?: string
          p_doctor_id?: string
          p_reason?: string
          p_status?: string
          p_visit_id: string
        }
        Returns: Json
      }
      receive_pharmacy_stock: {
        Args: {
          p_batch_no?: string
          p_expiry_date?: string
          p_medicine_id: string
          p_qty: number
          p_reason?: string
          p_supplier_id?: string
          p_unit_cost?: number
        }
        Returns: Json
      }
      record_split_payment: {
        Args: { p_bill_id: string; p_payments: Json }
        Returns: Json
      }
      refund_bill: {
        Args: {
          p_amount: number
          p_bill_id: string
          p_method: string
          p_reason: string
        }
        Returns: Json
      }
      register_op_visit: {
        Args: {
          p_address?: string
          p_age: number
          p_chief_complaint?: string
          p_doctor_id?: string
          p_gender: string
          p_name: string
          p_payment_method?: string
          p_payment_status?: string
          p_phone: string
        }
        Returns: Json
      }
      reopen_lab_order: {
        Args: {
          p_item_id?: string
          p_lab_order_id: string
          p_reason?: string
        }
        Returns: Json
      }
      search_lab_tests: {
        Args: { p_query?: string }
        Returns: {
          aliases: string[]
          category: string
          created_at: string
          currency_code: string
          deleted_at: string | null
          deleted_by: string | null
          full_name: string
          id: string
          is_active: boolean
          price: number
          price_paise: number | null
          sample_type: string
          short_code: string
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "lab_tests"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      search_medicines: {
        Args: { p_query?: string }
        Returns: {
          batch_no: string
          created_at: string
          currency_code: string
          deleted_at: string | null
          deleted_by: string | null
          expiry_date: string | null
          form: string
          generic_name: string
          gst_bp: number | null
          gst_percent: number
          id: string
          is_active: boolean
          manufacturer: string
          mrp: number
          mrp_paise: number | null
          name: string
          reorder_level: number
          stock_qty: number
          strength: string
          updated_at: string
          version: number
        }[]
        SetofOptions: {
          from: "*"
          to: "medicines"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      send_lab_order: { Args: { p_lab_order_id: string }; Returns: Json }
      submit_public_appointment: {
        Args: {
          p_doctor_id: string
          p_patient_name: string
          p_phone: string
          p_reason?: string
          p_scheduled_date: string
          p_scheduled_time: string
        }
        Returns: Json
      }
      submit_public_inquiry: {
        Args: {
          p_contact: string
          p_first_name: string
          p_last_name: string
          p_message: string
          p_service: string
        }
        Returns: Json
      }
      void_bill: {
        Args: { p_bill_id: string; p_reason: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
