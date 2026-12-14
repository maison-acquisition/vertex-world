"use client";
import { uploadMedia } from "@/lib/upload-client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LANG_LABEL, status, type Lang, type TText } from "@/lib/text";
import { discardDraft, saveField, saveMediaField } from "./actions";

const PAS_EN_LIGNE = "Enregistré — pas encore en ligne : appuyez sur « Publier » en haut de la page.";

const ETAT: Record<string, { cls: string; txt: string }> = {
  ok: { cls: "ok", txt: "À jour" },
  manque: { cls: "", txt: "Non traduit : le français s'affiche" },
  ancienne: { cls: "attente", txt: "Le français a changé : le français s'affiche" },
};

/** Un texte : français, arabe, anglais côte à côte. Enregistrement par champ, sans recharger la page. */
export function TextField({ k, kind, initial, label, hasDraft = false }: { k: string; kind: string; initial: TText; label: string; hasDraft?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState<TText>(initial);
  const [brouillon, setBrouillon] = useState(hasDraft);
  const [draft, setDraft] = useState({ fr: initial.fr, ar: initial.ar ?? "", en: initial.en ?? "" });
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [flash, setFlash] = useState(false);
  const [pending, start] = useTransition();
  const dirty = draft.fr !== value.fr || draft.ar !== (value.ar ?? "") || draft.en !== (value.en ?? "");
  const Box = kind === "long" ? "textarea" : "input";

  function save(confirm: Lang[] = []) {
    start(async () => {
      const r = await saveField(k, draft, confirm).catch(() => ({ error: "Enregistrement impossible, réessayez." }));
      if ("error" in r && r.error) return setMsg({ ok: false, txt: r.error });
      if ("value" in r && r.value) {
        setValue(r.value);
        setBrouillon(true);
        setMsg({ ok: true, txt: PAS_EN_LIGNE });
        setFlash(true);
        setTimeout(() => setFlash(false), 600);
        router.refresh();
      }
    });
  }
  function revert() {
    start(async () => {
      const r = await discardDraft(k).catch(() => ({ error: "Opération impossible, réessayez." }));
      if ("error" in r && r.error) return setMsg({ ok: false, txt: r.error });
      if ("value" in r && r.value) {
        setValue(r.value);
        setDraft({ fr: r.value.fr, ar: r.value.ar ?? "", en: r.value.en ?? "" });
        setBrouillon(false);
        setMsg({ ok: true, txt: "Revenu à la version en ligne." });
        router.refresh();
      }
    });
  }

  return (
    <div className={`item${flash ? " fait" : ""}`} style={{ display: "block", padding: "18px 4px" }}>
      <div className="entre" style={{ marginBottom: 10 }}>
        <strong>{label}{brouillon && <span className="pastille attente" style={{ marginLeft: 8 }}>Pas encore en ligne</span>}</strong>
        <span className="champ-cle">{k.replace(/^b:/, "")}</span>
      </div>
      <div className="trad">
        {(["fr", "ar", "en"] as const).map((lang) => {
          const st = lang === "fr" ? null : ETAT[status({ ...value }, lang)];
          return (
            <div key={lang}>
              <div className="langue">
                <label htmlFor={`${k}-${lang}`}>{LANG_LABEL[lang]}</label>
                {st && (
                  <span className={`pastille ${st.cls}`} title={st.txt}>
                    {st.cls === "ok" ? "À jour" : st.cls === "attente" ? "À revoir" : "Vide"}
                  </span>
                )}
              </div>
              <Box
                id={`${k}-${lang}`}
                dir={lang === "ar" ? "rtl" : "ltr"}
                lang={lang}
                value={draft[lang]}
                onChange={(e) => setDraft({ ...draft, [lang]: e.target.value })}
                placeholder={lang === "fr" ? "" : "Laisser vide pour afficher le français"}
              />
            </div>
          );
        })}
      </div>
      <div className="ligne" style={{ marginTop: 12 }}>
        <button className="plein petit" disabled={!dirty || pending} onClick={() => save()}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        {!dirty &&
          (["ar", "en"] as const)
            .filter((l) => status(value, l) === "ancienne")
            .map((l) => (
              <button key={l} className="petit" disabled={pending} onClick={() => save([l])}>
                {LANG_LABEL[l]} toujours juste, le garder
              </button>
            ))}
        {dirty && (
          <button className="discret petit" onClick={() => setDraft({ fr: value.fr, ar: value.ar ?? "", en: value.en ?? "" })}>
            Annuler
          </button>
        )}
        {!dirty && brouillon && (
          <button className="discret petit" disabled={pending} onClick={revert}>
            Revenir à la version en ligne
          </button>
        )}
        {msg && <span className="mini" style={{ color: msg.ok ? "var(--olive)" : "var(--braise)" }}>{msg.txt}</span>}
      </div>
    </div>
  );
}

/** Une photo ou une vidéo : aperçu + remplacement. Vaut pour les trois langues. */
export function MediaField({ k, kind, initial, label, site = "vitrine", hasDraft = false }: { k: string; kind: string; initial: TText; label: string; site?: string; hasDraft?: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState(initial.fr);
  const [brouillon, setBrouillon] = useState(hasDraft);
  // Une photo d'origine du site de vente s'affiche depuis son dossier à lui.
  const preview = site === "boutique" && url.startsWith("/media/") ? url.replace("/media/", "/media/_b/") : url;
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setMsg(null);
    try {
      const data = await uploadMedia(file, "contenu");
      if (data.type !== kind) throw new Error(kind === "video" ? "Cet emplacement attend une vidéo." : "Cet emplacement attend une photo.");
      const r = await saveMediaField(k, data.url);
      if ("error" in r && r.error) throw new Error(r.error);
      if ("value" in r && r.value) setUrl(r.value.fr);
      setBrouillon(true);
      setMsg({ ok: true, txt: PAS_EN_LIGNE });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, txt: (e as Error).message });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="item media-item" style={{ alignItems: "flex-start", padding: "18px 4px" }}>
      {kind === "video" ? (
        <video className="vignette" src={preview} muted playsInline controls preload="metadata" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="vignette" src={preview} alt="" />
      )}
      <div className="qui">
        <strong>{label}</strong>
        {brouillon && <span className="pastille attente" style={{ marginLeft: 8 }}>Pas encore en ligne</span>}
        <div className="champ-cle">{k.replace(/^b:/, "")}</div>
        <div className="ligne" style={{ marginTop: 12 }}>
          <button className="petit" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Envoi…" : kind === "video" ? "Remplacer la vidéo" : "Remplacer la photo"}
          </button>
          {brouillon && (
            <button className="discret petit" disabled={busy} onClick={async () => {
              const r = await discardDraft(k).catch(() => ({ error: "Opération impossible." }));
              if ("value" in r && r.value) { setUrl(r.value.fr); setBrouillon(false); setMsg({ ok: true, txt: "Revenu à la version en ligne." }); router.refresh(); }
            }}>Revenir à la version en ligne</button>
          )}
          {msg && <span className="mini" style={{ color: msg.ok ? "var(--olive)" : "var(--braise)" }}>{msg.txt}</span>}
        </div>
        <input
          ref={input}
          type="file"
          hidden
          accept={kind === "video" ? "video/mp4,video/webm,video/quicktime" : "image/*"}
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
      </div>
    </div>
  );
}
