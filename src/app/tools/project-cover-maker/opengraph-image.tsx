import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt =
  "Free School & College Project Cover Maker Online | Print Ready Designs";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function ProjectCoverOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #312e81 0%, #4c1d95 55%, #7c3aed 100%)",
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
              color: "#ddd6fe",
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
              fontSize: "50px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            }}
          >
            Free School &amp; College Project Cover Maker
          </div>

          <div
            style={{
              fontSize: "22px",
              lineHeight: 1.45,
              color: "#ede9fe",
            }}
          >
            16 A4 Templates • Curved Text • Smart Borders • Photos &amp; Logos • 15 Languages
          </div>

          <div
            style={{
              display: "flex",
              gap: "12px",
              marginTop: "8px",
              flexWrap: "wrap",
            }}
          >
            {["A4 210×297 mm", "15 Languages", "Quick Edit", "PDF & PNG"].map((tag) => (
              <div
                key={tag}
                style={{
                  background: "rgba(255,255,255,0.16)",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: "999px",
                  padding: "8px 18px",
                  fontSize: "18px",
                  fontWeight: 600,
                }}
              >
                {tag}
              </div>
            ))}
          </div>
        </div>

        {/* Representative A4 Project Cover Card */}
        <div
          style={{
            width: "35%",
            height: "470px",
            background: "#ffffff",
            color: "#0f172a",
            borderRadius: "16px",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            border: "6px solid #7c3aed",
            boxShadow: "0 24px 48px rgba(0,0,0,0.35)",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
            <div style={{ fontSize: "18px", fontWeight: 800, color: "#5b21b6", textAlign: "center" }}>
              MODERN PUBLIC ACADEMY
            </div>
            <div style={{ fontSize: "12px", color: "#6d28d9", fontWeight: 600 }}>
              Academic Session: 2025 – 2026
            </div>
          </div>

          <div
            style={{
              background: "#f5f3ff",
              border: "2px solid #7c3aed",
              borderRadius: "12px",
              padding: "12px",
              textAlign: "center",
              fontSize: "20px",
              fontWeight: 800,
              color: "#5b21b6",
              display: "flex",
              justifyContent: "center",
            }}
          >
            SCHOOL PROJECT
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px", textAlign: "center" }}>
            <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>
              Subject: Science &amp; Technology
            </div>
            <div style={{ fontSize: "13px", color: "#4c1d95" }}>
              Topic: Sustainable Energy &amp; Environment
            </div>
          </div>

          <div
            style={{
              border: "1.5px solid #c4b5fd",
              borderRadius: "10px",
              padding: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              fontSize: "12px",
              color: "#1e293b",
            }}
          >
            <div style={{ fontWeight: 700 }}>Student Name: Aarav Sharma</div>
            <div>Class: X • Section: A • Roll No: 14</div>
            <div>Submitted To: Mrs. Ananya Sen</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
