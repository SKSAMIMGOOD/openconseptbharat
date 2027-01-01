import type { MetadataRoute } from "next";
import { TOOLS } from "../constants/tools.ts";
import { GUIDES } from "../constants/guides.ts";
import { SITE_URL } from "../lib/seo/structured-data.ts";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
  // Stable release timestamp so crawlers do not receive misleading fresh dates on every request
  const defaultLastModified = new Date("2026-12-23T00:00:00.000Z");

  const coreRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: defaultLastModified,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: defaultLastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/guides`,
      lastModified: defaultLastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: defaultLastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: defaultLastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: defaultLastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: defaultLastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const toolRoutes: MetadataRoute.Sitemap = TOOLS.map((tool) => ({
    url: `${baseUrl}${tool.route}`,
    lastModified:
      tool.id === "resume-maker"
        ? new Date("2027-01-01T00:00:00.000Z")
        : defaultLastModified,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const dedicatedLandingRoutes: MetadataRoute.Sitemap = [
    "/tools/voter-id-card-crop",
    "/tools/wedding-card-maker",
    "/tools/visiting-card-maker",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: defaultLastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const guideRoutes: MetadataRoute.Sitemap = GUIDES.map((guide) => ({
    url: `${baseUrl}/guides/${guide.slug}`,
    lastModified: new Date(guide.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...coreRoutes, ...toolRoutes, ...dedicatedLandingRoutes, ...guideRoutes];
}
