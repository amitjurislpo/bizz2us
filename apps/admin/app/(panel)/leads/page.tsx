import { hasPermission } from "@bizz2us/core";
import { ActionForm } from "../../../src/components/notify";
import { prisma, type Prisma } from "@bizz2us/db";
import { Badge, Button, Input, Select, Table, TableContainer } from "@bizz2us/ui";
import Link from "next/link";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import {
  parseSort,
  sortQuery,
  sortRows,
  type SortDir,
} from "../../../src/lib/sort";
import { requirePermission } from "../../../src/lib/guard";
import {
  LEAD_FLOWS,
  parseContactInfo,
  parseLeadFilters,
  type LeadFlowValue,
} from "../../../src/lib/leads";
import { maskEmail, maskPhone } from "../../../src/lib/mask";
import { parseListParams } from "../../../src/lib/page";
import { markContactedAction } from "./actions";
import { Pagination } from "../orders/pagination";
import { formatDateTime } from "../../../src/lib/datetime";
import { getAdminTimeZone } from "../../../src/lib/timezone";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function leadWhere(q: string, flow: LeadFlowValue | null, source: string) {
  const where: Prisma.LeadWhereInput = {};
  if (flow) where.flow = flow;
  if (source) where.source = source;
  if (q) {
    const match = { contains: q, mode: "insensitive" as const };
    where.OR = [
      {
        contactInfo: {
          path: ["email"],
          string_contains: q,
        },
      },
      { contactInfo: { path: ["name"], string_contains: q } },
      { user: { email: match } },
      { user: { name: match } },
    ];
  }
  return where;
}

const COLUMNS = [
  "contact",
  "flow",
  "step",
  "picked",
  "source",
  "created",
  "followUp",
] as const;
type Column = (typeof COLUMNS)[number];

const include = {
  user: { select: { id: true, email: true, role: true } },
} satisfies Prisma.LeadInclude;

/**
 * One page of leads in the chosen order. Name, plan and follow-up live in JSON or notes, which the
 * database cannot order by, so those columns are sorted here and the page is then loaded by id.
 */
async function loadLeads(
  where: Prisma.LeadWhereInput,
  sort: { key: Column; dir: SortDir },
  skip: number,
  take: number,
) {
  const { key, dir } = sort;
  if (key !== "contact" && key !== "picked" && key !== "followUp") {
    const field = {
      flow: "flow",
      step: "stepReached",
      source: "source",
      created: "createdAt",
    } as const;
    return prisma.lead.findMany({
      where,
      orderBy: { [field[key]]: dir },
      skip,
      take,
      include,
    });
  }
  const [all, notes] = await Promise.all([
    prisma.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: { id: true, contactInfo: true },
    }),
    key === "followUp"
      ? prisma.note.findMany({
          where: { leadId: { not: null } },
          orderBy: { createdAt: "asc" },
          select: { leadId: true, createdAt: true },
        })
      : [],
  ]);
  const contacted = new Map(notes.map((n) => [n.leadId, n.createdAt]));
  const ids = sortRows(
    all,
    (lead) => {
      if (key === "followUp") return contacted.get(lead.id);
      const info = parseContactInfo(lead.contactInfo);
      return key === "contact"
        ? info.name || info.email
        : [info.plan, info.state].filter(Boolean).join(" / ");
    },
    dir,
  )
    .slice(skip, skip + take)
    .map((lead) => lead.id);
  const rows = await prisma.lead.findMany({
    where: { id: { in: ids } },
    include,
  });
  return ids.flatMap((id) => rows.filter((row) => row.id === id));
}

export default async function LeadsPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  const user = await requirePermission("VIEW_CUSTOMERS");
  const timeZone = await getAdminTimeZone();
  const params = await searchParams;
  const { q, page, skip, take } = parseListParams(params);
  const { flow, source } = parseLeadFilters(params);
  const where = leadWhere(q, flow, source);
  const canNote = hasPermission(user.role, "MANAGE_NOTES");

  const sort = parseSort(params, COLUMNS, { key: "created", dir: "desc" });
  const values = { q, flow: flow ?? "", source, ...sortQuery(sort) };
  const th = { sort, values, basePath: "/leads" };

  const [total, leads, sources] = await Promise.all([
    prisma.lead.count({ where }),
    loadLeads(where, sort, skip, take),
    // Grouped in the database (`distinct` would load every lead to de-duplicate in memory).
    prisma.lead.groupBy({
      by: ["source"],
      where: { source: { not: null } },
      orderBy: { source: "asc" },
      take: 50,
    }),
  ]);

  const contacts = await prisma.note.findMany({
    where: { leadId: { in: leads.map((lead) => lead.id) } },
    orderBy: { createdAt: "desc" },
    select: { leadId: true, createdAt: true, body: true },
  });
  const lastContact = new Map<string, { at: Date; note: string }>();
  for (const row of contacts) {
    if (!row.leadId || lastContact.has(row.leadId)) continue;
    lastContact.set(row.leadId, { at: row.createdAt, note: row.body });
  }

  return (
    <>
      <h1>Leads</h1>
      <p className="muted">
        People who signed in or started checkout. Follow up with those who did
        not pay.
      </p>
      <form className="filters" method="get">
        <SortFields sort={sort} />
        <Input
          name="q"
          label="Search name or email"
          defaultValue={q}
          maxLength={100}
        />
        <Select name="flow" label="Flow" defaultValue={flow ?? ""}>
          <option value="">All flows</option>
          {LEAD_FLOWS.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
        <Select name="source" label="Source" defaultValue={source}>
          <option value="">All sources</option>
          {sources.map((row) => (
            <option key={row.source} value={row.source ?? ""}>
              {row.source}
            </option>
          ))}
        </Select>
        <Button type="submit">Filter</Button>
      </form>

      {leads.length === 0 ? (
        <p className="muted">No leads match.</p>
      ) : (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                <SortHeader {...th} label="Contact" column="contact" />
                <SortHeader {...th} label="Flow" column="flow" />
                <SortHeader {...th} label="Step" column="step" />
                <SortHeader {...th} label="Picked" column="picked" />
                <SortHeader {...th} label="Source" column="source" />
                <SortHeader {...th} label="Created" column="created" />
                <SortHeader {...th} label="Follow-up" column="followUp" />
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const info = parseContactInfo(lead.contactInfo);
                const email = info.email || lead.user?.email || "";
                const contacted = lastContact.get(lead.id);
                return (
                  <tr key={lead.id}>
                    <td>
                      <strong>{info.name || "No name"}</strong>
                      <br />
                      {maskEmail(email)}
                      <br />
                      {maskPhone(info.phone)}
                      {lead.user?.role === "CUSTOMER" ? (
                        <>
                          <br />
                          <Link href={`/customers/${lead.user.id}`}>
                            View customer
                          </Link>
                        </>
                      ) : null}
                    </td>
                    <td>{lead.flow}</td>
                    <td>{lead.stepReached}</td>
                    <td>
                      {[info.plan, info.state].filter(Boolean).join(" / ") ||
                        "Nothing yet"}
                      {info.add.length > 0 ? (
                        <>
                          <br />
                          <span className="muted">+ {info.add.join(", ")}</span>
                        </>
                      ) : null}
                    </td>
                    <td>{lead.source ?? ""}</td>
                    <td>{formatDateTime(lead.createdAt, timeZone)}</td>
                    <td>
                      {contacted ? (
                        <>
                          <Badge variant="success">Contacted</Badge>
                          <br />
                          <span className="muted">
                            {formatDateTime(contacted.at, timeZone)}
                            {contacted.note ? `: ${contacted.note}` : ""}
                          </span>
                        </>
                      ) : null}
                      {canNote ? (
                        <ActionForm
                          action={markContactedAction}
                          className="inline-form"
                        >
                          <input type="hidden" name="id" value={lead.id} />
                          <Input
                            name="body"
                            aria-label="Contact note"
                            placeholder="Note, for example: called"
                            required
                            maxLength={2000}
                          />
                          <Button type="submit" size="sm" variant="outline">
                            Mark contacted
                          </Button>
                        </ActionForm>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </TableContainer>
      )}
      <Pagination basePath="/leads" values={values} page={page} total={total} />
    </>
  );
}
