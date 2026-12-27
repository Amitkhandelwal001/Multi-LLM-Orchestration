import { UserButton } from "@clerk/nextjs";
import { Chat } from "@/components/chat";
import { clerkEnabled, requireUserId } from "@/lib/auth";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Page() {
  const userId = await requireUserId();
  const store = getStore();
  const [conversations, remaining] = await Promise.all([store.listConversations(userId), store.questionsLeft(userId)]);

  return (
    <Chat
      initialConversations={conversations}
      initialRemaining={remaining}
      account={clerkEnabled ? <UserButton showName /> : <span className="preview-note">Local preview, no login</span>}
    />
  );
}
