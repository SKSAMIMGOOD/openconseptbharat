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
          "Crop e-Aadhaar, PAN, and Ration cards to PVC print size, create 35×45mm Indian passport photos, straighten crooked documents, and build ATS resumes. 100% browser-based with zero file uploads.",
        "publisher": {
          "@id": `${baseUrl}/#organization`,
        },
        "potentialAction": {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": `${baseUrl}/tools?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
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
      },
    ],
  };
}

export function getToolSoftwareApplicationData(tool: ToolMetadata, baseUrl = SITE_URL) {
  const isQuestionPaperMaker = tool.id === "question-paper-maker";
  const isProjectCoverMaker = tool.id === "project-cover-maker";
  const isLetterheadMaker = tool.id === "letterhead-maker";
  const isFamilyTreeMaker = tool.id === "family-tree-maker";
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
      : isProjectCoverMaker || isLetterheadMaker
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
    "name": "Free Letterhead Maker Online – PDF & PNG Download",
    "description":
      "Create professional letterheads with free editable templates, custom logos, brand colors and flexible paper sizes. Customize, download PDF or PNG, and print online.",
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
    "name": "Free School & College Project Cover Maker Online",
    "description":
      "Create school project front pages, college assignment covers and practical file covers online. Customize A4 templates and download print-ready PDF or PNG files for free.",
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
    "name": "Free Question Paper Maker Online – Create Exam & Test Papers",
    "description":
      "Create, type and design question papers online. Free exam paper maker for teachers with multilingual typing, math equations, templates and PDF download.",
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
    "name": "Free Family Tree Maker Online – Create Family Charts",
    "description":
      "Create personalized family genealogy charts with smart automatic layouts, manual editing and multilingual typing online for free.",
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
