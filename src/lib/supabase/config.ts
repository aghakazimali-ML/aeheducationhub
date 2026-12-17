// Public Supabase settings. The publishable key is designed to be public: row-level security in the
// database decides what each visitor or signed-in user can read and write.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://gyhzohizsifqhpfsoimg.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_-bOAowD0SdtG9M1Jk_s2ew_tYSkMRCs";
