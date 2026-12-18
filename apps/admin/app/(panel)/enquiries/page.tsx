import { hasPermission } from "@bizz2us/core";
import { prisma, type Prisma } from "@bizz2us/db";
import { Button, Input, Select, Table, TableContainer } from "@bizz2us/ui";
import { formatDateTime } from "../../../src/lib/datetime";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import { parseSort, sortQuery } from "../../../src/lib/sort";
import { requirePermission } from "../../../src/lib/guard";
import { parseListParams } from "../../../src/lib/page";
import { getAdminTimeZone } from "../../../src/lib/timezone";
import { Pagination } from "../orders/pagination";
import { EnquiryStatus } from "./status-cell";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const COLUMNS = ["received", "from", "message", "status"] as const;
const FIELDS = {
  received: "createdAt",
  from: "name",
  message: "message",
  status: "status",
} as const;

function pick(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function EnquiriesPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  const user = await requirePermission("VIEW_CUSTOMERS");
  const timeZone = await getAdminTimeZone();
  const params = await searchParams;
  const { q, page, skip, take } = parseListParams(params);
  const rawStatus = pick(params.status);
  const status =
    rawStatus === "NEW" || rawStatus === "HANDLED" ? rawStatus : "";
  const canEdit = hasPermission(user.role, "MANAGE_NOTES");

  const where: Prisma.EnquiryWhereInput = {};
  if (status) where.status = status;
  if (q) {
    const match = { contains: q, mode: "insensitive" as const };
    where.OR = [{ name: match }, { email: match }, { message: match }];
  }

  const sort = parseSort(params, COLUMNS, { key: "received", dir: "desc" });
  const values = { q, status, ...sortQuery(sort) };
  const th = { sort, values, basePath: "/enquiries" };

  const [total, newCount, rows] = await Promise.all([
    prisma.enquiry.count({ where }),
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.enquiry.findMany({
      where,
      orderBy: { [FIELDS[sort.key]]: sort.dir },
      skip,
      take,
    }),
  ]);

  return (
    <>
      <h1>Enquiries</h1>
      <p className="muted">
        Messages sent from the website&apos;s &quot;Send us a message&quot;
        form. {newCount} new.
      </p>
      <form className="filters" method="get">
        <SortFields sort={sort} />
        <Input
          name="q"
          label="Search name, email or message"
          defaultValue={q}
          maxLength={100}
        />
        <Select name="status" label="Status" defaultValue={status}>
          <option value="">All</option>
          <option value="NEW">New</option>
          <option value="HANDLED">Handled</option>
        </Select>
        <Button type="submit">Filter</Button>
      </form>

      {rows.length === 0 ? (
        <p className="muted">No enquiries match.</p>
      ) : (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                <SortHeader {...th} label="Received" column="received" />
                <SortHeader {...th} label="From" column="from" />
                <SortHeader {...th} label="Message" column="message" />
                <SortHeader {...th} label="Status" column="status" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td data-label="Received">
                    {formatDateTime(row.createdAt, timeZone)}
                  </td>
                  <td data-label="From">
                    <strong>{row.name}</strong>
                    <br />
                    <a href={`mailto:${row.email}`}>{row.email}</a>
                    {row.phone ? (
                      <>
                        <br />
                        {row.phone}
                      </>
                    ) : null}
                  </td>
                  <td data-label="Message" style={{ whiteSpace: "pre-wrap" }}>
                    {row.message}
                  </td>
                  <td data-label="Status">
                    <EnquiryStatus
                      id={row.id}
                      status={row.status}
                      handledAt={
                        row.handledAt
                          ? formatDateTime(row.handledAt, timeZone)
                          : null
                      }
                      canEdit={canEdit}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      )}
      <Pagination
        basePath="/enquiries"
        values={values}
        page={page}
        total={total}
      />
    </>
  );
}
