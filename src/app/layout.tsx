import type { Metadata } from "next";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/rajdhani/700.css";
import "@fontsource/cinzel-decorative/700.css";
import "@fontsource/bangers/400.css";
import "@fontsource/vt323/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "RouletteForge Studio",
  description: "Roletas verticais 9:16 para TikTok, Reels e Shorts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-ink font-sans text-stone-100 antialiased">{children}</body>
    </html>
  );
}
