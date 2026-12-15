// config.js - Master Project Configuration
// This file contains Supabase configuration and SQL for the database

// Supabase Configuration (Placeholder - Replace with actual values)
const SUPABASE_URL = 'https://eeqzzsmkpiqndxezjazp.supabase.co'; // Replace with your actual Supabase URL
const SUPABASE_KEY = 'sb_publishable_Mu7t2Gf2AT6LOn0UEf-6yQ_JpK2Pz90'; // Replace with your actual Supabase key

// Update the global CLOUD object used by master.html so the app can connect
if (typeof CLOUD !== 'undefined') {
  CLOUD.url = SUPABASE_URL;
  CLOUD.key = SUPABASE_KEY;
}

// Initialize supabase client if library is loaded
if (typeof window !== 'undefined' && window.supabase && SUPABASE_URL.startsWith('https')) {
  window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// SQL to create the table with RLS (Row Level Security)
// Run this in your Supabase SQL Editor
const SQL_CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS store_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

// Enable Row Level Security (RLS)
ALTER TABLE store_data ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their own row (based on session user)
CREATE POLICY user_data_policy ON store_data
FOR SELECT USING (auth.uid() = user_id);

-- Policy: Users can insert their own row
CREATE POLICY user_data_insert_policy ON store_data
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own row
CREATE POLICY user_data_update_policy ON store_data
FOR UPDATE USING (auth.uid() = user_id);

-- Policy: Users can delete their own row
CREATE POLICY user_data_delete_policy ON store_data
FOR DELETE USING (auth.uid() = user_id);
`;
