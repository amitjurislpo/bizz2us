import { prisma } from "@bizz2us/db";
import { Badge, Button, Input, Select, Table, TableContainer } from "@bizz2us/ui";
import Link from "next/link";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import { formatDateTime } from "../../../src/lib/datetime";
import { requirePermission } from "../../../src/lib/guard";
import { maskEmail } from "../../../src/lib/mask";
import { formatMoney } from "../../../src/lib/orders-format";
import { orderRef } from "../../../src/lib/orders-status";
import { parseListParams } from "../../../src/lib/page";
import { parseSort, sortQuery, sortRows } from "../../../src/lib/sort";
import { getAdminTimeZone } from "../../../src/lib/timezone";
import { Pagination } from "../orders/pagination";

export const metadata = { title: "Invoices" };

const COLUMNS = [
  "number",
  "date",
  "customer",
  "order",
  "items",
  "amount",
  "status",
] as const;

/** One invoice per successful payment, built from the order it paid. */
async function loadInvoices() {
  const payments = await prisma.payment.findMany({
    where: { status: { in: ["SUCCEEDED", "REFUNDED"] } },
    select: {
      id: true,
      amount: true,
      status: true,
      createdAt: true,
      order: {
        select: {
          id: true,
          currency: true,
          items: { select: { nameSnapshot: true } },
          user: { select: { name: true, email: true } },
        },
      },
    },
  });
  return payments.map((payment) => ({
    id: payment.id,
    number: `INV-${payment.id.slice(-8).toUpperCase()}`,
    date: payment.createdAt,
    order: payment.order,
    items: payment.order.items.map((item) => item.nameSnapshot).join(", "),
    amount: payment.amount,
    status: payment.status === "REFUNDED" ? "Refunded" : "Paid",
  }));
}

export default async function InvoicesPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  await requirePermission("VIEW_ORDERS");
  const timeZone = await getAdminTimeZone();
  const params = await searchParams;
  const { q, page, skip, take } = parseListParams(params);
  const status =
    params.status === "Paid" || params.status === "Refunded"
      ? params.status
      : "";
  const sort = parseSort(params, COLUMNS, { key: "date", dir: "desc" });
  const values = { q, status, ...sortQuery(sort) };
  const th = { sort, values, basePath: "/invoices" };

  const term = q.toLowerCase().replace(/^#/, "");
  const found = (await loadInvoices()).filter(
    (row) =>
      (!status || row.status === status) &&
      (!term ||
        [
          row.number,
          row.items,
          row.order.id,
          row.order.user.name,
          row.order.user.email,
        ]
          .join(" ")
          .toLowerCase()
          .includes(term)),
  );
  const rows = sortRows(
    found,
    (row) => {
      if (sort.key === "number") return row.number;
      if (sort.key === "customer") return row.order.user.name;
      if (sort.key === "order") return row.order.id;
      if (sort.key === "items") return row.items;
      if (sort.key === "amount") return Number(row.amount);
      if (sort.key === "status") return row.status;
      return row.date;
    },
    sort.dir,
  ).slice(skip, skip + take);

  return (
    <>
      <h1>Invoices</h1>
      <p className="mg-note" role="note">
        Preview built from payments. The issuing company, tax details and the
        official invoice numbering are not decided yet, so these are not tax
        invoices.
      </p>
      <form method="get" className="filters">
        <SortFields sort={sort} />
        <Input
          label="Search"
          name="q"
          defaultValue={q}
          placeholder="Invoice, customer, order or item"
          maxLength={100}
        />
        <Select label="Status" name="status" defaultValue={status}>
          <option value="">All</option>
          <option value="Paid">Paid</option>
          <option value="Refunded">Refunded</option>
        </Select>
        <div className="filter-actions">
          <Button type="submit">Filter</Button>
          <Link href="/invoices">Clear</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="muted empty">No invoices match these filters.</p>
      ) : (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                <SortHeader {...th} label="Invoice" column="number" />
                <SortHeader {...th} label="Date" column="date" />
                <SortHeader {...th} label="Customer" column="customer" />
                <SortHeader {...th} label="Order" column="order" />
                <SortHeader {...th} label="Items" column="items" />
                <SortHeader
                  {...th}
                  label="Amount"
                  column="amount"
                  className="text-right"
                />
                <SortHeader {...th} label="Status" column="status" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.number}</td>
                  <td>{formatDateTime(row.date, timeZone)}</td>
                  <td>
                    {row.order.user.name ?? "No name"}
                    <br />
                    <span className="muted">
                      {maskEmail(row.order.user.email)}
                    </span>
                  </td>
                  <td>
                    <Link href={`/orders/${row.order.id}`}>
                      {orderRef(row.order.id)}
                    </Link>
                  </td>
                  <td>{row.items}</td>
                  <td className="text-right">
                    {formatMoney(row.amount, row.order.currency)}
                  </td>
                  <td>
                    <Badge
                      variant={row.status === "Paid" ? "success" : "neutral"}
                    >
                      {row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      )}
      <Pagination
        basePath="/invoices"
        values={values}
        page={page}
        total={found.length}
      />
    </>
  );
}
