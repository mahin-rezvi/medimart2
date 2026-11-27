import bcrypt from "bcryptjs";
import { currentUser } from "@clerk/nextjs/server";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin" | "super_admin";
  email_verified: boolean;
};

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function isClerkConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
}

function getConfiguredAdminEmails() {
  return [process.env.ADMIN_EMAILS, process.env.ADMIN_EMAIL]
    .filter(Boolean)
    .flatMap((value) => String(value).split(","))
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function normalizeRole(role: unknown): AuthUser["role"] {
  if (role === "super_admin") return "super_admin";
  if (role === "admin") return "admin";
  return "customer";
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!isClerkConfigured()) {
    return null;
  }

  const user = await currentUser();

  if (!user) {
    return null;
  }

  const email =
    user.primaryEmailAddress?.emailAddress ??
    user.emailAddresses.find((address) => address.emailAddress)?.emailAddress ??
    "";
  const normalizedEmail = email.toLowerCase();
  const configuredAdminEmails = getConfiguredAdminEmails();
  const metadataRole = normalizeRole(
    user.publicMetadata.role ?? user.privateMetadata.role ?? user.publicMetadata.adminRole
  );
  const role =
    metadataRole !== "customer"
      ? metadataRole
      : configuredAdminEmails.includes(normalizedEmail)
        ? "super_admin"
        : "customer";

  return {
    id: user.id,
    name: user.fullName ?? user.username ?? email,
    email,
    role,
    email_verified: user.primaryEmailAddress?.verification?.status === "verified",
  };
}

export function isAdminUser(user: AuthUser | null) {
  return user?.role === "admin" || user?.role === "super_admin";
}

export function isSuperAdmin(user: AuthUser | null) {
  return user?.role === "super_admin";
}
