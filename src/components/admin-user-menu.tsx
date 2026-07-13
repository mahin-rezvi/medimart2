"use client";

import { UserButton } from "@clerk/nextjs";

export default function AdminUserMenu({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return <UserButton />;
}
