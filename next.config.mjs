import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isCloudflareTarget = process.env.DEPLOY_TARGET === "cloudflare";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(isCloudflareTarget ? { output: "export" } : {}),
  images: {
    unoptimized: true,
  },
  ...(isCloudflareTarget
    ? {}
    : {
        async headers() {
    const isNonProdVercel =
      Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== "production";

    const globalHeaders = [
      {
        key: "X-Frame-Options",
        value: "SAMEORIGIN",
      },
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
      },
      ...(isNonProdVercel
        ? [
            {
              key: "X-Robots-Tag",
              value: "noindex, nofollow",
            },
          ]
        : []),
    ];

    return [
      {
        source: "/:path*",
        headers: globalHeaders,
      },
      {
        source: "/tools/whatsapp-image-to-clean-pdf",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
      {
        source: "/pdf.worker.min.js",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=2592000",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "printreadydesigns.in",
          },
        ],
        destination: "https://www.printreadydesigns.in/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "browserutilitystudio.com",
          },
        ],
        destination: "https://www.printreadydesigns.in/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.browserutilitystudio.com",
          },
        ],
        destination: "https://www.printreadydesigns.in/:path*",
        permanent: true,
      },
      {
        source: "/tools/multiple-photos",
        destination: "/tools/multiple-photo-maker",
        permanent: true,
      },
      {
        source: "/tools/raw-image-to-pdf",
        destination: "/tools/whatsapp-image-to-clean-pdf",
        permanent: true,
      },
      {
        source: "/guides/create-bengali-question-paper-english-keyboard",
        destination: "/guides/multilingual-question-paper-maker",
        permanent: true,
      },
      {
        source: "/dashboard",
        destination: "/",
        permanent: true,
      },
      {
        source: "/question-paper-maker/opengraph-image",
        destination: "/og/question-paper-maker.png",
        permanent: true,
      },
      {
        source: "/tools/project-cover-maker/opengraph-image",
        destination: "/og/project-cover-maker.png",
        permanent: true,
      },
    ];
        },
      }),
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
      encoding: false,
    };

    if (isServer) {
      config.resolve.alias["onnxruntime-web"] = false;
    } else {
      config.resolve.alias["onnxruntime-web"] = path.resolve(
        __dirname,
        "node_modules/onnxruntime-web/dist/ort.all.min.js"
      );
    }

    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      crypto: false,
    };
    return config;
  },
};

export default nextConfig;
