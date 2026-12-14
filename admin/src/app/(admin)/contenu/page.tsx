import { redirect } from "next/navigation";

/** L'ancien « Contenu du site » : on arrive sur le site vitrine. */
export default function Page() {
  redirect("/contenu/vitrine");
}
