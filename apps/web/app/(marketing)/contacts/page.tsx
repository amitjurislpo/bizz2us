import type { Metadata } from "next";
import { FinalPage } from "../../../components/marketing/final/Shell";
import { FINAL_PAGES } from "../../../components/marketing/final/generated";

export const metadata: Metadata = {
  title: "Contact | Bizz2US",
  description: "Send a message to our US formation team. We reply within our working hours.",
};

export default function Page() {
  return <FinalPage html={FINAL_PAGES.contact} page="contact" />;
}
