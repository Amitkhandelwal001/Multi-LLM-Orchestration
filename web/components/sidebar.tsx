import Link from "next/link";
import { memo, type ReactNode } from "react";
import type { Conversation } from "@/lib/agents";
import { FacePair } from "./face";

type Props = {
  conversations: Conversation[];
  activeId?: string;
  open: boolean;
  account: ReactNode;
  onNew: () => void;
  onOpen: (id: string) => void;
  onDelete: (conversation: Conversation) => void;
};

export const Sidebar = memo(function Sidebar({ conversations, activeId, open, account, onNew, onOpen, onDelete }: Props) {
  return (
    <aside className="sidebar" id="sidebar" data-open={open || undefined}>
      <Link className="brand" href="/">
        <FacePair />
        Two agents
      </Link>
      <button type="button" className="new-chat" onClick={onNew}>
        New chat
      </button>
      <nav aria-label="Your chats">
        {conversations.length === 0 && <p className="empty">Your chats will appear here.</p>}
        <ul>
          {conversations.map((conversation) => (
            <li key={conversation.id} aria-current={conversation.id === activeId || undefined}>
              <button type="button" className="open" onClick={() => onOpen(conversation.id)}>
                {conversation.title}
              </button>
              <button
                type="button"
                className="delete"
                aria-label={`Delete chat: ${conversation.title}`}
                onClick={() => onDelete(conversation)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="account">{account}</div>
    </aside>
  );
});
