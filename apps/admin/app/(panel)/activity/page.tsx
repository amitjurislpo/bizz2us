import { prisma, type Prisma } from "@bizz2us/db";
import { Button, Card, Input, Table, TableContainer } from "@bizz2us/ui";
import Link from "next/link";
import {
  activitySkip,
  activityWhere,
  parseActivityFilters,
} from "../../../src/lib/activity-filters";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import { withDefaultDates } from "../../../src/lib/default-dates";
import { parseSort, sortQuery } from "../../../src/lib/sort";
import { Pagination } from "../orders/pagination";
import { requirePermission } from "../../../src/lib/guard";
import { PAGE_SIZE, parseListParams } from "../../../src/lib/page";
import { formatDateTime } from "../../../src/lib/datetime";
import { getAdminTimeZone } from "../../../src/lib/timezone";

const MAX_DETAIL_LENGTH = 600;

function detail(before: unknown, after: unknown): string {
  const parts = [
    before === null ? null : `before: ${JSON.stringify(before)}`,
    after === null ? null : `after: ${JSON.stringify(after)}`,
  ].filter(Boolean);
  const text = parts.join("\n");
  return text.length > MAX_DETAIL_LENGTH
    ? `${text.slice(0, MAX_DETAIL_LENGTH)}...`
    : text;
}

const COLUMNS = ["when", "who", "action", "entity"] as const;

function orderBy(
  key: (typeof COLUMNS)[number],
  dir: "asc" | "desc",
): Prisma.AuditLogOrderByWithRelationInput {
  if (key === "who") return { actor: { email: dir } };
  if (key === "action") return { action: dir };
  if (key === "entity") return { entity: dir };
  return { at: dir };
}

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("MANAGE_ADMIN_USERS");
  const timeZone = await getAdminTimeZone();
  const params = withDefaultDates(await searchParams, timeZone);
  const filters = parseActivityFilters(params, timeZone);
  const { q } = parseListParams(params);
  const where: Prisma.AuditLogWhereInput = activityWhere(filters);
  if (q) {
    const match = { contains: q, mode: "insensitive" as const };
    where.OR = [
      { action: match },
      { entity: match },
      { entityId: match },
      { actor: { email: match } },
    ];
  }
  const sort = parseSort(params, COLUMNS, { key: "when", dir: "desc" });
  const values = {
    q,
    actor: filters.actor,
    action: filters.action,
    entity: filters.entity,
    from: param(params.from),
    to: param(params.to),
    ...sortQuery(sort),
    dates: params.dates === "all" ? "all" : "",
  };
  const th = { sort, values, basePath: "/activity" };

  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: orderBy(sort.key, sort.dir),
      skip: activitySkip(filters.page),
      take: PAGE_SIZE,
      include: { actor: { select: { email: true } } },
    }),
  ]);
  return (
    <div className="stack">
      <h1>Activity log</h1>
      <p className="mg-note" role="note">
        A permanent record of changes and sign-in attempts. Entries cannot be
        edited or deleted.
      </p>

      <Card solid className="mg-card">
        <form method="get" className="mg-form">
          <SortFields sort={sort} />
          <div className="mg-filters">
            <Input label="Search" name="q" defaultValue={q} maxLength={100} />
            <Input
              label="Who (email)"
              name="actor"
              defaultValue={filters.actor}
            />
            <Input label="Action" name="action" defaultValue={filters.action} />
            <Input label="Entity" name="entity" defaultValue={filters.entity} />
            <Input
              label="From"
              name="from"
              type="date"
              defaultValue={
                Array.isArray(params.from) ? params.from[0] : params.from
              }
            />
            <Input
              label="To"
              name="to"
              type="date"
              defaultValue={Array.isArray(params.to) ? params.to[0] : params.to}
            />
          </div>
          <div className="mg-actions">
            <Button type="submit" size="sm">
              Filter
            </Button>
            <Link href="/activity">Clear</Link>
          </div>
        </form>
      </Card>

      <TableContainer>
        <Table>
          <thead>
            <tr>
              <SortHeader {...th} label="When" column="when" />
              <SortHeader {...th} label="Who" column="who" />
              <SortHeader {...th} label="Action" column="action" />
              <SortHeader {...th} label="Entity" column="entity" />
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5}>No entries match.</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td>{formatDateTime(row.at, timeZone)}</td>
                  <td>{row.actor?.email ?? "System"}</td>
                  <td>{row.action}</td>
                  <td>
                    {row.entity}
                    <br />
                    <span className="muted">{row.entityId}</span>
                  </td>
                  <td>
                    <pre className="mg-meta">
                      {detail(row.before, row.after)}
                    </pre>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </TableContainer>

      <Pagination
        basePath="/activity"
        values={values}
        page={filters.page}
        total={total}
      />
    </div>
  );
}
