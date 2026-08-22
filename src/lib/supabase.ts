import { createClient } from '@supabase/supabase-js';

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Centralized check to determine if the application is running in mock fallback mode
export const isMockMode = 
  !rawUrl || 
  !rawUrl.startsWith('http') || 
  rawUrl.includes('your-supabase') || 
  rawUrl.includes('placeholder') ||
  !rawKey || 
  rawKey.includes('your-supabase') || 
  rawKey.includes('placeholder');

// Retrieve credentials or use placeholders to prevent Next.js build-time compile crashes
const supabaseUrl = !isMockMode ? rawUrl : 'https://placeholder-url.supabase.co';
const supabaseAnonKey = !isMockMode ? rawKey : 'placeholder-anon-key-long-enough-to-bypass-validations';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
