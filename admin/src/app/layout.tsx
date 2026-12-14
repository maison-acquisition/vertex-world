import type { Metadata, Viewport } from "next";
import "./ui.css";

export const metadata: Metadata = {
  title: { default: "Admin VERTEX", template: "%s · Admin VERTEX" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#241a16" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
