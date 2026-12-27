import { lazy, memo, Suspense, useDeferredValue, useEffect, useState } from "react";
import { AGENTS, agentsFor, type Answer, type Answers, type Source, type Turn } from "@/lib/agents";
import { Face, FacePair, type Mood } from "./face";

export type LiveTurn = Turn & {
  /** Answers still being written. Undefined for a turn loaded from history. */
  pending?: Source[];
};

// Loaded separately, so the first screen opens faster
export const loadMarkdown = () => import("./markdown");
const MarkdownText = memo(lazy(loadMarkdown));

function AnswerText({ text }: { text: string }) {
  // Formatting a long answer is slow: while it streams, let typing and scrolling go first
  const deferred = useDeferredValue(text);
  return (
    <div className="prose">
      <Suspense fallback={<p>{text}</p>}>
        <MarkdownText text={deferred} />
      </Suspense>
    </div>
  );
}

const formatTime = (ms: number) =>
  ms < 60_000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.floor(ms / 60_000)}m ${Math.floor((ms % 60_000) / 1000)}s`;

/** Counts up from the moment it appears. */
function LiveTime() {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => setMs(performance.now() - start), 100);
    return () => clearInterval(timer);
  }, []);
  return <span className="time live">{formatTime(ms)}</span>;
}

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Copy");
  async function copy() {
    const copied = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
    setLabel(copied ? "Copied" : "Could not copy");
    setTimeout(() => setLabel("Copy"), 1500);
  }
  return (
    <button type="button" className="copy" onClick={copy}>
      <span aria-live="polite">{label}</span>
    </button>
  );
}

type CardProps = { source: Source; answer?: Answer; pending: boolean; fresh: boolean; totalMs?: number };

function AnswerCard({ source, answer, pending, fresh, totalMs }: CardProps) {
  const isFinal = source === "final";
  const name = isFinal ? "Combined answer" : AGENTS[source].name;
  const thinking = pending && !answer?.text;
  const mood: Mood = thinking ? "thinking" : fresh && !pending && !answer?.error ? "happy" : "idle";

  return (
    <section className={`answer ${source}`} aria-label={name} aria-busy={pending} data-thinking={thinking || undefined}>
      <header>
        {isFinal ? <FacePair mood={mood} /> : <Face agent={source} mood={mood} />}
        <h3>{name}</h3>
        {/* One timer from thinking to the last word */}
        {pending ? (
          <LiveTime />
        ) : (
          answer?.ms !== undefined && (
            <span className="time">
              {formatTime(answer.ms)}
              {totalMs !== undefined && ` (${formatTime(totalMs)} in total)`}
            </span>
          )
        )}
      </header>
      {thinking && (
        <p className="thinking">
          <span role="status">{isFinal ? "Comparing both answers" : "Thinking"}</span>
          <span className="dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        </p>
      )}
      {answer?.text && <AnswerText text={answer.text} />}
      {answer?.error && <p className="error">{answer.error}</p>}
      {!pending && answer?.text && <CopyButton text={answer.text} />}
    </section>
  );
}

/** Both agents work at the same time, so the slower one decides the wait. */
function totalTime({ openai, nemotron, final }: Answers) {
  if (openai?.ms === undefined || nemotron?.ms === undefined || final?.ms === undefined) return undefined;
  return Math.max(openai.ms, nemotron.ms) + final.ms;
}

export const TurnView = memo(function TurnView({ turn }: { turn: LiveTurn }) {
  const { question, mode, answers, pending = [] } = turn;
  const agents = agentsFor(mode);
  const fresh = turn.pending !== undefined;

  return (
    <article className="turn" id={`turn-${turn.id}`}>
      <p className="question">{question}</p>
      <div className="answers" data-count={agents.length}>
        {agents.map((agent) => (
          <AnswerCard
            key={agent}
            source={agent}
            answer={answers[agent]}
            pending={pending.includes(agent)}
            fresh={fresh}
          />
        ))}
      </div>
      {(answers.final || pending.includes("final")) && (
        <AnswerCard
          source="final"
          answer={answers.final}
          pending={pending.includes("final")}
          fresh={fresh}
          totalMs={totalTime(answers)}
        />
      )}
    </article>
  );
});
