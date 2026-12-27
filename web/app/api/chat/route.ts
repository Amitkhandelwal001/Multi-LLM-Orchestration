import { randomUUID } from "node:crypto";
import {
  agentsFor,
  MAX_QUESTION_CHARS,
  MODES,
  type AgentId,
  type Answer,
  type Answers,
  type ChatEvent,
  type Mode,
  type Source,
} from "@/lib/agents";
import { askAgent, combine } from "@/lib/ask";
import { getUserId } from "@/lib/auth";
import { fail, isUuid } from "@/lib/http";
import { LIMITS } from "@/lib/limits";
import { getStore } from "@/lib/store";

export const maxDuration = 180;

type Input = { question: string; mode: Mode; conversationId?: string };

function parseInput(body: unknown): Input | null {
  if (typeof body !== "object" || body === null) return null;
  const { question, mode, conversationId } = body as Record<string, unknown>;
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION_CHARS) return null;
  if (!MODES.includes(mode as Mode)) return null;
  if (conversationId !== undefined && !isUuid(conversationId)) return null;
  return { question: question.trim(), mode: mode as Mode, conversationId };
}

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return fail(401, "Please sign in.");

  const input = parseInput(await request.json().catch(() => null));
  if (!input) return fail(400, `Write a question of up to ${MAX_QUESTION_CHARS} characters.`);

  const { question, mode } = input;
  const store = getStore();
  const history = input.conversationId ? await store.getTurns(userId, input.conversationId, LIMITS.memoryTurns) : [];
  if (input.conversationId && !history.length) return fail(404, "This chat no longer exists.");

  const remaining = await store.useQuestion(userId);
  if (remaining === null) return fail(429, "Daily question limit reached. Try again tomorrow.");

  const conversation = { id: input.conversationId ?? randomUUID(), title: question.slice(0, 60) };
  // Created while the agents work, so they start sooner. A failure is handled when the turn is saved.
  const created = input.conversationId ? undefined : store.createConversation(userId, conversation);
  created?.catch(() => {});

  const closed = new AbortController();
  const signal = AbortSignal.any([request.signal, closed.signal]);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatEvent) => {
        if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      const answers: Answers = {};
      const run = async (source: Source, ask: (onText: (text: string) => void) => Promise<Answer>) => {
        const answer = await ask((text) => send({ type: "delta", source, text }));
        answers[source] = answer;
        send({ type: "done", source, error: answer.error, ms: answer.ms });
        return answer;
      };

      send({ type: "start", conversation, remaining });

      const results = await Promise.all(
        agentsFor(mode).map(async (agent) => {
          const { text } = await run(agent, (onText) => askAgent(agent, question, history, { signal, onText }));
          return { agent, text };
        }),
      );

      // Combining only makes sense when both agents answered
      const usable = results.filter((result): result is { agent: AgentId; text: string } => Boolean(result.text));
      if (usable.length > 1 && !signal.aborted) {
        await run("final", (onText) => combine(question, usable, { signal, onText }));
      }

      try {
        await created;
        await store.saveTurn(userId, conversation.id, { question, mode, answers });
      } catch (error) {
        console.error("Could not save the turn", error);
        send({ type: "unsaved" });
      }
      if (!signal.aborted) controller.close();
    },
    cancel: () => closed.abort(),
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
