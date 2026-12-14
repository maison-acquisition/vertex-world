import Link from "next/link";

export const metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <main style={{ maxWidth: 520, margin: "12vh auto", padding: 24, textAlign: "center" }}>
      <h1>Page introuvable</h1>
      <p className="sous" style={{ margin: "10px 0 24px" }}>Cette page n&apos;existe pas, ou l&apos;élément a été supprimé.</p>
      <Link href="/" className="bouton plein">Retour à l&apos;accueil</Link>
    </main>
  );
}
