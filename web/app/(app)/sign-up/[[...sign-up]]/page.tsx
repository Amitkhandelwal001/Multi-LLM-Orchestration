import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { clerkEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function Page() {
  if (!clerkEnabled) redirect("/chat");
  return (
    <main className="auth-page">
      <SignUp />
    </main>
  );
}
