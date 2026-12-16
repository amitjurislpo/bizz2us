import { writeAudit } from "../../../../src/lib/audit";
import {
  customPeriod,
  parseCustomRange,
  parseRange,
  periodFor,
} from "../../../../src/lib/dashboard";
import { loadOrdersForExport } from "../../../../src/lib/dashboard-data";
import { dayInZone } from "../../../../src/lib/datetime";
import { csvResponse, toCsv } from "../../../../src/lib/export-csv";
import { requirePermission } from "../../../../src/lib/guard";
import { getAdminTimeZone } from "../../../../src/lib/timezone";
import { EXPORT_ROW_LIMIT } from "../limits";

/** CSV of the orders created in the dashboard's date range. Super admin only. */
export async function GET(request: Request): Promise<Response> {
  const admin = await requirePermission("EXPORT_DATA");
  const query = new URL(request.url).searchParams;
  const now = new Date();
  const timeZone = await getAdminTimeZone();
  const custom = parseCustomRange(
    query.get("from") ?? undefined,
    query.get("to") ?? undefined,
    dayInZone(now, timeZone),
  );
  const period = custom
    ? customPeriod(custom, timeZone)
    : periodFor(now, parseRange(query.get("range") ?? ""));
  const { days } = period;
  const name = custom ? `${custom.from}-to-${custom.to}` : `last-${days}-days`;
  const orders = await loadOrdersForExport(period, EXPORT_ROW_LIMIT);
  const csv = toCsv(
    [
      "Order ID",
      "Created",
      "Paid",
      "Status",
      "Kind",
      "Total",
      "Currency",
      "Customer email",
      "Customer name",
      "Customer country",
      "Company",
      "State",
    ],
    orders.map((o) => [
      o.id,
      o.createdAt,
      o.paidAt,
      o.status,
      o.kind,
      o.totalUsd.toFixed(2),
      o.currency,
      o.user.email,
      o.user.name,
      o.user.country,
      o.company?.name,
      o.company?.state,
    ]),
  );
  await writeAudit({
    actorId: admin.id,
    action: "EXPORT_ORDERS",
    entity: "Export",
    entityId: custom ? `dashboard-${name}` : `dashboard-${days}d`,
    meta: { rows: orders.length, days, ...custom },
  });
  return csvResponse(
    custom
      ? `orders-${name}.csv`
      : `orders-${name}-${now.toISOString().slice(0, 10)}.csv`,
    csv,
  );
}
