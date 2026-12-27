import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Figtree } from "next/font/google";
import { clerkEnabled } from "@/lib/auth";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  title: "Two agents",
  description: "Ask two AI agents the same question and get one combined answer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>
        {clerkEnabled ? (
          <ClerkProvider
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            signInFallbackRedirectUrl="/chat"
            signUpFallbackRedirectUrl="/chat"
          >
            {children}
          </ClerkProvider>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
