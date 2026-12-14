import type { Metadata, Viewport } from "next";
import { Pixelify_Sans, Press_Start_2P } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Pixel fonts (SIL Open Font License), self-hosted by next/font at build time.
const pixel = Pixelify_Sans({ subsets: ["latin"], display: "swap", variable: "--font-pixel" });
const title = Press_Start_2P({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-title",
});

export const metadata: Metadata = {
  title: "Hotel Empire — Smart Hospitality Manager",
  description: "Jeu de gestion hôtelière en 2D vue de dessus.",
  applicationName: "Hotel Empire",
};

export const viewport: Viewport = {
  themeColor: "#100c16",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${pixel.variable} ${title.variable}`}>
      <body>{children}</body>
    </html>
  );
}
