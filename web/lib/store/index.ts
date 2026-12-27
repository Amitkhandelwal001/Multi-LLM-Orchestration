import "server-only";
import { createMemoryStore } from "./memory";
import { createSupabaseStore } from "./supabase";
import type { Store } from "./types";

// Kept on globalThis so the dev server's hot reload does not reset it
const cache = globalThis as typeof globalThis & { chatStore?: Store };

function createStore(): Store {
  const { SUPABASE_SECRET_KEY, NODE_ENV } = process.env;
  // Supabase's own Next.js snippet uses the second name
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (url && SUPABASE_SECRET_KEY) return createSupabaseStore(url, SUPABASE_SECRET_KEY);
  if (NODE_ENV === "development") return createMemoryStore();
  throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
}

export const getStore = () => (cache.chatStore ??= createStore());
