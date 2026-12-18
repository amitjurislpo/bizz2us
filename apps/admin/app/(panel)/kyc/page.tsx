import { prisma, type Prisma } from "@bizz2us/db";
import { Badge, Button, Input, Select, Table, TableContainer } from "@bizz2us/ui";
import Link from "next/link";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import { parseSort, sortQuery } from "../../../src/lib/sort";
import { Pagination } from "../orders/pagination";
import { requirePermission } from "../../../src/lib/guard";
import {
  KYC_BADGE,
  kycLabel,
  kycWhere,
  orderRef,
  parseKycFilters,
} from "../../../src/lib/kyc";
import { maskEmail } from "../../../src/lib/mask";
import { parseListParams } from "../../../src/lib/page";
import { formatDateTime } from "../../../src/lib/datetime";
import { getAdminTimeZone } from "../../../src/lib/timezone";

type SearchParams = Record<string, string | string[] | undefined>;

const COLUMNS = [
  "uploaded",
  "requirement",
  "customer",
  "order",
  "status",
] as const;

function orderBy(
  key: (typeof COLUMNS)[number],
  dir: "asc" | "desc",
): Prisma.KycDocumentOrderByWithRelationInput {
  if (key === "requirement") return { docType: dir };
  if (key === "customer") return { order: { user: { email: dir } } };
  if (key === "order") return { orderId: dir };
  if (key === "status") return { status: dir };
  return { createdAt: dir };
}

export default async function KycQueuePage({
  searchParams,
}: Readonly<{ searchParams: Promise<SearchParams> }>) {
  await requirePermission("REVIEW_KYC");
  const timeZone = await getAdminTimeZone();
  const params = await searchParams;
  const filters = parseKycFilters(params);
  const { q, page, skip, take } = parseListParams(params);
  const where: Prisma.KycDocumentWhereInput = kycWhere(filters);
  if (q) {
    const match = { contains: q, mode: "insensitive" as const };
    where.OR = [
      { docType: match },
      { orderId: { endsWith: q.replace(/^#/, "").toLowerCase() } },
      { order: { user: { email: match } } },
      { order: { user: { name: match } } },
    ];
  }
  // The queue starts oldest first, so nothing waits forever.
  const sort = parseSort(params, COLUMNS, { key: "uploaded", dir: "asc" });
  const values = {
    q,
    status: filters.status,
    docType: filters.docType,
    ...sortQuery(sort),
  };
  const th = { sort, values, basePath: "/kyc" };

  const [documents, total, requirements] = await Promise.all([
    prisma.kycDocument.findMany({
      where,
      orderBy: orderBy(sort.key, sort.dir),
      skip,
      take,
      select: {
        id: true,
        docType: true,
        status: true,
        createdAt: true,
        orderId: true,
        order: { select: { user: { select: { email: true } } } },
      },
    }),
    prisma.kycDocument.count({ where }),
    prisma.kycRequirement.findMany({
      orderBy: { label: "asc" },
      select: { docType: true, label: true },
    }),
  ]);

  const labels = new Map(
    requirements.map((item) => [item.docType, item.label]),
  );
  return (
    <>
      <h1>KYC review</h1>
      <form className="kyc-filters" method="get">
        <SortFields sort={sort} />
        <Input
          label="Search"
          name="q"
          defaultValue={q}
          placeholder="Customer, order or requirement"
          maxLength={100}
        />
        <Select label="Status" name="status" defaultValue={filters.status}>
          <option value="PENDING">Waiting for review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="ALL">All</option>
        </Select>
        <Select
          label="Requirement"
          name="docType"
          defaultValue={filters.docType}
        >
          <option value="">All requirements</option>
          {[...labels].map(([docType, label]) => (
            <option key={docType} value={docType}>
              {label}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>

      {documents.length === 0 ? (
        <p className="muted">No documents match these filters.</p>
      ) : (
        <TableContainer>
          <Table>
            <thead>
              <tr>
                <SortHeader {...th} label="Uploaded" column="uploaded" />
                <SortHeader {...th} label="Requirement" column="requirement" />
                <SortHeader {...th} label="Customer" column="customer" />
                <SortHeader {...th} label="Order" column="order" />
                <SortHeader {...th} label="Status" column="status" />
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id}>
                  <td>{formatDateTime(doc.createdAt, timeZone)}</td>
                  <td>{labels.get(doc.docType) ?? doc.docType}</td>
                  <td>{maskEmail(doc.order.user.email)}</td>
                  <td>{orderRef(doc.orderId)}</td>
                  <td>
                    <Badge variant={KYC_BADGE[doc.status]}>
                      {kycLabel(doc.status)}
                    </Badge>
                  </td>
                  <td>
                    <Link href={`/kyc/${doc.id}`}>Review</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableContainer>
      )}

      <Pagination basePath="/kyc" values={values} page={page} total={total} />
    </>
  );
}
