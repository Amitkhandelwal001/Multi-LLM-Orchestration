import { getUserId } from "@/lib/auth";
import { fail, isUuid } from "@/lib/http";
import { getStore } from "@/lib/store";

type Context = RouteContext<"/api/conversations/[id]">;

export async function GET(_request: Request, { params }: Context) {
  const [userId, { id }] = await Promise.all([getUserId(), params]);
  if (!userId) return fail(401, "Please sign in.");

  const turns = isUuid(id) ? await getStore().getTurns(userId, id, 100) : [];
  return turns.length ? Response.json(turns) : fail(404, "This chat no longer exists.");
}

export async function DELETE(_request: Request, { params }: Context) {
  const [userId, { id }] = await Promise.all([getUserId(), params]);
  if (!userId) return fail(401, "Please sign in.");
  if (!isUuid(id)) return fail(404, "This chat no longer exists.");

  await getStore().deleteConversation(userId, id);
  return new Response(null, { status: 204 });
}
