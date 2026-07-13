import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ClerkAuthCard from "@/components/clerk-auth-card";
import { getCurrentUser, isAdminUser, isClerkConfigured, signToken } from "@/lib/auth";
import { authenticateUser } from "@/lib/store";

export const metadata: Metadata = {
  title: "Admin Login - Anikka Shop",
};

async function legacySignIn(formData: FormData) {
  "use server";

  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const user = await authenticateUser(email, password);

  if (!user || (user.role !== "admin" && user.role !== "super_admin")) {
    redirect(`/admin/login?error=invalid`);
  }

  const cookieStore = await cookies();
  cookieStore.set("auth_token", signToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect("/admin");
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const [{ error }, user] = await Promise.all([searchParams ?? Promise.resolve({}), getCurrentUser()]);

  if (isAdminUser(user)) {
    redirect("/admin");
  }

  if (isClerkConfigured()) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center px-4">
        <div className="grid w-full gap-8 lg:grid-cols-[0.85fr_1fr]">
          <div className="self-center">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-700">Admin access</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-950">Sign in with Clerk</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Admin access is granted to Clerk users with `publicMetadata.role` set to `admin` or `super_admin`, or to emails listed in `ADMIN_EMAILS`.
            </p>
            {error === "unauthorized" ? (
              <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                You are signed in, but this account is not authorized for admin access.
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

  return (
    <div className="mx-auto flex min-h-[70vh] items-center justify-center px-4">
      <div className="card w-full max-w-md rounded-3xl p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-700">Setup fallback</p>
        <h1 className="mt-3 text-2xl font-semibold text-slate-950">Admin Login</h1>
        <p className="mt-2 text-sm text-slate-500">
          Clerk is not configured yet. Add Clerk keys later; this fallback uses the existing local admin credentials.
        </p>

        <form action={legacySignIn} className="mt-8 space-y-4">
          {error === "invalid" ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              Invalid email or password.
            </p>
          ) : null}
          <input name="email" type="email" required placeholder="Email address" className="form-input" />
          <input name="password" type="password" required placeholder="Password" className="form-input" />
          <button className="btn-primary w-full px-4 py-3">Sign in</button>
        </form>
      </div>
    </div>
  );
}
