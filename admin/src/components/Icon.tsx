/** Icônes au trait 24×24, reprises de l'ancienne plateforme (+ contenu, blog, messages). */
const TRAITS: Record<string, string> = {
  accueil: '<path d="M3 12.5 12 4l9 8.5"/><path d="M5.5 11v8.5h13V11"/><path d="M10 19.5v-5h4v5"/>',
  produits: '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>',
  commandes: '<path d="M5 3.5h14v17l-2.3-1.6-2.4 1.6-2.3-1.6-2.4 1.6L7.3 19 5 20.5z"/><path d="M8.5 8.5h7M8.5 12.5h7"/>',
  livraisons: '<path d="M3 7h11v9.5H3z"/><path d="M14 10h3.8l3.2 3.2v3.3H14z"/><circle cx="7" cy="18.7" r="1.8"/><circle cx="17" cy="18.7" r="1.8"/>',
  promotions: '<path d="M4 11.5V5.5A1.5 1.5 0 0 1 5.5 4h6l8 8-7.5 7.5z"/><circle cx="8.5" cy="8.5" r="1.4"/>',
  clients: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M17.5 14.9c2.1.6 3.6 2.5 4 5.1"/>',
  parametres: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.6M12 18.9v2.6M21.5 12h-2.6M5.1 12H2.5M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8M18.7 18.7l-1.8-1.8M7.1 7.1 5.3 5.3"/>',
  contenu: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9h18M7 13h6M7 16h10"/>',
  vente: '<path d="M4 9.5 5.5 4.5h13L20 9.5"/><path d="M4 9.5h16v1a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0z"/><path d="M5.5 12.5v7h13v-7M10 19.5v-4h4v4"/>',
  blog: '<path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  messages: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  api: '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5"/><path d="m13.5 5-3 14"/>',
  utilisateurs: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><path d="M18 8v6M15 11h6"/>',
  compte: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.8-6.5 7.5-6.5s6.7 2.5 7.5 6.5"/>',
  categories: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  alerte: '<path d="M12 4.5 21 19H3z"/><path d="M12 10v4M12 16.5h.01"/>',
  vide: '<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10.5h17M9 14.5h6"/>',
  fermer: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  quitter: '<path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14"/><path d="M17 8.5 20.5 12 17 15.5M20.5 12H10"/>',
  retour: '<path d="M14.5 6 8.5 12l6 6"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
  epingle: '<path d="M9 4h6l-1 5 3 3H7l3-3z"/><path d="M12 12v8"/>',
};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: TRAITS[name] ?? TRAITS.vide }}
    />
  );
}
