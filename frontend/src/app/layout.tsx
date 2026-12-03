import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "ShopSmart AI — Catalog-Grounded Shopping Assistant & Prompt Lab",
  description:
    "Catalog-grounded, schema-constrained conversational e-commerce assistant with live V1–V4 prompt ablation telemetry.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${playfair.variable} ${jetbrainsMono.variable} min-h-screen bg-ivory font-sans text-ink antialiased selection:bg-burgundy/15 selection:text-burgundyDark`}
      >
        {children}
      </body>
    </html>
  );
}
