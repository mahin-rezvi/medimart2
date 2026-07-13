import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import LayoutShell from "@/components/layout-shell";
import ClerkProviderWrapper from "@/components/clerk-provider-wrapper";
import { getSiteSettings } from "@/lib/store";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Anikka Shop",
  description: "Modern e-commerce storefront with Neon Postgres, auth, cart, checkout, and admin tools.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settingsPromise = getSiteSettings();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-slate-50 text-slate-950">
        <ClerkProviderWrapper publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
          <LayoutShell settingsPromise={settingsPromise}>{children}</LayoutShell>
        </ClerkProviderWrapper>
      </body>
    </html>
  );
}
