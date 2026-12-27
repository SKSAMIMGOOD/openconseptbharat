import type { Metadata } from "next";
import { generateToolMetadata } from "@/constants/tool-seo";

export const metadata: Metadata = generateToolMetadata("voter-id-card-crop");

export default function VoterIdCardCropLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
