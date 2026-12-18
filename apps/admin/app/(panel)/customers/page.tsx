import { prisma, type Prisma } from "@bizz2us/db";
import { Badge, Button, Input, Table, TableContainer } from "@bizz2us/ui";
import Link from "next/link";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import { parseSort, sortQuery, sortRows } from "../../../src/lib/sort";
import { formatDateTime } from "../../../src/lib/datetime";
import { getAdminTimeZone } from "../../../src/lib/timezone";
import { requirePermission } from "../../../src/lib/guard";
import { maskEmail, maskPhone } from "../../../src/lib/mask";
import { parseListParams } from "../../../src/lib/page";
import { STATUS_LABELS, statusTone } from "../../../src/lib/orders-status";
import { Pagination } from "../orders/pagination";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const COLUMNS = [
  "customer",
  "country",
  "orders",
  "last",
  "status",
  "joined",
] as const;

function orderBy(
  key: (typeof COLUMNS)[number],
  dir: "asc" | "desc",
): Prisma.UserOrderByWithRelationInput {
  if (key === "customer") return { name: dir };
  if (key === "country") return { country: dir };
  if (key === "orders") return { orders: { _count: dir } };
  if (key === "status") return { status: dir };
  return { createdAt: dir };
}

const select = {
  id: true,
  email: true,
  name: true,
  phone: true,
  country: true,
  status: true,
  createdAt: true,
  _count: { select: { orders: true } },
  orders: {
    orderBy: { createdAt: "desc" },
    take: 1,
    select: { status: true },
  },
} satisfies Prisma.UserSelect;

/** The database cannot order customers by their newest order's status, so it is done here. */
async function byLastOrder(
  where: Prisma.UserWhereInput,
  dir: "asc" | "desc",
  skip: number,
  take: number,
) {
  const all = await prisma.user.findMany({
    where,
    select: { id: true, orders: select.orders },
  });
  const ids = sortRows(all, (row) => row.orders[0]?.status, dir)
    .slice(skip, skip + take)
    .map((row) => row.id);
  const rows = await prisma.user.findMany({
    where: { id: { in: ids } },
    select,
  });
  return ids.flatMap((id) => rows.filter((row) => row.id === id));
}

export default async function CustomersPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requirePermission("VIEW_CUSTOMERS");
  const timeZone = await getAdminTimeZone();
  const params = await searchParams;
  const { q, page, skip, take } = parseListParams(params);
  const sort = parseSort(params, COLUMNS, { key: "joined", dir: "desc" });
  const values = { q, ...sortQuery(sort) };
  const th = { sort, values, basePath: "/customers" };

  const where: Prisma.UserWhereInput = { role: "CUSTOMER" };
  if (q) {
    const match = { contains: q, mode: "insensitive" as const };
    where.OR = [{ email: match }, { name: match }, { phone: match }];
  }

  const [total, customers] = await Promise.all([
    prisma.user.count({ where }),
    sort.key === "last"
      ? byLastOrder(where, sort.dir, skip, take)
      : prisma.user.findMany({
          where,
          orderBy: orderBy(sort.key, sort.dir),
          skip,
          take,
          select,
        }),
  ]);

  return (
    <>
      <h1>Customers</h1>
      <form className="filters" method="get">
        <SortFields sort={sort} />
        <Input
          name="q"
          label="Search name, email or phone"
          defaultValue={q}
          maxLength={100}
        />
        <Button type="submit">Search</Button>
      </form>

      {customers.length === 0 ? (
        <p className="muted">No customers match.</p>
      ) : (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                <SortHeader {...th} label="Customer" column="customer" />
                <SortHeader {...th} label="Country" column="country" />
                <SortHeader {...th} label="Orders" column="orders" />
                <SortHeader {...th} label="Last order" column="last" />
                <SortHeader {...th} label="Status" column="status" />
                <SortHeader {...th} label="Joined" column="joined" />
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <Link href={`/customers/${customer.id}`}>
                      {customer.name || "No name"}
                    </Link>
                    <br />
                    {maskEmail(customer.email)}
                    <br />
                    {maskPhone(customer.phone)}
                  </td>
                  <td>{customer.country ?? ""}</td>
                  <td>{customer._count.orders}</td>
                  <td>
                    {customer.orders[0] ? (
                      <Badge variant={statusTone(customer.orders[0].status)}>
                        {STATUS_LABELS[customer.orders[0].status]}
                      </Badge>
                    ) : (
                      <span className="muted nowrap">No orders</span>
                    )}
                  </td>
                  <td>
                    <Badge
                      variant={
                        customer.status === "ACTIVE" ? "success" : "warning"
                      }
                    >
                      {customer.status === "ACTIVE" ? "Active" : "Disabled"}
                    </Badge>
                  </td>
                  <td>{formatDateTime(customer.createdAt, timeZone)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      )}
      <Pagination
        basePath="/customers"
        values={values}
        page={page}
        total={total}
      />
    </>
  );
}
