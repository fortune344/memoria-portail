import type { Metadata, Viewport } from "next";
import { Instrument_Serif } from "next/font/google";
import "./globals.css";

// Police des titres, auto-hébergée à la compilation (aucune requête vers Google côté visiteur).
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap", variable: "--font-instrument" });

export const metadata: Metadata = {
  title: { default: "Mémoria — Portail des communautés de l'Institut français du Togo", template: "%s · Mémoria" },
  description:
    "Registre des communautés partenaires, historique des événements, suivi des conventions et mesure de l'impact auprès des jeunes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f5f0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={serif.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
