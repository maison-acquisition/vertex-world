/** Ce que rend un envoi de photo ou de vidéo (partagé par le serveur et le navigateur). */
export type Saved = { url: string; type: "image" | "video"; width?: number; height?: number };
