"use server";

import { PRICE_SLUGS } from "@bizz2us/core";
import { Prisma, prisma } from "@bizz2us/db";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { writeAudit } from "../../../src/lib/audit";
import { requirePermission, requireRecentAuth } from "../../../src/lib/guard";
import {
  businessTypeRecord,
  catalogRecord,
  intakeRecord,
  kycRecord,
  settingRecord,
  stateFeeRecord,
} from "../../../src/lib/settings-records";
import {
  businessTypeSchema,
  catalogItemSchema,
  changedFields,
  firstIssue,
  intakeQuestionSchema,
  kycRequirementSchema,
  settingEntrySchema,
  stateFeeSchema,
  type FormRecord,
} from "../../../src/lib/settings-schemas";

export interface SettingsFormState {
  error: string | null;
  saved: boolean;
  notice?: string | null;
}

interface Existing {
  id: string;
  record: FormRecord | null;
}

interface SaveSpec<T extends Record<string, unknown>> {
  /** Entity name in the audit log; the action is `<auditPrefix>_CREATED` or `_UPDATED`. */
  entity: string;
  auditPrefix: string;
  schema: z.ZodType<T>;
  /** Fields that identify the row; they cannot change once it exists. */
  locked: (keyof T)[];
  find: (record: FormRecord, data: T) => Promise<Existing | null>;
  /** Extra rule on the parsed values; returns an error message or null. */
  check?: (
    data: T,
    record: FormRecord,
  ) => string | null | Promise<string | null>;
  write: (data: T, existingId: string | null) => Promise<string>;
  /** What was saved and what it changes, for the message on screen. */
  describe: (data: T) => string;
}

/** "NEW_YORK" as "New york", the way the settings page writes it. */
function stateName(code: string): string {
  const text = code.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function fail(error: string): SettingsFormState {
  return { error, saved: false };
}

async function save<T extends Record<string, unknown>>(
  spec: SaveSpec<T>,
  formData: FormData,
): Promise<SettingsFormState> {
  await requirePermission("EDIT_SETTINGS");
  const admin = await requireRecentAuth("/settings");

  const record: FormRecord = {};
  for (const [name, value] of formData) {
    if (typeof value === "string") record[name] = value;
  }

  const parsed = spec.schema.safeParse(record);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const problem = await spec.check?.(parsed.data, record);
  if (problem) return fail(problem);

  const existing = await spec.find(record, parsed.data);
  if (record.id && !existing) {
    return fail("This row no longer exists. Reload the page.");
  }
  let before: T | null = null;
  if (existing) {
    const stored = existing.record
      ? spec.schema.safeParse(existing.record)
      : null;
    if (!stored?.success) {
      return fail("This stored value cannot be edited here.");
    }
    before = stored.data;
    if (spec.locked.some((key) => before?.[key] !== parsed.data[key])) {
      return fail("The identifying fields of an existing row cannot change.");
    }
  }

  let id: string;
  try {
    id = await spec.write(parsed.data, existing?.id ?? null);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return fail("A row with the same identifying value already exists.");
    }
    throw error;
  }

  const changed = changedFields(before, parsed.data);
  // Pressing Save without changing anything is not a change: keep the log readable.
  if (existing && Object.keys(changed.after).length === 0) {
    return {
      error: null,
      saved: true,
      notice: "Nothing to save: no field was changed.",
    };
  }
  await writeAudit({
    actorId: admin.id,
    action: `${spec.auditPrefix}_${existing ? "UPDATED" : "CREATED"}`,
    entity: spec.entity,
    entityId: id,
    before: changed.before as Prisma.InputJsonObject | null,
    meta: changed.after as Prisma.InputJsonObject,
  });
  revalidatePath("/settings");
  return { error: null, saved: true, notice: spec.describe(parsed.data) };
}

/** Prices the website reads (optional ones excluded); turning one off would break the site. */
const WEBSITE_PRICE_SLUGS = new Set<string>(
  Object.values(PRICE_SLUGS).filter((slug) => slug !== PRICE_SLUGS.taxSmllc),
);

export async function saveCatalogItem(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  return save(
    {
      entity: "CatalogItem",
      auditPrefix: "CATALOG_ITEM",
      schema: catalogItemSchema,
      locked: ["slug"],
      check: (data) => {
        const onWebsite = WEBSITE_PRICE_SLUGS.has(data.slug);
        if (!data.active && onWebsite) {
          return "The website shows this price, so it must stay active. Change the price instead.";
        }
        if (onWebsite && Number(data.priceUsd) <= 0) {
          return "priceUsd: the website shows this price, so it must be more than 0.";
        }
        if (
          data.listPriceUsd !== null &&
          Number(data.listPriceUsd) <= Number(data.priceUsd)
        ) {
          return "listPriceUsd: the list price is shown struck through, so it must be higher than the price. Leave it empty for none.";
        }
        return null;
      },
      find: async ({ id }) => {
        const row = id
          ? await prisma.catalogItem.findUnique({ where: { id } })
          : null;
        return row ? { id: row.id, record: catalogRecord(row) } : null;
      },
      write: async (data, id) => {
        if (id) {
          await prisma.catalogItem.update({ where: { id }, data });
          return id;
        }
        return (await prisma.catalogItem.create({ data })).id;
      },
      describe: (data) =>
        WEBSITE_PRICE_SLUGS.has(data.slug)
          ? `"${data.name}" saved. The website shows the new details within a minute.`
          : `"${data.name}" saved.`,
    },
    formData,
  );
}

export async function saveStateFee(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  return save(
    {
      entity: "StateFee",
      auditPrefix: "STATE_FEE",
      schema: stateFeeSchema,
      locked: ["state"],
      find: async (_record, data) => {
        const row = await prisma.stateFee.findUnique({
          where: { state: data.state },
        });
        return row ? { id: row.id, record: stateFeeRecord(row) } : null;
      },
      write: async (data) =>
        (
          await prisma.stateFee.upsert({
            where: { state: data.state },
            update: data,
            create: data,
          })
        ).id,
      describe: (data) =>
        data.active
          ? `${stateName(data.state)} saved. It is offered on the website.`
          : `${stateName(data.state)} saved. It is hidden from the website.`,
    },
    formData,
  );
}

export async function saveBusinessType(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  return save(
    {
      entity: "BusinessType",
      auditPrefix: "BUSINESS_TYPE",
      schema: businessTypeSchema,
      locked: [],
      find: async ({ id }) => {
        const row = id
          ? await prisma.businessType.findUnique({ where: { id } })
          : null;
        return row ? { id: row.id, record: businessTypeRecord(row) } : null;
      },
      write: async (data, id) => {
        if (id) {
          await prisma.businessType.update({ where: { id }, data });
          return id;
        }
        return (await prisma.businessType.create({ data })).id;
      },
      describe: (data) =>
        data.active
          ? `"${data.label}" saved. Start my business offers it.`
          : `"${data.label}" saved. It is hidden from Start my business.`,
    },
    formData,
  );
}

export async function saveKycRequirement(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  return save(
    {
      entity: "KycRequirement",
      auditPrefix: "KYC_REQUIREMENT",
      schema: kycRequirementSchema,
      locked: ["appliesTo", "docType"],
      check: async (data, record) => {
        if (record.id) return null;
        const twin = await prisma.kycRequirement.findFirst({
          where: {
            appliesTo: data.appliesTo,
            docType: { equals: data.docType, mode: "insensitive" },
          },
          select: { id: true },
        });
        return twin
          ? "A row with the same identifying value already exists."
          : null;
      },
      find: async ({ id }) => {
        const row = id
          ? await prisma.kycRequirement.findUnique({ where: { id } })
          : null;
        return row ? { id: row.id, record: kycRecord(row) } : null;
      },
      write: async (data, id) => {
        if (id) {
          await prisma.kycRequirement.update({ where: { id }, data });
          return id;
        }
        return (await prisma.kycRequirement.create({ data })).id;
      },
      describe: (data) =>
        data.active && data.appliesTo === "OWNER"
          ? `"${data.label}" saved. Customers are asked for this document.`
          : `"${data.label}" saved. Customers are not asked for it.`,
    },
    formData,
  );
}

export async function saveIntakeQuestion(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  return save(
    {
      entity: "IntakeQuestion",
      auditPrefix: "INTAKE_QUESTION",
      schema: intakeQuestionSchema,
      locked: [],
      find: async ({ id }) => {
        const row = id
          ? await prisma.intakeQuestion.findUnique({ where: { id } })
          : null;
        return row ? { id: row.id, record: intakeRecord(row) } : null;
      },
      write: async (data, id) => {
        if (id) {
          await prisma.intakeQuestion.update({ where: { id }, data });
          return id;
        }
        return (await prisma.intakeQuestion.create({ data })).id;
      },
      describe: (data) =>
        `"${data.label}" saved. No page asks this question yet.`,
    },
    formData,
  );
}

export async function saveSetting(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  return save(
    {
      entity: "Setting",
      auditPrefix: "SETTING",
      schema: settingEntrySchema,
      locked: ["key", "kind"],
      // The "Add" form has no id: without this it would silently overwrite an existing key.
      check: async (data, record) =>
        !record.id &&
        (await prisma.setting.findUnique({ where: { key: data.key } }))
          ? "A row with the same identifying value already exists."
          : null,
      find: async (_record, data) => {
        const row = await prisma.setting.findUnique({
          where: { key: data.key },
        });
        return row ? { id: row.id, record: settingRecord(row) } : null;
      },
      write: async (data) =>
        (
          await prisma.setting.upsert({
            where: { key: data.key },
            update: { value: data.value },
            create: { key: data.key, value: data.value },
          })
        ).id,
      describe: (data) =>
        data.key.startsWith("home.")
          ? `Home page text "${data.key}" saved.`
          : `"${data.key}" saved. The website does not use it yet.`,
    },
    formData,
  );
}
