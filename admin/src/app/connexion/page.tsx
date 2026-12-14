import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { homeOf } from "@/lib/modules";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Connexion" };

export default async function Page() {
  const user = await currentUser();
  if (user) redirect(homeOf(user.role));
  return (
    <div className="accueil-connexion">
      <LoginForm />
    </div>
  );
}
