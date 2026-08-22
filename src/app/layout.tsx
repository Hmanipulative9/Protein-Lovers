import type { Metadata } from "next";
import { Outfit, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/cart-context";
import { SpeedInsights } from "@vercel/speed-insights/next";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  variable: "--font-hind",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Protein Lovers BD | তাজা মাছের অনলাইন দোকান",
  description: "সেরা মানের তাজা মাছ সরাসরি আপনার ঠিকানায় দ্রুত ডেলিভারি!",
  metadataBase: new URL("http://localhost:3000"), // Fallback base URL for metadata
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn" className={`${outfit.variable} ${hindSiliguri.variable}`}>
      <body>
        <CartProvider>
          {children}
        </CartProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
