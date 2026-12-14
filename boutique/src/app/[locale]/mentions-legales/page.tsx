import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LegalPage, type LegalSection } from "@/components/LegalPage";
import { formatPhone, getCompany } from "@/lib/site";
import { getDictionary } from "@/i18n";
import { isLocale, locales, SITE_URL } from "@/i18n/config";

/** Le corps du texte reste en français : c'est la langue des actes de la société. */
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
    title: t.legal.mentionsTitle,
    alternates: { canonical: `/${locale}/mentions-legales` },
  };
}

export default async function MentionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const company = await getCompany();
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);

  const adresse = `${company.address.street}, ${company.address.locality}, ${company.address.postalCode} ${company.address.region}, ${company.address.countryName}`;

  const sections: LegalSection[] = [
    {
      title: "Éditeur du site",
      paragraphs: [
        `Le présent site est édité par ${company.legalName}, exploitant la marque ${company.brand}, dont le siège et l'unité de production sont situés ${adresse}.`,
        `Téléphone : ${formatPhone(company.phones[0])} — Courriel : ${company.email}`,
      ],
      toComplete: [
        "Forme juridique et capital social",
        "Numéro du registre du commerce (RC)",
        "Numéro d'identification fiscale (NIF) et article d'imposition",
        "Nom du directeur de la publication",
      ],
    },
    {
      title: "Hébergement",
      paragraphs: [
        "Le site est hébergé sur une infrastructure d'hébergement web mutualisée. Les coordonnées complètes de l'hébergeur seront indiquées ici à la mise en production.",
      ],
      toComplete: ["Raison sociale, adresse et téléphone de l'hébergeur retenu"],
    },
    {
      title: "Propriété intellectuelle",
      paragraphs: [
        `La marque ${company.brand}, le logo, les visuels produits et les textes présents sur ce site sont la propriété de ${company.legalName} ou de ses ayants droit. Toute reproduction, représentation ou diffusion, totale ou partielle, sans autorisation écrite préalable, est interdite.`,
        "Certaines photographies d'ambiance proviennent de banques d'images sous licence libre pour usage commercial.",
      ],
    },
    {
      title: "Données personnelles",
      paragraphs: [
        "Les informations transmises par le formulaire de contact — nom, adresse électronique, téléphone, message — servent uniquement à répondre à la demande. Elles ne sont ni cédées ni vendues à des tiers.",
        `Toute personne peut demander l'accès, la rectification ou la suppression de ses données en écrivant à ${company.email}.`,
      ],
      toComplete: [
        "Durée de conservation retenue pour les messages reçus",
        "Déclaration auprès de l'ANPDP si elle est requise pour l'activité",
      ],
    },
    {
      title: "Cookies",
      paragraphs: [
        "Ce site ne dépose aucun cookie publicitaire ni traceur de mesure d'audience. Seules les préférences strictement nécessaires à la navigation peuvent être conservées dans le navigateur.",
      ],
    },
    {
      title: "Contact",
      paragraphs: [
        `Pour toute question relative au présent site : ${company.email}, ou par téléphone au ${formatPhone(company.phones[0])}.`,
        `Adresse du site : ${SITE_URL}`,
      ],
    },
  ];

  return (
    <LegalPage
      label={t.footer.mentions}
      title={t.legal.mentionsTitle}
      updated={UPDATED}
      updatedLabel={t.legal.updated}
      toCompleteLabel={t.legal.toComplete}
      sections={sections}
    />
  );
}
