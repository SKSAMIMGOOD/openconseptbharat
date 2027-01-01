import type { Metadata } from "next";
import { RESUME_TEMPLATES } from "./resume-defaults.ts";

/**
 * Tool SEO Configuration & Educational Content for Print Ready Designs.
 * 
 * Defines target H1 headings, SEO titles, meta descriptions, search keywords,
 * contextual introductions, "How to Use" guides, visible FAQs, and internal
 * cross-links for every public tool page.
 */

export interface HowToUseStep {
  step: number;
  title: string;
  description: string;
}

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface RelatedToolLink {
  toolId: string;
  title: string;
  href: string;
  description: string;
}

export interface ToolCategoryHighlight {
  title: string;
  subtitle: string;
  dimensions: string;
  description: string;
}

export interface ToolSeoData {
  toolId: string;
  canonicalPath?: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  keywords: string[];
  intro: string;
  howToUse: HowToUseStep[];
  faqs: ToolFaq[];
  relatedTools: RelatedToolLink[];
  categoryHighlights?: ToolCategoryHighlight[];
  ogImage?: {
    url: string;
    width: number;
    height: number;
    alt: string;
  };
}

export const TOOL_SEO_MAP: Record<string, ToolSeoData> = {
  "aadhaar-card-crop": {
    toolId: "aadhaar-card-crop",
    h1: "Free Online e-Aadhaar Card Cropper – PVC Card Print Size",
    seoTitle: "Free Aadhaar Card Cropper – Print Ready PVC PDF | Print Ready Designs",
    metaDescription:
      "Crop UIDAI e-Aadhaar PDFs and scans to standard PVC wallet card size (85.6 × 53.98 mm). Local password unlock, front/back alignment, and 300 DPI A4 print PDF export.",
    primaryKeyword: "e-Aadhaar card cropper online",
    keywords: [
      "e-Aadhaar card cropper online",
      "free eaadhaar crop online",
      "aadhaar card pvc print size",
      "aadhaar card crop to wallet size",
      "eaadhaar password unlock online",
      "crop front and back aadhaar card",
      "aadhaar pdf print ready a4",
    ],
    intro:
      "Crop official UIDAI e-Aadhaar letters or scanned documents into standard physical wallet card dimensions (ISO/IEC 7810 ID-1: 85.6 × 53.98 mm). Unlock password-protected PDFs locally in your browser memory and generate sharp 300 DPI A4 print layouts for instant PVC card making or lamination.",
    howToUse: [
      {
        step: 1,
        title: "Upload Your e-Aadhaar Document",
        description:
          "Select your official UIDAI e-Aadhaar PDF or scanned image. If your PDF is password-protected, enter your 8-character password (the first 4 letters of your name in CAPITALS followed by your 4-digit birth year).",
      },
      {
        step: 2,
        title: "Verify Auto-Crop Boundaries",
        description:
          "Our smart boundary detector frames front and back card portions automatically. Use the draggable handles to adjust framing if your scan is tilted or off-center.",
      },
      {
        step: 3,
        title: "Apply Contrast & Text Sharpening",
        description:
          "Enhance QR code scannability and demographic text clarity using calibrated contrast filters designed specifically for thermal and inkjet card printing.",
      },
      {
        step: 4,
        title: "Download Print-Ready PDF or PNG",
        description:
          "Export calibrated 300 DPI single-page A4 layouts with front and back sides placed side-by-side, or save standalone high-resolution PNGs ready for PVC card trays.",
      },
    ],
    faqs: [
      {
        question: "How do I crop a password-protected e-Aadhaar PDF?",
        answer:
          "Upload your official UIDAI PDF and enter your standard password when prompted: the first four letters of your name in CAPITAL letters followed by your four-digit birth year (e.g., SURE1990). Decryption happens 100% locally in your browser memory—no file or password is ever sent over the internet.",
      },
      {
        question: "What are the exact dimensions for PVC Aadhaar card printing?",
        answer:
          "Standard physical ID cards follow ISO/IEC 7810 ID-1 (CR80) dimensions: 85.60 mm wide by 53.98 mm high (3.370 × 2.125 inches) with a 3.18 mm corner radius. Our tool exports at 300 DPI so printed cards fit perfectly into plastic sleeves and cardholders.",
      },
      {
        question: "Is my biometric and Aadhaar number safe when using this tool?",
        answer:
          "Absolutely. Print Ready Designs operates strictly client-side via WebAssembly and HTML5 Canvas. Your Aadhaar document, photo, QR code, and 12-digit UID number never leave your computer or smartphone.",
      },
      {
        question: "Can I print both front and back sides on a single A4 page?",
        answer:
          "Yes. The tool automatically arranges both front and back card segments side-by-side with alignment cutting guidelines, perfectly scaled for standard A4 photo paper or PVC tray printers.",
      },
    ],
    relatedTools: [
      {
        toolId: "pan-card-crop",
        title: "Free PAN Card Crop Tool",
        href: "/tools/pan-card-crop",
        description: "Crop NSDL & UTI e-PAN cards to exact ISO ID-1 PVC card dimensions.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description: "All-in-one multi-card workspace for Voter ID, Aadhaar, PAN, and custom cards.",
      },
      {
        toolId: "document-straightener",
        title: "Free Document Straightener",
        href: "/tools/document-straightener",
        description: "Fix tilted mobile camera snapshots of ID documents using 4-corner perspective unwarping.",
      },
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description: "Generate compliant 35×45mm Indian passport photos with solid backgrounds.",
      },
    ],
  },

  "pan-card-crop": {
    toolId: "pan-card-crop",
    h1: "Free Online PAN Card Crop Tool – NSDL & UTI Card Size",
    seoTitle: "Free PAN Card Cropper Online – NSDL & UTI PVC Size | Print Ready Designs",
    metaDescription:
      "Crop NSDL and UTIITSL e-PAN PDFs or scanned cards to standard ISO ID-1 card size (85.6 × 53.98 mm). Local DOB unlock, signature clarity boost, and A4 print PDF export.",
    primaryKeyword: "PAN card crop tool online",
    keywords: [
      "PAN card crop tool online",
      "free pan card cropper",
      "nsdl e-pan crop online",
      "uti pan card pvc print size",
      "crop pan card front and back",
      "pan card print ready a4 pdf",
      "pan card cr80 dimensions",
    ],
    intro:
      "Extract and crop front and back sides of scanned PAN cards or e-PAN PDFs (NSDL & UTIITSL) to exact standard ISO ID-1 wallet dimensions (85.6 × 53.98 mm). Unlock password-protected PDFs locally and generate 300 DPI high-resolution print layouts formatted for direct PVC card printing and lamination.",
    howToUse: [
      {
        step: 1,
        title: "Upload Scanned Image or e-PAN PDF",
        description:
          "Select your NSDL or UTIITSL e-PAN PDF or mobile photograph. If password-protected, enter your Date of Birth in DDMMYYYY format to unlock in-browser.",
      },
      {
        step: 2,
        title: "Align Front & Back Crop Frames",
        description:
          "Our system isolates the PAN card boundary. Fine-tune the front and back bounding boxes to ensure the photo, signature strip, and Income Tax QR code are centered.",
      },
      {
        step: 3,
        title: "Enhance Signature & QR Code",
        description:
          "Apply specialized contrast adjustment to sharpen microtext, signature strokes, and high-density QR barcodes for seamless official verification.",
      },
      {
        step: 4,
        title: "Export Print-Ready PDF or PNG",
        description:
          "Download a calibrated 1:1 scale A4 sheet containing both sides or export individual high-resolution PNGs ready for thermal PVC card printers.",
      },
    ],
    faqs: [
      {
        question: "Does this tool support both NSDL and UTIITSL e-PAN PDFs?",
        answer:
          "Yes. It accurately parses both NSDL and UTIITSL digital e-PAN PDF formats as well as photographed physical PAN cards, automatically identifying the card area.",
      },
      {
        question: "What is the standard physical PAN card print size?",
        answer:
          "Official Indian PAN cards follow the international ISO/IEC 7810 ID-1 (CR80) standard: 85.60 mm wide by 53.98 mm high. Our exported layouts render at true 300 DPI matching these exact dimensions.",
      },
      {
        question: "How do I unlock a password-protected e-PAN PDF?",
        answer:
          "The password for e-PAN PDFs issued by NSDL and UTIITSL is your Date of Birth formatted as DDMMYYYY (e.g., 15081995 for 15 August 1995). The file is decrypted locally inside your browser without any network transmission.",
      },
      {
        question: "Will the applicant's signature and QR code print clearly?",
        answer:
          "Yes. Our canvas rendering pipeline maintains native vector sharpness for PDFs and applies smart contrast enhancement to prevent blurry signatures and unreadable QR codes.",
      },
    ],
    relatedTools: [
      {
        toolId: "voter-id-card-crop",
        title: "Free Voter ID Card Cropper",
        href: "/tools/voter-id-card-crop",
        description: "Dedicated e-EPIC Voter ID cropper for standard ISO ID-1 PVC card printing.",
      },
      {
        toolId: "aadhaar-card-crop",
        title: "Free Aadhaar Card Crop Tool",
        href: "/tools/aadhaar-card-crop",
        description: "Crop e-Aadhaar PDF letters into standard PVC wallet card size.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description: "Dual-side workspace for Voter ID, Aadhaar, PAN, and custom documents.",
      },
      {
        toolId: "multiple-photo-maker",
        title: "Free Multiple Photo Maker",
        href: "/tools/multiple-photo-maker",
        description: "Arrange multiple passport photos on A4 and 4×6 inch print sheets.",
      },
      {
        toolId: "document-straightener",
        title: "Free Document Straightener",
        href: "/tools/document-straightener",
        description: "Fix tilted mobile camera snapshots of documents using 4-corner perspective unwarping.",
      },
    ],
  },

  "ration-card-crop": {
    toolId: "ration-card-crop",
    h1: "Free Online Digital Ration Card Crop Tool",
    seoTitle: "Ration Card Cropper & Print Layout Maker | Print Ready Designs",
    metaDescription:
      "Crop digital Ration Card PDFs and slips into clean wallet or folding pocket layouts. Contrast enhancement for faded thermal text and direct A4 print PDF export.",
    primaryKeyword: "digital ration card PVC print",
    keywords: [
      "digital ration card PVC print",
      "free ration card crop tool",
      "e-ration card cropper online",
      "ration card lamination print size",
      "digital ration slip crop pdf",
      "ration card wallet card layout",
    ],
    intro:
      "Crop and standardize digital Ration Card printouts, NFSA slips, and state e-Ration documents into clean, durable wallet-sized or folding pocket cards. Enhance low-contrast thermal text and preserve family member details and QR barcodes with 100% private in-browser processing.",
    howToUse: [
      {
        step: 1,
        title: "Upload Ration Document or Slip",
        description:
          "Upload your state food department digital ration card PDF or smartphone photo (supporting NFSA, West Bengal, Bihar, UP, Maharashtra, and other state portals).",
      },
      {
        step: 2,
        title: "Adjust Card Crop Boundaries",
        description:
          "Frame the card header, family head details, ration card number, and beneficiary list within the adjustable crop window.",
      },
      {
        step: 3,
        title: "Boost Contrast & Readability",
        description:
          "Use the built-in greyscale and contrast boost filters to make faded dot-matrix or thermal print text crisp and readable.",
      },
      {
        step: 4,
        title: "Download Print-Ready PDF",
        description:
          "Export calibrated A4 sheets configured for side-by-side folding cards or PVC pocket card size, ready for thermal lamination.",
      },
    ],
    faqs: [
      {
        question: "Which state digital ration cards are supported?",
        answer:
          "Our tool works with all Indian state food portals (NFSA, West Bengal Digital Ration Card, UP Ration Slip, Bihar ePDS, Maharashtra, Tamil Nadu, and others) as well as scanned physical ration booklets.",
      },
      {
        question: "Can I adjust contrast to make faded prints readable?",
        answer:
          "Yes. Many digital ration slips and thermal POS printouts have faded text. The built-in contrast and greyscale filters significantly increase text separation and barcode readability.",
      },
      {
        question: "Can I fold the printed ration card into wallet size?",
        answer:
          "Yes. You can select either a standard CR80 wallet card size or a bi-fold pocket layout that keeps all family member listings intact while folding neatly into a standard wallet sleeve.",
      },
      {
        question: "Are my family's ration details stored or logged on a server?",
        answer:
          "No. All image processing and PDF rendering execute strictly inside your web browser. No document data, ration card numbers, or names are ever uploaded to any external server.",
      },
    ],
    relatedTools: [
      {
        toolId: "voter-id-card-crop",
        title: "Free Voter ID Card Cropper",
        href: "/tools/voter-id-card-crop",
        description: "Dedicated e-EPIC Voter ID cropper for standard ISO ID-1 PVC card printing.",
      },
      {
        toolId: "aadhaar-card-crop",
        title: "Free Aadhaar Card Crop Tool",
        href: "/tools/aadhaar-card-crop",
        description: "Crop e-Aadhaar PDF letters into standard PVC wallet card size.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description: "Multi-document studio for Voter ID, Aadhaar, PAN, Ration, and custom cards.",
      },
      {
        toolId: "document-straightener",
        title: "Free Document Straightener",
        href: "/tools/document-straightener",
        description: "Straighten tilted smartphone document photos with 4-corner perspective correction.",
      },
      {
        toolId: "pan-card-crop",
        title: "Free PAN Card Crop Tool",
        href: "/tools/pan-card-crop",
        description: "Crop NSDL and UTI e-PAN cards to exact PVC card print size.",
      },
    ],
  },

  "photo-studio": {
    toolId: "photo-studio",
    h1: "Free Indian Passport Size Photo Maker – 35×45mm",
    seoTitle: "Free Passport Size Photo Maker Online (35×45mm) | Print Ready Designs",
    metaDescription:
      "Create 35×45mm Indian passport photos, visa portraits, and stamp-size prints in your browser. Biometric framing guides, solid backdrops, and optional Name & Date imprint.",
    primaryKeyword: "Indian passport size photo maker 35x45mm",
    keywords: [
      "Indian passport size photo maker 35x45mm",
      "free passport photo maker online",
      "35x45 mm photo creator",
      "indian passport photo online free",
      "visa photo maker 35x45mm",
      "passport photo with name and date",
      "300 dpi passport print sheet",
    ],
    intro:
      "Create compliant Indian passport photos (35 × 45 mm), US/Schengen visa portraits, and stamp-size prints in seconds. Align your photo to official biometric guidelines with 70–80% face coverage, customize plain white or light blue backdrops, add optional Name & Date labels, and export 300 DPI print-ready sheets.",
    howToUse: [
      {
        step: 1,
        title: "Upload Portrait Photograph",
        description:
          "Upload a clear front-facing portrait photo taken in good lighting against any background (JPEG, PNG, or WebP).",
      },
      {
        step: 2,
        title: "Align to Biometric Crop Guide",
        description:
          "Use the on-screen facial guide oval to frame your face between 70% and 80% of the total frame height, ensuring eyes and chin align with standard biometric rules.",
      },
      {
        step: 3,
        title: "Select Backdrop & Add Imprint",
        description:
          "Choose standard plain white, off-white, or light blue backdrops. Optionally add your Name and Date of Photo (DOPO) footer for competitive government exam requirements.",
      },
      {
        step: 4,
        title: "Download Single Photo or Print Sheet",
        description:
          "Download a single 35×45mm image file for online applications or generate tiled A4, 4×6 inch, or 5×7 inch print sheets with cut guidelines for photo studio printing.",
      },
    ],
    faqs: [
      {
        question: "What is the official size for an Indian passport photo?",
        answer:
          "The official size mandated by the Ministry of External Affairs (CPV Division) is 35 mm wide by 45 mm high (3.5 × 4.5 cm). The applicant's face must occupy 70% to 80% of the vertical frame (31 mm to 36 mm from chin to crown).",
      },
      {
        question: "Can I add my name and date of photograph to the image?",
        answer:
          "Yes. Many Indian government and recruitment exams (such as SSC, UPSC, State PSCs) require applicant name and date of photograph printed on the bottom margin. Our tool includes an easy one-click Name & Date imprint feature.",
      },
      {
        question: "What background color is required for passport and visa applications?",
        answer:
          "Indian passports and most visas require a plain white or light off-white background with no shadows or patterns. Some specific IDs allow light blue. You can toggle between white and light blue backdrops instantly.",
      },
      {
        question: "What is the recommended resolution for photo lab printing?",
        answer:
          "All exported photos and print sheets are calibrated at 300 DPI (dots per inch), ensuring studio-quality sharpness when printed on standard glossy or matte photo paper at local labs or home inkjet printers.",
      },
    ],
    relatedTools: [
      {
        toolId: "multiple-photo-maker",
        title: "Free Multiple Photo Maker",
        href: "/tools/multiple-photo-maker",
        description: "Arrange multiple passport copies on A4 and 4×6 photo sheets with cutting guides.",
      },
      {
        toolId: "background-remover",
        title: "Free Background Remover",
        href: "/tools/background-remover",
        description: "Remove image backgrounds automatically with client-side AI neural networks.",
      },
      {
        toolId: "photo-editor",
        title: "Free Advanced Photo Editor",
        href: "/tools/photo-editor",
        description: "Adjust brightness, contrast, crop aspect ratios, and compress image file size.",
      },
      {
        toolId: "resume-maker",
        title: "Free Resume / CV Maker",
        href: "/tools/resume-maker",
        description: "Build clean, ATS-friendly resumes with instant vector PDF download.",
      },
    ],
  },

  "multiple-photo-maker": {
    toolId: "multiple-photo-maker",
    h1: "Free Multiple Passport Photo Maker – A4 & 4×6 Sheets",
    seoTitle: "Passport Photo Sheet Maker – A4, 4×6 & 5×7 Sheets | Print Ready Designs",
    metaDescription:
      "Arrange multiple passport photo copies on A4, 4×6, or 5×7 inch print sheets. Customize copy count, spacing, and cutting guide lines with 300 DPI print-ready export.",
    primaryKeyword: "passport photo sheet maker A4 4x6",
    keywords: [
      "passport photo sheet maker A4 4x6",
      "free multiple photo maker",
      "print passport photos on a4 sheet",
      "4x6 passport photo print template",
      "passport photo grid generator",
      "tile passport photos free",
      "multiple photo printing online",
    ],
    intro:
      "Tile and arrange multiple passport photo copies on standard A4, 4×6 inch, and 5×7 inch photo print sheets. Configure exact copy counts (4, 8, 12, 16, or 32 photos), adjust horizontal and vertical gaps, enable cutting guide lines for easy scissors trimming, and export 1:1 scale 300 DPI files for home or photo lab printing.",
    howToUse: [
      {
        step: 1,
        title: "Upload Your Passport Photo",
        description:
          "Upload your cropped 35×45mm passport or visa photograph in JPEG, PNG, or WebP format.",
      },
      {
        step: 2,
        title: "Choose Print Paper Size",
        description:
          "Select your target paper format: standard 4×6 inch (postcard size, popular for budget lab printing), A4 (letter size for high-volume batches), or 5×7 inch.",
      },
      {
        step: 3,
        title: "Set Photo Count & Cutting Guides",
        description:
          "Choose how many photo copies you need. Enable cutting lines and fine-tune margins and inter-photo spacing so trimming with scissors or paper shears is effortless.",
      },
      {
        step: 4,
        title: "Download Print-Ready PDF or PNG",
        description:
          "Export your calibrated 300 DPI sheet. When printing, select '100% / Actual Size' in your printer settings for accurate physical dimensions.",
      },
    ],
    faqs: [
      {
        question: "How many passport photos can fit on a 4×6 inch sheet?",
        answer:
          "A standard 4×6 inch photo paper comfortably fits 6 to 8 standard 35×45mm passport photos with adequate spacing and cutting margins. On an A4 sheet, you can fit up to 30 to 35 photos.",
      },
      {
        question: "Why are cutting guide lines useful?",
        answer:
          "Cutting lines place thin, high-contrast markers between adjacent photographs. When printing at home or in a studio, these lines guide scissors or guillotine cutters so every photo is trimmed to exact dimensions.",
      },
      {
        question: "How do I ensure photos print at true 1:1 scale without shrinking?",
        answer:
          "Our sheets are calibrated at exact 300 DPI physical measurements. When opening your printer dialog, ensure 'Fit to Page' or 'Scale to Fit' is disabled, and choose 'Actual Size' or '100% Scale'.",
      },
      {
        question: "Can I save money printing at local photo labs with this tool?",
        answer:
          "Yes! Local studios and online photo labs often charge high rates for 'passport sets', but very little for a standard 4×6 photo print. By generating your own 4×6 sheet with 6-8 photos, you save up to 80% on printing costs.",
      },
    ],
    relatedTools: [
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description: "Create official Indian 35×45mm passport photos and visa portraits.",
      },
      {
        toolId: "photo-editor",
        title: "Free Advanced Photo Editor",
        href: "/tools/photo-editor",
        description: "Crop, rotate, adjust tone, and compress photos in browser memory.",
      },
      {
        toolId: "background-remover",
        title: "Free Background Remover",
        href: "/tools/background-remover",
        description: "Remove image backgrounds with local neural networks in seconds.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description: "Workspace for cropping Voter ID, PAN, Aadhaar, and custom cards.",
      },
    ],
  },

  "document-straightener": {
    toolId: "document-straightener",
    h1: "Free Online Document Straightener – Perspective Correction Tool",
    seoTitle: "Free Online Document Straightener – Perspective Correction | Print Ready Designs",
    metaDescription:
      "Straighten tilted document photos online for free. Correct perspective, adjust corners and edges, enhance images, and download or share print-ready PNG and PDF files privately.",
    primaryKeyword: "online document straightener",
    keywords: [
      "online document straightener",
      "free document straightening tool",
      "document perspective correction online",
      "straighten tilted document photos",
      "fix crooked document images",
      "document photo perspective correction",
      "straighten scanned documents",
      "document corner adjustment",
      "id card perspective correction",
      "convert tilted document photos to pdf",
    ],
    intro:
      "Straighten crooked, tilted, or perspective-distorted document photographs in your browser. Correct smartphone and WhatsApp snapshots of certificates, mark sheets, identity cards, and receipts into flat, rectangular scans using 4-corner and edge perspective correction with a precision magnification loupe, dual-side Document Studio workspace, and print-ready PNG or PDF export and sharing.",
    howToUse: [
      {
        step: 1,
        title: "Upload Front & Optional Back Document Photos",
        description:
          "Select or drop any JPEG, PNG, or WebP photo of a document, certificate, receipt, or ID card captured at an angle. You can straighten a single-sided document or add a back-side photo after confirming the front.",
      },
      {
        step: 2,
        title: "Adjust Corners & Edges with the Precision Loupe",
        description:
          "Use Auto-Detect or drag the four corner and four edge handles to align with the physical document boundaries. A clear, low-zoom circular magnification loupe with crosshair guides exact placement.",
      },
      {
        step: 3,
        title: "Refine in the Document Studio Sidebar",
        description:
          "Choose Natural, ID Card (CR80), or A4 aspect ratios, then use the Document Studio sidebar to adjust brightness, contrast, sharpness, or grayscale, configure physical print dimensions (300/600 DPI), and preview the live sheet layout.",
      },
      {
        step: 4,
        title: "Download, Print, or Share Directly",
        description:
          "Export your straightened document as a 300/600 DPI PNG or print-ready PDF, print directly, or use Export & Share to send the generated file through your device's native share sheet—all processed locally in browser memory.",
      },
    ],
    faqs: [
      {
        question: "How does the online document straightener work?",
        answer:
          "When you photograph a flat document at an angle, the rectangular paper is captured as an irregular trapezoid. Our tool computes an exact 4-point homography matrix from your corner and edge adjustments and uses bilinear interpolation to map the warped quadrilateral back into a flat, true rectangular canvas.",
      },
      {
        question: "What file formats can I upload to straighten?",
        answer:
          "The tool accepts standard JPEG, JPG, PNG, and WebP image formats up to 30 MB. Both mobile camera photos and images downloaded from messaging platforms like WhatsApp are supported.",
      },
      {
        question: "Can I straighten both sides of a card or document?",
        answer:
          "Yes. The Document Studio workspace provides independent Front Side and Back Side previews and enhancement settings, allowing you to straighten both sides of an Aadhaar card, PAN card, or two-sided document and arrange them together on a single print sheet—or skip the back side for single-sided documents.",
      },
      {
        question: "Can I share straightened PNG or PDF files directly?",
        answer:
          "Yes. In the Export & Share panel, you can choose Share PNG or Share PDF to send the generated file directly through your device's native share menu on supported browsers. If native file sharing is unavailable in your browser, you can download the prepared file and attach it manually.",
      },
      {
        question: "Does the tool remove background clutter around the paper?",
        answer:
          "Yes. The perspective transformation projects only the content bounded by your four corner pins into the final output. Any table surface, desk items, or fingers outside the four designated corners are automatically excluded.",
      },
      {
        question: "Are documents uploaded or stored on any server?",
        answer:
          "No. All perspective transformations, contrast enhancements, PDF/PNG exports, and file preparation for sharing run 100% locally in your web browser memory. Your personal documents and certificates are never transmitted to external cloud servers.",
      },
    ],
    relatedTools: [
      {
        toolId: "raw-image-to-pdf",
        title: "Free WhatsApp Image to Clean PDF",
        href: "/tools/whatsapp-image-to-clean-pdf",
        description: "Transform up to 20 WhatsApp document photos or mobile images into a compiled A4 PDF.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description: "All-in-one workspace to crop and standardize Aadhaar, PAN, Voter ID, and custom cards.",
      },
      {
        toolId: "aadhaar-card-crop",
        title: "Free Aadhaar Card Crop Tool",
        href: "/tools/aadhaar-card-crop",
        description: "Crop e-Aadhaar PDF letters into standard PVC wallet card size (85.6 × 53.98 mm).",
      },
      {
        toolId: "pan-card-crop",
        title: "Free PAN Card Crop Tool",
        href: "/tools/pan-card-crop",
        description: "Crop NSDL and UTI e-PAN cards to exact PVC card print size.",
      },
    ],
  },

  "background-remover": {
    toolId: "background-remover",
    h1: "Free Online AI Background Remover",
    seoTitle: "Free Image Background Remover Online – Local AI | Print Ready Designs",
    metaDescription:
      "Remove image backgrounds in your browser using on-device AI neural networks. Export transparent PNGs or apply solid white and light blue backdrops with zero file uploads.",
    primaryKeyword: "free AI image background remover",
    keywords: [
      "free AI image background remover",
      "remove image background online free",
      "in-browser background removal",
      "transparent png maker online",
      "id photo white background maker",
      "client side ai background remover",
      "local neural network cutout",
    ],
    intro:
      "Isolate portrait subjects and remove image backgrounds automatically using browser-compiled AI neural networks. Enjoy clean edge detection around hair, clothing, and accessories with zero server uploads, zero subscription fees, transparent PNG export, and instant white or light blue backdrops for passport photos.",
    howToUse: [
      {
        step: 1,
        title: "Upload Your Photo",
        description:
          "Select any portrait, product, or pet photograph in JPG, PNG, or WebP format from your device.",
      },
      {
        step: 2,
        title: "Instant In-Browser AI Cutout",
        description:
          "Our on-device neural network segments the subject in seconds without uploading your photo to any cloud server.",
      },
      {
        step: 3,
        title: "Select Backdrop Style",
        description:
          "Keep the background transparent, or switch to solid white, off-white, light blue, or custom colors to meet government ID criteria.",
      },
      {
        step: 4,
        title: "Download Full-Resolution PNG",
        description:
          "Download your cutout in lossless PNG format with smooth anti-aliased alpha borders ready for documents, design projects, or passport sheets.",
      },
    ],
    faqs: [
      {
        question: "Are my photos uploaded to a cloud server?",
        answer:
          "No. Unlike cloud-based background removers that upload your photos to external servers, Print Ready Designs runs the entire AI segmentation model locally inside your web browser using WebAssembly. Your images never leave your computer or phone.",
      },
      {
        question: "How does the AI handle fine details like hair and glasses?",
        answer:
          "Our segmentation model uses high-resolution alpha matting that accurately distinguishes fine strands of hair, spectacles, collars, and shoulders from complex or cluttered backgrounds.",
      },
      {
        question: "Can I add a white or light blue background for passport applications?",
        answer:
          "Yes. With one click, you can swap the transparent background for solid white or light blue, making the resulting photo fully compliant with passport, visa, and exam portal requirements.",
      },
      {
        question: "Is there any usage limit, paywall, or watermark?",
        answer:
          "No. The tool is 100% free with no daily limits, no account creation required, and zero watermarks on your downloaded images.",
      },
    ],
    relatedTools: [
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description: "Create compliant 35×45mm Indian passport photos with solid backgrounds.",
      },
      {
        toolId: "multiple-photo-maker",
        title: "Free Multiple Photo Maker",
        href: "/tools/multiple-photo-maker",
        description: "Arrange multiple passport copies on A4 and 4×6 photo sheets with cutting guides.",
      },
      {
        toolId: "photo-editor",
        title: "Free Advanced Photo Editor",
        href: "/tools/photo-editor",
        description: "Adjust brightness, contrast, crop aspect ratios, and compress image file size.",
      },
      {
        toolId: "resume-maker",
        title: "Free Resume / CV Maker",
        href: "/tools/resume-maker",
        description: "Build clean, ATS-friendly resumes with instant vector PDF download.",
      },
    ],
  },

  "resume-maker": {
    toolId: "resume-maker",
    h1: "Free Online Resume & CV Maker",
    seoTitle: `Free Resume & CV Maker Online – ${RESUME_TEMPLATES.length} Professional Templates | Print Ready Designs`,
    metaDescription: `Create a professional resume or CV online for free. Choose from ${RESUME_TEMPLATES.length} customizable templates, edit with live preview and download a high-quality PDF without uploading your personal data.`,
    primaryKeyword: "free resume maker online",
    keywords: [
      "free resume maker online",
      "free cv maker",
      "online resume builder",
      "professional resume templates",
      "resume maker with pdf download",
      "resume maker for freshers",
      "student resume maker",
      "ats-friendly resume templates",
      "biodata maker online",
      "academic cv maker",
      "resume maker without login",
      "resume maker without uploading personal data",
    ],
    intro: `Build a polished resume, academic CV, or formal biodata directly in your browser. Choose from ${RESUME_TEMPLATES.length} customizable templates across ATS-oriented, modern, corporate, student, and industry-specific categories, edit in a resizable split-screen workspace with live preview, and download a crisp vector PDF without login or data uploads.`,
    howToUse: [
      {
        step: 1,
        title: "Choose from 16 Professional Templates",
        description: `Browse ${RESUME_TEMPLATES.length} templates using category filters (ATS-Friendly, Modern, Corporate, Students & Academic, Industry Specific, Creative) or instant keyword search.`,
      },
      {
        step: 2,
        title: "Enter Your Career & Personal Details",
        description:
          "Fill in your contact details, summary, work experience, education, skills, projects, certifications, and optional biodata particulars in the resizable editor.",
      },
      {
        step: 3,
        title: "Customize Fonts, Colors & Preview",
        description:
          "Adjust typography, spacing, and accent colors while inspecting your document in the live A4 preview with Fit Width, Fit Page, Zoom, and Fullscreen controls.",
      },
      {
        step: 4,
        title: "Download Selectable Vector PDF",
        description:
          "Export your completed resume or CV as a clean, multi-page vector PDF rendered locally in your browser with zero watermarks or account sign-ups.",
      },
    ],
    faqs: [
      {
        question: "Is the Resume & CV Maker free?",
        answer:
          "Yes. All 16 templates, customization controls, live preview, and vector PDF downloads are completely free with no account registration, watermarks, or subscription limits.",
      },
      {
        question: "How many resume templates are available?",
        answer: `There are ${RESUME_TEMPLATES.length} professional templates covering ATS-oriented single-column layouts, modern two-column portfolios, executive and corporate designs, academic CVs, student/fresher layouts, healthcare, technical, hospitality, and formal biodata formats.`,
      },
      {
        question: "Can students and freshers create a resume?",
        answer:
          "Yes. Dedicated layouts such as Student / Fresher and Graduate Starter place education, coursework, academic projects, and skills first so the resume looks complete even without prior full-time work experience.",
      },
      {
        question: "Can I download my resume as a PDF?",
        answer:
          "Yes. Click Download PDF at any time to generate a true vector A4 PDF directly in your browser with selectable, searchable text and clickable links.",
      },
      {
        question: "Can I customize resume colors and fonts?",
        answer:
          "Yes. You can choose from multiple sans-serif and serif font families, adjust font sizes, line spacing, and section spacing, and apply color presets or custom HEX colors that update both the live preview and exported PDF.",
      },
      {
        question: "Can I create a multi-page resume or academic CV?",
        answer:
          "Yes. Both the live preview and PDF exporter support multi-page resumes and academic CVs, automatically flowing long work histories, publications, and qualifications across A4 pages.",
      },
      {
        question: "Are ATS-oriented resume templates available?",
        answer:
          "Yes. You can filter by the ATS-Friendly category to find clean single-column templates with standard section headings and logical top-to-bottom PDF text extraction order. While clean structure helps automated parsers read your text, no template can guarantee ATS acceptance.",
      },
      {
        question: "Can I change templates without losing my information?",
        answer:
          "Yes. All 16 templates share the same underlying resume data model, so switching templates or filtering the gallery preserves all your entered details.",
      },
      {
        question: "Is my personal resume data uploaded to a server?",
        answer:
          "No. Your resume details, optional photo, JSON backups, and PDF generation stay 100% inside your web browser with zero server uploads.",
      },
      {
        question: "Can I use the resume maker on a mobile phone?",
        answer:
          "Yes. On mobile and tablet screens, the workspace provides a dedicated Edit Details and Live Preview tab switcher so you can edit and export comfortably on smaller devices.",
      },
      {
        question: "Can I create a professional biodata?",
        answer:
          "Yes. The Professional Biodata template provides a traditional centered heading, optional personal particulars, qualifications, experience, and a formal declaration block.",
      },
    ],
    relatedTools: [
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description: "Create professional portrait photos for job applications and profiles.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description: "All-in-one workspace for cropping Voter ID, Aadhaar, PAN, and certificates.",
      },
      {
        toolId: "photo-editor",
        title: "Free Advanced Photo Editor",
        href: "/tools/photo-editor",
        description: "Crop, enhance, and optimize photo file sizes for job portal uploads.",
      },
      {
        toolId: "multiple-photo-maker",
        title: "Free Multiple Photo Maker",
        href: "/tools/multiple-photo-maker",
        description: "Arrange multiple passport photos on A4 sheets for walk-in interview prints.",
      },
    ],
  },

  "photo-editor": {
    toolId: "photo-editor",
    h1: "Free Online Photo Editor – Crop, Adjust & Enhance",
    seoTitle: "Free Online Photo Editor – Crop, Rotate & Enhance | Print Ready Designs",
    metaDescription:
      "Crop, rotate, flip, and adjust brightness, contrast, saturation, and sharpness directly in browser memory. Export tuned JPEG, PNG, or WebP photos with zero uploads.",
    primaryKeyword: "free online photo editor crop enhance",
    keywords: [
      "free online photo editor",
      "crop and rotate photo online",
      "adjust photo brightness contrast online",
      "online image tone adjustment",
      "photo sharpness and saturation editor",
      "browser photo editor",
    ],
    intro:
      "Crop, rotate, flip, and enhance photo brightness, contrast, saturation, and sharpness directly in your web browser. Enjoy non-destructive visual adjustments, aspect-ratio cropping, and instant JPEG, PNG, or WebP export with zero server uploads.",
    howToUse: [
      {
        step: 1,
        title: "Upload Image File",
        description:
          "Open any JPEG, PNG, or WebP photo from your device directly into the high-performance browser canvas.",
      },
      {
        step: 2,
        title: "Crop & Rotate",
        description:
          "Crop to freeform or fixed aspect ratios (1:1, 4:5, 16:9, etc.) and rotate or flip your image to correct orientation.",
      },
      {
        step: 3,
        title: "Adjust Brightness & Tone",
        description:
          "Fine-tune exposure, contrast, saturation, and sharpness using smooth slider controls with real-time visual feedback.",
      },
      {
        step: 4,
        title: "Choose Format, Quality & Download",
        description:
          "Select JPEG, PNG, or WebP output, adjust visual quality, and download your edited photo directly from browser memory.",
      },
    ],
    faqs: [
      {
        question: "What visual edits can I make in the Online Photo Editor?",
        answer:
          "You can crop to freeform or fixed aspect ratios, rotate or flip orientation, and fine-tune brightness, contrast, saturation, and sharpness with live preview. If you need exact pixel/cm dimensions or a strict KB limit for an online application form, use our dedicated Image Resizer & Compressor.",
      },
      {
        question: "Are image adjustments non-destructive?",
        answer:
          "Yes. All adjustments are calculated dynamically on the original image buffer in browser memory, meaning you can reset, tweak, or re-crop without cumulative quality degradation.",
      },
      {
        question: "What image formats can I upload and export?",
        answer:
          "You can upload JPEG, PNG, and WebP files. You can export in standard JPEG, PNG, or optimized WebP with customizable compression quality.",
      },
      {
        question: "Are my photos uploaded to any server?",
        answer:
          "No. All image processing runs strictly within your browser's HTML5 Canvas environment. Zero bytes are uploaded to external servers.",
      },
    ],
    relatedTools: [
      {
        toolId: "image-resizer-compressor",
        title: "Free Image Resizer & Compressor",
        href: "/tools/image-resizer-compressor",
        description: "Resize images in px, mm, cm, or inches and compress to exact KB limits for forms.",
      },
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description: "Create official 35×45mm passport photos and visa portraits.",
      },
      {
        toolId: "background-remover",
        title: "Free Background Remover",
        href: "/tools/background-remover",
        description: "Remove image backgrounds automatically using local AI neural networks.",
      },
      {
        toolId: "multiple-photo-maker",
        title: "Free Multiple Photo Maker",
        href: "/tools/multiple-photo-maker",
        description: "Tile multiple passport photo copies on A4 and 4×6 print sheets.",
      },
    ],
  },

  "document-studio": {
    toolId: "document-studio",
    h1: "Online Document Cropper & Print Layout Tool",
    seoTitle: "Online Document Cropper & Print Layout Tool | Print Ready Designs",
    metaDescription:
      "Crop and prepare Voter ID (e-EPIC), Aadhaar, PAN, Ration cards, and custom documents in one dual-side workspace. Local PDF password unlock and 300 DPI A4 print export.",
    primaryKeyword: "document studio crop id cards online",
    keywords: [
      "document studio crop id cards online",
      "voter id crop online",
      "e-epic card pvc print size",
      "custom id card cropper free",
      "front and back id card crop workspace",
      "dual side document cropping",
      "id card print layout generator",
    ],
    intro:
      "An all-in-one client-side document workspace to crop, enhance, and prepare Voter ID (e-EPIC), Aadhaar, PAN, Ration cards, and custom certificates for physical printing. Manage independent front and back sides in browser memory and export calibrated 300 DPI A4 sheets.",
    howToUse: [
      {
        step: 1,
        title: "Select Document Preset",
        description:
          "Choose your document type: Voter ID (e-EPIC), Aadhaar Card, PAN Card, Ration Card, or Custom Document with flexible aspect ratios.",
      },
      {
        step: 2,
        title: "Upload Front & Back Sides",
        description:
          "Upload your PDF or image files. For multi-page PDFs or dual-side cards, you can assign separate pages to front and back workspaces.",
      },
      {
        step: 3,
        title: "Fine-Tune Crop & Enhancement",
        description:
          "Adjust crop boundaries to match standard card dimensions, rotate if needed, and apply contrast filters to make text and barcodes vivid.",
      },
      {
        step: 4,
        title: "Export Print-Ready PDF",
        description:
          "Download a combined single-sheet A4 PDF with front and back sides placed side-by-side with alignment cutting guidelines ready for printing.",
      },
    ],
    faqs: [
      {
        question: "How do I crop Voter ID (e-EPIC) cards for PVC printing?",
        answer:
          "Select the Voter ID preset, upload your downloaded e-EPIC PDF or scanned card, and the tool will frame the standard Election Commission ID card boundaries. You can crop front and back sides and export a 300 DPI A4 layout for PVC card printing.",
      },
      {
        question: "Can I crop custom ID cards or certificates?",
        answer:
          "Yes. Selecting the Custom Document preset allows you to unlock fixed aspect ratios and freely crop any student ID, employee badge, certificate, or membership card.",
      },
      {
        question: "Can I process front and back sides independently?",
        answer:
          "Yes. The Document Studio provides independent workspace tabs for Front and Back sides, allowing you to crop, rotate, and enhance each side separately before combining them onto a single print sheet.",
      },
      {
        question: "Does Document Studio support password-protected PDFs?",
        answer:
          "Yes. If your document PDF requires a password (common with e-Aadhaar and e-PAN), an in-browser prompt allows you to unlock it locally with zero server transmission.",
      },
    ],
    relatedTools: [
      {
        toolId: "voter-id-card-crop",
        title: "Free Voter ID Card Cropper",
        href: "/tools/voter-id-card-crop",
        description: "Dedicated e-EPIC Voter ID cropper for standard ISO ID-1 PVC card printing.",
      },
      {
        toolId: "aadhaar-card-crop",
        title: "Free Aadhaar Card Crop Tool",
        href: "/tools/aadhaar-card-crop",
        description: "Crop e-Aadhaar PDF letters into standard PVC wallet card size.",
      },
      {
        toolId: "pan-card-crop",
        title: "Free PAN Card Crop Tool",
        href: "/tools/pan-card-crop",
        description: "Crop NSDL & UTI e-PAN cards to exact ISO ID-1 PVC card dimensions.",
      },
      {
        toolId: "ration-card-crop",
        title: "Free Ration Card Crop Tool",
        href: "/tools/ration-card-crop",
        description: "Crop and standardize digital Ration Card documents and slips.",
      },
      {
        toolId: "document-straightener",
        title: "Free Document Straightener",
        href: "/tools/document-straightener",
        description: "Straighten tilted smartphone document photos with 4-corner perspective correction.",
      },
    ],
  },
  "raw-image-to-pdf": {
    toolId: "raw-image-to-pdf",
    canonicalPath: "/tools/whatsapp-image-to-clean-pdf",
    h1: "Free WhatsApp Image to Clean PDF Converter",
    seoTitle: "WhatsApp Image to Clean PDF Converter Online | Print Ready Designs",
    metaDescription:
      "Convert up to 20 WhatsApp document photos, handwritten notes, or bills into one clean A4 PDF. Straighten crooked pages, enhance contrast, annotate, and reorder locally.",
    primaryKeyword: "whatsapp image to pdf converter",
    keywords: [
      "whatsapp image to pdf",
      "whatsapp photo to pdf",
      "whatsapp image to pdf converter",
      "whatsapp image clear print",
      "whatsapp image convert to pdf",
      "whatsapp image to clean pdf",
      "handwritten notes to pdf",
      "straighten document photo to pdf",
      "mobile photo to pdf converter",
      "JPG to PDF converter free",
    ],
    intro:
      "Convert WhatsApp images, document photos, and handwritten notes into clear, printable PDFs directly in your browser. Unlike an ordinary image-to-PDF converter that simply places tilted or shadowy photos onto a page, this tool lets you crop perspective, straighten angled sheets, enhance text contrast, and combine up to 20 images into one clean A4 PDF.",
    howToUse: [
      {
        step: 1,
        title: "Upload WhatsApp or Gallery Document Photos",
        description:
          "Select up to 20 images (JPG, PNG, or WebP) from WhatsApp downloads, your phone gallery, or raw camera photos of bills, notes, and receipts.",
      },
      {
        step: 2,
        title: "Crop Perspective & Straighten Crooked Pages",
        description:
          "Use the interactive corner and edge crop handles to eliminate skew and perspective distortion, turning tilted mobile photos into flat rectangular pages.",
      },
      {
        step: 3,
        title: "Enhance Contrast & Clean Up Readability",
        description:
          "Adjust brightness, contrast, and document enhancement filters to reduce shadows and brighten text for crisp printing, or add optional annotations.",
      },
      {
        step: 4,
        title: "Reorder Pages & Download Clean A4 PDF",
        description:
          "Drag to arrange your page sequence, verify thumbnail previews, and export a print-ready multi-page A4 PDF directly from your browser.",
      },
    ],
    faqs: [
      {
        question: "How do I convert WhatsApp images to a clean PDF?",
        answer:
          "Save the document photos from WhatsApp to your device, upload up to 20 images into the tool, crop and straighten each page using the perspective handles, adjust brightness or contrast if needed, and click download to generate your clean A4 PDF.",
      },
      {
        question: "Can I convert multiple WhatsApp images into one PDF?",
        answer:
          "Yes. You can upload up to 20 mixed JPG, PNG, or WebP images at once, reorder the pages in any sequence, and compile them into a single multi-page A4 PDF.",
      },
      {
        question: "Is the WhatsApp Image to PDF converter free?",
        answer:
          "Yes. The converter is completely free to use in your browser with no account sign-up, no watermarks added by the tool, and no software installation required.",
      },
      {
        question: "Can I straighten crooked WhatsApp document photos?",
        answer:
          "Yes. The built-in perspective cropper lets you drag corner and edge handles around tilted or angled document photos to straighten them into clean, flat rectangular pages.",
      },
      {
        question: "Can I convert blurry or dark document photos into PDFs?",
        answer:
          "Yes, you can upload dark or uneven document photos and use brightness, contrast, and black-and-white or document enhancement filters to improve legibility for printing. Note that enhancement improves contrast and tone, and cannot reconstruct missing or completely unreadable text.",
      },
      {
        question: "Are my WhatsApp images processed locally?",
        answer:
          "Yes. All image cropping, enhancement, and PDF generation happen 100% locally inside your web browser memory. Your files are never uploaded to external servers, and this tool does not connect to WhatsApp or access your chats.",
      },
      {
        question: "Can I convert images from my phone gallery?",
        answer:
          "Yes. You can upload any supported JPG, PNG, or WebP image from any source—including your phone gallery, camera, computer folders, or WhatsApp downloads.",
      },
      {
        question: "How many images can I convert at once?",
        answer:
          "You can upload and combine up to 20 images per PDF (up to 20 MB per image file in JPG, PNG, or WebP format) in a single multi-page document.",
      },
      {
        question: "Can I capture document photos directly with my camera?",
        answer:
          "Yes. You can upload saved photos from WhatsApp or your gallery, or capture pages directly using your mobile camera or supported desktop webcam.",
      },
    ],
    categoryHighlights: [
      {
        title: "Not Just an Ordinary Image-to-PDF Converter",
        subtitle: "Perspective & Print Cleanup",
        dimensions: "4-Corner Warp",
        description:
          "Ordinary converters paste skewed, shadowy photos directly into a PDF. Here you can straighten tilted edges, remove background shadows, boost contrast for clearer printing, and annotate pages before exporting.",
      },
      {
        title: "Multiple WhatsApp Photos & Handwritten Notes",
        subtitle: "Up to 20 Images per PDF",
        dimensions: "A4 Multi-Page",
        description:
          "Combine up to 20 WhatsApp document images, handwritten notes, bills, or receipts (JPG, PNG, or WebP up to 20 MB each) into one ordered, print-ready A4 PDF.",
      },
      {
        title: "Mobile & Desktop Camera + Local Privacy",
        subtitle: "Zero Chat Access",
        dimensions: "100% Browser",
        description:
          "Upload saved files or capture pages via mobile/desktop camera. Everything runs locally in browser memory—this tool never connects to WhatsApp or accesses your chats.",
      },
    ],
    relatedTools: [
      {
        toolId: "document-straightener",
        title: "Free Document Straightener",
        href: "/tools/document-straightener",
        description:
          "Straighten tilted smartphone document photos with 4-corner perspective correction.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description:
          "All-in-one studio to crop Aadhaar, PAN, Voter ID, Ration cards, and custom certificates.",
      },
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description:
          "Generate compliant passport and visa photos with standard dimensions and custom backdrops.",
      },
      {
        toolId: "multiple-photo-maker",
        title: "Free Multiple Photo Maker",
        href: "/tools/multiple-photo-maker",
        description:
          "Tile multiple passport photos across standard A4 and 4×6 photo print sheets.",
      },
    ],
  },
  "design-studio": {
    toolId: "design-studio",
    h1: "Free Online Printable Design Studio",
    seoTitle: "Free Online Printable Design Studio | Print Ready Designs",
    metaDescription:
      "Design visiting cards, wedding invitations, project covers, ID cards, and letterheads online. Edit templates on an interactive canvas and export 300 DPI PDFs or print sheets.",
    primaryKeyword: "online design studio",
    keywords: [
      "free online design studio",
      "online design studio",
      "design maker online",
      "design creator online",
      "online print editor",
      "web to print editor",
      "online custom print studio",
      "design your own sheet",
      "visiting card maker",
      "wedding invitation maker",
      "id card maker",
      "project cover page designer",
    ],
    intro:
      "Use our free online print editor and design maker to create high-resolution, custom printable visiting cards, wedding invitations, academic project covers, ID badges, and letterheads right inside your browser. Enjoy full creative control with a vector-backed canvas, customizable shapes, rich typography, photo uploads, cutting bleed guides, and multi-copy A4 print sheets—all completely private with zero server uploads.",
    howToUse: [
      {
        step: 1,
        title: "Choose a Template or Blank Canvas",
        description:
          "Pick from pre-formatted templates across Visiting Cards, Wedding Invitations, Project Covers, and ID Cards, or start with custom millimeter dimensions.",
      },
      {
        step: 2,
        title: "Customize Typography, Shapes & Colors",
        description:
          "Edit text headings, contact details, fonts, color palettes, and decorative borders using intuitive canvas controls with live alignment guides.",
      },
      {
        step: 3,
        title: "Insert Logos, Photos & Adjust Bleed",
        description:
          "Add personal logos or portrait photos locally, and review print bleed margins to guarantee critical text stays safely inside trimming boundaries.",
      },
      {
        step: 4,
        title: "Export Vector PDF or Multi-Card Print Sheet",
        description:
          "Download crisp 300 DPI vector PDFs, standalone PNGs, or generate multi-copy A4 layout sheets complete with cut marks for commercial or desktop printing.",
      },
    ],
    faqs: [
      {
        question: "What design categories and dimensions are supported in the Design Studio?",
        answer:
          "Design Studio supports 5 main categories: Standard Visiting Cards (3.5 × 2.0 in / 88.9 × 50.8 mm), Wedding & Ceremony Invitations (5×7, A4, A5, 4×6, 6×8, 8×10, 6×6 & custom sizes), Academic Project Covers (A4 / 210 × 297 mm), CR80 ID Badges (85.6 × 53.98 mm), and Professional Letterheads (A4, US Letter, A5, Executive 8×10 & custom sizes).",
      },
      {
        question: "Can I design double-sided cards with front and back layouts?",
        answer:
          "Yes. The studio enables seamless switching between front and back canvas surfaces, allowing you to design matching reverse sides for visiting cards and identity badges with aligned margins.",
      },
      {
        question: "How does multi-copy A4 print sheet generation work?",
        answer:
          "The export engine automatically tiles multiple copies of your finished card design across standard A4 paper with calibrated spacing and precision crop marks for easy guillotine trimming.",
      },
      {
        question: "Are my company logos, photos, or client details stored on a server?",
        answer:
          "No. The Design Studio operates 100% locally in your browser memory via Konva and Canvas APIs. No graphics, personal text, or template configurations are ever transmitted to any backend server.",
      },
    ],
    relatedTools: [
      {
        toolId: "letterhead-maker",
        title: "Free Letterhead Maker",
        href: "/tools/letterhead-maker",
        description:
          "Create professional company, school, and organization letterheads with 8 templates, custom logos, and PDF/PNG export.",
      },
      {
        toolId: "project-cover-maker",
        title: "Free School/College Project Cover Maker",
        href: "/tools/project-cover-maker",
        description:
          "Dedicated A4 school and college project cover maker with 16 templates, 15 languages, and Quick Edit.",
      },
      {
        toolId: "wedding-card-maker",
        title: "Free Wedding Card Maker",
        href: "/tools/wedding-card-maker",
        description:
          "Create traditional and modern Indian wedding invitations with 30 templates and 15 languages.",
      },
      {
        toolId: "visiting-card-maker",
        title: "Free Visiting Card Maker",
        href: "/tools/visiting-card-maker",
        description:
          "Design double-sided 3.5 × 2 inch business cards with logos and multi-copy A4 print sheets.",
      },
      {
        toolId: "bulk-id-card-maker",
        title: "Free Bulk ID Card Maker",
        href: "/tools/bulk-id-card-maker",
        description:
          "Generate personalized student, employee, and event ID cards in bulk from Excel or CSV with photo matching.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description:
          "Crop Voter ID, PAN, Aadhaar, Ration cards, and custom certificates for PVC printing.",
      },
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description:
          "Generate compliant biometric passport and visa photos for identity applications.",
      },
      {
        toolId: "resume-maker",
        title: "Free ATS-Friendly Resume Maker",
        href: "/tools/resume-maker",
        description:
          "Build clean, machine-readable resumes and CVs with instant PDF export.",
      },
      {
        toolId: "multiple-photo-maker",
        title: "Free Multiple Photo Maker",
        href: "/tools/multiple-photo-maker",
        description:
          "Print multiple passport photos tiled across standard A4 and 4×6 photo sheets.",
      },
    ],
    categoryHighlights: [
      {
        title: "Visiting & Business Cards",
        subtitle: "Professional Networking & Brand Identity",
        dimensions: "3.5 × 2.0 in (88.9 × 50.8 mm)",
        description:
          "Craft modern corporate or entrepreneurial business cards with double-sided layouts, QR code placement, logo embedding, and multi-up A4 sheet printing.",
      },
      {
        title: "Wedding & Event Invitations",
        subtitle: "Traditional & Contemporary Celebration Stationery",
        dimensions: "5.0 × 7.0 in (127 × 177.8 mm)",
        description:
          "Design elegant wedding invites, engagement cards, and party stationery with ornamental borders, refined serif typography, and rich cultural color palettes.",
      },
      {
        title: "Academic & Project Front Covers",
        subtitle: "School, College & University Assignment Presentations",
        dimensions: "Standard A4 (210 × 297 mm)",
        description:
          "Format clean front covers for college practical files, dissertations, project reports, and school submissions with institutional seals and student details.",
      },
      {
        title: "Identity & Membership Cards",
        subtitle: "Standard CR80 Badges & Access Passes",
        dimensions: "ISO CR80 (85.6 × 53.98 mm)",
        description:
          "Produce crisp student IDs, corporate employee badges, and event entry passes featuring portrait photo placeholders, role badges, and barcode zones.",
      },
      {
        title: "Business & School Letterheads",
        subtitle: "Official Correspondence & Stationery",
        dimensions: "A4, Letter, A5 & Custom",
        description:
          "Create editable company, shop, school, and organization letterheads with custom logos, brand colors, reference/date headers, and full-page PDF/PNG export.",
      },
    ],
  },
  "bulk-card-crop": {
    toolId: "bulk-card-crop",
    h1: "Free Bulk Card Crop – Batch ID & Document Studio",
    seoTitle: "Bulk ID Card Cropper – Batch Upload & Classify | Print Ready Designs",
    metaDescription:
      "Upload and organize multiple Aadhaar, UTIITSL PAN, NSDL PAN, Voter ID, Ration Card, and custom PDFs or images in one browser batch with per-file validation and PDF unlock.",
    primaryKeyword: "bulk card crop online",
    keywords: [
      "bulk card crop online",
      "batch aadhaar pan card cropper",
      "multiple id card pdf upload",
      "nsdl utiitsl pan bulk tool",
    ],
    intro:
      "Prepare multiple identity documents together in one privacy-first browser batch. Upload PDF, JPG, JPEG, and PNG files with isolated per-file state, local password unlocking for protected PDFs, and editable card-type detection from filenames.",
    howToUse: [
      {
        step: 1,
        title: "Drop or Select Multiple Files",
        description:
          "Drag and drop or browse multiple PDF, JPG, JPEG, and PNG files up to 30 MB per file directly in your browser.",
      },
      {
        step: 2,
        title: "Verify Filename Card-Type Suggestions",
        description:
          "Matching filenames automatically suggest Aadhaar, UTIITSL PAN, NSDL PAN, Voter Card, or Ration Card while leaving ambiguous files ready for your selection.",
      },
      {
        step: 3,
        title: "Unlock Protected PDFs Individually",
        description:
          "Enter passwords directly on any encrypted PDF card without affecting or interrupting other uploaded files in your batch.",
      },
      {
        step: 4,
        title: "Review Batch Upload Summary",
        description:
          "Check readiness, duplicate notices, and validation statuses across your entire batch before moving forward.",
      },
    ],
    faqs: [
      {
        question: "Are my uploaded documents sent to a server during bulk upload?",
        answer:
          "No. All file validation, image previewing, and PDF decryption run strictly inside your browser memory with zero server uploads.",
      },
      {
        question: "Does Bulk Card Crop distinguish between UTIITSL and NSDL PAN cards?",
        answer:
          "Yes. UTIITSL PAN Card and NSDL PAN Card are kept as separate document types, and filenames mentioning PAN without NSDL/Protean or UTI/UTIITSL remain unselected for manual choice.",
      },
      {
        question: "What happens if one uploaded file is invalid or corrupted?",
        answer:
          "Only that individual file shows a validation error indicator; all other valid files in your batch continue loading normally.",
      },
      {
        question: "Can I override an automatically suggested document type?",
        answer:
          "Yes. Every file card has an independent dropdown, and any manual selection always overrides filename suggestions and will not be automatically changed.",
      },
    ],
    relatedTools: [
      {
        toolId: "letterhead-maker",
        title: "Free Letterhead Maker",
        href: "/tools/letterhead-maker",
        description:
          "Create professional company, school, and organization letterheads with 8 templates, custom logos, and PDF/PNG export.",
      },
      {
        toolId: "project-cover-maker",
        title: "Free School/College Project Cover Maker",
        href: "/tools/project-cover-maker",
        description:
          "Dedicated A4 school and college project cover maker with 16 templates, 15 languages, and Quick Edit.",
      },
      {
        toolId: "wedding-card-maker",
        title: "Free Wedding Card Maker",
        href: "/tools/wedding-card-maker",
        description:
          "Create traditional and modern Indian wedding invitations with 30 templates and 15 languages.",
      },
      {
        toolId: "visiting-card-maker",
        title: "Free Visiting Card Maker",
        href: "/tools/visiting-card-maker",
        description:
          "Design double-sided 3.5 × 2 inch business cards with logos and multi-copy A4 print sheets.",
      },
      {
        toolId: "bulk-id-card-maker",
        title: "Free Bulk ID Card Maker",
        href: "/tools/bulk-id-card-maker",
        description:
          "Generate personalized student, employee, and event ID cards in bulk from Excel or CSV with photo matching.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description:
          "Single-document studio for auto-detecting, cropping, enhancing, and printing ID cards.",
      },
      {
        toolId: "aadhaar-card-crop",
        title: "Free Aadhaar Card Crop Tool",
        href: "/tools/aadhaar-card-crop",
        description:
          "Dedicated single-document e-Aadhaar cropper with CR80 and A4 print layouts.",
      },
      {
        toolId: "pan-card-crop",
        title: "Free PAN Card Crop Tool",
        href: "/tools/pan-card-crop",
        description:
          "Extract front and back NSDL or UTIITSL PAN cards to CR80 print proportions.",
      },
      {
        toolId: "ration-card-crop",
        title: "Free Ration Card Crop Tool",
        href: "/tools/ration-card-crop",
        description:
          "Crop and enhance digital Ration Card slips for laminated wallet printing.",
      },
    ],
  },
  "question-paper-maker": {
    toolId: "question-paper-maker",
    canonicalPath: "/question-paper-maker",
    h1: "Free Online Question Paper Maker",
    seoTitle: "Free Online Question Paper Maker – PDF Export | Print Ready Designs",
    metaDescription:
      "Create school, college, and university exam papers with 16 question types, automatic bilingual translation, manual drag-and-resize layout editing, 6 templates, 15 languages, math equations, answer keys, and print-ready PDF, PNG, or ZIP export.",
    primaryKeyword: "Free Question Paper Maker",
    keywords: [
      "Free Question Paper Maker",
      "Create question paper online",
      "Make test paper online",
      "Question paper typing app",
      "Exam paper making app",
      "Paper setter",
      "Question paper kaise banaye",
      "Test paper design",
      "Question Paper Maker PDF",
      "School Question Paper Maker",
      "Bengali Question Paper Maker",
      "Hindi Question Paper Maker",
      "Maths Question Paper Maker",
      "Bilingual Question Paper Maker",
      "Automatic Question Paper Translation",
      "Hindi and English Question Paper Maker",
      "Printable Question Paper Maker",
      "Kids Worksheet Maker",
      "Image-Based Question Paper Maker",
    ],
    intro:
      "Create professional school, college and university examination papers with customizable templates, multilingual typing, automatic marks calculation and print-ready downloads.",
    ogImage: {
      url: "/question-paper-maker/opengraph-image",
      width: 1200,
      height: 630,
      alt: "Free Question Paper Maker Online – 15 Languages & Print-Ready PDF | Print Ready Designs",
    },
    howToUse: [
      {
        step: 1,
        title: "Choose Education Level & Exam Details",
        description:
          "Select from Pre-primary, School, Undergraduate, Postgraduate, Competitive, or Custom education categories, and enter your institution name, subject, paper code, date, and duration.",
      },
      {
        step: 2,
        title: "Add Sections, Questions & Equations",
        description:
          "Build your paper using 16 question types—including MCQ, Fill in the Blanks, Match the Columns, Comprehension, Assertion & Reason, Numericals, and Image/Diagram questions—with built-in math equations.",
      },
      {
        step: 3,
        title: "Pick a Template & Regional Language",
        description:
          "Switch between 6 print-ready templates (Classic School, Compact Exam, University, Kids Worksheet, Coaching Test, Modern Exam) and type in 15 supported languages with offline phonetic typing.",
      },
      {
        step: 4,
        title: "Export PDF, PNG, JPG or Answer Key",
        description:
          "Review live pagination, generate teacher Answer Keys or shuffled Exam Sets (A/B/C/D), save an editable .qpaper project file, and download print-ready PDF, PNG, JPG, or ZIP.",
      },
    ],
    faqs: [
      {
        question: "Is the Question Paper Maker free?",
        answer:
          "Yes. Print Ready Designs Question Paper Maker is 100% free to use with no subscription, no watermark on exported papers, and no limit on the number of question papers you can create or download.",
      },
      {
        question: "Can I create a Bengali question paper using an English keyboard?",
        answer:
          "Yes. Select Bengali as your Typing Language in the Language Settings tab or input toolbar to type phonetically using a standard English QWERTY keyboard (for example, typing 'bangla' or 'prashna' suggests Bengali Unicode words completely offline inside your browser).",
      },
      {
        question: "Which Indian languages are supported?",
        answer:
          "The workspace supports 15 languages for both interface labels and question paper rendering: English, Bengali, Hindi, Assamese, Odia, Urdu (with RTL support), Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi (Gurmukhi), Sanskrit, and Nepali—all with offline browser-side phonetic typing adapters and on-demand Noto fonts.",
      },
      {
        question: "Can I create a question paper without an account?",
        answer:
          "Yes. No login, registration, email address, or account is required. You can open the workspace and start building your exam paper immediately.",
      },
      {
        question: "Can I download my question paper as PDF?",
        answer:
          "Yes. You can export your composed paper as a multi-page print-ready PDF, high-resolution PNG or JPG images, a ZIP archive of all pages, or print directly from your browser using the same authoritative layout engine.",
      },
      {
        question: "Can I create mathematics question papers with equations?",
        answer:
          "Yes. The built-in visual Math Equation Editor lets you insert fractions, square and nth roots, superscripts/subscripts, Greek symbols, matrices, and scientific notation directly inside questions and options.",
      },
      {
        question: "Can I generate an answer key?",
        answer:
          "Yes. When you mark correct options or enter expected answers while authoring questions, you can switch to the Answer Key view and export a dedicated Answer Key PDF or image set.",
      },
      {
        question: "Can I create multiple examination sets?",
        answer:
          "Yes. Use the Exam Sets dialog to generate shuffled variants (such as Set A, Set B, Set C, and Set D) with matching set-specific Answer Keys.",
      },
      {
        question: "Does the tool support nursery and UKG worksheets?",
        answer:
          "Yes. Select Pre-primary (Playgroup, Nursery, LKG, UKG, Kindergarten) together with the Kids Worksheet template for larger readable text, optional worksheet borders, student name/roll fields, and image/diagram answer spaces.",
      },
      {
        question: "Can university teachers create semester examination papers?",
        answer:
          "Yes. The University template and Higher Education categories support department names, degree/course titles, year or semester labels, paper codes, academic sessions, and structured sub-questions.",
      },
      {
        question: "Is my question paper uploaded or automatically saved?",
        answer:
          "No. All question authoring, marks calculation, phonetic typing, and PDF/image rendering run locally in temporary browser memory. Examination content is never uploaded to a server or stored automatically in LocalStorage, SessionStorage, or IndexedDB.",
      },
      {
        question: "Can I create a bilingual question paper (e.g., English and Hindi or Bengali)?",
        answer:
          "Yes. Enable Bilingual Question Paper in the Language tab to pair a primary and secondary language. Where your browser supports the on-device Translator API for that language pair, you can auto-translate individual questions, sections, or the entire paper while preserving math expressions and numbers; in all browsers, you can manually enter or edit secondary-language text.",
      },
      {
        question: "Can I manually move images, edit text directly, or add answer lines?",
        answer:
          "Yes. Switch the live preview from Auto Layout to Manual Edit to drag and resize images, double-click text to edit inline, insert custom text boxes, and add printable answer lines—all while preserving automatic pagination and PDF/PNG/JPG export accuracy.",
      },
      {
        question: "Can I reopen a downloaded editable project?",
        answer:
          "Yes. Use Save Project to download a .qpaper file to your device, and use Open Project later to reload and continue editing your examination paper or import reusable .qbank question collections.",
      },
    ],
    relatedTools: [
      {
        toolId: "project-cover-maker",
        title: "Free School & College Project Cover Maker",
        href: "/tools/project-cover-maker",
        description:
          "Create A4 school and college project front pages in 15 languages with PDF/PNG export.",
      },
      {
        toolId: "letterhead-maker",
        title: "Free Letterhead Maker",
        href: "/tools/letterhead-maker",
        description:
          "Create school, college, and organization letterheads with custom logos and PDF export.",
      },
      {
        toolId: "design-studio",
        title: "Free Design Studio",
        href: "/tools/design-studio",
        description:
          "Create school certificates, ID cards, project covers, and printable templates.",
      },
      {
        toolId: "whatsapp-image-to-clean-pdf",
        title: "WhatsApp Image to Clean PDF",
        href: "/tools/whatsapp-image-to-clean-pdf",
        description:
          "Clean up and convert scanned worksheets or notes into sharp printable PDFs.",
      },
    ],
  },
  "image-resizer-compressor": {
    toolId: "image-resizer-compressor",
    canonicalPath: "/tools/image-resizer-compressor",
    h1: "Free Online Image Resizer & Compressor",
    seoTitle: "Free Image Resizer & Compressor in KB, PX & CM | Print Ready Designs",
    metaDescription:
      "Crop, resize, and compress JPG, PNG, and WebP images to exact px, mm, cm, or inch dimensions and target KB limits for online application forms—100% in your browser.",
    primaryKeyword: "free image resizer and compressor",
    keywords: [
      "image resizer",
      "image compressor",
      "resize image online",
      "compress image to KB",
      "resize image in pixels",
      "resize image in cm",
      "resize image in mm",
      "signature resizer",
      "photo resizer",
      "compress JPG PNG WebP",
    ],
    intro:
      "Crop, resize and compress images to exact dimensions and file-size requirements directly in your browser.",
    howToUse: [
      {
        step: 1,
        title: "Upload Your Image",
        description:
          "Select or drop a JPEG, PNG, or WebP image (up to 25 MB). Your original file stays untouched in browser memory.",
      },
      {
        step: 2,
        title: "Enable Flexible Crop (Optional)",
        description:
          "Turn on Crop to frame the exact area using 8 adjustable handles, free or locked aspect ratio, and zoom/pan controls.",
      },
      {
        step: 3,
        title: "Set Exact Resize Dimensions (Optional)",
        description:
          "Enter your required Width and Height in px, mm, cm, or inches with DPI selection, and lock or unlock aspect ratio.",
      },
      {
        step: 4,
        title: "Compress, Inspect & Download",
        description:
          "Choose JPEG, PNG, or WebP and an optional max KB or KB range, process from the original source, inspect the output, and download.",
      },
    ],
    faqs: [
      {
        question: "What image formats are supported?",
        answer:
          "You can upload and export JPEG/JPG, PNG, and WebP images up to 25 MB.",
      },
      {
        question: "Can I resize an image to an exact pixel size?",
        answer:
          "Yes. Enable Resize, select px as the unit, and enter your exact Width and Height. You can lock or unlock the aspect ratio depending on whether your form requires exact non-proportional dimensions.",
      },
      {
        question: "Can I resize an image in cm, mm, or inches?",
        answer:
          "Yes. Choose cm, mm, or inch and select a DPI (such as 300 DPI). The tool converts your physical dimensions into exact integer pixels using the selected DPI.",
      },
      {
        question: "Can I compress an image to 20 KB, 50 KB, or a specific KB range?",
        answer:
          "Yes. For JPEG and WebP, you can set a Maximum size (for example 50 KB) or a Size range (for example 20–50 KB). Smart mode searches for the highest practical quality that fits your target, and warns you if reaching a very small limit would require overly strong compression.",
      },
      {
        question: "Why can't my PNG reach the target KB limit?",
        answer:
          "PNG uses lossless encoding, so it cannot reduce file size through JPEG-style quality sliders. If a PNG exceeds your target KB limit, switch the output format to JPEG or WebP, or reduce the output dimensions.",
      },
      {
        question: "Does resizing reduce image quality?",
        answer:
          "Reducing pixel dimensions removes pixel data, and JPEG or WebP compression can be lossy depending on the quality level. The tool always renders from your original uploaded file in a single pass rather than repeatedly re-compressing previews.",
      },
      {
        question: "Can I crop a signature before resizing it?",
        answer:
          "Yes. Enable Crop to trim tightly around your signature with the 8-handle cropper, then enable Resize to set the final required width, height, and file size independently.",
      },
      {
        question: "Can I use this for online or government application forms, and are my images uploaded?",
        answer:
          "Yes—enter the exact dimensions and KB limit specified in your official form instructions. All cropping, resizing, and compression run locally in your browser memory; your images are never uploaded to a server.",
      },
    ],
    relatedTools: [
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description:
          "Create printable 35×45 mm passport and visa photos with customizable backdrops.",
      },
      {
        toolId: "photo-editor",
        title: "Free Advanced Photo Editor",
        href: "/tools/photo-editor",
        description:
          "Adjust brightness, contrast, saturation, and crop aspect ratios in browser memory.",
      },
      {
        toolId: "project-cover-maker",
        title: "Free Project Cover Maker",
        href: "/tools/project-cover-maker",
        description:
          "Resize student photos and school logos before placing them on A4 project covers.",
      },
      {
        toolId: "bulk-id-card-maker",
        title: "Free Bulk ID Card Maker",
        href: "/tools/bulk-id-card-maker",
        description:
          "Optimize portrait photos before matching them in bulk to Excel or CSV ID card rosters.",
      },
    ],
  },
  "bulk-id-card-maker": {
    toolId: "bulk-id-card-maker",
    h1: "Free Bulk ID Card Maker",
    seoTitle: "Bulk ID Card Maker – Excel to Printable ID Cards | Print Ready Designs",
    metaDescription:
      "Generate student, employee, and event ID cards in bulk from Excel or CSV rosters with automatic photo matching. Export A4/4×6 duplex print PDFs or PNG/PDF ZIP archives.",
    primaryKeyword: "bulk id card maker",
    canonicalPath: "/tools/bulk-id-card-maker",
    keywords: [
      "bulk id card maker",
      "excel to id card",
      "csv to id card",
      "student id card maker",
      "school id card generator",
      "employee id card maker",
      "staff id card generator",
      "event id card pass",
      "bulk photo id card",
      "id card printing a4",
      "bulk id card pdf",
      "id card zip download",
    ],
    intro:
      "Create personalized ID cards in bulk using Excel or CSV data, custom templates and automatic photograph matching. Review individual cards and download high-resolution PNG images, individual PDF files or print-ready sheets.",
    howToUse: [
      {
        step: 1,
        title: "Select an ID Card Template or Custom Size",
        description:
          "Choose from 8 CR80 templates (Corporate Employee, Student Campus, Modern School Student, Event Pass, Healthcare Staff, Industrial Workforce, Membership Card, and Visitor Pass), or start with a standard/custom blank canvas.",
      },
      {
        step: 2,
        title: "Customize the Shared Master Design",
        description:
          "Edit colors, logos, fonts, shapes, and front/back layouts in the browser-based Design Studio editor.",
      },
      {
        step: 3,
        title: "Upload Excel or CSV Records",
        description:
          "Import .xlsx, .xls, or .csv files with any custom column names, select the right worksheet and header row, and preview records locally.",
      },
      {
        step: 4,
        title: "Map Spreadsheet Columns to Design Fields",
        description:
          "Bind single columns or combine multiple columns into composite text blocks, and mark image or rectangular shape frames as photograph targets.",
      },
      {
        step: 5,
        title: "Upload & Match Photographs",
        description:
          "Import a photo folder, ZIP archive, or multiple images and match them deterministically by filename, unique ID, or person name.",
      },
      {
        step: 6,
        title: "Review, Correct & Validate Individual Cards",
        description:
          "Inspect each personalized card, fix typos or photo framing, exclude unwanted rows, and resolve any missing/ambiguous items.",
      },
      {
        step: 7,
        title: "Configure Print Layout or Individual Exports",
        description:
          "Arrange unique cards on A4 or 4 × 6 sheets with Optimize Fill, cut marks, and duplex alignment, or choose individual PNG/PDF ZIP exports.",
      },
      {
        step: 8,
        title: "Download Print-Ready PDFs or ZIP Archives",
        description:
          "Generate and download your print-ready multi-card PDF, individual PNG ZIP, individual PDF ZIP, or combined cards PDF directly in your browser.",
      },
    ],
    categoryHighlights: [
      {
        title: "What is a Bulk ID Card Maker?",
        subtitle: "Shared Master + Spreadsheet Records",
        dimensions: "CR80 / Custom",
        description:
          "Instead of designing cards one by one, a Bulk ID Card Maker combines one shared master design with your Excel or CSV roster and photograph collection to generate hundreds of personalized ID cards automatically.",
      },
      {
        title: "Supported Organizational ID Card Types",
        subtitle: "Schools, Staff, Events & Healthcare",
        dimensions: "85.6 × 53.98 mm",
        description:
          "Built for school student IDs, college and university campus cards, corporate employee badges, event and conference passes, healthcare staff IDs, membership cards, and custom organizational badges (not for government-issued IDs).",
      },
      {
        title: "Flexible Excel & CSV Import",
        subtitle: "Arbitrary Columns & Unicode",
        dimensions: ".xlsx / .xls / .csv",
        description:
          "Supports .xlsx, .xls, and .csv with arbitrary column names and order, leading-zero preservation, Unicode (English, Hindi, Bengali) text, worksheet selection, and per-record corrections.",
      },
      {
        title: "Automatic Photograph Matching",
        subtitle: "Folder, ZIP & Multi-Image",
        dimensions: "JPG / PNG / WebP",
        description:
          "Upload a folder, ZIP archive, or multiple images and match by explicit filename, unique ID (preserving leading zeros), or person name—with strict ambiguity checks and manual assignment.",
      },
      {
        title: "Professional A4 & 4×6 Duplex Printing",
        subtitle: "Optimize Fill & Cut Marks",
        dimensions: "A4 / 4×6 in",
        description:
          "Tiles unique personalized cards on A4 (210 × 297 mm) or 4 × 6 in (101.6 × 152.4 mm) sheets with adjustable margins, spacing, Optimize Fill rotation, cutting guides, and long/short-edge duplex alignment.",
      },
      {
        title: "Four Bulk Download Modes",
        subtitle: "Client-Side PDF & ZIP",
        dimensions: "150 / 300 / 600 DPI",
        description:
          "Export a Print-Ready Multi-Card PDF, Individual High-Res PNGs in ZIP, Individual PDFs in ZIP, or a Combined Individual Cards PDF—all processed locally in browser memory with zero file uploads.",
      },
    ],
    faqs: [
      {
        question: "Is the Bulk ID Card Maker free?",
        answer:
          "Yes. The Free Bulk ID Card Maker is completely free to use in your browser with no watermarks, sign-ups, or per-card fees.",
      },
      {
        question: "Can I create ID cards directly from Excel?",
        answer:
          "Yes. You can upload .xlsx, .xls, or .csv spreadsheets directly, pick the worksheet and header row, and map your columns onto any text element on the card.",
      },
      {
        question: "Do I need a specific Excel format?",
        answer:
          "No. You can use any custom column names, column order, or number of fields. You map your own columns to your master design in Step 3.",
      },
      {
        question: "Can I upload hundreds of photographs together?",
        answer:
          "Yes. You can select an entire folder, upload a .zip archive, or drag and drop multiple JPG, PNG, or WebP images at once, subject to browser memory limits (up to 5,000 photos per collection).",
      },
      {
        question: "How are photographs matched automatically?",
        answer:
          "You can match photographs deterministically by explicit filename column, unique ID (such as Roll Number or Employee ID with leading zeros preserved), or person name, and manually resolve any missing or ambiguous matches.",
      },
      {
        question: "Can I correct individual ID cards before downloading?",
        answer:
          "Yes. In Step 5, you can edit individual spreadsheet values, override composite card text, swap photographs, adjust zoom/pan framing, or exclude specific records without altering your original file.",
      },
      {
        question: "Can I download all ID cards in one ZIP file?",
        answer:
          "Yes. Choose Individual PNG Cards (ZIP) or Individual PDF Cards (ZIP) with customizable filenames and flat or per-person folder organization.",
      },
      {
        question: "Can I print multiple different ID cards on one A4 sheet?",
        answer:
          "Yes. By default, the print layout places 1 copy per eligible person consecutively across A4 or 4 × 6 sheets and automatically paginates remaining records.",
      },
      {
        question: "Does the tool support double-sided ID cards?",
        answer:
          "Yes. Templates with Front and Back pages support Front Only, Back Only, and Duplex printing with automatic long-edge and short-edge flip alignment.",
      },
      {
        question: "Can I create ID cards in Bengali or Hindi?",
        answer:
          "Yes. Both the spreadsheet importer and the high-resolution card/PDF exporter support Unicode scripts including Bengali and Hindi using your browser's available fonts.",
      },
      {
        question: "Are my photographs and Excel files uploaded to a server?",
        answer:
          "No. Spreadsheet parsing, photograph matching, card rendering, and PDF/ZIP generation run locally in your browser memory. Note that standard site-level analytics or advertising scripts on public pages operate separately from your local files and never receive spreadsheet or photo data.",
      },
      {
        question: "Is there a limit to the number of ID cards?",
        answer:
          "Because all rendering runs inside your browser's memory, spreadsheet import supports up to 5,000 records per batch and single export runs are bounded to 1,000 records (or 2,000 rendered pages) with batch-range selection for larger rosters.",
      },
    ],
    relatedTools: [
      {
        toolId: "design-studio",
        title: "Free Design Studio",
        href: "/tools/design-studio",
        description:
          "Design single visiting cards, wedding invitations, project covers, letterheads, and ID badges.",
      },
      {
        toolId: "letterhead-maker",
        title: "Free Letterhead Maker",
        href: "/tools/letterhead-maker",
        description:
          "Create matching school, college, and corporate letterheads with custom logos.",
      },
      {
        toolId: "bulk-card-crop",
        title: "Free Bulk Card Crop",
        href: "/tools/bulk-card-crop",
        description:
          "Crop multiple scanned Aadhaar, PAN, Voter, or Ration cards into PVC print sheets.",
      },
      {
        toolId: "photo-studio",
        title: "Free Passport Photo Studio",
        href: "/tools/photo-studio",
        description:
          "Prepare uniform portrait headshots with standard dimensions before bulk matching.",
      },
    ],
  },
  "project-cover-maker": {
    toolId: "project-cover-maker",
    canonicalPath: "/tools/project-cover-maker",
    h1: "Free School & College Project Cover Maker",
    seoTitle: "Free School & College Project Cover Maker | Print Ready Designs",
    metaDescription:
      "Create A4 school project front pages, college assignment covers, and practical file title sheets. Customize 16 templates in 15 languages and download print-ready PDF or PNG.",
    primaryKeyword: "Free Project Cover Maker",
    keywords: [
      "Free Project Cover Maker",
      "School Project Cover Maker",
      "College Project Cover Maker",
      "Project Front Page Maker",
      "Assignment Cover Page Maker",
      "A4 Project Cover Page Design",
    ],
    intro:
      "Design professional school, college, and university project front pages, assignment covers, and practical file title sheets in standard A4 (210 × 297 mm) format — 100% free and locally in your browser.",
    howToUse: [
      {
        step: 1,
        title: "Select a Project Cover Template",
        description:
          "Choose from 16 A4 project cover templates including Classic School, Pencil Art, Floral Elegance, Eco Green, Science, Mathematics, Geography, Computer Science, Indian Traditional, and Minimal Practical.",
      },
      {
        step: 2,
        title: "Enter School or College Information",
        description:
          "Use Quick Edit mode to enter your institution name, academic session, and upload your school or college logo into the logo placeholder.",
      },
      {
        step: 3,
        title: "Add Student Details & Project Topic",
        description:
          "Fill in your project heading, subject, topic, student name, class, section, roll number, registration number, and teacher submission details in any of 15 supported languages.",
      },
      {
        step: 4,
        title: "Customize Text, Borders, Photos & Colors",
        description:
          "Switch to Advanced Design anytime to apply curved headings, smart page borders, 95+ vector elements, masked student photo shapes, global color themes, or Ink Saver Mode.",
      },
      {
        step: 5,
        title: "Download PDF or PNG & Print",
        description:
          "Download an exact 210 × 297 mm A4 full-page PDF (0 mm added margins, 1:1 scale) or high-resolution PNG/JPEG, or print directly from your browser.",
      },
    ],
    faqs: [
      {
        question: "What is a project cover page maker?",
        answer:
          "A project cover page maker is an online design tool that helps school and college students create formatted title pages for projects, assignments, and practical files without manually building layouts from scratch.",
      },
      {
        question: "How can I create a school project front page online?",
        answer:
          "Click Start Designing, choose a template under Project Covers, enter your school name, subject, topic, and student details in Quick Edit, and download your ready-to-print A4 PDF or PNG.",
      },
      {
        question: "Is the Project Cover Maker free?",
        answer:
          "Yes. All 16 project cover templates, Quick Edit, Advanced Design, 15-language typing, borders, vector icons, and PDF/PNG exports are 100% free with no watermarks or sign-up required.",
      },
      {
        question: "Can I create a college assignment cover page?",
        answer:
          "Yes. Templates like Academic Formal A4, Tech & Engineering, Minimalist Thesis, Royal Academic, and Computer Science are designed for college assignments, lab reports, and university submissions.",
      },
      {
        question: "Can I create an A4 project cover page?",
        answer:
          "Yes. Every project cover template is calibrated to standard ISO A4 portrait dimensions (210 × 297 mm) with safe binding margins, and exports as an exact 210 × 297 mm PDF.",
      },
      {
        question: "Can I add my school logo and student photograph?",
        answer:
          "Yes. Templates include dedicated photo and logo placeholders. You can upload PNG, JPG, WebP, or SVG files, choose from 13 non-destructive image mask shapes, and adjust crop zoom and position.",
      },
      {
        question: "Can I create project covers in Bengali, Hindi or other languages?",
        answer:
          "Yes. Both Design Language and Typing Language support 15 languages (English, Bengali, Hindi, Assamese, Odia, Urdu, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Sanskrit, and Nepali) with offline phonetic typing.",
      },
      {
        question: "Can I customize borders and text styles?",
        answer:
          "Yes. Advanced Design includes 12 smart page border presets with millimeter controls, 95+ vector elements and dividers, curved text effects, text outlines, shadows, highlights, gradients, and 9 global color themes.",
      },
      {
        question: "Can I download my project cover as a PDF or PNG?",
        answer:
          "Yes. You can download a full-page vector/high-DPI PDF at exact A4 dimensions or export PNG and JPEG images at 150, 300, or 600 DPI.",
      },
      {
        question: "Can I print my project cover directly?",
        answer:
          "Yes. Download the full-page A4 PDF and print it at 100% Actual Size from your browser or system PDF viewer. You can also enable Ink Saver Mode before downloading to reduce heavy color fills for black-and-white printing.",
      },
      {
        question: "Can I change templates without entering my details again?",
        answer:
          "Yes. In Quick Edit mode, switching templates automatically preserves your institution name, subject, project topic, student details, and uploaded photos/logos while applying the new template's layout.",
      },
      {
        question: "Are my uploaded photos processed locally?",
        answer:
          "Yes. All image uploads, text rendering, and PDF/PNG generation happen 100% inside your browser memory. Nothing is uploaded to external servers.",
      },
    ],
    relatedTools: [
      {
        toolId: "design-studio",
        title: "Free Design Studio",
        href: "/tools/design-studio",
        description:
          "Full multi-category studio for visiting cards, wedding cards, ID cards, and project covers.",
      },
      {
        toolId: "question-paper-maker",
        title: "Question Paper Maker",
        href: "/question-paper-maker",
        description:
          "Create school and college exam papers in 15 languages with automatic marks and PDF export.",
      },
      {
        toolId: "resume-maker",
        title: "Free Resume / CV Maker",
        href: "/tools/resume-maker",
        description:
          "Build clean, ATS-friendly student and graduate resumes with instant vector PDF export.",
      },
      {
        toolId: "image-resizer-compressor",
        title: "Free Image Resizer & Compressor",
        href: "/tools/image-resizer-compressor",
        description:
          "Resize or compress student photos and school logos before placing them on your cover.",
      },
      {
        toolId: "raw-image-to-pdf",
        title: "WhatsApp Image to Clean PDF",
        href: "/tools/whatsapp-image-to-clean-pdf",
        description:
          "Convert handwritten project pages or assignment photos into clean printable PDFs.",
      },
    ],
    ogImage: {
      url: "/tools/project-cover-maker/opengraph-image",
      width: 1200,
      height: 630,
      alt: "Free School & College Project Cover Maker Online | Print Ready Designs",
    },
  },
  "family-tree-maker": {
    toolId: "family-tree-maker",
    canonicalPath: "/family-tree-maker",
    h1: "Free Online Family Tree Maker",
    seoTitle: "Free Family Tree Maker – Printable Templates | Print Ready Designs",
    metaDescription:
      "Create multi-generation family genealogy charts with smart automatic layouts, manual box editing, multilingual phonetic typing, and print-ready A4/A3 PDF or PNG export.",
    primaryKeyword: "Free Family Tree Maker",
    keywords: [
      "Free Family Tree Maker",
      "Family Tree Maker Online",
      "Family Genealogy Maker",
      "Family Tree PDF Maker",
      "Printable Family Tree Maker",
      "Family Relationship Chart",
      "Multigeneration Family Tree",
      "Editable Family Tree",
      "Bengali Family Tree Maker",
      "Multilingual Family Tree Maker",
      "Vanshavali Maker",
      "বংশলতিকা",
      "वंशावली",
    ],
    intro:
      "Create professional family genealogy charts with smart automatic layouts, editable member boxes, multilingual typing and print-ready document downloads.",
    howToUse: [
      {
        step: 1,
        title: "Optionally estimate family size",
        description:
          "Use Plan Your Family Tree to estimate member count, generation depth, and paper preferences, or skip planning and begin right away.",
      },
      {
        step: 2,
        title: "Enter the starting ancestor",
        description:
          "Add the starting ancestor's full name and optional living status, gender, dates, address, or remarks.",
      },
      {
        step: 3,
        title: "Add family members and direct relationships",
        description:
          "Use the floating Add Relative window to add sons, daughters, spouses, parents, siblings, or connect existing members sequentially while watching the live preview.",
      },
      {
        step: 4,
        title: "Automatically arrange the genealogy",
        description:
          "Smart Auto arranges branches, wraps long names, and selects portrait or landscape (for 10+ planned members) while respecting locked settings.",
      },
      {
        step: 5,
        title: "Select paper and document settings",
        description:
          "Choose a formal template, document language, A4/A3/Legal/Custom paper size, margins, address block, declaration, and signature spaces.",
      },
      {
        step: 6,
        title: "Customize member boxes if required",
        description:
          "Drag or resize boxes, lock positions, edit custom display labels or additional box text, and add independent text notes.",
      },
      {
        step: 7,
        title: "Download or print the final document",
        description:
          "Export print-ready PDF or 150/300/600 DPI PNG/ZIP files, print directly, or save an editable .project.json backup.",
      },
    ],
    faqs: [
      {
        question: "What is a family genealogy chart?",
        answer:
          "A family genealogy chart (also known as a Vanshavali, বংশলতিকা, or वंशावली) is a structured diagram showing family members and their recorded parent-child, spouse, and sibling relationships across generations.",
      },
      {
        question: "How do I create a family tree online for free?",
        answer:
          "Enter the starting ancestor, then open the non-blocking Add Relative window to add parents, spouses, or children sequentially. Your genealogy chart updates live without sign-up or fees.",
      },
      {
        question: "Can I create a family tree with multiple generations?",
        answer:
          "Yes. You can add parents above the starting ancestor as well as children, grandchildren, and further descendants below across multiple generations.",
      },
      {
        question: "Can the tool automatically arrange family members?",
        answer:
          "Yes. Smart Auto evaluates branch widths, folds wide sibling rows when needed, and applies landscape orientation automatically for 10 or more planned members unless you lock your paper settings.",
      },
      {
        question: "Can I move and resize family member boxes?",
        answer:
          "Yes. You can drag member boxes, resize them, snap to alignment guides, lock positions, and add independent text boxes while preserving relationship connectors.",
      },
      {
        question: "Can I add custom text inside a member box?",
        answer:
          "Yes. In Object Properties you can set custom display names, custom relationship labels, multiline additional text, and toggle age, dates, gender, address, or remarks per member or globally.",
      },
      {
        question: "Can I create a family tree in Bengali or Hindi?",
        answer:
          "Yes. Full localized document labels are included for English, Bengali, and Hindi, and Unicode fonts preserve user-entered names across supported scripts without automatic translation.",
      },
      {
        question: "Does the tool support phonetic typing?",
        answer:
          "Yes. The built-in typing toolbar supports phonetic transliteration and direct keyboard input across supported languages so you can type names, labels, and notes naturally.",
      },
      {
        question: "Can I download my family tree as a PDF?",
        answer:
          "Yes. Click PDF in the toolbar to download a single-page or multipage PDF matching your effective paper size, orientation, and margins.",
      },
      {
        question: "Can I print a large family tree?",
        answer:
          "Yes. Large trees automatically adapt across flexible branches, landscape orientation, larger paper sizes (such as A3), or multipage pagination for direct browser printing or PDF export.",
      },
      {
        question: "Can I save and edit my family tree later?",
        answer:
          "Yes. Use Save Project to download an unencrypted .project.json backup containing your members, relationships, manual positions, and formatting, then reload it anytime with Open Project.",
      },
      {
        question: "Is my family information uploaded or stored?",
        answer:
          "No. All genealogy data, layout calculations, and PDF/PNG exports run locally in your browser memory with zero server uploads or automatic cloud storage.",
      },
      {
        question: "Can I prepare a genealogy chart for office documentation?",
        answer:
          "Yes. The four monochrome templates support formal headings, address fields, member detail tables, declarations, and blank signature spaces for user-prepared supporting documentation.",
      },
      {
        question: "Does the tool issue an official legal heir certificate?",
        answer:
          "No. This utility creates user-prepared genealogy documents only. It does not determine legal heirs, calculate inheritance entitlement, or issue government-certified documents.",
      },
    ],
    relatedTools: [
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description:
          "Prepare Aadhaar, PAN, Voter ID, and Ration Card printouts locally.",
      },
      {
        toolId: "resume-maker",
        title: "Free Resume / CV Maker",
        href: "/tools/resume-maker",
        description:
          "Create clean ATS-friendly resumes with browser vector PDF export.",
      },
      {
        toolId: "question-paper-maker",
        title: "Question Paper Maker",
        href: "/question-paper-maker",
        description:
          "Create multilingual examination papers with print-ready PDF export.",
      },
      {
        toolId: "raw-image-to-pdf",
        title: "Free WhatsApp Image to Clean PDF",
        href: "/tools/whatsapp-image-to-clean-pdf",
        description:
          "Convert smartphone document photos into clean printable A4 PDFs.",
      },
    ],
  },
  "letterhead-maker": {
    toolId: "letterhead-maker",
    canonicalPath: "/tools/letterhead-maker",
    h1: "Free Online Letterhead Maker",
    seoTitle: "Free Letterhead Maker – Printable Templates | Print Ready Designs",
    metaDescription:
      "Create business, school, and organization letterheads with 8 editable templates, custom logos, brand colors, and A4, Letter, A5, or custom sizes. Download PDF or PNG free.",
    primaryKeyword: "Free Letterhead Maker",
    keywords: [
      "Free Letterhead Maker",
      "Online Letterhead Maker",
      "Free Letterhead Templates",
      "Company Letterhead Maker",
      "Business Letterhead Design Online",
      "Printable Letterhead Maker",
      "Letterhead Maker PDF Download",
      "A4 Letterhead Maker",
      "School Letterhead Maker",
      "Custom Letterhead Maker",
      "Letterhead Maker With Logo",
      "Professional Letterhead Templates",
    ],
    intro:
      "Create professional letterheads for companies, shops, schools, organizations, and personal correspondence using editable templates, custom logos, brand colors, and flexible paper sizes — 100% in your browser.",
    howToUse: [
      {
        step: 1,
        title: "Select a Template or Start Blank",
        description:
          "Choose from 8 professional letterhead templates—including Corporate Blue, Emerald Wave, Royal Navy & Gold, Minimal Professional, Crimson Executive, Academic Classic, Modern Geometric, and Green Institutional—or start with a blank canvas.",
      },
      {
        step: 2,
        title: "Choose Paper Size & Orientation",
        description:
          "Keep the default ISO A4 portrait format or switch to US Letter (8.5 × 11 in), ISO A5, Executive 8 × 10 in, Landscape orientation, or custom dimensions.",
      },
      {
        step: 3,
        title: "Enter Organization Details",
        description:
          "Use the Organization Details panel to enter your company or institution name, tagline, address, phone, email, website, reference number, date, registration number, and GSTIN with real-time canvas sync.",
      },
      {
        step: 4,
        title: "Upload Logo & Customize Brand Colors",
        description:
          "Upload your PNG, JPG, WebP, or SVG logo and adjust primary and secondary brand colors to match your identity.",
      },
      {
        step: 5,
        title: "Fine-Tune in Advanced Design",
        description:
          "Switch to Advanced Design anytime to adjust fonts, move or resize elements, toggle layer visibility, or add custom shapes and text.",
      },
      {
        step: 6,
        title: "Download PDF, PNG or Print",
        description:
          "Export a full-page PDF, download a high-resolution PNG (such as 300 DPI), or print directly from your browser.",
      },
    ],
    faqs: [
      {
        question: "Is the Letterhead Maker free?",
        answer:
          "Yes. All 8 letterhead templates, blank canvas mode, Organization Details editing, logo uploads, brand color customization, and PDF/PNG downloads are free to use with no watermarks.",
      },
      {
        question: "How do I create a company letterhead online?",
        answer:
          "Click Start Designing, choose a letterhead template or blank canvas, enter your company name, tagline, address, and contact details in the Organization Details panel, upload your logo, and download your PDF or PNG.",
      },
      {
        question: "Can I upload my own company logo?",
        answer:
          "Yes. You can upload PNG, JPG, WebP, or SVG logos directly in your browser. Uploading a logo replaces the template placeholder cleanly so placeholder borders and sample text are not exported.",
      },
      {
        question: "Can I download my letterhead as a PDF?",
        answer:
          "Yes. The Export dialog lets you download a full-page PDF matching your selected paper size and orientation.",
      },
      {
        question: "Can I download a high-resolution PNG?",
        answer:
          "Yes. You can export your letterhead as a PNG (with 300 DPI as the default letterhead resolution, as well as 72, 150, and 600 DPI presets) or JPEG. Final sharpness also depends on the resolution of any uploaded logo image.",
      },
      {
        question: "Does the tool support paper sizes other than A4?",
        answer:
          "Yes. While ISO A4 (210 × 297 mm) portrait is the default, you can also select US Letter (8.5 × 11 in), ISO A5 (148 × 210 mm), Executive 8 × 10 in, or custom dimensions between 20 mm and 1000 mm.",
      },
      {
        question: "Can I create landscape letterheads?",
        answer:
          "Yes. You can switch between Portrait and Landscape orientation both before opening a template and while editing via the Resize option.",
      },
      {
        question: "Can I customize the template colors and text?",
        answer:
          "Yes. You can change primary and secondary brand colors in the Organization Details panel, edit all text fields directly on the canvas or in the panel, and switch to Advanced Design for full font, shape, and layer control.",
      },
      {
        question: "Can I create a school or organization letterhead?",
        answer:
          "Yes. Templates such as Academic Classic and Green Institutional are tailored for schools, colleges, NGOs, and institutions, and any template can be customized for educational or organizational correspondence.",
      },
      {
        question: "Can I print the letterhead directly?",
        answer:
          "Yes. The Export dialog includes a Print button that sends a full-page print layout at your selected paper size and orientation to your browser print dialog. Actual printable margins depend on your printer hardware and driver settings.",
      },
      {
        question: "Are my uploaded logos and design details stored on a server?",
        answer:
          "No. Your uploaded logos, organization details, and canvas edits are processed locally in your browser memory and are not uploaded to a server for design rendering or storage.",
      },
      {
        question: "Can I create a letterhead from a blank canvas?",
        answer:
          "Yes. Choose Start Blank Canvas in the Letterheads gallery to start with a clean page at your selected standard or custom paper size and build your layout from scratch.",
      },
    ],
    relatedTools: [
      {
        toolId: "design-studio",
        title: "Free Design Studio",
        href: "/tools/design-studio",
        description:
          "Design visiting cards, wedding invitations, project covers, ID cards, and letterheads in one editor.",
      },
      {
        toolId: "project-cover-maker",
        title: "Free School/College Project Cover Maker",
        href: "/tools/project-cover-maker",
        description:
          "Create A4 school and college project front pages and assignment covers with 16 templates.",
      },
      {
        toolId: "resume-maker",
        title: "Free Resume / CV Maker",
        href: "/tools/resume-maker",
        description:
          "Build clean, ATS-friendly resumes and CVs with browser-based PDF export.",
      },
      {
        toolId: "document-studio",
        title: "Free Document Studio",
        href: "/tools/document-studio",
        description:
          "Crop ID cards, certificates, and official documents to print-ready dimensions.",
      },
    ],
  },
  "voter-id-card-crop": {
    toolId: "voter-id-card-crop",
    canonicalPath: "/tools/voter-id-card-crop",
    h1: "Free Voter ID (e-EPIC) Card Cropper Online",
    seoTitle: "Free Voter ID Card Cropper – e-EPIC PVC Print Size | Print Ready Designs",
    metaDescription:
      "Crop Election Commission e-EPIC PDFs or scanned Voter ID cards to standard ISO ID-1 PVC wallet size (85.6 × 53.98 mm). Dual-side alignment and 300 DPI A4 print PDF export.",
    primaryKeyword: "voter id card crop online",
    keywords: [
      "voter id card crop online",
      "e-epic card cropper",
      "voter id pvc print size",
      "crop voter id front and back",
      "e-epic pdf to pvc card a4",
    ],
    intro:
      "Prepare your existing digital e-EPIC PDF or scanned Voter ID card for clean, wallet-sized PVC printing or lamination—100% locally in your browser with zero file uploads.",
    howToUse: [
      {
        step: 1,
        title: "Open Voter ID Preset in Document Studio",
        description:
          "Launch Document Studio with the Voter ID (e-EPIC) preset pre-selected and upload your e-EPIC PDF or scanned card image.",
      },
      {
        step: 2,
        title: "Align Front & Back Sides",
        description:
          "Use automatic detection or drag the ISO ID-1 (85.6 × 53.98 mm) crop boxes over the front and back card sections.",
      },
      {
        step: 3,
        title: "Enhance Text & EPIC Barcode",
        description:
          "Apply contrast and sharpening controls so the voter photograph, EPIC number, and QR barcode remain crisp.",
      },
      {
        step: 4,
        title: "Export 300 DPI A4 Print PDF",
        description:
          "Download a side-by-side A4 print sheet with cutting guides or individual high-resolution PNGs ready for lamination.",
      },
    ],
    faqs: [
      {
        question: "What size does the Voter ID Card Cropper export?",
        answer:
          "It formats both front and back sides to standard ISO/IEC 7810 ID-1 (CR80) wallet dimensions: 85.60 × 53.98 mm at 300 DPI.",
      },
      {
        question: "Can I crop a downloaded e-EPIC PDF?",
        answer:
          "Yes. Upload your e-EPIC PDF or image directly into the browser workspace, isolate front and back sides, and export a print-ready A4 PDF.",
      },
      {
        question: "Is Print Ready Designs affiliated with the Election Commission of India?",
        answer:
          "No. Print Ready Designs is an independent client-side formatting tool for preparing existing user-owned documents for printing. It does not issue or verify official Voter IDs.",
      },
      {
        question: "Are my Voter ID details uploaded to any server?",
        answer:
          "No. All PDF rendering, cropping, and print layout generation run strictly in your browser memory with zero server uploads.",
      },
    ],
    relatedTools: [
      {
        toolId: "document-studio",
        title: "Online Document Cropper",
        href: "/tools/document-studio",
        description: "Full dual-side workspace for Voter ID, Aadhaar, PAN, Ration, and custom documents.",
      },
      {
        toolId: "aadhaar-card-crop",
        title: "Free Aadhaar Card Cropper",
        href: "/tools/aadhaar-card-crop",
        description: "Crop UIDAI e-Aadhaar PDFs into standard PVC wallet card size.",
      },
      {
        toolId: "pan-card-crop",
        title: "Free PAN Card Cropper",
        href: "/tools/pan-card-crop",
        description: "Crop NSDL & UTIITSL e-PAN cards to exact CR80 dimensions.",
      },
      {
        toolId: "bulk-card-crop",
        title: "Bulk ID Card Cropper",
        href: "/tools/bulk-card-crop",
        description: "Upload and classify multiple identity card PDFs and images in one batch.",
      },
    ],
  },
  "wedding-card-maker": {
    toolId: "wedding-card-maker",
    canonicalPath: "/tools/wedding-card-maker",
    h1: "Free Indian Wedding Invitation Card Maker Online",
    seoTitle: "Free Wedding Card Maker – Printable Indian Invitation Templates | Print Ready Designs",
    metaDescription:
      "Design traditional and modern Indian wedding invitation cards with 30 editable templates, 15-language typing, ornamental motifs, and 5×7 or A4 print-ready PDF/PNG export.",
    primaryKeyword: "wedding card maker online free",
    keywords: [
      "wedding card maker online free",
      "indian wedding invitation maker",
      "editable marriage invitation card pdf",
      "bengali hindi wedding card maker",
      "printable 5x7 wedding invite",
    ],
    intro:
      "Create personalized traditional and modern Indian wedding invitations, save-the-date cards, and ceremony announcements with 30 editable templates, 15-language typing, and print-ready PDF or PNG export.",
    howToUse: [
      {
        step: 1,
        title: "Pick a Traditional or Modern Template",
        description:
          "Browse 30 templates across 6 styles—Royal, Floral, Traditional, Minimal, Modern, and Festive—or start with a blank canvas.",
      },
      {
        step: 2,
        title: "Select Paper Size & Language",
        description:
          "Choose 5×7, A4, A5, 4×6, 6×8, 8×10, Square 6×6, or custom sizes, and type in English, Bengali, Hindi, Urdu, Tamil, or 10 other scripts.",
      },
      {
        step: 3,
        title: "Customize Motifs, Photos & Ceremony Details",
        description:
          "Edit couple names, dates, venue, and RSVP details, and add decorative borders, vector motifs, or masked couple photos.",
      },
      {
        step: 4,
        title: "Export PDF, PNG or Multi-Copy Print Sheet",
        description:
          "Download high-resolution 300 DPI PNGs, full-page PDFs, or multi-copy A4 print sheets with cut marks.",
      },
    ],
    faqs: [
      {
        question: "How many wedding card templates and sizes are included?",
        answer:
          "Design Studio includes 30 wedding invitation templates across 6 categories and supports 5×7, A4, A5, 4×6, 6×8, 8×10, Square 6×6, and custom dimensions.",
      },
      {
        question: "Can I create wedding invitations in Bengali, Hindi, or other Indian languages?",
        answer:
          "Yes. The editor supports 15 languages with offline phonetic typing and regional typography rendering.",
      },
      {
        question: "Can I print multiple invitation cards on one A4 sheet?",
        answer:
          "Yes. Export in Original Size, Fit-to-Paper, or Multi-Copy Print Sheet mode with optional crop marks.",
      },
      {
        question: "Are my family names, photos, and venue details uploaded to a server?",
        answer:
          "No. All template editing, photo masking, and PDF/PNG generation run locally in your browser memory.",
      },
    ],
    relatedTools: [
      {
        toolId: "design-studio",
        title: "Free Online Design Studio",
        href: "/tools/design-studio",
        description: "Full 5-category design canvas for wedding cards, visiting cards, covers, IDs, and letterheads.",
      },
      {
        toolId: "visiting-card-maker",
        title: "Free Visiting Card Maker",
        href: "/tools/visiting-card-maker",
        description: "Design double-sided business cards with logos and multi-up A4 print sheets.",
      },
      {
        toolId: "project-cover-maker",
        title: "Free Project Cover Maker",
        href: "/tools/project-cover-maker",
        description: "Create A4 school and college project front pages in 15 languages.",
      },
      {
        toolId: "letterhead-maker",
        title: "Free Letterhead Maker",
        href: "/tools/letterhead-maker",
        description: "Design company and organization letterheads with custom logos.",
      },
    ],
  },
  "visiting-card-maker": {
    toolId: "visiting-card-maker",
    canonicalPath: "/tools/visiting-card-maker",
    h1: "Free Visiting & Business Card Maker Online",
    seoTitle: "Free Visiting Card Maker Online – Printable Business Cards | Print Ready Designs",
    metaDescription:
      "Design professional double-sided visiting cards (3.5 × 2 in) with custom logos, brand colors, bleed guides, and multi-copy A4 print sheets. Export 300 DPI PDF or PNG free.",
    primaryKeyword: "visiting card maker online free",
    keywords: [
      "visiting card maker online free",
      "business card maker printable pdf",
      "double sided visiting card design",
      "3.5 x 2 inch visiting card a4 sheet",
      "shop visiting card maker with logo",
    ],
    intro:
      "Create crisp, double-sided visiting and business cards (3.5 × 2 in / 88.9 × 50.8 mm) with custom logos, typography, bleed guides, and multi-copy A4 print sheets—100% locally in your browser.",
    howToUse: [
      {
        step: 1,
        title: "Choose a Visiting Card Template",
        description:
          "Open Design Studio with Visiting Cards selected, pick a professional template or blank canvas, and toggle Front & Back pages.",
      },
      {
        step: 2,
        title: "Add Business Details & Logo",
        description:
          "Enter your name, designation, phone, email, address, and upload your PNG, JPG, WebP, or SVG company logo.",
      },
      {
        step: 3,
        title: "Align Bleed & Safe Margins",
        description:
          "Use canvas alignment guides and bleed markers so critical contact text stays safely inside trimming boundaries.",
      },
      {
        step: 4,
        title: "Export Single Card or Multi-Up A4 Sheet",
        description:
          "Download 300 DPI vector/raster PDFs, standalone PNGs, or an A4 sheet tiled with multiple card copies and cut marks.",
      },
    ],
    faqs: [
      {
        question: "What are the standard visiting card dimensions?",
        answer:
          "Standard visiting cards measure 3.5 × 2.0 inches (88.9 × 50.8 mm) in landscape or portrait orientation, exported at 300 DPI.",
      },
      {
        question: "Can I design both the front and back of my visiting card?",
        answer:
          "Yes. Design Studio supports dual-side Front and Back pages so you can place your logo on one side and contact details on the other.",
      },
      {
        question: "Can I tile multiple visiting cards onto an A4 sheet for printing?",
        answer:
          "Yes. Use the Multi-Copy Print Sheet export to arrange multiple cards per A4 page with precision cutting marks.",
      },
      {
        question: "Are my logos and business details stored on a server?",
        answer:
          "No. Everything renders locally in browser memory via Konva and pdf-lib with zero file uploads.",
      },
    ],
    relatedTools: [
      {
        toolId: "design-studio",
        title: "Free Online Design Studio",
        href: "/tools/design-studio",
        description: "Full 5-category design canvas for cards, covers, ID badges, and letterheads.",
      },
      {
        toolId: "letterhead-maker",
        title: "Free Letterhead Maker",
        href: "/tools/letterhead-maker",
        description: "Create matching business and shop letterheads with your logo and brand colors.",
      },
      {
        toolId: "bulk-id-card-maker",
        title: "Free Bulk ID Card Maker",
        href: "/tools/bulk-id-card-maker",
        description: "Generate employee or event ID cards in bulk from Excel or CSV.",
      },
      {
        toolId: "wedding-card-maker",
        title: "Free Wedding Card Maker",
        href: "/tools/wedding-card-maker",
        description: "Design printable Indian wedding invitations in 15 languages.",
      },
    ],
  },
};

/**
 * Retrieve SEO and educational content for a given tool ID.
 */
export function getToolSeoData(toolId: string): ToolSeoData | undefined {
  return TOOL_SEO_MAP[toolId];
}

/**
 * Generate Next.js page Metadata for a tool.
 */
export function generateToolMetadata(toolId: string): Metadata {
  const seo = getToolSeoData(toolId);
  if (!seo) {
    return {};
  }

  const toolUrl = seo.canonicalPath || `/tools/${toolId}`;
  const ogImages = seo.ogImage
    ? [seo.ogImage]
    : [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: seo.seoTitle,
        },
      ];

  return {
    title: {
      absolute: seo.seoTitle,
    },
    description: seo.metaDescription,
    keywords: seo.keywords,
    alternates: {
      canonical: toolUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: seo.seoTitle,
      description: seo.metaDescription,
      url: toolUrl,
      type: "website",
      siteName: "Print Ready Designs",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: seo.seoTitle,
      description: seo.metaDescription,
      images: ogImages.map((img) => img.url),
    },
  };
}
