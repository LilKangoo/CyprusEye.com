// Browser CDN import; the application and test stub both expose createClient.
declare module 'https://esm.sh/@supabase/supabase-js@2' {
  export { createClient } from '@supabase/supabase-js';
}
