import Image from "next/image";
import Script from "next/script";
import type { ReactNode } from "react";
import { BLOG_URL } from "../../../src/lib/links";
import { FaqFlipEnhancer } from "@juris/ui/faq";
import { expandFaqMarker, FAQ_MARKER } from "../../../content/faq";
import { AuthNav } from "./AuthNav";
import { HeroBridge } from "../hero/HeroBridge";
import { HERO_BRIDGE_MARKER, heroBridgeMarkup } from "../hero/markup";
import { HeroPhoto } from "../hero/HeroPhoto";
import { HERO_PHOTO_MARKER, heroPhotoMarkup } from "../hero/photo-markup";
import { ExistingCompanyEnhancer } from "../existing-company/ExistingCompanyEnhancer";
import { EC_MARKER, existingCompanyMarkup } from "../existing-company/markup";
import { JourneyEnhancer } from "../journey/JourneyEnhancer";
import { JOURNEY_MARKER, journeyMarkup } from "../journey/markup";
import { StatsFlipEnhancer } from "../stats/StatsFlipEnhancer";
import { STATS_ABOUT_MARKER, STATS_MARKER, statsMarkup } from "../stats/markup";
import { fillPriceTokens, formatUsd } from "@juris/core";
import { loadPricingCatalog } from "../../../src/lib/pricing-server";
import { FINAL_MEGA } from "./generated";

/* Markup copied 1:1 from the final design HTML (announce bar, header, footer,
   sticky CTA). Links use real URLs instead of #/ hashes. */

export async function FinalShell({ children }: { children: ReactNode }) {
  const prices = await loadPricingCatalog();
  return (
    <>
      <link href="https://fonts.googleapis.com" rel="preconnect" />
      <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap"
        rel="stylesheet"
      />
      <link href="/final.css" precedence="default" rel="stylesheet" />
      <header className="site">
        <div className="container nav">
          <a aria-label="Juris Consultants USA home" className="logo" href="/">
            <Image
              alt=""
              className="logo-img"
              height={44}
              priority
              src="/logo-mark.png"
              width={42}
            />
            <span>
              Juris Consultants <span className="usa">USA</span>
            </span>
          </a>
          <nav aria-label="Main" className="menu">
            <div className="dd">
              <button aria-haspopup="true" type="button">
                Services
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="14"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  viewBox="0 0 24 24"
                  width="14"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              <div
                className="mega"
                dangerouslySetInnerHTML={{ __html: FINAL_MEGA }}
                id="mega"
              />
            </div>
            <a data-nav="pricing" href="/pricing">
              Pricing
            </a>
            <a data-nav="how" href="/how-it-works">
              How it works
            </a>
            <a data-nav="blogs" href={BLOG_URL}>
              Blogs
            </a>
            <a data-nav="about" href="/about">
              About Us
            </a>
            <a data-nav="contact" href="/contacts">
              Contact
            </a>
          </nav>
          <div className="nav-cta">
            <span
              className="nav-phone muted"
              style={{ fontSize: 14, whiteSpace: "nowrap" }}
            >
              +91 99996 30777
            </span>
            <AuthNav />
            <button aria-label="Open menu" className="burger" type="button">
              <svg
                aria-hidden="true"
                fill="none"
                height="22"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                width="22"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
        <div className="mobile-menu" id="mm">
          <a href="/">Home</a>
          <a href="/services">Services</a>
          <a href="/pricing">Pricing</a>
          <a href="/how-it-works">How it works</a>
          <a href={BLOG_URL}>Blogs</a>
          <a href="/about">About Us</a>
          <a href="/contacts">Contact</a>
          <AuthNav mobile />
        </div>
      </header>

      {children}

      <footer>
        <div className="container">
          <div className="foot-grid">
            <div>
              <div className="logo" style={{ color: "#fff" }}>
                <Image
                  alt=""
                  className="logo-img"
                  height={44}
                  priority
                  src="/logo-mark.png"
                  width={42}
                />
                <span>
                  Juris Consultants{" "}
                  <span style={{ color: "var(--on-dark-accent)" }}>USA</span>
                </span>
              </div>
              <p style={{ marginTop: 14, fontSize: 14, maxWidth: 320 }}>
                US company formation, compliance and support for founders
                worldwide, by the team behind Juris Consultants India.
              </p>
              <div
                style={{
                  marginTop: 16,
                  display: "inline-flex",
                  flexDirection: "column",
                  gap: 6,
                  alignItems: "center",
                  textAlign: "center",
                  background: "rgba(245,158,11,.15)",
                  color: "#FCD34D",
                  padding: "8px 12px",
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <span
                  className="mbg"
                  dangerouslySetInnerHTML={{
                    __html:
                      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>Money-Back Guarantee',
                  }}
                />
                <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.9 }}>
                  If filing fails due to our error.
                </span>
              </div>
            </div>
            <div>
              <h5>Start</h5>
              <a href="/services/llc-formation">LLC Formation</a>
              <a href="/services/c-corp-formation">C-Corp Formation</a>
              <a href="/services/ein-tax-registration">EIN &amp; Tax ID</a>
              <a href="/services/registered-agent">Registered Agent</a>
            </div>
            <div>
              <h5>Company</h5>
              <a href="/about">About Us</a>
              <a href="/pricing">Pricing</a>
              <a href={BLOG_URL}>Blogs</a>
              <a href="/how-it-works">How it works</a>
              <a href="/contacts">Contact</a>
            </div>
            <div>
              <h5>Talk to us</h5>
              <a href="tel:+919999630777">India: +91 99996 30777</a>
              <a href="tel:+16462338454">USA: +1 (646) 233-8454</a>
              <a href="mailto:contact@jurisconsultantsusa.com">
                contact@jurisconsultantsusa.com
              </a>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© 2026 Juris Consultants USA. All rights reserved.</span>
            <span>
              Not a law firm. No legal or tax advice. <a href="/terms">Terms</a>{" "}
              · <a href="/privacy">Privacy</a> · <a href="/refund">Refunds</a>
            </span>
          </div>
        </div>
      </footer>

      <div className="sticky-cta" id="stickyCta">
        <span>
          <b>Start from {formatUsd(prices.start.priceCents)}</b>
        </span>
        <a className="btn btn-primary btn-sm" href="/start?plan=start">
          Launch Your Company
        </a>
      </div>
      <Script src="/final-runtime.js" strategy="afterInteractive" />
    </>
  );
}

export async function FinalPage({
  html,
  page,
  arg,
  account,
}: {
  html: string;
  page: string;
  arg?: string;
  /** Signed-in customer, read by the order flow to skip the details step. */
  account?: { name: string; email: string; bankUnlocked?: boolean };
}) {
  const hasFaq = FAQ_MARKER.test(html);
  const hasJourney = html.includes(JOURNEY_MARKER);
  const hasHero = html.includes(HERO_BRIDGE_MARKER);
  const hasHeroPhoto = html.includes(HERO_PHOTO_MARKER);
  const hasStatsAbout = html.includes(STATS_ABOUT_MARKER);
  const hasStats = html.includes(STATS_MARKER) || hasStatsAbout;
  const hasExisting = html.includes(EC_MARKER);
  const prices = await loadPricingCatalog();
  let body = fillPriceTokens(hasFaq ? expandFaqMarker(html) : html, prices);
  if (hasJourney) body = body.replace(JOURNEY_MARKER, journeyMarkup());
  if (hasHero) body = body.replace(HERO_BRIDGE_MARKER, heroBridgeMarkup());
  if (hasHeroPhoto) body = body.replace(HERO_PHOTO_MARKER, heroPhotoMarkup());
  if (hasStatsAbout)
    body = body.replace(STATS_ABOUT_MARKER, statsMarkup("about"));
  else if (hasStats) body = body.replace(STATS_MARKER, statsMarkup());
  if (hasExisting) body = body.replace(EC_MARKER, existingCompanyMarkup());
  return (
    <>
      <main
        dangerouslySetInnerHTML={{
          __html: body,
        }}
        data-account={account ? JSON.stringify(account) : undefined}
        data-arg={arg}
        data-calendly={process.env.CALENDLY_EXPERT_URL || undefined}
        data-page={page}
        id="app"
      />
      {hasFaq ? <FaqFlipEnhancer /> : null}
      {hasHero ? <HeroBridge /> : null}
      {hasHeroPhoto ? <HeroPhoto /> : null}
      {hasJourney ? <JourneyEnhancer /> : null}
      {hasStats ? <StatsFlipEnhancer /> : null}
      {hasExisting ? <ExistingCompanyEnhancer /> : null}
    </>
  );
}
