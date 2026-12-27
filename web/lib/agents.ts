// Shared by the server and the browser: keep secrets out of this file.

export const AGENTS = {
  openai: { name: "OpenAI", model: "gpt-4.1-mini" },
  nemotron: { name: "Nemotron", model: "nvidia/nemotron-3.5-super-vl:free" },
} as const;

export type AgentId = keyof typeof AGENTS;
export type Mode = "both" | AgentId;
export type Source = AgentId | "final";

export const AGENT_IDS = Object.keys(AGENTS) as AgentId[];
export const MODES: Mode[] = ["both", ...AGENT_IDS];
export const MAX_QUESTION_CHARS = 2000;

/** `ms` is how long the answer took, from question to last word. */
export type Answer = { text: string; error?: string; ms?: number };
export type Answers = Partial<Record<Source, Answer>>;
export type Turn = { id: string; question: string; mode: Mode; answers: Answers };
export type Conversation = { id: string; title: string };

/** One line of the newline-delimited JSON stream sent by POST /api/chat. */
export type ChatEvent =
  | { type: "start"; conversation: Conversation; remaining: number }
  | { type: "delta"; source: Source; text: string }
  | { type: "done"; source: Source; error?: string; ms?: number }
  | { type: "unsaved" };

export const agentsFor = (mode: Mode): AgentId[] => (mode === "both" ? AGENT_IDS : [mode]);
