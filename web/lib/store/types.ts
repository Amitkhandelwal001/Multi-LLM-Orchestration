import type { Conversation, Turn } from "../agents";

/** Every method takes the signed-in user's id, so no one can reach another user's chats. */
export interface Store {
  listConversations(userId: string): Promise<Conversation[]>;
  createConversation(userId: string, conversation: Conversation): Promise<void>;
  deleteConversation(userId: string, id: string): Promise<void>;
  /** Latest turns, oldest first. Empty if the chat is missing or belongs to someone else. */
  getTurns(userId: string, conversationId: string, limit: number): Promise<Turn[]>;
  saveTurn(userId: string, conversationId: string, turn: Omit<Turn, "id">): Promise<void>;
  /** Questions left today, without using one. */
  questionsLeft(userId: string): Promise<number>;
  /** Uses one question. Returns how many are left, or null if a daily limit is reached. */
  useQuestion(userId: string): Promise<number | null>;
}
