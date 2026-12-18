import { hasPermission } from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import { Badge, Button, Input, Select, Table, TableContainer } from "@bizz2us/ui";
import Link from "next/link";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import { formatDateTime } from "../../../src/lib/datetime";
import { requirePermission } from "../../../src/lib/guard";
import { maskEmail } from "../../../src/lib/mask";
import { orderRef } from "../../../src/lib/orders-status";
import { parseListParams } from "../../../src/lib/page";
import { parseSort, sortQuery, sortRows } from "../../../src/lib/sort";
import { getAdminTimeZone } from "../../../src/lib/timezone";
import { Pagination } from "../orders/pagination";

export const metadata = { title: "Documents" };

const COLUMNS = [
  "document",
  "source",
  "customer",
  "order",
  "status",
  "date",
] as const;

const STATUS = {
  PENDING: { label: "Waiting for review", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  DELIVERED: { label: "Delivered", tone: "info" },
} as const;

const SOURCE = { team: "Sent to customer", customer: "Uploaded by customer" };

/** Files we sent to customers and files they uploaded for KYC, in one list. */
async function loadDocuments() {
  const order = {
    select: { id: true, user: { select: { name: true, email: true } } },
  };
  const [deliverables, uploads, requirements] = await Promise.all([
    prisma.deliverable.findMany({
      select: { id: true, type: true, createdAt: true, order },
    }),
    prisma.kycDocument.findMany({
      select: {
        id: true,
        docType: true,
        status: true,
        createdAt: true,
        order,
      },
    }),
    prisma.kycRequirement.findMany({
      select: { docType: true, label: true },
    }),
  ]);
  const labels = new Map(
    requirements.map((item) => [item.docType, item.label]),
  );
  return [
    ...deliverables.map((item) => ({
      id: item.id,
      name: item.type,
      source: "team" as const,
      status: "DELIVERED" as const,
      date: item.createdAt,
      order: item.order,
    })),
    ...uploads.map((item) => ({
      id: item.id,
      name: labels.get(item.docType) ?? item.docType,
      source: "customer" as const,
      status: item.status,
      date: item.createdAt,
      order: item.order,
    })),
  ];
}

export default async function DocumentsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const admin = await requirePermission("VIEW_ORDERS");
  const timeZone = await getAdminTimeZone();
  const params = await searchParams;
  const { q, page, skip, take } = parseListParams(params);
  const source =
    params.source === "team" || params.source === "customer"
      ? params.source
      : "";
  const sort = parseSort(params, COLUMNS, { key: "date", dir: "desc" });
  const values = { q, source, ...sortQuery(sort) };
  const th = { sort, values, basePath: "/documents" };

  const term = q.toLowerCase().replace(/^#/, "");
  const found = (await loadDocuments()).filter(
    (doc) =>
      (!source || doc.source === source) &&
      (!term ||
        [doc.name, doc.order.user.name, doc.order.user.email, doc.order.id]
          .join(" ")
          .toLowerCase()
          .includes(term)),
  );
  const rows = sortRows(
    found,
    (doc) => {
      if (sort.key === "document") return doc.name;
      if (sort.key === "source") return SOURCE[doc.source];
      if (sort.key === "customer") return doc.order.user.name;
      if (sort.key === "order") return doc.order.id;
      if (sort.key === "status") return STATUS[doc.status].label;
      return doc.date;
    },
    sort.dir,
  ).slice(skip, skip + take);
  const canReview = hasPermission(admin.role, "REVIEW_KYC");

  return (
    <>
      <h1>Documents</h1>
      <p className="muted">
        Every file in one place: what the team sent to customers and what
        customers uploaded. To send a new document, open the order.
      </p>
      <form method="get" className="filters">
        <SortFields sort={sort} />
        <Input
          label="Search"
          name="q"
          defaultValue={q}
          placeholder="Document, customer or order"
          maxLength={100}
        />
        <Select label="Source" name="source" defaultValue={source}>
          <option value="">All documents</option>
          <option value="team">{SOURCE.team}</option>
          <option value="customer">{SOURCE.customer}</option>
        </Select>
        <div className="filter-actions">
          <Button type="submit">Filter</Button>
          <Link href="/documents">Clear</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="muted empty">No documents match these filters.</p>
      ) : (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                <SortHeader {...th} label="Document" column="document" />
                <SortHeader {...th} label="Source" column="source" />
                <SortHeader {...th} label="Customer" column="customer" />
                <SortHeader {...th} label="Order" column="order" />
                <SortHeader {...th} label="Status" column="status" />
                <SortHeader {...th} label="Date" column="date" />
              </tr>
            </thead>
            <tbody>
              {rows.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    {doc.source === "customer" && canReview ? (
                      <Link href={`/kyc/${doc.id}`}>{doc.name}</Link>
                    ) : (
                      doc.name
                    )}
                  </td>
                  <td>{SOURCE[doc.source]}</td>
                  <td>
                    {doc.order.user.name ?? "No name"}
                    <br />
                    <span className="muted">
                      {maskEmail(doc.order.user.email)}
                    </span>
                  </td>
                  <td>
                    <Link href={`/orders/${doc.order.id}`}>
                      {orderRef(doc.order.id)}
                    </Link>
                  </td>
                  <td>
                    <Badge variant={STATUS[doc.status].tone}>
                      {STATUS[doc.status].label}
                    </Badge>
                  </td>
                  <td>{formatDateTime(doc.date, timeZone)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      )}
      <Pagination
        basePath="/documents"
        values={values}
        page={page}
        total={found.length}
      />
    </>
  );
}
