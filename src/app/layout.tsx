import type { Metadata } from "next";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/rajdhani/700.css";
import "@fontsource/cinzel-decorative/700.css";
import "@fontsource/bangers/400.css";
import "@fontsource/vt323/400.css";
import "@fontsource/unifrakturmaguntia/400.css";
import "@fontsource/fredoka/700.css";
import "@fontsource/titan-one/400.css";
import "@fontsource/silkscreen/400.css";
import "@fontsource/orbitron/700.css";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/press-start-2p/400.css";
import "@fontsource/medievalsharp/400.css";
import "@fontsource/alegreya/700.css";
import "@fontsource/oswald/700.css";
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
