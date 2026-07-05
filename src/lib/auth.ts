import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { query } from "./db";

const JWT_SECRET = process.env.JWT_SECRET || "default_secret";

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

export function signToken(user: AuthUser) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) return null;

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    const result = await query(
      "SELECT id, name, email, role, email_verified FROM users WHERE id = $1 AND role IN ('admin', 'super_admin')",
      [decoded.sub]
    );

    if (result.rowCount === 0) return null;

    return result.rows[0] as AuthUser;
  } catch (error) {
    return null;
  }
}

export function isAdminUser(user: AuthUser | null) {
  return user?.role === "admin" || user?.role === "super_admin";
}

export function isSuperAdmin(user: AuthUser | null) {
  return user?.role === "super_admin";
}
