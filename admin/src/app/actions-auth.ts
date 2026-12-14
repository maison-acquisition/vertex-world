"use server";
import { redirect } from "next/navigation";
import { checkPassword, createSession, destroySession } from "@/lib/auth";
import { one } from "@/lib/db";
import { homeOf, type Role } from "@/lib/modules";
import { BLOCKED_MSG, clearFailures, isBlocked, recordFailure } from "@/lib/throttle";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const pw = String(form.get("password") ?? "");
  const key = `admin:${email}`;
  if (await isBlocked(key)) return BLOCKED_MSG;
  const u = await one<{ id: number; role: Role; password_hash: string }>(
    "SELECT id, role, password_hash FROM users WHERE email = $1 AND active",
    [email],
  );
  if (!u || !checkPassword(pw, u.password_hash)) {
    await recordFailure(key);
    return "E-mail ou mot de passe incorrect.";
  }
  await clearFailures(key);
  await createSession(u.id);
  redirect(homeOf(u.role));
}

export async function logout() {
  await destroySession();
  redirect("/connexion");
}
