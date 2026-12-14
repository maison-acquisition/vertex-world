"use client";
import { uploadMedia } from "@/lib/upload-client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import type { Media, Post } from "@/lib/posts";
import { status as trStatus } from "@/lib/text";
import { createPost, deletePost, setPostState, updatePost } from "./actions";

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Valeur d'un <input type="datetime-local"> à l'heure locale. */
const local = (iso?: string) => {
  const d = iso ? new Date(iso) : new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function Composer({ post, onDone }: { post?: Post; onDone: () => void }) {
  const router = useRouter();
  const [fr, setFr] = useState(post?.body.fr ?? "");
  const [ar, setAr] = useState(post?.body.ar ?? "");
  const [en, setEn] = useState(post?.body.en ?? "");
  const [showTr, setShowTr] = useState(Boolean(post?.body.ar || post?.body.en));
  const [media, setMedia] = useState<Media[]>(post?.media ?? []);
  const [later, setLater] = useState(post ? new Date(post.publish_at) > new Date() : false);
  const [when, setWhen] = useState(local(post?.publish_at));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  async function add(files: FileList) {
    setBusy(true);
    setErr(null);
    try {
      for (const file of Array.from(files).slice(0, 10 - media.length)) {
        const data = await uploadMedia(file, "blog");
        setMedia((m) => [...m, data]);
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function submit(status: "publie" | "brouillon") {
    start(async () => {
      const draft = { fr, ar, en, media, status, // Une publication déjà en ligne garde sa date ; sinon, « maintenant ».
        publishAt: later ? new Date(when).toISOString() : post?.status === "publie" ? post.publish_at : null };
      const r = post ? await updatePost(post.id, draft) : await createPost(draft);
      if ("error" in r && r.error) return setErr(r.error);
      if (!post) {
        setFr(""); setAr(""); setEn(""); setMedia([]); setLater(false); setShowTr(false);
      }
      router.refresh();
      onDone();
    });
  }

  return (
    <div className="pile" style={{ gap: 12 }}>
      <textarea
        value={fr}
        onChange={(e) => setFr(e.target.value)}
        placeholder="Quoi de neuf chez VERTEX ? (en français)"
        style={{ minHeight: 110 }}
        aria-label="Texte en français"
      />
      {showTr ? (
        <div className="trad" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          <div>
            <div className="langue"><label>Arabe</label></div>
            <textarea dir="rtl" lang="ar" value={ar} onChange={(e) => setAr(e.target.value)} placeholder="Vide = le français s'affiche" />
          </div>
          <div>
            <div className="langue"><label>Anglais</label></div>
            <textarea lang="en" value={en} onChange={(e) => setEn(e.target.value)} placeholder="Vide = le français s'affiche" />
          </div>
        </div>
      ) : (
        <button className="discret petit" style={{ alignSelf: "flex-start" }} onClick={() => setShowTr(true)}>
          + Ajouter l&apos;arabe et l&apos;anglais
        </button>
      )}

      {media.length > 0 && (
        <div className="galerie">
          {media.map((m, i) => (
            <div key={m.url} className="galerie-case">
              {m.type === "video" ? <video src={m.url} muted playsInline /> : <img src={m.url} alt="" />}
              <button className="petit retirer" aria-label="Retirer" onClick={() => setMedia(media.filter((_, j) => j !== i))}>
                <Icon name="fermer" size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="ligne">
        <button className="petit" disabled={busy || media.length >= 10} onClick={() => input.current?.click()}>
          <Icon name="photo" size={16} /> {busy ? "Envoi…" : "Photos ou vidéo"}
        </button>
        <label className="coche" style={{ fontSize: "var(--t-legende)" }}>
          <input type="checkbox" checked={later} onChange={(e) => setLater(e.target.checked)} /> Programmer
        </label>
        {later && <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} style={{ width: "auto" }} />}
      </div>
      <input ref={input} type="file" hidden multiple accept="image/*,video/mp4,video/webm,video/quicktime" onChange={(e) => e.target.files && add(e.target.files)} />

      {err && <div className="avis urgent">{err}</div>}
      <div className="ligne">
        <button className="plein" disabled={pending || busy} onClick={() => submit("publie")}>
          {pending ? "Envoi…" : later ? "Programmer" : post ? "Enregistrer" : "Publier"}
        </button>
        <button className="discret" disabled={pending || busy} onClick={() => submit("brouillon")}>
          Garder en brouillon
        </button>
        {post && <button className="discret" onClick={onDone}>Annuler</button>}
      </div>
    </div>
  );
}

function PostCard({ post }: { post: Post }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });
  const future = new Date(post.publish_at) > new Date();
  const etat =
    post.status === "brouillon" ? { cls: "", txt: "Brouillon" }
    : post.status === "masque" ? { cls: "urgent", txt: "Masquée" }
    : future ? { cls: "attente", txt: `Programmée · ${fmt(post.publish_at)}` }
    : { cls: "ok", txt: "En ligne" };
  const manque = (["ar", "en"] as const).filter((l) => trStatus(post.body, l) !== "ok");

  return (
    <article className="bloc publication">
      <div className="entre" style={{ marginBottom: 12, alignItems: "flex-start" }}>
        <div>
          <strong>{post.author ?? "VERTEX"}</strong>
          <div className="mini discret-txt">{fmt(post.publish_at)}</div>
        </div>
        <div className="ligne" style={{ justifyContent: "flex-end" }}>
          {post.pinned && <span className="pastille"><Icon name="epingle" size={13} /> Épinglée</span>}
          <span className={`pastille ${etat.cls}`}><span className="point" />{etat.txt}</span>
        </div>
      </div>

      {editing ? (
        <Composer post={post} onDone={() => setEditing(false)} />
      ) : (
        <>
          {post.body.fr && <p style={{ whiteSpace: "pre-wrap", margin: "0 0 12px" }}>{post.body.fr}</p>}
          {post.media.length > 0 && (
            <div className={`galerie ${post.media.length === 1 ? "seule" : ""}`}>
              {post.media.map((m) =>
                m.type === "video" ? <video key={m.url} src={m.url} controls muted playsInline /> : <img key={m.url} src={m.url} alt="" />,
              )}
            </div>
          )}
          {manque.length > 0 && post.body.fr && (
            <p className="mini discret-txt" style={{ margin: "10px 0 0" }}>
              {manque.map((l) => (l === "ar" ? "Arabe" : "Anglais")).join(" et ")} : le français s&apos;affiche.
            </p>
          )}
          <div className="ligne" style={{ marginTop: 14 }}>
            <button className="petit" onClick={() => setEditing(true)}>Modifier</button>
            <button className="petit" disabled={pending} onClick={() => act(() => setPostState(post.id, { pinned: !post.pinned }))}>
              {post.pinned ? "Désépingler" : "Épingler"}
            </button>
            {post.status === "publie" ? (
              <button className="petit" disabled={pending} onClick={() => act(() => setPostState(post.id, { status: "masque" }))}>Masquer</button>
            ) : (
              <button className="petit" disabled={pending} onClick={() => act(() => setPostState(post.id, { status: "publie" }))}>
                {post.status === "brouillon" ? "Publier" : "Remettre en ligne"}
              </button>
            )}
            <ConfirmDelete onConfirm={() => act(() => deletePost(post.id))} />
          </div>
        </>
      )}
    </article>
  );
}

/** Suppression en deux temps, sans boîte de dialogue du navigateur. */
function ConfirmDelete({ onConfirm }: { onConfirm: () => void }) {
  const [ask, setAsk] = useState(false);
  return ask ? (
    <span className="ligne" style={{ gap: 6 }}>
      <button className="petit rouge" onClick={onConfirm}>Supprimer définitivement</button>
      <button className="petit discret" onClick={() => setAsk(false)}>Non</button>
    </span>
  ) : (
    <button className="petit discret rouge" onClick={() => setAsk(true)}>Supprimer</button>
  );
}

export function Feed({ posts }: { posts: Post[] }) {
  return (
    <div className="pile fil">
      <section className="bloc">
        <div className="bloc-titre"><h2>Nouvelle publication</h2></div>
        <Composer onDone={() => {}} />
      </section>
      {posts.length === 0 ? (
        <div className="bloc vide-bloc">
          <Icon name="blog" />
          <p>Aucune publication pour l&apos;instant. La première apparaîtra en haut de la page Actualités du site.</p>
        </div>
      ) : (
        posts.map((p) => <PostCard key={p.id} post={p} />)
      )}
    </div>
  );
}
