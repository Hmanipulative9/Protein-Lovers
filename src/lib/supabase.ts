import { createClient } from '@supabase/supabase-js';

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const rawKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

// Centralized check to determine if the application is running in mock fallback mode
export const isMockMode = 
  !rawUrl || 
  !rawUrl.startsWith('http') || 
  rawUrl.includes('your-supabase') || 
  rawUrl.includes('placeholder') ||
  !rawKey || 
  rawKey.includes('your-supabase') || 
  rawKey.includes('placeholder');

// Retrieve credentials and strip any trailing slash to prevent double-slash errors in request URLs
const supabaseUrl = !isMockMode ? rawUrl.replace(/\/$/, '') : 'https://placeholder-url.supabase.co';
const supabaseAnonKey = !isMockMode ? rawKey : 'placeholder-anon-key-long-enough-to-bypass-validations';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
