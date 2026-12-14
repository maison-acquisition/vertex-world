"use server";
// Utilisateurs de l'admin et compte de la personne connectée.
// Les refus sont RENVOYÉS ({ error }) : en production, Next masque le texte d'une erreur lancée.
import { revalidatePath } from "next/cache";
import { checkPassword, hashPassword, requireUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import type { Role } from "@/lib/modules";

const ROLES: Role[] = ["gerant", "redacteur", "livreur"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type R = { error?: string; ok?: string };

function checkNew(pw: string): string | null {
  if (pw.length < 10) return "Le mot de passe doit faire au moins 10 caractères.";
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return "Le mot de passe doit contenir des lettres et des chiffres.";
  return null;
}

export async function addUser(input: { name: string; email: string; role: string; password: string }): Promise<R> {
  await requireUser("utilisateurs");
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase();
  if (!name) return { error: "Indiquez le nom." };
  if (!EMAIL.test(email)) return { error: "E-mail invalide." };
  if (!ROLES.includes(input.role as Role)) return { error: "Rôle inconnu." };
  const bad = checkNew(input.password);
  if (bad) return { error: bad };
  if (await one("SELECT 1 FROM users WHERE lower(email) = $1", [email])) return { error: "Un utilisateur a déjà cet e-mail." };
  await q("INSERT INTO users (email, name, role, password_hash) VALUES ($1, $2, $3, $4)", [email, name, input.role, hashPassword(input.password)]);
  revalidatePath("/parametres/utilisateurs");
  return { ok: `${name} peut maintenant se connecter avec ${email}.` };
}

export async function updateUser(id: number, patch: { role?: string; active?: boolean; password?: string }): Promise<R> {
  const me = await requireUser("utilisateurs");
  if (id === me.id && (patch.active === false || (patch.role && patch.role !== "gerant")))
    return { error: "Vous ne pouvez pas retirer votre propre accès de gérant." };
  if (patch.role !== undefined) {
    if (!ROLES.includes(patch.role as Role)) return { error: "Rôle inconnu." };
    await q("UPDATE users SET role = $2 WHERE id = $1", [id, patch.role]);
  }
  if (patch.active !== undefined) {
    // Il doit toujours rester au moins un gérant actif.
    if (!patch.active) {
      const left = await one<{ n: number }>("SELECT count(*)::int n FROM users WHERE role = 'gerant' AND active AND id <> $1", [id]);
      const target = await one<{ role: string }>("SELECT role FROM users WHERE id = $1", [id]);
      if (target?.role === "gerant" && !left?.n) return { error: "Il doit rester au moins un gérant actif." };
    }
    await q("UPDATE users SET active = $2 WHERE id = $1", [id, patch.active]);
    if (!patch.active) await q("DELETE FROM sessions WHERE user_id = $1", [id]);
  }
  if (patch.password !== undefined) {
    const bad = checkNew(patch.password);
    if (bad) return { error: bad };
    await q("UPDATE users SET password_hash = $2 WHERE id = $1", [id, hashPassword(patch.password)]);
    await q("DELETE FROM sessions WHERE user_id = $1", [id]);
  }
  revalidatePath("/parametres/utilisateurs");
  return { ok: "Enregistré." };
}

export async function deleteUser(id: number): Promise<R> {
  const me = await requireUser("utilisateurs");
  if (id === me.id) return { error: "Vous ne pouvez pas supprimer votre propre compte." };
  const target = await one<{ role: string; active: boolean }>("SELECT role, active FROM users WHERE id = $1", [id]);
  if (target?.role === "gerant" && target.active) {
    const left = await one<{ n: number }>("SELECT count(*)::int n FROM users WHERE role = 'gerant' AND active AND id <> $1", [id]);
    if (!left?.n) return { error: "Il doit rester au moins un gérant actif." };
  }
  await q("DELETE FROM users WHERE id = $1", [id]);
  revalidatePath("/parametres/utilisateurs");
  return { ok: "Utilisateur supprimé." };
}

export async function saveMyAccount(input: { name: string; email: string; current: string; password: string }): Promise<R> {
  const me = await requireUser("compte");
  const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [me.id]);
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase();
  if (!name) return { error: "Indiquez votre nom." };
  if (!EMAIL.test(email)) return { error: "E-mail invalide." };
  const sensitive = email !== me.email.toLowerCase() || input.password !== "";
  // Changer d'e-mail ou de mot de passe demande le mot de passe actuel.
  if (sensitive && (!row || !checkPassword(input.current, row.password_hash))) return { error: "Mot de passe actuel incorrect." };
  if (email !== me.email.toLowerCase() && (await one("SELECT 1 FROM users WHERE lower(email) = $1 AND id <> $2", [email, me.id])))
    return { error: "Un autre utilisateur a déjà cet e-mail." };
  if (input.password) {
    const bad = checkNew(input.password);
    if (bad) return { error: bad };
  }
  await q("UPDATE users SET name = $2, email = $3 WHERE id = $1", [me.id, name, email]);
  if (input.password) await q("UPDATE users SET password_hash = $2 WHERE id = $1", [me.id, hashPassword(input.password)]);
  revalidatePath("/", "layout");
  return { ok: input.password ? "Enregistré. Votre nouveau mot de passe est actif." : "Enregistré." };
}
