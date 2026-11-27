import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ClerkAuthCard from "@/components/clerk-auth-card";
import { getCurrentUser, isAdminUser, isClerkConfigured } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Login - Anikka Shop",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const [resolvedSearchParams, user] = await Promise.all([searchParams ?? Promise.resolve({ error: undefined }), getCurrentUser()]);
  const error = resolvedSearchParams?.error;

  if (isAdminUser(user)) {
    redirect("/admin");
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center px-4">
      <div className="grid w-full gap-8 lg:grid-cols-[0.85fr_1fr]">
        <div className="self-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-700">Admin access</p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950">Sign in with Clerk</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Admin access is granted to Clerk users with public metadata role set to admin or super_admin, or to emails listed in ADMIN_EMAILS.
          </p>
          {error === "unauthorized" ? (
            <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              You are signed in, but this account is not authorized for admin access.
            </p>
          ) : null}
          {!isClerkConfigured() ? (
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              Clerk is not configured yet. Add the Clerk publishable and secret keys to your environment to enable admin sign-in.
            </p>
          ) : null}
          <Link href="/" className="mt-5 inline-flex text-sm font-semibold text-emerald-700">
            Return to storefront
          </Link>
        </div>
        <div className="flex justify-center">
          <ClerkAuthCard mode="sign-in" />
        </div>
      </div>
    </div>
  );
}
