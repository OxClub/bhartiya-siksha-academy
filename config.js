// Supabase > Project Settings > API. Sirf public "anon" key; service_role key kabhi nahi.
const SUPABASE_URL='', SUPABASE_ANON_KEY='';
const db=SUPABASE_URL&&window.supabase?supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY):null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
