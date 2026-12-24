// Shapes of the database rows the app reads. Regenerate with `supabase gen types` as the LMS grows.
export type Role = "student" | "teacher" | "admin" | "parent";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  role: Role;
  requested_role: Role | null;
  created_at: string;
};

export type ResourceKind = "lecture" | "notes" | "assignment" | "past_paper" | "link";

export type Resource = {
  id: number;
  course_id: string;
  title: string;
  kind: ResourceKind;
  description: string | null;
  url: string | null;
  file_path: string | null;
  created_at: string;
};

export type Announcement = { id: number; course_id: string; title: string; body: string | null; created_at: string };
export type Assessment = { id: number; course_id: string; title: string; held_on: string; max_marks: number };
export type Result = { assessment_id: number; student_id: string; marks: number; remarks: string | null };
export type CourseSettings = { course_id: string; meeting_url: string | null; schedule_note: string | null };
export type Enrollment = { course_id: string; student_id: string; status: string; created_at: string };
export type CourseTeacher = { course_id: string; teacher_id: string };
export type Registration = {
  id: number; created_at: string; student_name: string; parent_name: string | null; email: string; phone: string;
  class_level: string; course_id: string | null; course_name: string | null; notes: string | null; status: string;
};
export type ContactMessage = {
  id: number; created_at: string; name: string; email: string; phone: string | null; subject: string | null; message: string; status: string;
};

export type ScheduleSlot = {
  id: number;
  course_id: string;
  weekday: number; // 0 = Sunday
  start_time: string; // HH:MM:SS
  end_time: string;
  meet_url: string | null;
  note: string | null;
  remind_minutes: number | null; // email reminder this many minutes before; null = off
  course_name: string | null;
};

export type NotificationLog = {
  id: number;
  kind: "reminder" | "class_link";
  slot_id: number | null;
  class_date: string | null;
  course_ids: string[];
  title: string | null;
  link: string | null;
  recipients: number;
  status: "pending" | "sent" | "failed" | "no_recipients" | "not_configured";
  error: string | null;
  created_at: string;
};

export type Fee = {
  id: number;
  student_id: string;
  course_id: string;
  month: string; // YYYY-MM-01
  amount: number; // rupees
  status: "due" | "paid" | "waived";
  paid_on: string | null;
  method: "cash" | "jazzcash" | "easypaisa" | "bank" | "other" | null;
  reference: string | null;
  note: string | null;
  created_at: string;
};
