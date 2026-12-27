"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { agentsFor, type ChatEvent, type Conversation, type Mode, type Turn } from "@/lib/agents";
import { readNdjson } from "@/lib/ndjson";
import { Composer } from "./composer";
import { Sidebar } from "./sidebar";
import { loadMarkdown, TurnView, type LiveTurn } from "./turn";
import { Welcome } from "./welcome";

const OFFLINE = "Could not reach the server. Check your connection and try again.";

const readError = async (response: Response) =>
  ((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? "Something went wrong. Try again.";

/** Applies one stream event to a copy of the turn. */
function applyEvent(turn: LiveTurn, event: ChatEvent): LiveTurn {
  if (event.type !== "delta" && event.type !== "done") return turn;
  const { source } = event;
  const previous = turn.answers[source] ?? { text: "" };

  if (event.type === "delta") {
    return { ...turn, answers: { ...turn.answers, [source]: { text: previous.text + event.text } } };
  }

  const answers = { ...turn.answers, [source]: { ...previous, error: event.error, ms: event.ms } };
  const pending = (turn.pending ?? []).filter((item) => item !== source);
  // Once both agents have answered, the server combines them
  const combining =
    turn.mode === "both" && source !== "final" && !pending.length && answers.openai?.text && answers.nemotron?.text;
  return { ...turn, answers, pending: combining ? ["final"] : pending };
}

type Props = { initialConversations: Conversation[]; initialRemaining: number; account: ReactNode };

export function Chat({ initialConversations, initialRemaining, account }: Props) {
  const [conversations, setConversations] = useState(initialConversations);
  const [remaining, setRemaining] = useState(initialRemaining);
  const [activeId, setActiveId] = useState<string>();
  const [turns, setTurns] = useState<LiveTurn[]>([]);
  const [mode, setMode] = useState<Mode>("both");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const request = useRef<AbortController>(undefined);

  useEffect(() => void loadMarkdown(), []); // ready before the first answer

  const lastTurnId = turns.at(-1)?.id;
  useEffect(() => {
    if (lastTurnId) document.getElementById(`turn-${lastTurnId}`)?.scrollIntoView({ block: "start" });
  }, [lastTurnId]);

  /** Cancels whatever is running, so late results cannot land in another chat. */
  const beginRequest = useCallback(() => {
    request.current?.abort();
    request.current = new AbortController();
    setNotice(undefined);
    setMenuOpen(false);
    return request.current.signal;
  }, []);

  const newChat = useCallback(() => {
    beginRequest();
    setBusy(false);
    setActiveId(undefined);
    setTurns([]);
  }, [beginRequest]);

  const openChat = useCallback(
    async (id: string) => {
      const signal = beginRequest();
      setBusy(true);
      setActiveId(id);
      setTurns([]);
      try {
        const response = await fetch(`/api/conversations/${id}`, { signal });
        if (!response.ok) throw new Error(await readError(response));
        const loaded = (await response.json()) as Turn[];
        if (!signal.aborted) setTurns(loaded);
      } catch (error) {
        if (signal.aborted) return;
        setActiveId(undefined);
        setNotice(error instanceof TypeError ? OFFLINE : (error as Error).message);
      } finally {
        if (!signal.aborted) setBusy(false);
      }
    },
    [beginRequest],
  );

  const deleteChat = useCallback(
    async (conversation: Conversation) => {
      if (!window.confirm(`Delete "${conversation.title}"? This cannot be undone.`)) return;
      const response = await fetch(`/api/conversations/${conversation.id}`, { method: "DELETE" }).catch(() => null);
      if (!response?.ok) return setNotice(response ? await readError(response) : OFFLINE);
      setConversations((list) => list.filter(({ id }) => id !== conversation.id));
      if (conversation.id === activeId) newChat();
    },
    [activeId, newChat],
  );

  async function send(question: string): Promise<boolean> {
    const signal = beginRequest();
    const id = crypto.randomUUID();
    const update = (change: (turn: LiveTurn) => LiveTurn) =>
      setTurns((list) => list.map((turn) => (turn.id === id ? change(turn) : turn)));

    setBusy(true);
    setTurns((list) => [...list, { id, question, mode, answers: {}, pending: agentsFor(mode) }]);

    // Events arrive faster than the screen refreshes, so apply them once per frame
    let queue: ChatEvent[] = [];
    let frame = 0;
    const flush = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      const events = queue;
      queue = [];
      if (events.length) update((turn) => events.reduce(applyEvent, turn));
    };

    let accepted = false;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, mode, conversationId: activeId }),
        signal,
      });
      if (!response.ok || !response.body) throw new Error(await readError(response));

      accepted = true;
      for await (const event of readNdjson<ChatEvent>(response.body)) {
        if (event.type === "start") {
          const { conversation } = event;
          setRemaining(event.remaining);
          setActiveId(conversation.id);
          setConversations((list) => {
            const current = list.find((item) => item.id === conversation.id) ?? conversation;
            return [current, ...list.filter((item) => item !== current)];
          });
        } else if (event.type === "unsaved") {
          setNotice("This answer could not be saved to your history.");
        } else {
          queue.push(event);
          frame ||= requestAnimationFrame(flush);
        }
      }
    } catch (error) {
      if (!signal.aborted) {
        setNotice(accepted || error instanceof TypeError ? OFFLINE : (error as Error).message);
        if (!accepted) setTurns((list) => list.filter((turn) => turn.id !== id));
      }
    } finally {
      flush();
      update(({ pending, ...turn }) => {
        // Anything still pending was stopped or lost its connection
        const answers = { ...turn.answers };
        for (const source of pending ?? []) answers[source] = { text: "", ...answers[source], error: "Stopped." };
        return { ...turn, answers, pending: [] };
      });
      // A newer request owns `busy` once it has replaced this one
      if (request.current?.signal === signal) setBusy(false);
    }
    return accepted || signal.aborted;
  }

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        open={menuOpen}
        account={account}
        onNew={newChat}
        onOpen={openChat}
        onDelete={deleteChat}
      />
      {menuOpen && <button className="scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}

      <main>
        <button
          type="button"
          className="menu"
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpen(true)}
        >
          Chats
        </button>

        <div className="scroll">
          {turns.length > 0 ? (
            <div className="turns">
              {turns.map((turn) => (
                <TurnView key={turn.id} turn={turn} />
              ))}
            </div>
          ) : (
            !activeId && <Welcome onPick={setDraft} />
          )}
        </div>

        <div className="dock">
          {notice && (
            <p className="notice" role="alert">
              {notice}
            </p>
          )}
          <Composer
            draft={draft}
            busy={busy}
            mode={mode}
            remaining={remaining}
            onDraftChange={setDraft}
            onModeChange={setMode}
            onSend={send}
            onStop={() => request.current?.abort()}
          />
        </div>
      </main>
    </div>
  );
}
