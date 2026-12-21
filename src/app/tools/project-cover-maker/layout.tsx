import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free School & College Project Cover Maker Online",
  description:
    "Create school and college project cover pages online for free. Customize templates, borders, photos and text in 15 languages. Download print-ready PDF or PNG.",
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
      "Create school and college project cover pages online for free. Customize templates, borders, photos and text in 15 languages. Download print-ready PDF or PNG.",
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
      "Create school and college project cover pages online for free. Customize templates, borders, photos and text in 15 languages. Download print-ready PDF or PNG.",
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
