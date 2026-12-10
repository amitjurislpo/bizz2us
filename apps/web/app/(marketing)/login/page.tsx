import type { Metadata } from "next";
import { AuthScreen } from "./AuthScreen";

export const metadata: Metadata = {
  title: "Log in | Juris Consultants USA",
  description: "Log in to see your orders, company details and documents.",
  robots: { index: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return <AuthScreen mode="login" nextParam={(await searchParams).next} />;
}
