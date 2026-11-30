export type Service = {
  slug: string;
  title: string;
  group: string;
  summary: string;
  audience: string;
  included: string[];
};

export const services: Service[] = [
  {
    slug: "llc-formation",
    title: "US LLC Formation",
    group: "Start",
    summary:
      "A clear path to forming a US limited liability company, with guidance on state selection and filing.",
    audience:
      "Independent founders, consultants, and growing businesses evaluating a US LLC.",
    included: [
      "Formation document preparation",
      "State filing coordination",
      "Registered agent setup guidance",
      "A checklist for your next steps",
    ],
  },
  {
    slug: "c-corp-formation",
    title: "US C-Corp Formation",
    group: "Start",
    summary:
      "Company formation support for founders considering a US C-Corporation.",
    audience:
      "Startups evaluating a corporate structure for future fundraising or share issuance.",
    included: [
      "Formation document preparation",
      "State filing coordination",
      "Corporate document checklist",
      "A checklist for your next steps",
    ],
  },
  {
    slug: "ein-tax-registration",
    title: "EIN & Tax Registration",
    group: "Start",
    summary:
      "Guidance on applying for an Employer Identification Number for your US company.",
    audience: "Newly formed companies and existing companies that need an EIN.",
    included: [
      "Application preparation guidance",
      "Filing process overview",
      "Document checklist",
      "Next-step guidance after submission",
    ],
  },
  {
    slug: "registered-agent",
    title: "Registered Agent",
    group: "Start",
    summary:
      "Help arranging a registered agent in the state where your company is formed.",
    audience:
      "Companies that need a registered agent in their formation state.",
    included: [
      "Registered agent service coordination",
      "Official notice handling overview",
      "Renewal and compliance reminders",
    ],
  },
  {
    slug: "bank-account-assistance",
    title: "Bank Account Assistance",
    group: "Run",
    summary:
      "Practical preparation and application guidance for a US business bank account.",
    audience: "Founders preparing to apply for a US business bank account.",
    included: [
      "Preparation checklist",
      "Application process guidance",
      "Document readiness review",
    ],
  },
  {
    slug: "virtual-address-mailbox",
    title: "Virtual Address & Mailbox",
    group: "Run",
    summary:
      "A virtual mailing address and mail-handling options for your business.",
    audience: "Businesses that need a US mailing address for correspondence.",
    included: [
      "Address options overview",
      "Mail scanning and forwarding guidance",
      "Service selection support",
    ],
  },
  {
    slug: "physical-office-address",
    title: "Physical Office Address",
    group: "Run",
    summary:
      "Explore physical office address options for your company's operational needs.",
    audience:
      "Businesses assessing whether a physical US office address fits their needs.",
    included: [
      "Location and service options overview",
      "Use-case discussion",
      "Setup guidance",
    ],
  },
  {
    slug: "accounting-bookkeeping",
    title: "Accounting & Bookkeeping",
    group: "Run",
    summary:
      "Ongoing bookkeeping support options for companies with US activity.",
    audience:
      "Companies organizing their financial records and reporting process.",
    included: [
      "Bookkeeping scope discussion",
      "Recordkeeping checklist",
      "Monthly support options overview",
    ],
  },
  {
    slug: "warehousing-fulfilment",
    title: "Warehousing & Fulfilment",
    group: "Grow",
    summary:
      "Discuss storage, order handling, and fulfilment needs for products sold in the US.",
    audience:
      "Product businesses exploring US warehousing and fulfilment options.",
    included: [
      "Needs assessment",
      "Fulfilment options discussion",
      "Operational readiness checklist",
    ],
  },
  {
    slug: "compliance-annual-filings",
    title: "Compliance & Annual Filings",
    group: "Grow",
    summary:
      "Understand recurring state filing and company compliance requirements.",
    audience: "Companies planning their recurring filing calendar.",
    included: [
      "Compliance calendar overview",
      "Annual filing preparation guidance",
      "Deadline reminder options",
    ],
  },
  {
    slug: "us-tax-filing",
    title: "US Tax Filing",
    group: "Grow",
    summary:
      "Discuss US tax filing support and the records that may be needed.",
    audience: "Companies preparing for applicable US tax filing obligations.",
    included: [
      "Initial requirements discussion",
      "Records checklist",
      "Filing support options overview",
    ],
  },
];

