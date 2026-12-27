import "server-only";
import { auth } from "@clerk/nextjs/server";

export const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

/** Without Clerk keys, `npm run dev` uses one local user. Production always needs Clerk. */
function previewUser() {
  if (process.env.NODE_ENV === "development") return "local-preview";
  throw new Error("Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY.");
}

/** For API routes: null means signed out. */
export async function getUserId(): Promise<string | null> {
  return clerkEnabled ? (await auth()).userId : previewUser();
}

/** For pages: sends signed-out visitors to the sign-in page. */
export async function requireUserId(): Promise<string> {
  if (!clerkEnabled) return previewUser();
  const { userId, redirectToSignIn } = await auth();
  return userId ?? redirectToSignIn();
}
