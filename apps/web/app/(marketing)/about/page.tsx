import type { Metadata } from "next";
import { FinalPage } from "../../../components/marketing/final/Shell";
import { FINAL_PAGES } from "../../../components/marketing/final/generated";
import "./about.css";
import { ABOUT_CONFIRMED } from "./confirmed";

export const metadata: Metadata = {
  title: "About Juris Consultants USA | US Company Formation Team",
  description:
    "Meet the in-house team behind Juris Consultants USA. 7+ years in corporate and secretarial work, now helping founders form and run US companies.",
};

/** Keeps a <!--if:cN-->…<!--/if--> block only when that item is confirmed. */
function applyConfirmed(html: string): string {
  return html.replace(
    /<!--if:(\w+)-->([\s\S]*?)<!--\/if-->/g,
    (_all, key: string, body: string) => (ABOUT_CONFIRMED[key] ? body : ""),
  );
}

export default function Page() {
  return (
    <FinalPage html={applyConfirmed(FINAL_PAGES.about ?? "")} page="about" />
  );
}
