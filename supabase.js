import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

export const SUPABASE_URL = 'https://mibyeyujimmgucfgashg.supabase.co';
export const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1pYnlleXVqaW1tZ3VjZmdhc2hnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NTU2NzU2MiwiZXhwIjoyMDYxMTQzNTYyfQ.g0cUyzQcmuZ9lLjRnag5wawi0qp_Y9KoZMHSC2864YY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);