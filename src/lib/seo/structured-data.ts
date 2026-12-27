import type { ToolMetadata } from "@/types/tools";
import { getToolSeoData } from "../../constants/tool-seo.ts";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.printreadydesigns.in";

export function getWebsiteStructuredData(baseUrl = SITE_URL) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        "url": baseUrl,
        "name": "Print Ready Designs",
        "description":
          "Free browser-based tools for passport photos, Aadhaar & PAN card cropping, image resizing, document straightening, resumes, and printable designs. Zero file uploads.",
        "publisher": {
          "@id": `${baseUrl}/#organization`,
        },
      },
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        "name": "Print Ready Designs",
        "url": baseUrl,
        "logo": {
          "@type": "ImageObject",
          "url": `${baseUrl}/tab_logo1.png`,
          "width": 50,
          "height": 50,
        },
        "contactPoint": {
          "@type": "ContactPoint",
          "email": "socialmediasamim@gmail.com",
          "contactType": "customer support",
        },
      },
    ],
  };
}

export function getToolSoftwareApplicationData(tool: ToolMetadata, baseUrl = SITE_URL) {
  const isQuestionPaperMaker = tool.id === "question-paper-maker";
  const isProjectCoverMaker = tool.id === "project-cover-maker";
  const isLetterheadMaker = tool.id === "letterhead-maker";
  const isFamilyTreeMaker = tool.id === "family-tree-maker";
  const isDesignApp =
    isProjectCoverMaker ||
    isLetterheadMaker ||
    tool.id === "design-studio" ||
    tool.id === "bulk-id-card-maker";
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    ...(isQuestionPaperMaker || isProjectCoverMaker || isLetterheadMaker || isFamilyTreeMaker
      ? { "@id": `${baseUrl}${tool.route}#software` }
      : {}),
    "name": tool.name,
    "operatingSystem": "All modern web browsers (Chrome, Edge, Firefox, Safari)",
    "applicationCategory": isQuestionPaperMaker
      ? "EducationalApplication"
      : isDesignApp
        ? "DesignApplication"
        : tool.category === "utilities"
          ? "BusinessApplication"
          : "MultimediaApplication",
    "isAccessibleForFree": true,
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": isQuestionPaperMaker || isProjectCoverMaker || isLetterheadMaker ? "INR" : "USD",
    },
    "description": tool.description,
    "featureList": tool.features,
    "url": `${baseUrl}${tool.route}`,
    "browserRequirements": "Requires JavaScript and HTML5 Canvas/WebAssembly support",
    "permissions": "None. Runs entirely within client-side browser memory.",
    "publisher": {
      "@id": `${baseUrl}/#organization`,
    },
    ...(isQuestionPaperMaker
      ? {
          "screenshot": `${baseUrl}/question-paper-maker/opengraph-image`,
        }
      : isProjectCoverMaker
        ? {
            "screenshot": `${baseUrl}/tools/project-cover-maker/opengraph-image`,
          }
        : {}),
  };
}

export function getLetterheadMakerWebPageData(baseUrl = SITE_URL) {
  const cleanBase = (baseUrl || SITE_URL).replace(/\/+$/, "");
  const pageUrl = `${cleanBase}/tools/letterhead-maker`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    "url": pageUrl,
    "name": "Free Letterhead Maker – Printable Templates",
    "description":
      "Create business, school, and organization letterheads with 8 editable templates, custom logos, brand colors, and A4, Letter, A5, or custom sizes. Download PDF or PNG free.",
    "inLanguage": "en-IN",
    "isPartOf": {
      "@id": `${cleanBase}/#website`,
    },
    "publisher": {
      "@id": `${cleanBase}/#organization`,
    },
    "breadcrumb": {
      "@id": `${pageUrl}#breadcrumb`,
    },
    "mainEntity": {
      "@id": `${pageUrl}#software`,
    },
  };
}

export function getProjectCoverWebPageData(baseUrl = SITE_URL) {
  const cleanBase = (baseUrl || SITE_URL).replace(/\/+$/, "");
  const pageUrl = `${cleanBase}/tools/project-cover-maker`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    "url": pageUrl,
    "name": "Free School & College Project Cover Maker",
    "description":
      "Create A4 school project front pages, college assignment covers, and practical file title sheets. Customize 16 templates in 15 languages and download print-ready PDF or PNG.",
    "inLanguage": "en-IN",
    "isPartOf": {
      "@id": `${cleanBase}/#website`,
    },
    "publisher": {
      "@id": `${cleanBase}/#organization`,
    },
    "breadcrumb": {
      "@id": `${pageUrl}#breadcrumb`,
    },
    "mainEntity": {
      "@id": `${pageUrl}#software`,
    },
  };
}

export function getQuestionPaperWebPageData(baseUrl = SITE_URL) {
  const cleanBase = (baseUrl || SITE_URL).replace(/\/+$/, "");
  const pageUrl = `${cleanBase}/question-paper-maker`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    "url": pageUrl,
    "name": "Free Online Question Paper Maker – PDF Export",
    "description":
      "Create school, college, and university exam papers with 16 question types, 6 templates, 15 languages, math equations, answer keys, and print-ready PDF, PNG, or ZIP export.",
    "inLanguage": "en-IN",
    "isPartOf": {
      "@id": `${cleanBase}/#website`,
    },
    "publisher": {
      "@id": `${cleanBase}/#organization`,
    },
    "breadcrumb": {
      "@id": `${pageUrl}#breadcrumb`,
    },
    "mainEntity": {
      "@id": `${pageUrl}#software`,
    },
  };
}

export function getFamilyTreeWebPageData(baseUrl = SITE_URL) {
  const cleanBase = (baseUrl || SITE_URL).replace(/\/+$/, "");
  const pageUrl = `${cleanBase}/family-tree-maker`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    "url": pageUrl,
    "name": "Free Family Tree Maker – Printable Templates",
    "description":
      "Create multi-generation family genealogy charts with smart automatic layouts, manual box editing, multilingual phonetic typing, and print-ready A4/A3 PDF or PNG export.",
    "inLanguage": "en-IN",
    "isPartOf": {
      "@id": `${cleanBase}/#website`,
    },
    "publisher": {
      "@id": `${cleanBase}/#organization`,
    },
    "breadcrumb": {
      "@id": `${pageUrl}#breadcrumb`,
    },
    "mainEntity": {
      "@id": `${pageUrl}#software`,
    },
  };
}

export function getLandingPageWebPageData(options: {
  path: string;
  name: string;
  description: string;
  baseUrl?: string;
}) {
  const cleanBase = (options.baseUrl || SITE_URL).replace(/\/+$/, "");
  const pageUrl = `${cleanBase}${options.path}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    "url": pageUrl,
    "name": options.name,
    "description": options.description,
    "inLanguage": "en-IN",
    "isPartOf": {
      "@id": `${cleanBase}/#website`,
    },
    "publisher": {
      "@id": `${cleanBase}/#organization`,
    },
    "breadcrumb": {
      "@id": `${pageUrl}#breadcrumb`,
    },
    "mainEntity": {
      "@id": `${pageUrl}#software`,
    },
  };
}

/**
 * Combines multiple Schema.org objects into a single @graph document so that
 * cross-entity @id references (such as WebPage.breadcrumb -> BreadcrumbList.@id)
 * resolve unambiguously within one JSON-LD script block.
 */
export function buildStructuredDataGraph(
  nodes: Array<object | null | undefined>
) {
  const graph = nodes
    .filter((node): node is Record<string, unknown> => Boolean(node && typeof node === "object"))
    .map((node) => {
      const rest = { ...node };
      delete rest["@context"];
      return rest;
    });

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function getToolFaqStructuredData(toolId: string) {
  const seoData = getToolSeoData(toolId);
  if (!seoData || !seoData.faqs || seoData.faqs.length === 0) {
    return null;
  }
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": seoData.faqs.map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer,
      },
    })),
  };
}
