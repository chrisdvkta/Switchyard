import { createClient } from "@supabase/supabase-js";

const supabaseURL = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_BUCKET;

if (!supabaseURL || !supabaseKey || !bucket) {
  throw new Error("Supabase configuration is incomplete");
}

export const supabase = createClient(supabaseURL, supabaseKey);
export const supabaseBucket = bucket;
