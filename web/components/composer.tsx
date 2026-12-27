import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { AGENTS, agentsFor, MAX_QUESTION_CHARS, MODES, type Mode } from "@/lib/agents";
import { Face } from "./face";

type Props = {
  draft: string;
  busy: boolean;
  mode: Mode;
  remaining: number;
  onDraftChange: (draft: string) => void;
  onModeChange: (mode: Mode) => void;
  /** Resolves to false if the question was not accepted. */
  onSend: (question: string) => Promise<boolean>;
  onStop: () => void;
};

export function Composer({ draft, busy, mode, remaining, onDraftChange, onModeChange, onSend, onStop }: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const latest = useRef(draft);
  const canSend = !busy && remaining > 0 && draft.trim() !== "";

  useEffect(() => {
    latest.current = draft;
    if (draft) input.current?.focus(); // a suggestion was picked, or typing goes on
  }, [draft]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!canSend) return;
    onDraftChange("");
    // Give the question back, unless a new one was started meanwhile
    if (!(await onSend(draft.trim())) && !latest.current) onDraftChange(draft);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void submit();
  }

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        ref={input}
        aria-label="Your question"
        placeholder={mode === "both" ? "Ask both agents" : `Ask ${AGENTS[mode].name}`}
        value={draft}
        maxLength={MAX_QUESTION_CHARS}
        rows={1}
        autoFocus
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <div className="controls">
        <fieldset className="modes" disabled={busy}>
          <legend className="sr-only">Who should answer</legend>
          {MODES.map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="mode"
                value={option}
                checked={mode === option}
                onChange={() => onModeChange(option)}
              />
              <span className="pair">
                {agentsFor(option).map((agent) => (
                  <Face key={agent} agent={agent} />
                ))}
              </span>
              {option === "both" ? "Both" : AGENTS[option].name}
            </label>
          ))}
        </fieldset>
        <span className="remaining">{remaining} left today</span>
        {busy ? (
          <button type="button" className="send" onClick={onStop}>
            Stop
          </button>
        ) : (
          <button type="submit" className="send" disabled={!canSend}>
            Ask
          </button>
        )}
      </div>
    </form>
  );
}
