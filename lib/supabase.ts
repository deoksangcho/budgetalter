import { createClient, SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} environment variable is not configured.`);
  }
  return value;
}

function normalizeSupabaseUrl(rawUrl: string): string {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(
      "SUPABASE_URL must be a valid Supabase project URL, for example https://xxxx.supabase.co."
    );
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("SUPABASE_URL must start with http:// or https://.");
  }

  if (url.pathname === "/rest/v1" || url.pathname === "/rest/v1/") {
    url.pathname = "/";
  }

  if (url.pathname !== "/" && url.pathname !== "") {
    throw new Error(
      `SUPABASE_URL must be the project URL without a path. Remove "${url.pathname}" from SUPABASE_URL.`
    );
  }

  url.pathname = "/";
  url.search = "";
  url.hash = "";

  return url.toString().replace(/\/$/, "");
}

// Server-only Supabase client. Do not import this from client components.
export function supabase(): SupabaseClient {
  if (!client) {
    const url = normalizeSupabaseUrl(requiredEnv("SUPABASE_URL"));
    const key = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}
