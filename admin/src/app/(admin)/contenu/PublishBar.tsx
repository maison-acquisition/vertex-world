"use client";
// Barre de publication : les modifications enregistrées partent en ligne une
// minute après « Publier » (sécurité demandée par le client), sauf si on annule.
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cancelPublish, requestPublish } from "./actions";

export function PublishBar({ site, drafts, publishAt }: { site: string; drafts: number; publishAt: string | null }) {
  const router = useRouter();
  const [at, setAt] = useState<number | null>(publishAt ? new Date(publishAt).getTime() : null);
  const [now, setNow] = useState(() => Date.now());
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => setAt(publishAt ? new Date(publishAt).getTime() : null), [publishAt]);
  useEffect(() => {
    if (!at) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [at]);
  const left = at ? Math.max(0, Math.ceil((at - now) / 1000)) : null;
  // La minute est passée : l'admin met en ligne à la lecture suivante.
  useEffect(() => {
    if (left === 0) {
      setAt(null);
      setDone(true);
      router.refresh();
    }
  }, [left, router]);

  if (at && left !== null && left > 0)
    return (
      <div className="publier attente" role="status">
        <span>
          <strong>Mise en ligne dans {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</strong>
          <span className="mini"> — vous pouvez encore annuler.</span>
        </span>
        <button className="petit" disabled={pending} onClick={() => start(async () => {
          const r = await cancelPublish(site).catch(() => ({ error: "Annulation impossible, réessayez." }));
          if ("error" in r && r.error) setErr(r.error);
          else { setAt(null); router.refresh(); }
        })}>Annuler la publication</button>
        {err && <span className="mini" style={{ color: "var(--braise)" }}>{err}</span>}
      </div>
    );
  if (drafts > 0)
    return (
      <div className="publier" role="status">
        <span>
          <strong>{drafts} modification{drafts > 1 ? "s" : ""} enregistrée{drafts > 1 ? "s" : ""}, pas encore en ligne.</strong>
          <span className="mini"> Après « Publier », elles partent sur le site au bout d&apos;une minute.</span>
        </span>
        <button className="plein" disabled={pending} onClick={() => start(async () => {
          setErr(null);
          const r = await requestPublish(site).catch(() => ({ error: "Publication impossible, réessayez." }));
          if ("error" in r && r.error) setErr(r.error);
          else if ("publishAt" in r && r.publishAt) { setAt(new Date(r.publishAt).getTime()); setNow(Date.now()); setDone(false); }
        })}>Publier</button>
        {err && <span className="mini" style={{ color: "var(--braise)" }}>{err}</span>}
      </div>
    );
  return (
    <div className="publier calme" role="status">
      <span>{done ? "Publié : le site affiche vos modifications d'ici une minute." : "Tout est en ligne."}</span>
    </div>
  );
}
