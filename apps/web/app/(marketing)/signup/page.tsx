import type { Metadata } from "next";
import { AuthScreen } from "../login/AuthScreen";

export const metadata: Metadata = {
  title: "Sign up | Juris Consultants USA",
  description: "Create your Juris Consultants USA account.",
  robots: { index: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return <AuthScreen mode="signup" nextParam={(await searchParams).next} />;
}
