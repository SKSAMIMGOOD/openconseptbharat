import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy & Zero-Upload File Architecture",
  description:
    "Read how Print Ready Designs processes uploaded documents and photos locally in browser memory, alongside our third-party hosting, font, and AdSense disclosures.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy Policy & Zero-Upload File Architecture | Print Ready Designs",
    description:
      "Read how Print Ready Designs processes uploaded documents and photos locally in browser memory, alongside our third-party hosting, font, and AdSense disclosures.",
    url: "/privacy",
    siteName: "Print Ready Designs",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Privacy Policy | Print Ready Designs" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy & Zero-Upload File Architecture | Print Ready Designs",
    description:
      "Read how Print Ready Designs processes uploaded documents and photos locally in browser memory, alongside our third-party hosting, font, and AdSense disclosures.",
    images: ["/og-image.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
