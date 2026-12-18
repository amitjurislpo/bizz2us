import { prisma } from "@bizz2us/db";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "../../../../auth";

/** Link from the "verify your email" message sent when an account is created in the start flow. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const email = (url.searchParams.get("email") ?? "").trim().toLowerCase();
  const token = url.searchParams.get("token") ?? "";
  const done = (state: "ok" | "invalid") =>
    NextResponse.redirect(new URL(`/account/dashboard?verified=${state}`, url));
  if (!email || !token) return done("invalid");

  // Only the signed-in account itself may confirm. Anyone else signs in with an emailed code
  // first, which also removes a password set by somebody who does not own the address.
  const session = await auth();
  if (session?.user?.email?.toLowerCase() !== email) {
    const login = new URL("/login", url);
    login.searchParams.set("next", url.pathname + url.search);
    return NextResponse.redirect(login);
  }

  const identifier = `verify-email:${email}`;
  const hashed = createHash("sha256").update(token).digest("hex");
  const consumed = await prisma.verificationToken.deleteMany({
    where: { identifier, token: hashed, expires: { gt: new Date() } },
  });
  if (consumed.count !== 1) return done("invalid");
  await prisma.user.updateMany({
    where: { email, emailVerified: null },
    data: { emailVerified: new Date() },
  });
  return done("ok");
}
