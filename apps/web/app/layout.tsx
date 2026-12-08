import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@juris/ui/styles.css";

export const metadata: Metadata = {
  title: "Juris Consultants USA",
  description:
    "US company formation and business support for founders worldwide.",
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
