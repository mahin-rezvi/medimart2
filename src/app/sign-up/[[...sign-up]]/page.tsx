import type { Metadata } from "next";
import ClerkAuthCard from "@/components/clerk-auth-card";
import { isClerkConfigured } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create account - Anikka Shop",
};

export default function SignUpPage() {
  if (!isClerkConfigured()) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-xl font-semibold">Clerk is not configured yet</h1>
        <p className="mt-2 text-sm">
          Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to `.env.local`, then restart the dev server.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <ClerkAuthCard mode="sign-up" />
    </div>
  );
}
