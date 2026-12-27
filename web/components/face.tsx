import type { AgentId } from "@/lib/agents";

export type Mood = "idle" | "thinking" | "happy";

/** An agent's face. It looks around while thinking, and smiles once when its answer is ready. */
export function Face({ agent, mood = "idle" }: { agent: AgentId; mood?: Mood }) {
  return (
    <span className={`face ${agent}`} data-mood={mood} aria-hidden>
      <span className="eyes">
        <i />
        <i />
      </span>
      {mood !== "idle" && (
        <span className="sparks">
          <b />
          <b />
          <b />
        </span>
      )}
    </span>
  );
}

export function FacePair({ mood = "idle" }: { mood?: Mood }) {
  return (
    <span className="pair" data-mood={mood}>
      <Face agent="openai" mood={mood} />
      <Face agent="nemotron" mood={mood} />
    </span>
  );
}
