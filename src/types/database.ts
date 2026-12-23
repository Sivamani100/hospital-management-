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
      appointments: {
        Row: {
          created_at: string
          created_by: string | null
          doctor_id: string
          id: string
          notes: string
          patient_id: string | null
          reason: string
          scheduled_date: string
          scheduled_time: string
          status: string
          updated_at: string
          visit_id: string | null
          walk_in_name: string
          walk_in_phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          doctor_id: string
          id?: string
          notes?: string
          patient_id?: string | null
          reason?: string
          scheduled_date: string
          scheduled_time?: string
          status?: string
          updated_at?: string
          visit_id?: string | null
          walk_in_name?: string
          walk_in_phone?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          doctor_id?: string
          id?: string
          notes?: string
          patient_id?: string | null
          reason?: string
          scheduled_date?: string
          scheduled_time?: string
          status?: string
          updated_at?: string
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
          id: string
          notes: string
          status: string
          updated_at: string
          ward_id: string
        }
        ComputedFields: never
        Insert: {
          bed_code: string
          created_at?: string
          id?: string
          notes?: string
          status?: string
          updated_at?: string
          ward_id: string
        }
        Update: {
          bed_code?: string
          created_at?: string
          id?: string
          notes?: string
          status?: string
          updated_at?: string
          ward_id?: string
        }
        Relationships: [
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
          discount: number
          grand_total: number
          id: string
          notes: string | null
          paid_at: string | null
          patient_id: string
          payment_method: string
          payment_status: string
          refund_reason: string | null
          refunded_amount: number
          subtotal: number
          tax_total: number
          updated_at: string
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
          discount?: number
          grand_total?: number
          id?: string
          notes?: string | null
          paid_at?: string | null
          patient_id: string
          payment_method?: string
          payment_status?: string
          refund_reason?: string | null
          refunded_amount?: number
          subtotal?: number
          tax_total?: number
          updated_at?: string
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
          discount?: number
          grand_total?: number
          id?: string
          notes?: string | null
          paid_at?: string | null
          patient_id?: string
          payment_method?: string
          payment_status?: string
          refund_reason?: string | null
          refunded_amount?: number
          subtotal?: number
          tax_total?: number
          updated_at?: string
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
      departments: {
        Row: {
          code: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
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
          created_at: string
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
        }
        ComputedFields: never
        Insert: {
          consultation_fee: number
          created_at?: string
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
        }
        Update: {
          consultation_fee?: number
          created_at?: string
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
        }
        Relationships: [
          {
            foreignKeyName: "doctors_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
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
      ip_admissions: {
        Row: {
          admitted_at: string
          bed_id: string | null
          bed_no: string
          created_at: string
          created_by: string | null
          diagnosis: string
          discharged_at: string | null
          doctor_id: string | null
          id: string
          notes: string | null
          patient_id: string
          status: string
          updated_at: string
          ward_room: string
        }
        ComputedFields: never
        Insert: {
          admitted_at?: string
          bed_id?: string | null
          bed_no?: string
          created_at?: string
          created_by?: string | null
          diagnosis?: string
          discharged_at?: string | null
          doctor_id?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          status?: string
          updated_at?: string
          ward_room: string
        }
        Update: {
          admitted_at?: string
          bed_id?: string | null
          bed_no?: string
          created_at?: string
          created_by?: string | null
          diagnosis?: string
          discharged_at?: string | null
          doctor_id?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          status?: string
          updated_at?: string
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
          description: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bundle_price: number
          code: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          bundle_price?: number
          code?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      lab_reports: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          is_critical: boolean
          lab_order_id: string
          lab_order_item_id: string | null
          mime_type: string
          notes: string | null
          patient_id: string
          report_date: string
          title: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          is_critical?: boolean
          lab_order_id: string
          lab_order_item_id?: string | null
          mime_type: string
          notes?: string | null
          patient_id: string
          report_date?: string
          title: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          is_critical?: boolean
          lab_order_id?: string
          lab_order_item_id?: string | null
          mime_type?: string
          notes?: string | null
          patient_id?: string
          report_date?: string
          title?: string
          uploaded_by?: string | null
        }
        Relationships: [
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
          full_name: string
          id: string
          is_active: boolean
          price: number
          sample_type: string
          short_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          category?: string
          created_at?: string
          full_name: string
          id?: string
          is_active?: boolean
          price: number
          sample_type?: string
          short_code: string
          updated_at?: string
        }
        Update: {
          aliases?: string[]
          category?: string
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          price?: number
          sample_type?: string
          short_code?: string
          updated_at?: string
        }
        Relationships: []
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
          expiry_date: string | null
          form: string
          generic_name: string
          gst_percent: number
          id: string
          is_active: boolean
          manufacturer: string
          mrp: number
          name: string
          reorder_level: number
          stock_qty: number
          strength: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_no?: string
          created_at?: string
          expiry_date?: string | null
          form?: string
          generic_name?: string
          gst_percent?: number
          id?: string
          is_active?: boolean
          manufacturer?: string
          mrp: number
          name: string
          reorder_level?: number
          stock_qty?: number
          strength?: string
          updated_at?: string
        }
        Update: {
          batch_no?: string
          created_at?: string
          expiry_date?: string | null
          form?: string
          generic_name?: string
          gst_percent?: number
          id?: string
          is_active?: boolean
          manufacturer?: string
          mrp?: number
          name?: string
          reorder_level?: number
          stock_qty?: number
          strength?: string
          updated_at?: string
        }
        Relationships: []
      }
      notices: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          priority: string
          target_role: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          priority?: string
          target_role?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          priority?: string
          target_role?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notices_created_by_fkey"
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
          gender: string
          id: string
          name: string
          phone: string
          ref_no: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          age: number
          created_at?: string
          created_by?: string | null
          gender: string
          id?: string
          name: string
          phone: string
          ref_no: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          age?: number
          created_at?: string
          created_by?: string | null
          gender?: string
          id?: string
          name?: string
          phone?: string
          ref_no?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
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
      staff_profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id: string
          is_active?: boolean
          phone?: string | null
          role: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppliers: {
        Row: {
          address: string
          contact_person: string
          created_at: string
          email: string
          gstin: string
          id: string
          is_active: boolean
          name: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          contact_person?: string
          created_at?: string
          email?: string
          gstin?: string
          id?: string
          is_active?: boolean
          name: string
          phone?: string
          updated_at?: string
        }
        Update: {
          address?: string
          contact_person?: string
          created_at?: string
          email?: string
          gstin?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      visits: {
        Row: {
          chief_complaint: string | null
          created_at: string
          created_by: string | null
          doctor_id: string
          id: string
          op_bill_id: string | null
          patient_id: string
          status: string
          token_no: number | null
          updated_at: string
          visit_date: string
          visit_number: string
        }
        ComputedFields: never
        Insert: {
          chief_complaint?: string | null
          created_at?: string
          created_by?: string | null
          doctor_id: string
          id?: string
          op_bill_id?: string | null
          patient_id: string
          status?: string
          token_no?: number | null
          updated_at?: string
          visit_date?: string
          visit_number: string
        }
        Update: {
          chief_complaint?: string | null
          created_at?: string
          created_by?: string | null
          doctor_id?: string
          id?: string
          op_bill_id?: string | null
          patient_id?: string
          status?: string
          token_no?: number | null
          updated_at?: string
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
          floor: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
          ward_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_rate?: number
          floor?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          ward_type?: string
        }
        Update: {
          created_at?: string
          daily_rate?: number
          floor?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          ward_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_pharmacy_stock: {
        Args: {
          p_medicine_id: string
          p_movement_type: string
          p_qty_change: number
          p_reason: string
        }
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
      search_lab_tests: {
        Args: { p_query?: string }
        Returns: {
          aliases: string[]
          category: string
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          price: number
          sample_type: string
          short_code: string
          updated_at: string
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
          expiry_date: string | null
          form: string
          generic_name: string
          gst_percent: number
          id: string
          is_active: boolean
          manufacturer: string
          mrp: number
          name: string
          reorder_level: number
          stock_qty: number
          strength: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "medicines"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      send_lab_order: { Args: { p_lab_order_id: string }; Returns: Json }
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
