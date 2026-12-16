"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";

export async function markRead(id: number, read: boolean) {
  await requireUser("messages");
  await q("UPDATE messages SET `read` = $2 WHERE id = $1", [id, read]);
  revalidatePath("/", "layout"); // le compteur du menu bouge aussi
}

export async function deleteMessage(id: number) {
  await requireUser("messages");
  await q("DELETE FROM messages WHERE id = $1", [id]);
  revalidatePath("/", "layout");
}
