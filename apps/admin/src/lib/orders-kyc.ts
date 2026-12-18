import { prisma } from "@bizz2us/db";

/** The documents customers must upload (admin settings, "KYC documents"). */
export function requiredKycDocuments(): Promise<
  { docType: string; label: string }[]
> {
  return prisma.kycRequirement.findMany({
    where: { active: true, appliesTo: "OWNER" },
    orderBy: { label: "asc" },
    select: { docType: true, label: true },
  });
}
