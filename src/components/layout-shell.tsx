import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AuthControls from "@/components/auth-controls";
import { getCurrentUser, isAdminUser, isClerkConfigured, isSuperAdmin } from "@/lib/auth";
import type { SiteSettings } from "@/lib/store";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/cart", label: "Cart" },
  { href: "/contact", label: "Contact" },
];

async function logout() {
  "use server";

  const cookieStore = await cookies();
  cookieStore.delete({ name: "auth_token", path: "/" });
  redirect("/");
}

export default async function LayoutShell({
  children,
  settingsPromise,
}: {
  children: React.ReactNode;
  settingsPromise: Promise<SiteSettings>;
}) {
  const [user, settings] = await Promise.all([getCurrentUser(), settingsPromise]);
  const canUseAdmin = isAdminUser(user);
  const clerkEnabled = isClerkConfigured();
  const themeStyle = {
    "--store-page": settings.theme.page,
    "--store-surface": settings.theme.surface,
    "--store-text": settings.theme.text,
    "--store-accent": settings.theme.accent,
    "--store-muted": settings.theme.muted,
  } as React.CSSProperties;

  return (
    <div className="min-h-screen text-slate-950" style={themeStyle}>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <Link href="/" className="text-xl font-semibold tracking-wide text-slate-950">
            {settings.store.name}
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="transition hover:text-emerald-700">
                {link.label}
              </Link>
            ))}
            {canUseAdmin ? (
              <Link href="/admin" className="font-semibold text-emerald-700 transition hover:text-emerald-800">
                Admin
              </Link>
            ) : null}
            {isSuperAdmin(user) ? (
              <Link href="/admin/users" className="font-semibold text-indigo-700 transition hover:text-indigo-800">
                Admins
              </Link>
            ) : null}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            {user && !clerkEnabled ? (
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700">
                  {user.name}
                </span>
                <form action={logout}>
                  <button
                    type="submit"
                    className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-700 transition hover:bg-slate-100"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <AuthControls enabled={clerkEnabled} />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-col px-6 py-10 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-sm text-slate-500 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>
            © {new Date().getFullYear()} {settings.store.name}. {settings.store.footerNote}
          </p>
          <div className="flex gap-4">
            <Link href="/contact" className="hover:text-slate-900">Contact</Link>
            {canUseAdmin ? <Link href="/admin" className="hover:text-slate-900">Admin</Link> : null}
          </div>
        </div>
      </footer>
    </div>
  );
}
