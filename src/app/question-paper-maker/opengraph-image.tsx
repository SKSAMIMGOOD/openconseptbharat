import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt =
  "Free Question Paper Maker Online – 15 Languages & Print-Ready PDF | Print Ready Designs";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function QuestionPaperOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #1d4ed8 100%)",
          color: "#ffffff",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "58%",
            gap: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "20px",
              fontWeight: 700,
              color: "#93c5fd",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            <span>PrintReadyDesigns.in</span>
            <span>•</span>
            <span>100% Free &amp; Browser-Side</span>
          </div>

          <div
            style={{
              fontSize: "52px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            }}
          >
            Free Question Paper Maker Online
          </div>

          <div
            style={{
              fontSize: "23px",
              lineHeight: 1.45,
              color: "#e2e8f0",
            }}
          >
            Create school, college &amp; university exam papers with 16 question types,
            6 templates, 15 languages, Answer Keys &amp; print-ready PDF downloads.
          </div>

          <div
            style={{
              display: "flex",
              gap: "12px",
              marginTop: "8px",
              flexWrap: "wrap",
            }}
          >
            {["15 Languages", "16 Question Types", "6 Templates", "Print-Ready PDF"].map(
              (tag) => (
                <div
                  key={tag}
                  style={{
                    background: "rgba(255,255,255,0.14)",
                    border: "1px solid rgba(255,255,255,0.28)",
                    borderRadius: "999px",
                    padding: "8px 18px",
                    fontSize: "18px",
                    fontWeight: 600,
                  }}
                >
                  {tag}
                </div>
              )
            )}
          </div>
        </div>

        {/* Representative Sample Paper Card */}
        <div
          style={{
            width: "36%",
            height: "470px",
            background: "#ffffff",
            color: "#0f172a",
            borderRadius: "18px",
            padding: "28px",
            display: "flex",
            flexDirection: "column",
            boxShadow: "0 24px 48px rgba(0,0,0,0.35)",
            gap: "12px",
          }}
        >
          <div
            style={{
              textAlign: "center",
              fontSize: "19px",
              fontWeight: 800,
              borderBottom: "2px solid #0f172a",
              paddingBottom: "10px",
            }}
          >
            ANNUAL EXAMINATION 2026
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "13px",
              color: "#334155",
              fontWeight: 600,
            }}
          >
            <span>Subject: Mathematics</span>
            <span>Full Marks: 80</span>
          </div>
          <div
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: "#1e40af",
              marginTop: "6px",
            }}
          >
            Section A — Multiple Choice [1 × 5 = 5]
          </div>
          <div style={{ fontSize: "13px", color: "#1e293b", lineHeight: 1.5 }}>
            1. Find the value of (a + b)² when a = 3 and b = 2.
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "12px",
              color: "#475569",
            }}
          >
            <span>(a) 13</span>
            <span>(b) 25</span>
            <span>(c) 19</span>
            <span>(d) 36</span>
          </div>
          <div
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: "#1e40af",
              marginTop: "8px",
            }}
          >
            Section B — Short Answer [3 × 5 = 15]
          </div>
          <div style={{ fontSize: "13px", color: "#1e293b", lineHeight: 1.5 }}>
            2. Solve the quadratic equation x² - 5x + 6 = 0.
          </div>
          <div
            style={{
              marginTop: "auto",
              paddingTop: "12px",
              borderTop: "1px dashed #cbd5e1",
              display: "flex",
              justifyContent: "space-between",
              fontSize: "12px",
              color: "#64748b",
            }}
          >
            <span>A4 • Single / Double Column</span>
            <span>Page 1 of 2</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
