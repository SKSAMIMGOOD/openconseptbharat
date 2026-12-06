import type { Metadata } from "next";
import { generateToolMetadata } from "@/constants/tool-seo";

export const metadata: Metadata = generateToolMetadata("bulk-card-crop");

export default function BulkCardCropLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
