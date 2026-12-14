"use client";
import { useActionState } from "react";
import { login } from "../actions-auth";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="bloc" style={{ width: "min(400px, 100%)", padding: 28 }}>
      <div className="logo marque-accueil">
        <img src="/logo-vertex.png" alt="" width={40} height={40} />
        <span className="mot" style={{ fontSize: 22 }}>VERTEX</span>
        <span className="baseline">Admin</span>
      </div>
      <h1 style={{ marginBottom: 6 }}>Connexion</h1>
      <p className="aide">Le site vitrine et le site de vente, au même endroit.</p>
      <div className="champ">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="champ">
        <label htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {error && <div className="avis urgent" style={{ marginBottom: 14 }}>{error}</div>}
      <button className="plein" style={{ width: "100%" }} disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
