import type { Metadata } from "next";
import "./globals.css";
import { Sparkles } from "@/components/ui/Sparkles";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SITE } from "@/lib/site";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  icons: { icon: "/favicon.svg" },
  // SNS link cards (X / LINE / Slack …): title and description fall back to each page's own.
  // The image must be an absolute URL, hence metadataBase above.
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: SITE.name,
    images: [{ url: "/ogp.png", width: 1200, height: 630, alt: `${SITE.name} ${SITE.tagline}` }],
  },
  twitter: {
    card: "summary_large_image",
    images: [{ url: "/ogp.png", width: 1200, height: 630, alt: `${SITE.name} ${SITE.tagline}` }],
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Verified from the signed cookie only, so the header costs no database read.
  const user = await getUser();
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DotGothic16&family=M+PLUS+Rounded+1c:wght@400;500;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <Sparkles />
        <SiteHeader user={user ? { handle: user.handle } : null} />
        <main className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-16 pt-8 sm:px-6">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
