import { prisma } from "@juris/db";
import { Card } from "@juris/ui";
import { LocalTable, type LocalRow } from "../../../src/components/LocalTable";
import { canSeeWidget } from "../../../src/lib/dashboard";
import { requirePermission } from "../../../src/lib/guard";
import { formatMoney } from "../../../src/lib/orders-format";
import { getAdminTimeZone } from "../../../src/lib/timezone";

export const metadata = { title: "Reports" };

interface Month {
  orders: number;
  customers: number;
  revenue: number;
}

export default async function ReportsPage() {
  const admin = await requirePermission("VIEW_ORDERS");
  const showMoney = canSeeWidget(admin.role, "revenue");
  const timeZone = await getAdminTimeZone();

  const [orders, payments, customers, items] = await Promise.all([
    prisma.order.findMany({
      where: { status: { not: "DRAFT" } },
      select: { createdAt: true },
    }),
    prisma.payment.findMany({
      where: { status: "SUCCEEDED" },
      select: { createdAt: true, amount: true },
    }),
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      select: { createdAt: true },
    }),
    prisma.orderItem.findMany({
      where: { order: { status: { not: "DRAFT" } } },
      select: { nameSnapshot: true, qty: true, priceUsdSnapshot: true },
    }),
  ]);

  // "2026-12" in the admin's own time zone, so it sorts correctly as text.
  const monthKey = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
  });
  const months = new Map<string, Month>();
  const month = (date: Date) => {
    const key = monthKey.format(date).slice(0, 7);
    const row = months.get(key) ?? { orders: 0, customers: 0, revenue: 0 };
    months.set(key, row);
    return row;
  };
  for (const order of orders) month(order.createdAt).orders += 1;
  for (const user of customers) month(user.createdAt).customers += 1;
  for (const payment of payments) {
    month(payment.createdAt).revenue += Number(payment.amount);
  }

  const services = new Map<string, { sold: number; revenue: number }>();
  for (const item of items) {
    const row = services.get(item.nameSnapshot) ?? { sold: 0, revenue: 0 };
    row.sold += item.qty;
    row.revenue += Number(item.priceUsdSnapshot) * item.qty;
    services.set(item.nameSnapshot, row);
  }

  const monthName = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const money = (value: number) => (showMoney ? [formatMoney(value)] : []);
  const moneyValue = (value: number) => (showMoney ? [value] : []);
  const moneyColumn = showMoney ? [{ label: "Revenue", right: true }] : [];

  const monthRows: LocalRow[] = [...months]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, row]) => {
      const name = monthName.format(new Date(`${key}-15T00:00:00Z`));
      return {
        id: key,
        cells: [name, row.orders, row.customers, ...money(row.revenue)],
        values: [key, row.orders, row.customers, ...moneyValue(row.revenue)],
      };
    });
  const serviceRows: LocalRow[] = [...services]
    .sort(([, a], [, b]) => b.sold - a.sold)
    .map(([name, row]) => ({
      id: name,
      cells: [name, row.sold, ...money(row.revenue)],
      values: [name, row.sold, ...moneyValue(row.revenue)],
    }));

  return (
    <div className="stack">
      <h1>Reports</h1>
      <Card solid>
        <h2 className="card-title">By month</h2>
        <LocalTable
          columns={[
            { label: "Month" },
            { label: "Paid orders", right: true },
            { label: "New customers", right: true },
            ...moneyColumn,
          ]}
          rows={monthRows}
          searchLabel="Search month, for example 2026-12"
          empty="No orders yet."
        />
      </Card>
      <Card solid>
        <h2 className="card-title">By service</h2>
        <LocalTable
          columns={[
            { label: "Service" },
            { label: "Times sold", right: true },
            ...moneyColumn,
          ]}
          rows={serviceRows}
          searchLabel="Search service"
          empty="Nothing sold yet."
        />
      </Card>
    </div>
  );
}
