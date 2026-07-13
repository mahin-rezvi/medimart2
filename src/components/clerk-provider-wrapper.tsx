"use client";

import { ClerkProvider } from "@clerk/nextjs";

export default function ClerkProviderWrapper({
  children,
  publishableKey,
}: {
  children: React.ReactNode;
  publishableKey?: string;
}) {
  if (!publishableKey) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      appearance={{
        variables: {
          colorPrimary: "#059669",
          borderRadius: "0.75rem",
        },
        elements: {
          cardBox: "shadow-xl border border-slate-200",
          formButtonPrimary: "bg-emerald-600 hover:bg-emerald-700",
          footerActionLink: "text-emerald-700",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
