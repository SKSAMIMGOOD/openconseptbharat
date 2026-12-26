import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Letterhead Maker Online – PDF & PNG Download",
  description:
    "Create professional letterheads with free editable templates, custom logos, brand colors and flexible paper sizes. Customize, download PDF or PNG, and print online.",
  alternates: {
    canonical: "/tools/letterhead-maker",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Free Letterhead Maker Online – PDF & PNG Download | Print Ready Designs",
    description:
      "Create professional letterheads with free editable templates, custom logos, brand colors and flexible paper sizes. Customize, download PDF or PNG, and print online.",
    url: "/tools/letterhead-maker",
    type: "website",
    siteName: "Print Ready Designs",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Free Letterhead Maker Online – PDF & PNG Download | Print Ready Designs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Letterhead Maker Online – PDF & PNG Download | Print Ready Designs",
    description:
      "Create professional letterheads with free editable templates, custom logos, brand colors and flexible paper sizes. Customize, download PDF or PNG, and print online.",
    images: ["/og-image.png"],
  },
};

export default function LetterheadMakerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
