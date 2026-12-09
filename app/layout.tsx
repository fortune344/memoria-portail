import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mémoria — Portail des communautés de l'Institut français du Togo", template: "%s · Mémoria" },
  description:
    "Registre des communautés partenaires, historique des événements, suivi des conventions et mesure de l'impact auprès des jeunes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f5f2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
