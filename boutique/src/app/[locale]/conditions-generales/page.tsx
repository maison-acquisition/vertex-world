import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LegalPage, type LegalSection } from "@/components/LegalPage";
import { formatPhone, getCompany } from "@/lib/site";
import { getDictionary } from "@/i18n";
import { isLocale, locales } from "@/i18n/config";

const UPDATED = "31/08/2026";

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.legal.cgvTitle,
    alternates: { canonical: `/${locale}/conditions-generales` },
  };
}

export default async function CgvPage({ params }: { params: Promise<{ locale: string }> }) {
  const company = await getCompany();
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);

  const sections: LegalSection[] = [
    {
      title: "Objet",
      paragraphs: [
        `Les présentes conditions régissent les ventes de produits ${company.brand} conclues par l'intermédiaire de ce site entre ${company.legalName} et ses clients. Toute commande implique leur acceptation sans réserve.`,
      ],
    },
    {
      title: "Produits et prix",
      paragraphs: [
        "Chaque produit est présenté avec ses caractéristiques essentielles : référence, famille, niveau scolaire, motifs disponibles et photographies. Les visuels sont les plus fidèles possible ; de légères variations de teinte peuvent apparaître selon l'écran.",
        "Les prix sont exprimés en dinars algériens, toutes taxes comprises, hors frais de livraison. Ils s'entendent à l'unité ; les tarifs de gros font l'objet d'un devis distinct.",
      ],
    },
    {
      title: "Commande",
      paragraphs: [
        "La commande en ligne n'est pas encore ouverte sur ce site. Les demandes se font par téléphone ou par le formulaire de contact, et sont confirmées par nos services avant préparation.",
      ],
      toComplete: [
        "Ouverture du tunnel de commande en ligne et étapes de validation",
        "Seuils et conditions applicables aux commandes de gros",
      ],
    },
    {
      title: "Paiement",
      paragraphs: [
        "Le paiement à la livraison est le mode retenu : le client règle au livreur au moment de la remise du colis.",
      ],
      toComplete: [
        "Autres moyens de paiement acceptés (CIB, Edahabia, virement)",
        "Conditions d'acompte pour les commandes importantes",
      ],
    },
    {
      title: "Livraison",
      paragraphs: [
        "Les livraisons sont assurées sur le territoire algérien, à domicile ou en point de retrait selon la wilaya. Les délais courent à compter de la confirmation de la commande.",
      ],
      toComplete: [
        "Transporteurs retenus et zones couvertes",
        "Grille des frais de livraison par wilaya",
        "Délais moyens annoncés au client",
      ],
    },
    {
      title: "Retours et réclamations",
      paragraphs: [
        "Tout produit non conforme ou endommagé pendant le transport doit être signalé dans les meilleurs délais, photographies à l'appui. Après vérification, le produit est remplacé ou remboursé.",
        `Les réclamations se font à ${company.email} ou au ${formatPhone(company.phones[0])}.`,
      ],
      toComplete: [
        "Délai de rétractation et de retour retenu",
        "Prise en charge des frais de retour",
      ],
    },
    {
      title: "Garantie",
      paragraphs: [
        "Les produits bénéficient de la garantie légale contre les défauts de fabrication. Elle ne couvre ni l'usure normale ni les dommages résultant d'un usage anormal.",
      ],
    },
    {
      title: "Droit applicable",
      paragraphs: [
        "Les présentes conditions sont soumises au droit algérien. À défaut de règlement amiable, tout litige relève des juridictions compétentes du lieu du siège social.",
      ],
    },
  ];

  return (
    <LegalPage
      label={t.footer.cgv}
      title={t.legal.cgvTitle}
      updated={UPDATED}
      updatedLabel={t.legal.updated}
      toCompleteLabel={t.legal.toComplete}
      sections={sections}
    />
  );
}
