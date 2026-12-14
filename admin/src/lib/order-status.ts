/** Libellé et couleur de pastille de chaque statut (partagé serveur et navigateur). */
export const STATUS: Record<string, { txt: string; cls: string }> = {
  nouvelle: { txt: "À confirmer", cls: "urgent" },
  confirmee: { txt: "Confirmée", cls: "attente" },
  expediee: { txt: "En livraison", cls: "attente" },
  livree: { txt: "Livrée", cls: "ok" },
  annulee: { txt: "Annulée", cls: "" },
};
