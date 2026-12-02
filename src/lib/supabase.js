import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('تحذير: مفاتيح Supabase غير موجودة في ملف .env');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);