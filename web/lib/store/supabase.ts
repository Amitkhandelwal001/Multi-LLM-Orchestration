import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Conversation, Turn } from "../agents";
import { LIMITS } from "../limits";
import type { Store } from "./types";

/** Uses the secret key, which bypasses row level security: always filter by user_id. */
export function createSupabaseStore(url: string, secretKey: string): Store {
  const db = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

  return {
    async listConversations(userId) {
      const { data } = await db
        .from("conversations")
        .select("id, title")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(50)
        .throwOnError();
      return data as Conversation[];
    },

    async createConversation(userId, title) {
      const { data } = await db
        .from("conversations")
        .insert({ user_id: userId, title })
        .select("id, title")
        .single()
        .throwOnError();
      return data as Conversation;
    },

    async deleteConversation(userId, id) {
      await db.from("conversations").delete().eq("id", id).eq("user_id", userId).throwOnError();
    },

    async getTurns(userId, conversationId, limit) {
      const { data } = await db
        .from("turns")
        .select("id, question, mode, answers")
        .eq("conversation_id", conversationId)
        .eq("user_id", userId)
        .order("id", { ascending: false })
        .limit(limit)
        .throwOnError();
      return (data as (Omit<Turn, "id"> & { id: number })[])
        .map((turn) => ({ ...turn, id: String(turn.id) }))
        .reverse();
    },

    async saveTurn(userId, conversationId, turn) {
      await db.from("turns").insert({ ...turn, user_id: userId, conversation_id: conversationId }).throwOnError();
    },

    async questionsLeft(userId) {
      const { data } = await db
        .from("daily_usage")
        .select("count")
        .eq("user_id", userId)
        .eq("day", new Date().toISOString().slice(0, 10))
        .maybeSingle()
        .throwOnError();
      return Math.max(0, LIMITS.questionsPerUserPerDay - (data?.count ?? 0));
    },

    async useQuestion(userId) {
      const { data } = await db
        .rpc("use_question", {
          p_user_id: userId,
          p_user_limit: LIMITS.questionsPerUserPerDay,
          p_total_limit: LIMITS.questionsPerDay,
        })
        .throwOnError();
      return data as number | null;
    },
  };
}
