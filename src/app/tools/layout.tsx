import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "All Free Online Tools – Photo, Document & Design Utilities",
  description:
    "Browse 19 free browser-based tools for passport photos, ID card cropping, image resizing, PDF cleanup, resumes, question papers, and printable designs.",
  keywords: [
    "all free online utilities",
    "print ready designs tools",
    "free online tools catalog",
    "photo and document utilities",
    "aadhaar pan card cropper",
    "passport photo studio online",
  ],
  alternates: {
    canonical: "/tools",
  },
  openGraph: {
    title: "All Free Online Tools – Photo, Document & Design Utilities | Print Ready Designs",
    description:
      "Browse 19 free browser-based tools for passport photos, ID card cropping, image resizing, PDF cleanup, resumes, question papers, and printable designs.",
    url: "/tools",
    siteName: "Print Ready Designs",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "All Free Online Tools | Print Ready Designs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "All Free Online Tools – Photo, Document & Design Utilities | Print Ready Designs",
    description:
      "Browse 19 free browser-based tools for passport photos, ID card cropping, image resizing, PDF cleanup, resumes, question papers, and printable designs.",
    images: ["/og-image.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
