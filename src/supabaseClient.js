import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && anonKey)

// The anon key is safe to ship to the browser: Row Level Security in
// supabase/schema.sql decides what each user can read and write.
export const supabase = isConfigured ? createClient(url, anonKey) : null
