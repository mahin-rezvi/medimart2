"use client";

import { SignIn, SignUp } from "@clerk/nextjs";

export default function ClerkAuthCard({ mode }: { mode: "sign-in" | "sign-up" }) {
  const Component = mode === "sign-in" ? SignIn : SignUp;

  return (
    <Component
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
    />
  );
}
