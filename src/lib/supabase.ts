import { createClient } from '@supabase/supabase-js'
import { readEnv } from './env'

export const supabase = createClient(readEnv('VITE_SUPABASE_URL'), readEnv('VITE_SUPABASE_PUBLISHABLE_KEY'), {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    flowType: 'pkce',
  },
})
