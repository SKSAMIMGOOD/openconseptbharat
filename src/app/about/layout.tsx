import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Print Ready Designs – Browser-Based Document & Photo Tools",
  description:
    "Learn how Print Ready Designs delivers free passport photo, ID card cropping, PDF, and design tools directly in your browser without uploading your files.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About Print Ready Designs – Browser-Based Document & Photo Tools",
    description:
      "Learn how Print Ready Designs delivers free passport photo, ID card cropping, PDF, and design tools directly in your browser without uploading your files.",
    url: "/about",
    siteName: "Print Ready Designs",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "About Print Ready Designs" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Print Ready Designs – Browser-Based Document & Photo Tools",
    description:
      "Learn how Print Ready Designs delivers free passport photo, ID card cropping, PDF, and design tools directly in your browser without uploading your files.",
    images: ["/og-image.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
