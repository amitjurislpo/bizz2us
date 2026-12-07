import type { Metadata } from "next";
import { preload } from "react-dom";
import { FinalPage } from "../../components/marketing/final/Shell";
import { FINAL_PAGES } from "../../components/marketing/final/generated";
import { HERO_PHOTO_SRC } from "../../components/marketing/hero/photo-markup";

export const metadata: Metadata = {
  title: "Go global from anywhere. Launch in the US. | Juris Consultants USA",
  description:
    "Form your US LLC or C-Corp from anywhere, with EIN, bank account and compliance handled end-to-end by certified professionals.",
};

export default function Page() {
  return <FinalPage html={FINAL_PAGES.home} page="home" />;
}
