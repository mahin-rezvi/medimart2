import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signToken } from "@/lib/auth";
import { authenticateUser } from "@/lib/store";

export const metadata: Metadata = {
  title: "Admin Login - Anikka Shop",
};

async function signIn(formData: FormData) {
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
  const { error } = (await searchParams) || {};

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="card w-full max-w-md rounded-3xl p-8">
        <h1 className="text-2xl font-semibold text-slate-950">Admin Login</h1>
        <p className="mt-2 text-sm text-slate-500">Sign in to access the admin console.</p>
        
        <form action={signIn} className="mt-8 space-y-4">
          {error === "invalid" && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              Invalid email or password.
            </p>
          )}
          <input
            name="email"
            type="email"
            required
            placeholder="Email address"
            className="form-input"
          />
          <input
            name="password"
            type="password"
            required
            placeholder="Password"
            className="form-input"
          />
          <button className="btn-primary w-full px-4 py-3">Sign in</button>
        </form>
      </div>
    </div>
  );
}
