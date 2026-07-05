import { redirect } from "next/navigation";
import { getCurrentUser, isAdminUser, isSuperAdmin } from "./auth";

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || !isAdminUser(user)) {
    redirect("/admin/login");
  }

  return user;
}

export async function requireSuperAdmin() {
  const user = await getCurrentUser();

  if (!user || !isSuperAdmin(user)) {
    redirect("/admin");
  }

  return user;
}
