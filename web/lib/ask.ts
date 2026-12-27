import "server-only";
import OpenAI, { APIError } from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { AGENTS, type AgentId, type Answer, type Source, type Turn } from "./agents";
import { LIMITS } from "./limits";

let openai: OpenAI | undefined;
let openrouter: OpenAI | undefined;

const getOpenAI = () => (openai ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 1 }));

const getOpenRouter = () =>
  (openrouter ??= new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
    maxRetries: 1,
  }));

const PROVIDERS = {
  openai: { client: getOpenAI, model: AGENTS.openai.model, max_completion_tokens: LIMITS.answerTokens },
  nemotron: { client: getOpenRouter, model: AGENTS.nemotron.model, max_completion_tokens: undefined },
  final: { client: getOpenAI, model: "gpt-4.1", max_completion_tokens: LIMITS.finalAnswerTokens },
} satisfies Record<Source, unknown>;

const KEEP_SHORT = `Keep the answer under ${LIMITS.answerWords} words.`;

type StreamOptions = { signal: AbortSignal; onText: (text: string) => void };

/** Streams one model's answer. Never throws: failures are returned as `error`. */
async function streamText(
  source: Source,
  messages: ChatCompletionMessageParam[],
  { signal, onText }: StreamOptions,
): Promise<Answer> {
  const { client, ...params } = PROVIDERS[source];
  const silence = new AbortController();
  let timer = setTimeout(() => silence.abort(), LIMITS.silenceMs);
  let text = "";

  try {
    const stream = await client().chat.completions.create(
      { ...params, messages, stream: true },
      { signal: AbortSignal.any([signal, silence.signal]) },
    );

    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      const delta = choice?.delta?.content;
      if (delta) {
        clearTimeout(timer);
        timer = setTimeout(() => silence.abort(), LIMITS.silenceMs);
        text += delta;
        onText(delta);
      }
      if (choice?.finish_reason === "length") return { text, error: "Answer cut off at the length limit." };
    }

    // The SDK ends an aborted stream quietly instead of throwing
    signal.throwIfAborted();
    silence.signal.throwIfAborted();
    return text ? { text } : { text, error: "The agent sent an empty answer." };
  } catch (error) {
    if (signal.aborted) return { text, error: "Stopped." };
    if (silence.signal.aborted) return { text, error: "The agent took too long to respond." };
    // Provider messages can contain parts of the key, so log only the status
    const status = error instanceof APIError ? error.status : undefined;
    console.error(`[${source}] request failed`, status ?? (error as Error).name);
    return {
      text,
      error: status === 429 ? "The agent is busy. Try again shortly." : "The agent could not answer.",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function streamAnswer(...args: Parameters<typeof streamText>): Promise<Answer> {
  const start = performance.now();
  const answer = await streamText(...args);
  return { ...answer, ms: Math.round(performance.now() - start) };
}

/** Earlier turns, so agents can follow the conversation. */
function memory(history: Turn[]): ChatCompletionMessageParam[] {
  return history.flatMap(({ question, answers }) => {
    const answer = answers.final?.text || answers.openai?.text || answers.nemotron?.text;
    if (!answer) return [];
    return [
      { role: "user" as const, content: question },
      { role: "assistant" as const, content: answer.slice(0, LIMITS.memoryCharsPerAnswer) },
    ];
  });
}

export const askAgent = (agent: AgentId, question: string, history: Turn[], options: StreamOptions) =>
  streamAnswer(
    agent,
    [{ role: "system", content: KEEP_SHORT }, ...memory(history), { role: "user", content: question }],
    options,
  );

/** Combines the agents' answers into one. */
export function combine(question: string, answers: { agent: AgentId; text: string }[], options: StreamOptions) {
  const responses = answers
    .map(({ agent, text }) => `<answer from="${AGENTS[agent].name}">\n${text.slice(0, LIMITS.evaluatorInputChars)}\n</answer>`)
    .join("\n\n");

  return streamAnswer(
    "final",
    [
      {
        role: "system",
        content:
          "You merge answers from different AI models into one. Weigh the strengths and weaknesses of each, " +
          "fix mistakes, and write one organised answer that combines the best parts. Do not copy one answer, " +
          "do not mention the models or the comparison, and return only the final answer. The question may refer " +
          "to an earlier conversation that the models could see. " +
          KEEP_SHORT,
      },
      { role: "user", content: `<question>\n${question}\n</question>\n\n${responses}` },
    ],
    options,
  );
}
