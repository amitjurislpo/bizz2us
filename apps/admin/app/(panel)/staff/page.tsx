import { prisma, type Prisma } from "@juris/db";
import { Button, Card, Input, Table, TableContainer } from "@juris/ui";
import { SortFields, SortHeader } from "../../../src/components/SortHeader";
import { parseSort, sortQuery } from "../../../src/lib/sort";
import { parseListParams } from "../../../src/lib/page";
import { Pagination } from "../orders/pagination";
import { isBlocked } from "../../../src/lib/lockout";
import { requirePermission, requireRecentAuth } from "../../../src/lib/guard";
import { CreateStaffForm, StaffRowCells } from "./staff-forms";
import { formatDateTime } from "../../../src/lib/datetime";
import { getAdminTimeZone } from "../../../src/lib/timezone";

const COLUMNS = ["person", "role", "status", "created"] as const;
const FIELDS = {
  person: "name",
  role: "role",
  status: "status",
  created: "createdAt",
} as const;

export default async function StaffPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  await requirePermission("MANAGE_ADMIN_USERS");
  const admin = await requireRecentAuth("/staff");
  const timeZone = await getAdminTimeZone();

  const params = await searchParams;
  const { q, page, skip, take } = parseListParams(params);
  const sort = parseSort(params, COLUMNS, { key: "person", dir: "asc" });
  const values = { q, ...sortQuery(sort) };
  const th = { sort, values, basePath: "/staff" };

  const where: Prisma.UserWhereInput = {
    role: { in: ["STAFF", "SUPER_ADMIN"] },
  };
  if (q) {
    const match = { contains: q, mode: "insensitive" as const };
    where.OR = [{ email: match }, { name: match }];
  }
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ [FIELDS[sort.key]]: sort.dir }, { email: "asc" }],
      skip,
      take,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  const locks = await prisma.adminLoginLock.findMany({
    where: { email: { in: users.map((user) => user.email) } },
  });
  const lockedEmails = new Set(
    locks
      .filter((lock) =>
        isBlocked(
          { failures: lock.failures, lockedUntil: lock.lockedUntil },
          new Date(),
        ),
      )
      .map((lock) => lock.email),
  );

  return (
    <div className="stack">
      <h1>Staff</h1>
      <p className="mg-note" role="note">
        Staff sign in with email, password and a code we email to them. You
        cannot demote or disable yourself, and one active super admin must
        always remain. Staff work on orders, customers, KYC, documents and
        notes. Super admins can also change settings, manage staff and export
        data.
      </p>

      <Card solid className="mg-card">
        <h2 className="mg-card-title">Add a staff user</h2>
        <p className="muted">
          A strong temporary password is generated and shown once, right after
          you create the account. Staff can change it with "Forgot password".
        </p>
        <CreateStaffForm />
      </Card>

      <form className="filters" method="get">
        <SortFields sort={sort} />
        <Input
          label="Search name or email"
          name="q"
          defaultValue={q}
          maxLength={100}
        />
        <Button type="submit">Search</Button>
      </form>

      <TableContainer>
        <Table>
          <thead>
            <tr>
              <SortHeader {...th} label="Person" column="person" />
              <SortHeader {...th} label="Role" column="role" />
              <SortHeader {...th} label="Status" column="status" />
              <SortHeader {...th} label="Created" column="created" />
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              if (user.role !== "STAFF" && user.role !== "SUPER_ADMIN") {
                return null;
              }
              return (
                <tr key={user.id}>
                  <td>
                    {user.name ?? "No name"}
                    <br />
                    <span className="muted">{user.email}</span>
                  </td>
                  <StaffRowCells
                    userId={user.id}
                    role={user.role}
                    active={user.status === "ACTIVE"}
                    isSelf={user.id === admin.id}
                    locked={lockedEmails.has(user.email)}
                    created={formatDateTime(user.createdAt, timeZone)}
                  />
                </tr>
              );
            })}
          </tbody>
        </Table>
      </TableContainer>
      <Pagination basePath="/staff" values={values} page={page} total={total} />
    </div>
  );
}
