import { requireUnlocked } from "../../../../src/lib/portal-access";
import { LocalTable } from "@bizz2us/ui";
import { prisma } from "@bizz2us/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "../../../../auth";
import {
  formatMoney,
  orderRef,
  paymentStatusInfo,
} from "../../../../src/lib/portal";
import { formatDate } from "../../../../src/lib/datetime";
import { customerTimeZone } from "../../../../src/lib/portal-server";

export const metadata = { title: "Payments | Bizz2US" };

export default async function PaymentsPage() {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) redirect("/login?next=/account/payments");
  await requireUnlocked(session.user.id);

  const timeZone = await customerTimeZone(session.user.id);
  const payments = await prisma.payment.findMany({
    where: { order: { userId: session.user.id } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      amount: true,
      status: true,
      createdAt: true,
      providerRef: true,
      orderId: true,
      order: { select: { currency: true } },
    },
  });
  const paidTotal = payments
    .filter((payment) => payment.status === "SUCCEEDED")
    .reduce((sum, payment) => sum + Number(payment.amount.toString()), 0);

  return (
    <div className="pt-stack">
      <div className="pt-pagehead">
        <h1>Payments</h1>
        <p className="pt-muted">Every payment on your account.</p>
      </div>

      {payments.length === 0 ? (
        <div className="pt-card pt-empty">
          <p>No payments yet.</p>
        </div>
      ) : (
        <>
          <div className="pt-card pt-summary">
            <span className="pt-muted">Total paid</span>
            <strong>{formatMoney(paidTotal)}</strong>
          </div>
          <LocalTable
            columns={[
              { label: "Date" },
              { label: "Order" },
              { label: "Reference" },
              { label: "Amount" },
              { label: "Status" },
            ]}
            empty="No payments yet."
            rows={payments.map((payment) => {
              const info = paymentStatusInfo(payment.status);
              const date = formatDate(payment.createdAt, timeZone);
              const amount = formatMoney(
                payment.amount,
                payment.order.currency,
              );
              return {
                id: payment.id,
                cells: [
                  date,
                  <Link href={`/account/orders/${payment.orderId}`} key="order">
                    {orderRef(payment.orderId)}
                  </Link>,
                  payment.providerRef ?? "—",
                  amount,
                  <span className="pt-badge" data-tone={info.tone} key="status">
                    {info.label}
                  </span>,
                ],
                values: [
                  payment.createdAt,
                  orderRef(payment.orderId),
                  payment.providerRef,
                  Number(payment.amount),
                  info.label,
                ],
                search: `${date} ${amount}`,
              };
            })}
            searchLabel="Search payments"
            tableClass="pt-table"
            wrapClass="pt-tablewrap"
          />
        </>
      )}
    </div>
  );
}
