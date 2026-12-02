import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './database.types';
import { supabasePublishableKey, supabaseUrl } from './env';

/** Browser client. Reads the session from the cookies the server set. */
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl, supabasePublishableKey);
}
