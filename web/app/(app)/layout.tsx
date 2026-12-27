import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkEnabled } from "@/lib/auth";

/** Pages that need login. The start page is outside, so it does not load Clerk. */
export default function AppLayout({ children }: { children: ReactNode }) {
  if (!clerkEnabled) return children;

  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/chat"
      signUpFallbackRedirectUrl="/chat"
    >
      {children}
    </ClerkProvider>
  );
}
