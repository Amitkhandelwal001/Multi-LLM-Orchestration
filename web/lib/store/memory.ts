import "server-only";
import { randomUUID } from "node:crypto";
import type { Conversation, Turn } from "../agents";
import { LIMITS } from "../limits";
import type { Store } from "./types";

type Chat = Conversation & { userId: string; turns: Turn[] };

/** Local preview only: everything is lost when the dev server restarts. */
export function createMemoryStore(): Store {
  const chats = new Map<string, Chat>();
  const used = new Map<string, number>();
  const owned = (userId: string, id: string) => {
    const chat = chats.get(id);
    return chat?.userId === userId ? chat : undefined;
  };
  const left = (userId: string) => LIMITS.questionsPerUserPerDay - (used.get(userId) ?? 0);

  return {
    async listConversations(userId) {
      return [...chats.values()]
        .filter((chat) => chat.userId === userId)
        .map(({ id, title }) => ({ id, title }))
        .reverse();
    },
    async createConversation(userId, title) {
      const chat = { id: randomUUID(), title, userId, turns: [] };
      chats.set(chat.id, chat);
      return { id: chat.id, title };
    },
    async deleteConversation(userId, id) {
      if (owned(userId, id)) chats.delete(id);
    },
    async getTurns(userId, id, limit) {
      return owned(userId, id)?.turns.slice(-limit) ?? [];
    },
    async saveTurn(userId, id, turn) {
      const chat = owned(userId, id);
      if (!chat) throw new Error("Chat not found");
      chat.turns.push({ ...turn, id: randomUUID() });
      chats.delete(id); // re-insert, so the latest chat is listed first
      chats.set(id, chat);
    },
    async questionsLeft(userId) {
      return left(userId);
    },
    async useQuestion(userId) {
      if (left(userId) <= 0) return null;
      used.set(userId, (used.get(userId) ?? 0) + 1);
      return left(userId);
    },
  };
}
