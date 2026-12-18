import { prisma } from "@bizz2us/db";
import {
  ordersByService,
  ordersByState,
  DETAILS_STALE_DAYS,
  STATE_STALE_DAYS,
  revenueBuckets,
  DEFAULT_RANGE,
  type Period,
} from "./dashboard";

const num = (value: { toString(): string } | null | undefined): number =>
  value ? Number(value.toString()) : 0;

/** A fixed range runs up to now; only a picked range has an upper limit. */
function createdIn(period: Period) {
  return {
    gte: period.start,
    ...(period.custom ? { lt: period.end } : {}),
  };
}

/** Counts shown as badges in the sidebar. Cheap, runs for every page. */
export async function loadNavBadges(now = new Date()) {
  const since = new Date(now.getTime() - DEFAULT_RANGE * 24 * 60 * 60 * 1000);
  const [paidOrders, kycWaiting] = await Promise.all([
    prisma.order.count({ where: { paidAt: { gte: since } } }),
    prisma.kycDocument.count({ where: { status: "PENDING" } }),
  ]);
  return { paidOrders, kycWaiting };
}

/** Every number on the dashboard, in a fixed small set of queries (no per-row queries). */
export async function loadDashboard(period: Period, now = new Date()) {
  const inPeriod = createdIn(period);

  const [
    orders,
    payments,
    prevRevenue,
    detailsPending,
    detailsOverdue,
    stateOverdue,
    kycPending,
    kycOldest,
    failedPayments,
    stateFees,
    latest,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: inPeriod },
      select: {
        status: true,
        paidAt: true,
        company: { select: { state: true } },
        items: {
          select: {
            nameSnapshot: true,
            catalogItem: { select: { slug: true } },
          },
        },
      },
    }),
    prisma.payment.findMany({
      where: { status: "SUCCEEDED", createdAt: inPeriod },
      select: { createdAt: true, amount: true },
    }),
    prisma.payment.aggregate({
      where: {
        status: "SUCCEEDED",
        createdAt: { gte: period.prevStart, lt: period.start },
      },
      _sum: { amount: true },
    }),
    prisma.order.count({ where: { status: "DETAILS_PENDING" } }),
    prisma.order.count({
      where: staleWhere("DETAILS_PENDING", now, DETAILS_STALE_DAYS),
    }),
    prisma.order.count({
      where: staleWhere("FILING_SUBMITTED", now, STATE_STALE_DAYS),
    }),
    prisma.kycDocument.count({ where: { status: "PENDING" } }),
    prisma.kycDocument.aggregate({
      where: { status: "PENDING" },
      _min: { createdAt: true },
    }),
    prisma.payment.count({
      where: { status: "FAILED", createdAt: inPeriod },
    }),
    prisma.stateFee.findMany({
      orderBy: { state: "asc" },
      select: { state: true, active: true },
    }),
    prisma.order.findMany({
      where: { status: { not: "DRAFT" } },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        createdAt: true,
        status: true,
        kind: true,
        totalUsd: true,
        user: { select: { name: true, email: true, country: true } },
        assignedTo: { select: { name: true, email: true } },
        company: { select: { state: true } },
        items: {
          take: 1,
          orderBy: { id: "asc" },
          select: { nameSnapshot: true },
        },
      },
    }),
  ]);

  const paidInPeriod = orders.filter((o) => o.paidAt);
  const revenue = payments.reduce((sum, p) => sum + num(p.amount), 0);
  const stateRows = orders
    .filter((o) => o.status !== "DRAFT")
    .map((o) => ({ state: o.company?.state ?? null }));
  const stateCountsByCode = new Map(
    ordersByState(stateRows, 99).map((r) => [r.state, r.count]),
  );

  return {
    period,
    statuses: orders.map((o) => o.status as string),
    revenue,
    prevRevenue: num(prevRevenue._sum.amount),
    weekly: revenueBuckets(
      payments.map((p) => ({ at: p.createdAt, amount: num(p.amount) })),
      period,
    ),
    paidOrders: paidInPeriod.length,
    paidCompleted: paidInPeriod.filter((o) => o.status === "COMPLETED").length,
    detailsPending,
    kycPending,
    kycOldest: kycOldest._min.createdAt,
    stale: { detailsOverdue, stateOverdue },
    failedPayments,
    byState: ordersByState(stateRows),
    byService: ordersByService(
      orders
        .filter((o) => o.status !== "DRAFT")
        .map((o) => ({
          items: o.items.map((i) => ({
            // Lines of deleted catalog items have no slug; their name snapshot is used.
            slug: i.catalogItem?.slug ?? "",
            name: i.nameSnapshot,
          })),
        })),
    ),
    states: stateFees.map((s) => ({
      code: s.state as string,
      active: s.active,
      orders: stateCountsByCode.get(s.state) ?? 0,
    })),
    latest: latest.map((o) => ({
      id: o.id,
      createdAt: o.createdAt,
      status: o.status as string,
      kind: o.kind as string,
      amount: num(o.totalUsd),
      customer: o.user.name?.trim() || o.user.email,
      country: o.user.country,
      service: o.items[0]?.nameSnapshot ?? o.kind,
      state: o.company?.state ?? null,
      assignedTo: o.assignedTo
        ? o.assignedTo.name?.trim() || o.assignedTo.email
        : null,
    })),
  };
}

/**
 * Orders in this status for more than `days`: the last status change is older than the cutoff
 * (orders with no recorded change fall back to their last-updated time).
 */
function staleWhere(
  status: "DETAILS_PENDING" | "FILING_SUBMITTED",
  now: Date,
  days: number,
) {
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    status,
    OR: [
      {
        statusChanges: { some: {} },
        NOT: { statusChanges: { some: { at: { gte: cutoff } } } },
      },
      { statusChanges: { none: {} }, updatedAt: { lt: cutoff } },
    ],
  };
}

export type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;

/** Orders created in the period, for the dashboard CSV export. */
export async function loadOrdersForExport(period: Period, limit: number) {
  return prisma.order.findMany({
    where: { createdAt: createdIn(period) },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      user: { select: { email: true, name: true, country: true } },
      company: { select: { name: true, state: true, entityType: true } },
    },
  });
}
