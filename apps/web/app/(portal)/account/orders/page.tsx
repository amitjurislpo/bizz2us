import { requireUnlocked } from "../../../../src/lib/portal-access";
import { LocalTable } from "@bizz2us/ui";
import { prisma } from "@bizz2us/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "../../../../auth";
import {
  formatMoney,
  orderKindLabel,
  orderRef,
  orderStatusInfo,
} from "../../../../src/lib/portal";
import { formatDate } from "../../../../src/lib/datetime";
import { customerTimeZone } from "../../../../src/lib/portal-server";
import { PayButton } from "../pay-button";

export const metadata = { title: "My Orders | Bizz2US" };

export default async function OrdersPage() {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) redirect("/login?next=/account/orders");
  await requireUnlocked(session.user.id);

  const timeZone = await customerTimeZone(session.user.id);
  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      kind: true,
      status: true,
      totalUsd: true,
      currency: true,
      createdAt: true,
      company: { select: { name: true } },
    },
  });

  return (
    <div className="pt-stack">
      <div className="pt-pagehead">
        <h1>My Orders</h1>
        <p className="pt-muted">
          Everything you have ordered and where it stands.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="pt-card pt-empty">
          <p>No orders yet.</p>
          <Link className="pt-btn" href="/start?flow=start">
            Start a new order
          </Link>
        </div>
      ) : (
        <LocalTable
          columns={[
            { label: "Order" },
            { label: "Service" },
            { label: "Company" },
            { label: "Status" },
            { label: "Total" },
            { label: "Date" },
          ]}
          empty="No orders yet."
          rows={orders.map((order) => {
            const status = orderStatusInfo(order.status);
            const date = formatDate(order.createdAt, timeZone);
            const total = formatMoney(order.totalUsd, order.currency);
            return {
              id: order.id,
              cells: [
                <Link href={`/account/orders/${order.id}`} key="order">
                  {orderRef(order.id)}
                </Link>,
                orderKindLabel(order.kind),
                order.company?.name ?? "—",
                <span key="status">
                  <span className="pt-badge" data-tone={status.tone}>
                    {status.label}
                  </span>
                  {order.status === "DRAFT" ? (
                    <PayButton label="Pay now" orderId={order.id} small />
                  ) : null}
                </span>,
                total,
                date,
              ],
              values: [
                orderRef(order.id),
                orderKindLabel(order.kind),
                order.company?.name,
                status.label,
                Number(order.totalUsd),
                order.createdAt,
              ],
              search: `${total} ${date}`,
            };
          })}
          searchLabel="Search orders"
          tableClass="pt-table"
          wrapClass="pt-tablewrap"
        />
      )}
    </div>
  );
}
