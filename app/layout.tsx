import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

// Police unique, auto-hébergée à la compilation (aucune requête vers Google côté visiteur).
const grotesk = Schibsted_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: { default: "Mémoria, les communautés tech de l'Institut français du Togo", template: "%s | Mémoria" },
  description:
    "Registre des communautés partenaires, historique des événements, suivi des conventions et mesure de l'impact auprès des jeunes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f5f7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={grotesk.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
