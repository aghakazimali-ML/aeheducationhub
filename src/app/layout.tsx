import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Playfair_Display, Poppins } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Reveal } from "@/components/Reveal";
import { WhatsAppFloat } from "@/components/Socials";
import { THEME_SCRIPT, ThemeSync } from "@/components/portal/Theme";
import { SITE } from "@/content/site";
import "./globals.css";

const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-playfair" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["italic"], variable: "--font-cormorant" });
const poppins = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-poppins" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | Learn • Grow • Achieve`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  keywords: ["AEH Education Hub", "online tuition Pakistan", "A Level tuition", "O Level tuition", "IGCSE", "Matric", "FSC", "MDCAT preparation", "ECAT preparation", "online academy", "Grade 1-8 tuition"],
  icons: { icon: "/logo.jpg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "AEH Portal", statusBarStyle: "default" },
  openGraph: { type: "website", siteName: SITE.name, title: `${SITE.name} | Learn • Grow • Achieve`, description: SITE.description, images: [{ url: "/images/og.jpg", width: 1200, height: 630, alt: SITE.name }], locale: "en_PK" },
  twitter: { card: "summary_large_image", title: SITE.name, description: SITE.description, images: ["/images/og.jpg"] },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#fcf8f3" };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: SITE.name,
  url: SITE.url,
  logo: `${SITE.url}/logo.jpg`,
  description: SITE.description,
  email: SITE.email,
  telephone: SITE.tel,
  slogan: SITE.tagline,
  sameAs: Object.values(SITE.social).filter(Boolean),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${playfair.variable} ${cormorant.variable} ${poppins.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <ThemeSync />
        <a className="skip-link" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <WhatsAppFloat />
        <Reveal />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
