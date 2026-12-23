import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free School & College Project Cover Maker Online",
  description:
    "Create school project front pages, college assignment covers and practical file covers online. Customize A4 templates and download print-ready PDF or PNG files for free.",
  alternates: {
    canonical: "/tools/project-cover-maker",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Free School & College Project Cover Maker Online | Print Ready Designs",
    description:
      "Create school project front pages, college assignment covers and practical file covers online. Customize A4 templates and download print-ready PDF or PNG files for free.",
    url: "/tools/project-cover-maker",
    type: "website",
    siteName: "Print Ready Designs",
    images: [
      {
        url: "/tools/project-cover-maker/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Free School & College Project Cover Maker Online | Print Ready Designs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free School & College Project Cover Maker Online | Print Ready Designs",
    description:
      "Create school project front pages, college assignment covers and practical file covers online. Customize A4 templates and download print-ready PDF or PNG files for free.",
    images: ["/tools/project-cover-maker/opengraph-image"],
  },
};

export default function ProjectCoverMakerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
