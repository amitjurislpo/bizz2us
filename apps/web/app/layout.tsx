import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@bizz2us/ui/styles.css";
import { siteUrl } from "../src/lib/site-url";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Bizz2US",
  description:
    "US company formation and business support for founders worldwide.",
  // "./" resolves to the path of whichever page is being rendered.
  alternates: { canonical: "./" },
  openGraph: { siteName: "Bizz2US", type: "website", url: "./" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      {/* Body classes the marketing design (final.css) styles against. They are set here,
          not by a script in the marketing layout, so they are also present after a
          client-side navigation from the customer portal. Only final.css uses them. */}
      <body
        className="dm L20 L7 L12 hr1 cu0 ck1 no-chg"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
