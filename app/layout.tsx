import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "RecommendForge — AI Movie Recommendation Lab", description: "Rate a few movies and watch collaborative filtering learn your taste: matrix factorization, latent-factor map, fans like you, and live predicted ratings. 100% client-side, no API keys." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
