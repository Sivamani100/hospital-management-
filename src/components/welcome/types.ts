export interface PublicHospitalInfo {
  hospital_name: string;
  tagline: string;
  address_line_1: string;
  address_line_2: string;
  address_line_3: string;
  phone: string;
  email: string;
}

export interface PublicDepartment {
  id: string;
  name: string;
  code: string;
}

export interface PublicDoctorSchedule {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface PublicDoctor {
  id: string;
  name: string;
  specialization: string;
  qualifications: string;
  consultation_fee: number;
  department_id: string | null;
  department_name: string | null;
  max_daily_tokens: number;
  schedules: PublicDoctorSchedule[];
}

export interface PublicShowcaseStats {
  doctor_count: number;
  department_count: number;
  lab_test_count: number;
  bed_count: number;
}

export interface PublicShowcaseData {
  hospital: PublicHospitalInfo;
  departments: PublicDepartment[];
  doctors: PublicDoctor[];
  stats: PublicShowcaseStats;
}
