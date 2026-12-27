export interface PrivacyGuarantee {
  title: string;
  description: string;
  technicalMechanism: string;
}

export interface ToolPrivacySpec {
  id: string;
  toolName: string;
  executionEnvironment: string;
  networkTransmission: string;
  dataPersistence: string;
  supportedFormats: string;
  maxFileSize: string;
  lifecycle: string;
}

export interface ThirdPartyDisclosure {
  service: string;
  purpose: string;
  dataTransmitted: string;
  optionalOrRequired: string;
}

export const PRIVACY_GUARANTEES: PrivacyGuarantee[] = [
  {
    title: "Zero Document Uploads to Remote Servers",
    description:
      "Your documents, identity scans, and portrait photos never leave your device. All calculations, cropping, image manipulation, and PDF synthesis occur exclusively inside your web browser.",
    technicalMechanism:
      "No backend upload endpoints exist. Files are handled using standard HTML5 File, Blob, and Canvas APIs strictly within local JavaScript heap memory.",
  },
  {
    title: "No Cloud Storage, Databases, or Server Retention",
    description:
      "There are no remote databases, object storage buckets (e.g., Amazon S3, Google Cloud Storage), or server caches attached to this platform.",
    technicalMechanism:
      "The application runs as a static client-side bundle with zero database drivers, zero remote persistence APIs, and zero file-receiving servers.",
  },
  {
    title: "Ephemeral Document Memory Management",
    description:
      "Identity documents and photos exist only in temporary browser memory. When you reload the page, clear the workspace, or close the tab, all image buffers are immediately reclaimed.",
    technicalMechanism:
      "Object URLs (blob:...) are revoked explicitly via URL.revokeObjectURL(), and references are wiped to allow the browser garbage collector to reclaim heap memory immediately.",
  },
  {
    title: "Zero Document Profiling or File-Content Tracking",
    description:
      "We do not run Google Analytics, Meta Pixel, Hotjar, or behavioral profiling on your documents or photos. Public pages load Google AdSense in production to keep tools free; ad scripts operate separately at the site level and never receive uploaded files or canvas data.",
    technicalMechanism:
      "No analytics SDKs or file-inspection telemetry exist. AdSense (ca-pub-2740328845849595) is loaded only in production outside local/preview environments and has zero access to local File/Blob/Canvas buffers.",
  },
  {
    title: "Client-Side WebAssembly & On-Device AI",
    description:
      "Smart background removal and vector document detection run locally on your device hardware (CPU/GPU) using WebAssembly and Web Workers.",
    technicalMechanism:
      "Background removal models (ONNX Runtime Web) download static model weights over HTTPS and perform neural inference locally in a dedicated Web Worker. Your images are never sent to external AI servers.",
  },
  {
    title: "Transparent Local Storage Usage",
    description:
      "We strictly isolate application preferences (theme, default DPI) from document data. Only the Resume Maker optionally stores draft form fields locally so you do not lose your progress.",
    technicalMechanism:
      "LocalStorage is used strictly for user preferences (theme, default DPI, unit preferences) and Resume Maker draft text fields. Identity cards and image blobs are never saved to LocalStorage or IndexedDB.",
  },
];

export const TOOL_PRIVACY_MATRIX: ToolPrivacySpec[] = [
  {
    id: "aadhaar-card-crop",
    toolName: "e-Aadhaar Card Crop Tool",
    executionEnvironment: "Browser Canvas + PDF.js WebAssembly",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "PDF, JPG, PNG, WebP",
    maxFileSize: "40 MB (PDF) / 25 MB (Images)",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "pan-card-crop",
    toolName: "PAN Card Crop Tool",
    executionEnvironment: "Browser Canvas + CR80 Normalizer",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "PDF, JPG, PNG, WebP",
    maxFileSize: "40 MB (PDF) / 25 MB (Images)",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "ration-card-crop",
    toolName: "Ration Card Crop Tool",
    executionEnvironment: "Browser Canvas + CR80 Normalizer",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "PDF, JPG, PNG, WebP",
    maxFileSize: "40 MB (PDF) / 25 MB (Images)",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "document-studio",
    toolName: "Document Studio (Voter ID & Custom Cards)",
    executionEnvironment: "Browser Canvas + pdf-lib Vector Engine",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "PDF, JPG, PNG, WebP",
    maxFileSize: "40 MB (PDF) / 25 MB (Images)",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "photo-studio",
    toolName: "Passport Photo Studio",
    executionEnvironment: "Browser Canvas + JFIF DPI Metadata Engine",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP",
    maxFileSize: "20 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "multiple-photo-maker",
    toolName: "Multiple Photo Maker",
    executionEnvironment: "Browser Canvas + Multi-Threaded Grid Engine",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP",
    maxFileSize: "20 MB per photo",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "document-straightener",
    toolName: "Document Straightener",
    executionEnvironment: "Browser 4-Point Homography Matrix Engine",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP",
    maxFileSize: "25 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "photo-editor",
    toolName: "Advanced Photo Editor",
    executionEnvironment: "Browser 2D Context Canvas Filters",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP",
    maxFileSize: "25 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "background-remover",
    toolName: "Background Remover",
    executionEnvironment: "ONNX Runtime WebAssembly in Web Worker",
    networkTransmission: "0 image bytes uploaded (Model weights fetched from Hugging Face CDN)",
    dataPersistence: "Model weights cached in browser CacheStorage; image strictly in RAM",
    supportedFormats: "JPG, JPEG, PNG, WebP",
    maxFileSize: "25 MB",
    lifecycle: "Image cleared on tab close; model cached locally for fast repeat use",
  },
  {
    id: "resume-maker",
    toolName: "Resume / CV Maker",
    executionEnvironment: "Browser React Form + pdf-lib Vector Generator",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Draft text fields saved to browser LocalStorage for draft preservation",
    supportedFormats: "Form input / JSON export",
    maxFileSize: "Client device memory limit",
    lifecycle: "Draft text persists locally until cleared via 'Reset / Clear All'",
  },
  {
    id: "image-resizer-compressor",
    toolName: "Image Resizer & Compressor",
    executionEnvironment: "Browser HTML5 Canvas + Target-KB Encoder",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP",
    maxFileSize: "25 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "raw-image-to-pdf",
    toolName: "WhatsApp Image to Clean PDF",
    executionEnvironment: "Browser Canvas Perspective Warp + pdf-lib",
    networkTransmission: "0 bytes uploaded (100% on-device; no WhatsApp connection)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP (up to 20 images)",
    maxFileSize: "20 MB per image",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "design-studio",
    toolName: "Design Studio",
    executionEnvironment: "Browser Konva Canvas + pdf-lib Vector/Print Engine",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP, SVG",
    maxFileSize: "20 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "project-cover-maker",
    toolName: "School/College Project Cover Maker",
    executionEnvironment: "Browser Konva Canvas + Offline Phonetic Input + pdf-lib",
    networkTransmission: "0 bytes uploaded (100% on-device; Noto fonts loaded on demand)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP, SVG",
    maxFileSize: "20 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "letterhead-maker",
    toolName: "Letterhead Maker",
    executionEnvironment: "Browser Konva Canvas + pdf-lib Full-Page PDF Engine",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "JPG, JPEG, PNG, WebP, SVG",
    maxFileSize: "20 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "bulk-id-card-maker",
    toolName: "Bulk ID Card Maker",
    executionEnvironment: "Browser SheetJS + fflate ZIP + Konva + pdf-lib",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "XLSX, XLS, CSV, ZIP, JPG, PNG, WebP",
    maxFileSize: "25 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "bulk-card-crop",
    toolName: "Bulk Card Crop",
    executionEnvironment: "Browser Canvas + PDF.js WebAssembly (Per-File Isolated)",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only — no storage",
    supportedFormats: "PDF, JPG, JPEG, PNG",
    maxFileSize: "30 MB per file",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "question-paper-maker",
    toolName: "Question Paper Maker",
    executionEnvironment: "Browser Layout Engine + Offline Phonetic Input + pdf-lib",
    networkTransmission: "0 bytes uploaded (100% on-device; Noto fonts loaded on demand)",
    dataPersistence: "Ephemeral RAM only (optional user-saved .qpaper file)",
    supportedFormats: "JSON (.qpaper/.qbank), JPG, PNG, PDF, ZIP",
    maxFileSize: "20 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
  {
    id: "family-tree-maker",
    toolName: "Family Tree Maker",
    executionEnvironment: "Browser Genealogy Layout Engine + pdf-lib",
    networkTransmission: "0 bytes uploaded (100% on-device)",
    dataPersistence: "Ephemeral RAM only (optional user-saved .project.json file)",
    supportedFormats: "JSON (.project.json), PDF, PNG, ZIP",
    maxFileSize: "10 MB",
    lifecycle: "Completely cleared on tab close or page reload",
  },
];

export const THIRD_PARTY_DISCLOSURES: ThirdPartyDisclosure[] = [
  {
    service: "Google AdSense (pagead2.googlesyndication.com)",
    purpose: "Site-level display advertising in production to keep all utilities 100% free",
    dataTransmitted:
      "Standard advertising request metadata (IP address, browser/device signals, and advertising cookies or identifiers per Google's Privacy & Terms). Never receives uploaded documents, photos, or canvas data.",
    optionalOrRequired: "Production only (disabled in dev/preview)",
  },
  {
    service: "Vercel Hosting & Edge Network (vercel.com)",
    purpose: "Static asset delivery, HTTPS routing, and page serving",
    dataTransmitted: "Standard HTTP request metadata (IP address, User-Agent, requested URL) for delivering pages and assets; zero uploaded document payloads.",
    optionalOrRequired: "Required for site delivery",
  },
  {
    service: "Google Fonts (fonts.googleapis.com / fonts.gstatic.com)",
    purpose: "Typography display (Inter, Plus Jakarta Sans, Fira Code, and on-demand Noto script fonts)",
    dataTransmitted: "Standard browser HTTP GET for stylesheet and font binary files (IP address only, no personal or file data)",
    optionalOrRequired: "Required for interface rendering",
  },
  {
    service: "Hugging Face (huggingface.co)",
    purpose: "Pretrained AI segmentation model weights for Background Remover",
    dataTransmitted: "Standard HTTPS GET for static .onnx weight files; zero images or user data sent",
    optionalOrRequired: "Loaded only when accessing Background Remover tool",
  },
];
