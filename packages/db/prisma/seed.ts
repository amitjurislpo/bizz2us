import bcrypt from "bcryptjs";
import { PrismaClient, Prisma } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl)
    throw new Error("Missing required seed environment variable: DATABASE_URL");
  if (!/^postgres(?:ql)?:\/\//i.test(databaseUrl)) {
    throw new Error("DATABASE_URL must be a PostgreSQL connection URL");
  }

  // SEED_SUPER_ADMINS is JSON: [{"email":"a@x.com","name":"A","password":"..."}].
  // Passwords are stored only as bcrypt hashes. Admins sign in with a code emailed to them.
  const rawAdmins = process.env.SEED_SUPER_ADMINS?.trim();
  if (!rawAdmins)
    throw new Error(
      "Missing required seed environment variable: SEED_SUPER_ADMINS",
    );
  const admins = JSON.parse(rawAdmins) as {
    email: string;
    name?: string;
    password: string;
  }[];
  for (const admin of admins) {
    const email = admin.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error(`Invalid super admin email: ${admin.email}`);
    }
    if (admin.password.length < 12) {
      throw new Error(`Password for ${email} must be at least 12 characters`);
    }
    const passwordHash = await bcrypt.hash(admin.password, 12);
    await prisma.user.upsert({
      where: { email },
      update: { role: "SUPER_ADMIN", status: "ACTIVE", passwordHash },
      create: {
        email,
        name: admin.name?.trim() || "Super Admin",
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        passwordHash,
      },
    });
  }

  // Current website prices. The website reads every price from these rows, and admins edit them
  // in Settings. A row is only created when missing, so later admin edits are never overwritten.
  // Migration 20261209000000_prices_in_database writes the same values on existing databases.
  const D = (value: string) => new Prisma.Decimal(value);
  const catalog: {
    slug: string;
    type: "PLAN" | "ADDON" | "SERVICE";
    name: string;
    price: string;
    list?: string;
    billing: "ONE_TIME" | "MONTHLY" | "YEARLY";
    sort: number;
  }[] = [
    {
      slug: "start-plan",
      type: "PLAN",
      name: "Start",
      price: "99",
      list: "399",
      billing: "ONE_TIME",
      sort: 10,
    },
    {
      slug: "bizz2us-one",
      type: "PLAN",
      name: "Bizz2US One (pay once, 12 months)",
      price: "1999",
      billing: "YEARLY",
      sort: 20,
    },
    {
      slug: "bizz2us-one-monthly",
      type: "PLAN",
      name: "Bizz2US One (monthly, 12 months)",
      price: "199",
      list: "362",
      billing: "MONTHLY",
      sort: 21,
    },
    {
      slug: "registered-agent",
      type: "ADDON",
      name: "Registered agent",
      price: "289",
      billing: "YEARLY",
      sort: 30,
    },
    {
      slug: "ein",
      type: "ADDON",
      name: "EIN (US tax ID)",
      price: "80",
      billing: "ONE_TIME",
      sort: 40,
    },
    {
      slug: "virtual-bank",
      type: "ADDON",
      name: "Bank account assistance",
      price: "100",
      billing: "ONE_TIME",
      sort: 50,
    },
    {
      slug: "mailroom-basic-monthly",
      type: "ADDON",
      name: "Mailroom Basic (monthly)",
      price: "29",
      billing: "MONTHLY",
      sort: 60,
    },
    {
      slug: "mailroom-basic-yearly",
      type: "ADDON",
      name: "Mailroom Basic (yearly)",
      price: "261",
      billing: "YEARLY",
      sort: 61,
    },
    {
      slug: "mailroom-premium-monthly",
      type: "ADDON",
      name: "Mailroom Premium (monthly)",
      price: "49",
      billing: "MONTHLY",
      sort: 62,
    },
    {
      slug: "mailroom-premium-yearly",
      type: "ADDON",
      name: "Mailroom Premium (yearly)",
      price: "441",
      billing: "YEARLY",
      sort: 63,
    },
    {
      slug: "accounting-monthly",
      type: "ADDON",
      name: "Accounting (monthly)",
      price: "199",
      billing: "MONTHLY",
      sort: 70,
    },
    {
      slug: "accounting-yearly",
      type: "ADDON",
      name: "Accounting (yearly)",
      price: "1990",
      billing: "YEARLY",
      sort: 71,
    },
    {
      slug: "office-address",
      type: "ADDON",
      name: "Physical office address",
      price: "200",
      billing: "MONTHLY",
      sort: 80,
    },
    {
      slug: "tax-ccorp",
      type: "ADDON",
      name: "US tax filing (C-Corp)",
      price: "1699",
      billing: "YEARLY",
      sort: 85,
    },
    {
      slug: "warehousing-consultation",
      type: "SERVICE",
      name: "Warehousing consultation (Global plan)",
      price: "99",
      billing: "ONE_TIME",
      sort: 88,
    },
    {
      slug: "expert-call",
      type: "SERVICE",
      name: "Expert consultation (30 min)",
      price: "99",
      billing: "ONE_TIME",
      sort: 90,
    },
  ];
  for (const item of catalog) {
    await prisma.catalogItem.upsert({
      where: { slug: item.slug },
      update: {},
      create: {
        type: item.type,
        slug: item.slug,
        name: item.name,
        priceUsd: D(item.price),
        listPriceUsd: item.list ? D(item.list) : null,
        billing: item.billing,
        active: true,
        sort: item.sort,
        warnings: [],
      },
    });
  }

  // State filing fees from the approved website. Same rule: only replaces a $0.00 placeholder.
  const stateFees = [
    ["WYOMING", "103.75", false],
    ["TEXAS", "310", true],
    ["DELAWARE", "90", false],
    ["FLORIDA", "125", false],
    ["NEVADA", "425", false],
    ["NEW_YORK", "200", false],
    ["CALIFORNIA", "70", false],
    ["NEW_MEXICO", "50", false],
    ["WASHINGTON", "200", false],
  ] as const;
  for (const [state, fee, premiumAvailable] of stateFees) {
    await prisma.stateFee.upsert({
      where: { state },
      update: {},
      create: { state, feeUsd: D(fee), active: true, premiumAvailable },
    });
    await prisma.stateFee.updateMany({
      where: { state, feeUsd: D("0.00") },
      data: { feeUsd: D(fee), notes: null },
    });
  }

  // The business types offered on /start; edited in admin Settings.
  const businessTypes = [
    "AI",
    "Contractor / Consultant",
    "E-Commerce",
    "Education",
    "Financial Services",
    "Food & Beverage",
    "Healthcare",
    "Import & Export",
    "IT & SaaS",
    "Manufacturing",
    "Marketing & Agency",
    "Media & Entertainment",
    "Real Estate",
    "Staffing & Recruiting",
    "Travel & Hospitality",
    "Warehouse & Logistics",
    "Other",
  ];
  for (const [index, label] of businessTypes.entries()) {
    await prisma.businessType.upsert({
      where: { label },
      update: {},
      create: {
        label,
        active: true,
        sort: label === "Other" ? 1000 : (index + 1) * 10,
      },
    });
  }

  await prisma.businessType.upsert({
    where: { label: "PLACEHOLDER business type" },
    update: {},
    create: { label: "PLACEHOLDER business type", active: false, sort: 0 },
  });

  await prisma.kycRequirement.upsert({
    where: { appliesTo_docType: { appliesTo: "OWNER", docType: "PASSPORT" } },
    update: {},
    create: {
      appliesTo: "OWNER",
      docType: "PASSPORT",
      label: "Passport",
      active: true,
    },
  });
  await prisma.kycRequirement.upsert({
    where: {
      appliesTo_docType: { appliesTo: "OWNER", docType: "ADDRESS_PROOF" },
    },
    update: {},
    create: {
      appliesTo: "OWNER",
      docType: "ADDRESS_PROOF",
      label: "Address proof",
      active: true,
    },
  });

  const notSureOption = ["Not sure"];
  const questions = [
    ["Product", "Exporting now?", "BOOLEAN", 10],
    ["Product", "Product", "TEXT", 20],
    ["Product", "HSN code", "TEXT", 30],
    ["Product", "Units per shipment", "NUMBER", 40],
    ["Packing", "Palletised?", "BOOLEAN", 10],
    ["Packing", "Pallet count", "NUMBER", 20],
    ["Packing", "Box size (cm)", "TEXT", 30],
    ["Packing", "Weight per box", "NUMBER", 40],
    ["Packing", "Units per box", "NUMBER", 50],
    ["Packing", "Total weight", "NUMBER", 60],
    ["Operations", "Order frequency", "TEXT", 10],
    ["Operations", "Returns", "TEXT", 20],
    ["Operations", "Logistics partner", "TEXT", 30],
    ["Operations", "Start date", "DATE", 40],
  ] as const;

  for (const [group, label, inputType, sort] of questions) {
    await prisma.intakeQuestion.upsert({
      where: { group_label: { group, label } },
      update: {},
      create: {
        group,
        label,
        inputType,
        options: notSureOption,
        active: true,
        sort,
      },
    });
  }

  await prisma.setting.upsert({
    where: { key: "boir.enabled" },
    update: {},
    create: { key: "boir.enabled", value: false },
  });
  await prisma.setting.upsert({
    where: { key: "home.headline" },
    update: {},
    create: {
      key: "home.headline",
      value: "Your USA Business. Built Beyond Borders.",
    },
  });
  await prisma.setting.upsert({
    where: { key: "home.subline" },
    update: {},
    create: {
      key: "home.subline",
      value:
        "Incorporation, Post-Incorporation, Bookkeeping and Taxation, Warehousing and Fulfilment all in one place.",
    },
  });
  await prisma.setting.upsert({
    where: { key: "home.badge" },
    update: {},
    create: {
      key: "home.badge",
      value: "Forming US companies for founders worldwide",
    },
  });

  console.log("Seeded database configuration.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
