import type { Metadata } from "next";
import { prisma } from "@bizz2us/db";
import { notFound } from "next/navigation";
import { auth } from "../../../../auth";
import { FinalPage } from "../../../../components/marketing/final/Shell";
import { FINAL_SERVICES } from "../../../../components/marketing/final/generated";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(FINAL_SERVICES).map((slug) => ({ slug }));
}

function titleFor(html: string) {
  const match = /<h1[^>]*>([^<]+)<\/h1>/.exec(html);
  return match ? match[1] : "Service";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const html = FINAL_SERVICES[slug];
  if (!html) return { title: "Service not found | Bizz2US" };
  return {
    title: `${titleFor(html)} | Bizz2US`,
    // The first paragraph under the heading is the service's own one-line summary.
    description: /<\/h1><p[^>]*>([^<]+)<\/p>/.exec(html)?.[1],
  };
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const html = FINAL_SERVICES[slug];
  if (!html) notFound();
  return (
    <FinalPage
      arg={slugToId[slug]}
      html={(await hasPaidOrder()) ? unlockedHtml(html) : html}
      page="service"
    />
  );
}

const slugToId: Record<string, string> = {
  "llc-formation": "llc",
  "c-corp-formation": "ccorp",
  "ein-tax-registration": "ein",
  "registered-agent": "agent",
  "bank-account-assistance": "bank",
  "virtual-address-mailbox": "mailbox",
  "physical-office-address": "office",
  "accounting-bookkeeping": "books",
  "warehousing-fulfilment": "warehouse",
  "compliance-annual-filings": "compliance",
  "us-tax-filing": "tax",
};

/** True when the signed-in customer has at least one paid order. */
async function hasPaidOrder(): Promise<boolean> {
  const session = await auth().catch(() => null);
  if (!session?.user?.id || session.user.role !== "CUSTOMER") return false;
  const paid = await prisma.order
    .count({
      where: { userId: session.user.id, status: { not: "DRAFT" } },
    })
    .catch(() => 0);
  return paid > 0;
}

const LOCKED_BLOCK =
  /<div class="card locked">([\s\S]*?)<h4 style="color:var\(--text\)">Unlocked after payment<\/h4><\/div>([\s\S]*?)<\/div><\/div>/;

/** After payment the locked/unlocked box is replaced by a short "your account" panel. */
function unlockedHtml(html: string): string {
  return html.replace(
    LOCKED_BLOCK,
    () =>
      '<div class="card"><h4 style="color:var(--text)">Track everything in your account</h4>' +
      '<p style="margin-top:6px;font-size:14px;color:var(--muted)">You already have an order with us. For more information, visit your account.</p>' +
      '<div class="grid g3" style="margin-top:12px;font-size:14px;color:var(--muted)">' +
      "<span>Order status, step by step</span>" +
      "<span>Your documents and filing copies</span>" +
      "<span>Payment receipts and history</span></div>" +
      '<p style="margin-top:14px"><a class="btn btn-outline btn-sm" href="/account/dashboard">Go to my account</a></p></div>',
  );
}
