/**
 * Educational Guides & Tutorials Registry for Print Ready Designs.
 * 
 * Provides rich, high-value, crawlable guides for card cropping,
 * photo printing, perspective rectification, and ATS resumes.
 */

export interface GuideKeySpec {
  label: string;
  value: string;
}

export interface GuideStep {
  stepNumber: number;
  title: string;
  description: string;
  tip?: string;
}

export interface GuideMistake {
  mistake: string;
  fix: string;
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideRelatedTool {
  id: string;
  name: string;
  route: string;
  description: string;
  badge: string;
}

export interface GuideComparisonRow {
  feature: string;
  ordinaryCrop: string;
  perspectiveCorrection: string;
}

export interface GuideVisualDiagram {
  step: string;
  title: string;
  description: string;
  badge: string;
}

export interface GuideItem {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  category:
    | "ID Card Printing"
    | "Passport Photos"
    | "Document Processing"
    | "Career Tools"
    | "Education Tools";
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  author: string;
  summary: string;
  introduction: string;
  keySpecs: GuideKeySpec[];
  steps: GuideStep[];
  commonMistakes: GuideMistake[];
  faqs: GuideFaq[];
  relatedTool: GuideRelatedTool;
  relatedGuides: string[]; // slugs
  perspectiveExplanation?: {
    heading: string;
    description: string;
    differences: { title: string; explanation: string }[];
  };
  supportedDocuments?: {
    heading: string;
    description: string;
    items: { name: string; useCase: string }[];
    disclaimer: string;
  };
  comparisonTable?: {
    heading: string;
    description: string;
    rows: GuideComparisonRow[];
  };
  visualDiagrams?: GuideVisualDiagram[];
  outputAndQuality?: {
    heading: string;
    description: string;
    formats: { format: string; details: string; suitability: string }[];
    searchableTextNote: string;
  };
  privacyAndProcessing?: {
    heading: string;
    description: string;
    points: { title: string; detail: string }[];
  };
}

export const GUIDES: GuideItem[] = [
  {
    slug: "crop-aadhaar-card-pvc-printing",
    title: "How to Crop an e-Aadhaar Card for PVC Printing (Step-by-Step)",
    seoTitle: "How to Crop e-Aadhaar Card for PVC Printing (Step-by-Step) | Print Ready Designs",
    metaDescription:
      "Step-by-step guide to cropping official e-Aadhaar PDF letters into standard ISO ID-1 PVC wallet cards (85.6 × 53.98 mm). Password unlock, front/back alignment, and 300 DPI print setup.",
    primaryKeyword: "how to crop eaadhaar card for pvc print",
    category: "ID Card Printing",
    readTime: "5 min read",
    publishedAt: "2026-10-15",
    updatedAt: "2026-11-21",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Learn how to extract, password-unlock, and crop front and back sides of official e-Aadhaar letters to standard ISO ID-1 dimensions (85.6 × 53.98 mm) for durable PVC card printing or lamination.",
    introduction:
      "Digital e-Aadhaar letters downloaded from UIDAI are delivered as full-page PDF documents containing applicant instructions, letterheads, and the official card segment at the bottom. To print a durable, wallet-sized PVC card or laminated card, you must accurately isolate both the front and back segments, unlock password protection, and configure the print layout to exact ISO/IEC 7810 ID-1 proportions. This guide walks you through the entire workflow using browser-based client-side tools that keep your biometric identity 100% private.",
    keySpecs: [
      { label: "Standard Card Size", value: "85.60 mm × 53.98 mm (ISO/IEC 7810 ID-1 / CR80)" },
      { label: "Corner Radius", value: "3.18 mm rounded corners" },
      { label: "Print Resolution", value: "300 DPI (1011 × 638 pixels per side)" },
      { label: "PDF Password Format", value: "First 4 letters of name in CAPITAL + 4-digit birth year (e.g. SURE1990)" },
      { label: "Recommended Paper", value: "230+ GSM glossy inkjet photo paper or PVC inkjet tray card" },
      { label: "Data Security", value: "Zero upload — 100% in-browser memory execution" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Download Official e-Aadhaar PDF from UIDAI",
        description:
          "Visit the official UIDAI resident portal (myaadhaar.uidai.gov.in) and download your digitally signed e-Aadhaar letter. Save the PDF file to your local computer or smartphone.",
        tip: "Ensure your downloaded file ends in .pdf and has not been compressed or altered by messaging apps.",
      },
      {
        stepNumber: 2,
        title: "Upload & Unlock in Browser Memory",
        description:
          "Open the Free e-Aadhaar Card Crop Tool. Drag and drop your downloaded e-Aadhaar PDF. When prompted, enter your standard 8-character password. The document is unlocked strictly inside your browser's private WebAssembly memory without sending any bytes to external servers.",
        tip: "Remember that password characters must be in UPPERCASE followed directly by your 4-digit birth year without spaces.",
      },
      {
        stepNumber: 3,
        title: "Adjust Front and Back Crop Boundaries",
        description:
          "The tool's intelligent boundary detector automatically frames the lower card portion. Verify that the front box frames the applicant photograph, name, date of birth, gender, and 12-digit Aadhaar number, while the back box frames the complete address and secure demographic QR code.",
        tip: "Ensure the white border around the QR code is included so that point-of-sale scanner lasers can easily establish quiet zones.",
      },
      {
        stepNumber: 4,
        title: "Enhance Microtext & Export Print Layout",
        description:
          "Apply the contrast and sharpening filter to ensure the Government of India emblem, microtext borders, and QR barcode print crisp and dark. Click 'Download Print PDF' to generate an A4 sheet with front and back sides placed side-by-side with alignment guide marks.",
        tip: "When printing, select '100% / Actual Size' in your printer settings. Never use 'Fit to Page' or 'Shrink to Fit'.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Printing with 'Fit to Page' enabled in printer dialog",
        fix: "Printers automatically scale down images to fit printable margins, shrinking the card by 5–8%. Always select 'Actual Size' or '100% Scale' in your print dialog so the physical card fits standard cardholder sleeves.",
      },
      {
        mistake: "Entering password letters in lowercase",
        fix: "UIDAI enforces uppercase letters for names. If your name is Ramesh born in 1985, enter RAME1985 (not rame1985).",
      },
      {
        mistake: "Cropping too tightly against the QR code edge",
        fix: "QR codes require a quiet margin of white space around all four edges. Leave at least 2–3 mm of breathing room around the QR code boundary.",
      },
    ],
    faqs: [
      {
        question: "Can I laminate an inkjet photo printout instead of buying a PVC card printer?",
        answer:
          "Yes. Many local print shops and individuals print the calibrated side-by-side layout on 200–250 GSM glossy photo paper, fold it down the center alignment line, and seal it inside a standard 250-micron PVC lamination pouch. This produces a stiff, water-resistant card indistinguishable from commercial PVC cards.",
      },
      {
        question: "Does the cropped e-Aadhaar QR code still scan successfully?",
        answer:
          "Yes. Because our tool exports at true 300 DPI and applies edge contrast enhancement without lossy re-sampling, mobile barcode reader apps (such as mAadhaar) can scan the QR code instantly.",
      },
      {
        question: "What if my name has only three letters?",
        answer:
          "UIDAI guidelines state that if your name has fewer than four letters (e.g., 'RAM'), you must use all letters of your name followed by your birth year (e.g., 'RAM1992').",
      },
      {
        question: "Is it safe to crop e-Aadhaar cards on public computers?",
        answer:
          "Print Ready Designs runs entirely client-side without storing files on any server. However, on public computers or internet cafes, always delete the downloaded PDF from the downloads folder and clear browser cache before leaving.",
      },
    ],
    relatedTool: {
      id: "aadhaar-card-crop",
      name: "Free e-Aadhaar Card Cropper",
      route: "/tools/aadhaar-card-crop",
      description: "Crop e-Aadhaar PDF letters into standard PVC wallet card size (85.6 × 53.98 mm) with zero uploads.",
      badge: "ISO ID-1",
    },
    relatedGuides: [
      "crop-pan-card-pvc-printing",
      "straighten-crooked-document-photo",
    ],
  },

  {
    slug: "crop-pan-card-pvc-printing",
    title: "How to Crop a PAN Card for PVC Printing (NSDL & UTIITSL)",
    seoTitle: "How to Crop PAN Card for PVC Printing – NSDL & UTI Guide | Print Ready Designs",
    metaDescription:
      "Learn how to crop NSDL and UTIITSL e-PAN PDFs or scanned cards to exact ISO CR80 PVC dimensions (85.6 × 53.98 mm). PDF unlock, signature clarity tips, and print settings.",
    primaryKeyword: "how to crop pan card for pvc printing",
    category: "ID Card Printing",
    readTime: "5 min read",
    publishedAt: "2026-10-18",
    updatedAt: "2026-11-21",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Comprehensive instructions to prepare NSDL (Protean) and UTIITSL e-PAN cards for physical PVC printing with standard 85.6 × 53.98 mm dimensions, sharp signature enhancement, and 300 DPI output.",
    introduction:
      "Permanent Account Number (PAN) cards issued by the Income Tax Department through NSDL (Protean) and UTIITSL follow the international CR80 physical card standard. When downloading an e-PAN PDF or scanning an existing card, you need precise dimensions and high text contrast so that the Income Tax barcode, photo, and signature remain sharp when transferred to plastic. Here is how to crop and prepare your PAN card cleanly and securely.",
    keySpecs: [
      { label: "Card Standard", value: "CR80 / ISO/IEC 7810 ID-1" },
      { label: "Exact Measurements", value: "85.60 mm (W) × 53.98 mm (H) / 3.370 × 2.125 inches" },
      { label: "Aspect Ratio", value: "1.586 : 1" },
      { label: "e-PAN PDF Password", value: "Date of Birth as DDMMYYYY (e.g. 15081995)" },
      { label: "Color Space & DPI", value: "RGB, 300 DPI continuous tone" },
      { label: "Issuing Authorities", value: "Protean (NSDL e-Gov) & UTIITSL" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Obtain Your e-PAN PDF or Scanned Card",
        description:
          "Download your official e-PAN PDF from NSDL or UTIITSL, or scan your physical PAN card on a flatbed scanner at 300 DPI. If using a smartphone, photograph the card flat on a dark background in even lighting.",
        tip: "Avoid flash glare directly over the laminated signature strip or hologram.",
      },
      {
        stepNumber: 2,
        title: "Load into PAN Card Crop Tool",
        description:
          "Open the Free PAN Card Crop Tool. Upload your file. If your e-PAN is encrypted, input your date of birth in DDMMYYYY format to unlock the vector PDF locally.",
        tip: "No special characters or slashes are needed in the password (e.g. use 05041992, not 05/04/1992).",
      },
      {
        stepNumber: 3,
        title: "Align Front & Back Frames",
        description:
          "Align the bounding box over the front of the PAN card. Ensure the applicant photograph, signature box, 10-digit alphanumeric PAN, father's name, and QR code fit snugly within the ISO ID-1 proportions.",
        tip: "Keep the aspect-ratio lock toggled on so the card cannot be accidentally stretched or distorted.",
      },
      {
        stepNumber: 4,
        title: "Deepen Signature & Export Print File",
        description:
          "Use the signature clarity filter to deepen faint black or blue ballpoint ink while keeping the card backdrop spotless. Export an A4 print layout ready for desktop inkjet printing or save high-res PNGs for specialized PVC card printers.",
        tip: "For Epson L805 or similar PVC tray printers, export individual PNG files sized at exactly 1011 × 638 pixels.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Blurry or washed-out applicant signature",
        fix: "Smartphone photos often wash out handwritten signatures under ambient indoor light. Use the tool's signature sharpening control to boost dark ink contrast before exporting.",
      },
      {
        mistake: "Distorting card proportions to fit an arbitrary crop",
        fix: "Never stretch card width independently of height. Always keep the ISO ID-1 aspect ratio fixed so the card slides effortlessly into wallets and card readers.",
      },
      {
        mistake: "Printing with economy or draft ink settings",
        fix: "Government ID cards require maximum dot density. Always select 'Photo Quality' or 'Best' in your printer driver.",
      },
    ],
    faqs: [
      {
        question: "What is the password format for e-PAN PDFs?",
        answer:
          "Both NSDL and UTIITSL protect e-PAN documents using the applicant's Date of Birth formatted as DDMMYYYY. For example, if you were born on September 4, 1990, the password is 04091990.",
      },
      {
        question: "Can I print a PAN card on a standard home printer?",
        answer:
          "Yes. You can print our exported A4 layout on glossy photo paper, trim the borders with shears, and insert it into a standard ID card lamination pouch. The finished product has the exact size and stiffness of a bank card.",
      },
      {
        question: "Does the Income Tax QR code remain verifiable?",
        answer:
          "Yes. Our 300 DPI rendering preserves the microscopic 2D barcode modules so tax officers and banks can verify the digital signature using the official Income Tax QR Reader app.",
      },
      {
        question: "Are my PAN details uploaded to the server during processing?",
        answer:
          "No. All image decryption and canvas cropping run strictly inside your browser's private sandbox. No personal data or PAN numbers are ever uploaded or transmitted.",
      },
    ],
    relatedTool: {
      id: "pan-card-crop",
      name: "Free PAN Card Crop Tool",
      route: "/tools/pan-card-crop",
      description: "Extract and crop front and back sides of scanned PAN cards or e-PAN PDFs to standard CR80 size.",
      badge: "ISO ID-1",
    },
    relatedGuides: [
      "crop-aadhaar-card-pvc-printing",
      "straighten-crooked-document-photo",
    ],
  },

  {
    slug: "indian-passport-size-photo-guide",
    title: "How to Create Indian Passport Size Photos (35×45mm Online Guide)",
    seoTitle: "Indian Passport Size Photo Guide (35×45mm Specs & Rules) | Print Ready Designs",
    metaDescription:
      "Complete guide to official Indian passport size photo dimensions (35×45mm), 70–80% face coverage rules, background colors, and creating printable sheets online for free.",
    primaryKeyword: "how to create indian passport size photo 35x45mm",
    category: "Passport Photos",
    readTime: "6 min read",
    publishedAt: "2026-10-22",
    updatedAt: "2026-11-21",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Master the official Ministry of External Affairs biometric specifications for Indian passport photos (35 × 45 mm), including 70–80% facial framing, solid backdrops, and Name & Date imprints.",
    introduction:
      "Passport applications in India are frequently rejected at Passport Seva Kendras (PSK) and Post Office Passport Seva Kendras (POPSK) due to non-compliant photographs. The Ministry of External Affairs (CPV Division) mandates exact biometric specifications: 35 mm × 45 mm outer dimensions, 70% to 80% face coverage, a plain light or white background, and neutral facial expressions. This guide explains how to produce compliant passport photos at home using your smartphone and our free online studio.",
    keySpecs: [
      { label: "Official Photo Dimensions", value: "35 mm wide × 45 mm high (3.5 × 4.5 cm / 1.38 × 1.77 in)" },
      { label: "Face Coverage Ratio", value: "70% to 80% (chin to crown must measure 31 mm to 36 mm)" },
      { label: "Background Requirement", value: "Uniform plain white or off-white; no patterns or shadows" },
      { label: "Eye Height Position", value: "Between 28 mm and 35 mm from bottom margin" },
      { label: "Head Position", value: "Centered, looking straight into lens with both ears visible" },
      { label: "Resolution", value: "300 DPI minimum for studio printout" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Capture a Compliant Portrait at Home",
        description:
          "Stand about 1.5 to 2 meters away from the camera in front of a flat wall in bright, indirect daytime light. Keep your head straight, shoulders relaxed, mouth closed, and eyes open looking directly into the lens.",
        tip: "Wear dark-colored clothing (navy, black, charcoal) to provide strong contrast against the white backdrop.",
      },
      {
        stepNumber: 2,
        title: "Upload to Free Passport Photo Studio",
        description:
          "Open the Free Passport Photo Studio and upload your photograph. The on-screen biometric guide provides an overlay showing the exact 70–80% facial bounding limits.",
        tip: "Align your chin with the lower guide line and the crown of your head with the upper guide line.",
      },
      {
        stepNumber: 3,
        title: "Clean Background & Set Color",
        description:
          "If your background has wall shadows or uneven lighting, use our built-in in-browser AI Background Remover to isolate your silhouette and replace the backdrop with pure white or soft light blue.",
        tip: "Pure white is required for Indian passports, OCI cards, and Schengen visas. Light blue is standard for certain state exam portals.",
      },
      {
        stepNumber: 4,
        title: "Add Name & Date Imprint (If Required)",
        description:
          "For competitive recruitment examinations (such as SSC, UPSC, and State PSCs) that require applicant name and date of photo (DOPO) printed on the bottom margin, enable the footer imprint option and input your text.",
        tip: "Check your recruitment notification for exact date formatting rules (e.g. DD/MM/YYYY).",
      },
      {
        stepNumber: 5,
        title: "Download Single Photo or Print Sheet",
        description:
          "Download a single 35×45mm JPEG or WebP file for online form uploads, or tile multiple copies onto standard A4 or 4×6 photo paper with cutting guidelines.",
        tip: "Use the Free Multiple Photo Maker tool if you want custom counts such as 8 photos on 4×6 inch paper.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Smiling broadly or showing teeth",
        fix: "Biometric passport scanners require a neutral expression. Keep your mouth gently closed and facial muscles relaxed.",
      },
      {
        mistake: "Flash glare and reflections on eyeglasses",
        fix: "Under current MEA rules, tinted glasses or lenses with flash glare cause instant rejection. If you wear glasses, angle your head slightly away from the light source or remove them for the photo.",
      },
      {
        mistake: "Wearing white or light cream shirts",
        fix: "Light clothing blends into the mandatory white background, making the applicant appear as a floating head. Always wear dark or colorful attire.",
      },
    ],
    faqs: [
      {
        question: "Can I take an Indian passport photo using my mobile phone?",
        answer:
          "Yes. Modern smartphone cameras capture more than enough resolution. Use the rear camera in good natural lighting, have someone else take the photo from eye level, and crop it using our biometric framing guide.",
      },
      {
        question: "Are selfies acceptable for passport applications?",
        answer:
          "No. Selfies are usually taken from a close distance (wide-angle distortion), skewing facial proportions and causing ear visibility issues. Have a family member or friend take the photo from 1.5–2 meters away.",
      },
      {
        question: "What is the difference between Indian passport and US visa photo sizes?",
        answer:
          "Indian passport photos measure 35 mm × 45 mm (rectangular). US Visa photos require a square format measuring 2 × 2 inches (51 mm × 51 mm / 50 × 50 mm). Both require a white background.",
      },
      {
        question: "How do I compress the photo under 50 KB for online government portals?",
        answer:
          "You can pass your cropped photo to our Free Image Resizer & Compressor, set the target file size to 50 KB, and download an optimized JPEG that satisfies strict upload limits without visible blur.",
      },
    ],
    relatedTool: {
      id: "photo-studio",
      name: "Free Passport Photo Studio",
      route: "/tools/photo-studio",
      description: "Create compliant 35×45mm Indian passport photos with 70–80% face framing and print sheets.",
      badge: "Passport & Visa",
    },
    relatedGuides: [
      "print-multiple-passport-photos-a4",
      "crop-aadhaar-card-pvc-printing",
    ],
  },

  {
    slug: "print-multiple-passport-photos-a4",
    title: "How to Print Multiple Passport Photos on A4 & 4×6 Paper",
    seoTitle: "How to Print Multiple Passport Photos on A4 & 4×6 Paper | Print Ready Designs",
    metaDescription:
      "Learn how to arrange 4, 8, 16, or 32 passport photos on A4 or 4×6 photo paper with cutting guides. Save money with 1:1 scale studio-quality printing at home or photo labs.",
    primaryKeyword: "how to print multiple passport photos on a4 paper",
    category: "Passport Photos",
    readTime: "5 min read",
    publishedAt: "2026-10-25",
    updatedAt: "2026-11-21",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Step-by-step instructions to tile identical passport copies on A4, 4×6, and 5×7 photo sheets with custom spacing, cutting guidelines, and 1:1 scale printer settings.",
    introduction:
      "Commercial photo studios frequently charge premium rates for a set of 8 passport photos, even though a standard 4×6 inch photo print costs only a few rupees at any digital lab or home printer. By tiling your own passport photos onto standard paper sheets with calibrated spacing and cutting guide marks, you can print high-volume batches at a fraction of the cost. Here is how to configure, tile, and print multiple passport photos on A4 and 4×6 inch paper.",
    keySpecs: [
      { label: "4×6 Inch Sheet Capacity", value: "6 to 8 photos (35 × 45 mm) comfortably with cutting margins" },
      { label: "A4 Sheet Capacity", value: "30 to 35 photos in an optimized 5×7 grid" },
      { label: "5×7 Inch Sheet Capacity", value: "12 to 15 photos" },
      { label: "Print Resolution", value: "300 DPI true physical scale" },
      { label: "Cutting Guides", value: "Thin hairline markers for scissors or guillotine cutters" },
      { label: "Printer Scaling", value: "Strictly 100% / Actual Size (never 'Fit to Page')" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Prepare Your Cropped 35×45mm Photograph",
        description:
          "Ensure your source photograph is already cropped to standard 35×45mm proportions with an approved white or light backdrop. If you haven't cropped it yet, prepare it in our Free Passport Photo Studio first.",
        tip: "Save your source photo in high quality (PNG or high-res JPEG) so repeated tiling does not introduce artifacts.",
      },
      {
        stepNumber: 2,
        title: "Upload to Multiple Photo Maker",
        description:
          "Open the Free Multiple Photo Maker and upload your cropped photo. The grid generator instantly calculates layout geometry based on standard sheet dimensions.",
        tip: "Choose '4×6 inch' if you plan to print at a local photo studio or drugstore kiosk, or 'A4' if printing at home.",
      },
      {
        stepNumber: 3,
        title: "Configure Photo Count & Spacing",
        description:
          "Select the number of photo copies you require (e.g., 6 or 8 on a 4×6 sheet; 8, 16, or 32 on A4). Adjust horizontal and vertical gaps so you have comfortable breathing room for cutting.",
        tip: "Keep the gap between 2 mm and 3 mm to balance sheet economy and cutting precision.",
      },
      {
        stepNumber: 4,
        title: "Enable Cutting Guidelines",
        description:
          "Toggle on the cutting guide markers. These render faint crosshairs and alignment lines between adjacent photo cells, providing a foolproof visual reference for scissors or guillotine paper trimmers.",
        tip: "Cutting lines ensure that every trimmed photo measures exactly 35 mm by 45 mm.",
      },
      {
        stepNumber: 5,
        title: "Export Print-Ready PDF & Print at 100% Scale",
        description:
          "Download the 300 DPI PDF or PNG. In your computer's print dialog, select Photo Glossy Paper, High Quality, and explicitly choose 'Actual Size' or '100% Scale'.",
        tip: "If your print dialog shows 'Fit to Page' or 'Scale to Fit Media', turn it off immediately to avoid shrunken photos.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Allowing printer driver to scale or shrink the sheet",
        fix: "Printer drivers frequently check 'Fit to Printable Area' by default. This shrinks the grid by 4–9%, rendering photos around 32×41 mm instead of 35×45 mm. Always force 100% scaling.",
      },
      {
        mistake: "Printing on standard plain copy paper",
        fix: "Standard 75–80 GSM copier paper absorbs ink unevenly, causing blurred edges and dull colors. Always use 180–240 GSM glossy or matte photographic paper.",
      },
      {
        mistake: "Placing photos right against the outer sheet edge",
        fix: "Most consumer inkjet printers cannot print right to the edge without borderless mode. Leave at least 5 mm of outer margin to prevent edge clipping.",
      },
    ],
    faqs: [
      {
        question: "How much money can I save printing sheets myself?",
        answer:
          "In India, a studio typically charges ₹80 to ₹150 for 8 passport photos. Printing a single 4×6 photo print at a digital lab costs only ₹5 to ₹10. By bringing your own pre-arranged 4×6 sheet, you save up to 90% on printing costs.",
      },
      {
        question: "Can I cut the photos with regular household scissors?",
        answer:
          "Yes. The cutting lines provide continuous straight guides. For even sharper professional edges, place the sheet on a cutting mat and trim along the lines using a metal ruler and rotary cutter.",
      },
      {
        question: "What is the best paper weight for passport photo sheets?",
        answer:
          "We recommend 200 GSM to 260 GSM resin-coated (RC) glossy or semi-gloss photo paper for bright skin tones and durability against passport glue or staples.",
      },
      {
        question: "Can I tile mixed photos of different family members on one sheet?",
        answer:
          "Our Multiple Photo Maker tiles identical copies. To combine photos of different family members onto one A4 sheet, use our Free Document Studio workspace.",
      },
    ],
    relatedTool: {
      id: "multiple-photo-maker",
      name: "Free Multiple Photo Maker",
      route: "/tools/multiple-photo-maker",
      description: "Arrange multiple passport copies on A4, 4×6, or 5×7 photo sheets with cutting guides.",
      badge: "Print Sheets",
    },
    relatedGuides: [
      "indian-passport-size-photo-guide",
      "crop-aadhaar-card-pvc-printing",
    ],
  },

  {
    slug: "straighten-crooked-document-photo",
    title: "How to Straighten a Crooked Document Photo Online",
    seoTitle: "Straighten Crooked Document Photos Online | Print Ready Designs",
    metaDescription:
      "Straighten crooked document photos online with four-corner perspective correction. Fix tilted camera snapshots and convert document photos to clean PDF.",
    primaryKeyword: "straighten crooked document photo online",
    category: "Document Processing",
    readTime: "7 min read",
    publishedAt: "2026-10-28",
    updatedAt: "2026-11-30",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Learn how to straighten crooked document photos online using four-corner perspective correction. Fix tilted smartphone camera snapshots, remove perspective distortion, and convert document photos into clean, print-ready PDF or high-resolution PNG files without server uploads.",
    introduction:
      "When you photograph a paper document, certificate, receipt, or ID card with a smartphone camera, the paper almost always appears tilted, skewed, or trapezoidal. Because the camera lens is rarely held exactly parallel to the physical surface, lines of text converge toward the edges and the rectangular page is distorted into an uneven quadrilateral. Standard rectangular cropping cannot fix this distortion because cropping only trims the outer perimeter without realigning internal angles. Four-corner perspective transformation mathematically unwarps the angled photo back into a true flat rectangle, restoring parallel margins, sharp letterforms, and balanced proportions ready for export as a clean PDF or high-resolution PNG.",
    keySpecs: [
      { label: "Correction Method", value: "Planar 4-Point Homography Transformation (3×3 Projective Matrix)" },
      { label: "Precision Corner Loupe", value: "Real-time circular 3× magnification loupe for sub-pixel pin placement" },
      { label: "Aspect Ratio Presets", value: "Auto Natural Ratio, ISO A4 Document (1:1.414), or ISO ID-1 Card (1:1.586)" },
      { label: "Enhancement Pipeline", value: "Adaptive contrast thresholding, background whitening & text darkening" },
      { label: "Dual-Side Processing", value: "Independent Front and Back workspaces with single-sheet print layouts" },
      { label: "Export Formats", value: "Vector-wrapped PDF (image-wrapped) & 300 DPI high-resolution PNG" },
      { label: "Privacy Architecture", value: "100% in-browser Canvas/WebAssembly processing — zero server uploads" },
    ],
    perspectiveExplanation: {
      heading: "What Is Document Perspective Correction?",
      description:
        "When digitizing flat documents without a flatbed scanner, understanding how image geometry works helps you choose the right corrective technique. Everyday photo editing tools offer three distinct operations:",
      differences: [
        {
          title: "1. Normal Image Cropping",
          explanation:
            "Standard cropping simply cuts off the outer edges of an image along rigid horizontal and vertical rectangular boundaries. If a document was photographed at a 15-degree tilt or trapezoidal angle, a standard crop forces you to either chop off valid text corners or keep dark, distracting tabletop edges inside your frame.",
        },
        {
          title: "2. Image Rotation",
          explanation:
            "Rotation spins the entire image canvas clockwise or counterclockwise around a central pivot point. While rotation can level a document photographed straight-on but tilted sideways, it cannot compensate for perspective foreshortening where the top of the paper is farther from the camera than the bottom.",
        },
        {
          title: "3. Four-Corner Perspective Transformation (Homography)",
          explanation:
            "Perspective transformation calculates an exact 3×3 projective homography matrix based on four user-defined corner points. It mathematically stretches, unwarps, and maps the irregular quadrilateral back into a standardized rectangular plane with 90-degree corners, parallel borders, and uniform text height across the entire document.",
        },
      ],
    },
    supportedDocuments: {
      heading: "Supported Documents and Practical Use Cases",
      description:
        "Document perspective correction is designed for flat paper items, cards, and printed records frequently digitized using mobile phone cameras:",
      items: [
        {
          name: "Academic Marksheets & Certificates",
          useCase: "Degree certificates, school mark sheets, transcripts, and diplomas for job portals and admissions.",
        },
        {
          name: "Government Identity Cards (Aadhaar, PAN & Voter ID)",
          useCase: "Front and back photographs of laminated cards taken for KYC verification or PVC reprinting.",
        },
        {
          name: "Printed Office Forms & Applications",
          useCase: "Handwritten or printed registration forms, job application slips, and survey sheets.",
        },
        {
          name: "Official Letters & Legal Contracts",
          useCase: "Rental agreements, appointment letters, bank confirmation slips, and typed memos.",
        },
        {
          name: "Payment Receipts, Invoices & Utility Bills",
          useCase: "Electricity bills, GST invoices, POS cash register receipts, and rent receipts for reimbursement.",
        },
        {
          name: "WhatsApp & Mobile Messenger Snapshots",
          useCase: "Quick snapshots sent by clients, colleagues, or family members requiring straightening before printing.",
        },
      ],
      disclaimer:
        "Note: Print Ready Designs provides image processing and perspective correction tools. This tool does not verify document authenticity, alter recorded data, or guarantee acceptance by government authorities or statutory portals.",
    },
    comparisonTable: {
      heading: "Ordinary Crop vs Four-Corner Perspective Correction",
      description:
        "Comparing standard rectangular image editing with planar four-point projective homography for angled document photographs:",
      rows: [
        {
          feature: "Tilted & Angled Paper",
          ordinaryCrop: "Leaves ugly wedge-shaped dark background borders or clips text corners",
          perspectiveCorrection: "Squares all four corners into clean, parallel 90-degree margins",
        },
        {
          feature: "Trapezoidal Distortion (Foreshortening)",
          ordinaryCrop: "Cannot correct top-to-bottom depth differences; text remains skewed",
          perspectiveCorrection: "Mathematically rescales converging perspective into uniform proportions",
        },
        {
          feature: "Standard Aspect Ratios (A4 / ID-1)",
          ordinaryCrop: "Forces arbitrary aspect ratio or stretches content unpredictably",
          perspectiveCorrection: "Locks output to standardized A4 (1:1.414) or ID-1 (1:1.586) geometries",
        },
        {
          feature: "Background Removal Outside Paper",
          ordinaryCrop: "Requires manual brush erasing or leaves desk textures visible",
          perspectiveCorrection: "Automatically excludes everything outside the four designated corner pins",
        },
        {
          feature: "Dual-Side Card Alignment",
          ordinaryCrop: "Front and back sides end up at different angles and mismatched dimensions",
          perspectiveCorrection: "Standardizes both front and back sides to identical print dimensions",
        },
        {
          feature: "Print & Submission Readiness",
          ordinaryCrop: "Looks like an amateur smartphone photo on white paper",
          perspectiveCorrection: "Produces a clean, flat scan appearance suitable for digital filing and printing",
        },
      ],
    },
    visualDiagrams: [
      {
        step: "Original Input",
        title: "1. Crooked / Angled Photograph",
        description: "Mobile snapshot captured at an angle on a desk with perspective distortion and converging borders.",
        badge: "Camera Raw",
      },
      {
        step: "Corner Pinning",
        title: "2. 4-Corner Loupe Alignment",
        description: "Interactive draggable pins placed on paper vertices with 3× circular magnifying loupe assistance.",
        badge: "Homography Quad",
      },
      {
        step: "Warp Matrix",
        title: "3. Planar Perspective Unwarping",
        description: "Bilinear projective interpolation maps quadrilateral into a true rectangular canvas buffer.",
        badge: "Projective Math",
      },
      {
        step: "Final Output",
        title: "4. Straightened PDF / PNG Export",
        description: "Parallel borders, enhanced text contrast, and standardized A4 or ID-1 aspect ratio ready to save.",
        badge: "Clean Document",
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Photograph or Upload Supported Document Image",
        description:
          "Open the Free Document Straightener tool and upload your snapshot (JPEG, PNG, or WebP up to 30 MB). For the best correction results, capture the paper flat on a contrasting surface with all four corners clearly visible inside the camera frame.",
        tip: "Avoid casting hard body shadows directly across the document; diffuse side lighting or natural window light produces the most legible results.",
      },
      {
        stepNumber: 2,
        title: "Position the Four Corners Using the Precision Magnifier Loupe",
        description:
          "Drag each of the four corner pins (Top-Left, Top-Right, Bottom-Right, Bottom-Left) to the physical vertices of the document. As you click and drag a pin, an on-screen circular magnifying loupe automatically activates, providing a 3× zoomed view of the pixels directly under your touch or cursor for exact corner placement.",
        tip: "Pin precisely to the paper edge, excluding any background desk, tabletop, or fabric surface outside.",
      },
      {
        stepNumber: 3,
        title: "Select Output Aspect Ratio (A4, ID-1, or Auto)",
        description:
          "Choose the appropriate geometric preset for your document type: select 'A4 Document' (1:1.414) for certificates, letters, marksheets, and legal forms; select 'ID-1 Card' (1:1.586) for PAN, Aadhaar, and driving licenses; or select 'Auto' to retain the calculated natural proportions of the paper.",
        tip: "Using the A4 preset automatically prevents vertical elongation or horizontal squishing when exporting to standard office sheets.",
      },
      {
        stepNumber: 4,
        title: "Apply Scan Enhancement and Background Whitening",
        description:
          "Activate the built-in document enhancement filters in the workspace. The adaptive filter brightens dingy grey background shadows caused by room lighting, whitens paper tones, and sharpens faded print text while keeping stamps, seals, and coloured signatures legible.",
        tip: "You can toggle the before/after preview at any time to compare the raw unwarped image against the enhanced result.",
      },
      {
        stepNumber: 5,
        title: "Preview and Export Straightened Document as PDF or PNG",
        description:
          "Review the rectified document on the workspace preview canvas. When satisfied, export your corrected document as a high-resolution PNG or compile it directly into a print-ready A4 PDF. Both single-sided documents and dual-sided front/back ID cards are supported.",
        tip: "Exported PDFs embed the high-resolution rectified image inside a calibrated PDF page, ready for emailing or immediate printing.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Placing corner pins on the edges of the table or bedsheet",
        fix: "The projective algorithm maps whatever quadrilateral you define into a rectangle. If you include table edges or blank floor tiles, those background surfaces will be stretched into your final document. Always place pins directly on the document vertices.",
      },
      {
        mistake: "Attempting to photograph heavily curved, folded, or wavy paper",
        fix: "Planar homography assumes the document surface is a flat plane. For sheets with tight folds or rolled edges, flatten them gently under a clean flat surface or hold edges flat before capturing the photo.",
      },
      {
        mistake: "White paper against a white or light-coloured background",
        fix: "When paper blends into the surface beneath it, finding the true corners becomes difficult. Place white documents on a dark wooden desk, dark cloth, or mousepad so paper vertices are distinctly visible.",
      },
      {
        mistake: "Assuming blurry camera photos will automatically sharpen into legible text",
        fix: "Perspective correction realigns geometry and enhances tonal contrast, but optical camera blur or out-of-focus text cannot be reconstructed. Always ensure the original photograph is in sharp focus before straightening.",
      },
      {
        mistake: "Selecting the wrong aspect ratio preset",
        fix: "Applying an ID card aspect ratio (1:1.586) to a tall A4 certificate (1:1.414) causes visible vertical compression. Always match the preset to the true physical document format.",
      },
      {
        mistake: "Uploading sensitive personal documents to third-party cloud servers",
        fix: "Many online image tools upload your personal files to remote cloud storage. Print Ready Designs executes all homography math in client-side browser memory with zero network uploads.",
      },
    ],
    outputAndQuality: {
      heading: "Output Formats, Print Quality and Technical Behavior",
      description:
        "The Document Straightener provides two primary export pathways tailored for digital submission and physical printing:",
      formats: [
        {
          format: "Print-Ready Vector-Wrapped PDF",
          details:
            "Generated in browser memory using pdf-lib. The rectified document image is embedded at native high resolution onto a standardized page size (e.g. A4) with calibrated margins and optional cutting guide lines.",
          suitability: "Best for email attachments, college/job portal document uploads, and direct printing.",
        },
        {
          format: "High-Resolution PNG / JPEG",
          details:
            "Saved as a lossless PNG or high-quality JPEG derived directly from the rectified HTML5 Canvas buffer, preserving original pixel densities up to 300 DPI.",
          suitability: "Best for photo editors, archive folders, and embedding into digital design projects.",
        },
      ],
      searchableTextNote:
        "Important Note on Searchable Text (OCR): Exported PDF files from this tool contain high-resolution image-wrapped pages of your straightened document. They do not contain an embedded optical character recognition (OCR) text layer, meaning text cannot be highlighted or searched with Ctrl+F unless subsequently processed through a dedicated OCR software suite.",
    },
    privacyAndProcessing: {
      heading: "Client-Side Processing & Privacy Guarantees",
      description:
        "Print Ready Designs is architected around strict client-side data sovereignty. Here is how your files are handled during perspective correction:",
      points: [
        {
          title: "100% In-Browser Execution",
          detail:
            "All four-corner homography matrix calculations, bilinear interpolation, canvas pixel transformations, and PDF generation run entirely in your local browser runtime via JavaScript and Canvas APIs.",
        },
        {
          title: "Zero File Uploads to Cloud Servers",
          detail:
            "Your document photographs are never transmitted to external servers, cloud databases, or third-party APIs. You can verify this independently by opening your browser's Network inspection tab (F12) while processing files.",
        },
        {
          title: "Ephemeral Memory Management",
          detail:
            "Image previews utilize local browser Object URLs (blob: protocol) that reside only in temporary device RAM and are revoked automatically when you clear the workspace or close the browser tab.",
        },
      ],
    },
    faqs: [
      {
        question: "How do I straighten a tilted document photo online?",
        answer:
          "Upload your tilted photo to the Free Document Straightener tool. Four draggable corner pins will appear over your image. Move each pin to the corresponding physical corner of your document using the circular magnifying loupe for exact alignment. Choose your preferred aspect ratio (such as A4 or ID card), apply the contrast enhancement filter, and click Download to save your straightened document as a clean PDF or PNG.",
      },
      {
        question: "Can I fix perspective distortion without losing the document edges?",
        answer:
          "Yes. Unlike ordinary rectangular cropping that forces you to trim off angled corners, four-corner perspective homography maps the entire paper quadrilateral into a rectangle. By placing the pins precisely on the paper vertices, 100% of the document content between those four pins is preserved.",
      },
      {
        question: "Can I straighten a document received through WhatsApp?",
        answer:
          "Yes. Documents, certificates, and invoices received through WhatsApp are frequently taken at odd angles in dim lighting. You can save the WhatsApp image to your device, upload it directly into the tool, correct the perspective distortion, apply background whitening, and export a clean print-ready PDF.",
      },
      {
        question: "Can I straighten an Aadhaar or PAN card photo?",
        answer:
          "Yes. The Document Straightener includes an 'ID-1 Card' aspect ratio preset specifically tuned for standard physical cards (85.6 × 53.98 mm). Furthermore, the workspace includes independent Front and Back tabs so you can straighten both sides of your card and compile them into a unified layout.",
      },
      {
        question: "Can I straighten a blurry document?",
        answer:
          "Perspective correction realigns geometric angles and flattens trapezoidal distortion, and the enhancement filter improves contrast between dark text and light paper. However, it cannot reconstruct illegible text caused by severe optical camera blur or low sensor resolution. For best results, capture a clear, well-focused photo in good lighting.",
      },
      {
        question: "Can I remove shadows from a document photo?",
        answer:
          "The tool includes an adaptive document enhancement filter that balances illumination, whitens dingy grey background tones, and darkens faded typography to reduce the visual impact of smartphone shadows. However, extreme dark cast shadows covering text may still require retaking the photo with more balanced lighting.",
      },
      {
        question: "Does the exported PDF contain searchable text?",
        answer:
          "No. The exported PDF embeds the high-resolution rectified image onto a calibrated page. It does not perform optical character recognition (OCR) or generate selectable text. If you require searchable text, you can pass the straightened PDF through an OCR tool.",
      },
      {
        question: "Are documents uploaded to a server?",
        answer:
          "No. All homography transformations, perspective unwarping, image rendering, and PDF generation execute 100% locally in your web browser memory. Your documents, certificates, and sensitive cards are never uploaded to any remote server or third-party storage.",
      },
    ],
    relatedTool: {
      id: "document-straightener",
      name: "Free Document Straightener",
      route: "/tools/document-straightener",
      description: "Straighten tilted, crooked, or perspective-distorted document photographs into clean rectangular images.",
      badge: "Perspective Correction",
    },
    relatedGuides: [
      "crop-aadhaar-card-pvc-printing",
      "crop-pan-card-pvc-printing",
    ],
  },

  {
    slug: "create-ats-friendly-resume",
    title: "How to Create an ATS-Friendly Resume Online (Free Guide)",
    seoTitle: "How to Create an ATS-Friendly Resume Online (Free Guide) | Print Ready Designs",
    metaDescription:
      "Learn how to build an ATS-compliant resume that passes Applicant Tracking Systems. Essential sections, typography rules, formatting tips, and free vector PDF export.",
    primaryKeyword: "how to create an ats friendly resume online",
    category: "Career Tools",
    readTime: "6 min read",
    publishedAt: "2026-10-30",
    updatedAt: "2026-11-21",
    author: "Print Ready Designs Editorial Team",
    summary:
      "A complete guide to designing an ATS-compliant resume with structured job sections, standard typography, machine-readable vector PDF formatting, and zero sign-up friction.",
    introduction:
      "Over 90% of Fortune 500 companies and leading Indian recruitment platforms (including Naukri, LinkedIn, and corporate HR portals) use Applicant Tracking Systems (ATS) like Workday, Taleo, Greenhouse, and Lever to parse, filter, and score candidate resumes before a human recruiter ever sees them. Resumes created with complex multi-layered graphics, tables, text boxes, or exported as flat images fail parsing, resulting in automatic rejection. This guide teaches you how to structure an ATS-compliant resume that gets parsed cleanly and secures interviews.",
    keySpecs: [
      { label: "File Format", value: "Vector PDF with selectable machine-readable text (never flat image PDF)" },
      { label: "Layout Strategy", value: "Single-column or clean linear two-column without nested tables" },
      { label: "Font Recommendations", value: "Standard system fonts (Arial, Calibri, Helvetica, Roboto, Inter, Georgia)" },
      { label: "Heading Hierarchy", value: "Standard H2/H3 titles (Summary, Experience, Education, Skills, Projects)" },
      { label: "File Size Target", value: "Under 1 MB for instantaneous portal uploads" },
      { label: "Data Privacy", value: "Client-side browser storage; zero server retention of personal resume data" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Start with Clean Contact Information",
        description:
          "Place your full name as the main title, followed by professional email, phone number, location (City, State/Country), and a clean link to your LinkedIn profile or portfolio.",
        tip: "Avoid putting contact info inside header or footer margins, as some legacy ATS parsers ignore header/footer zones.",
      },
      {
        stepNumber: 2,
        title: "Craft a Keyword-Rich Professional Summary",
        description:
          "Write a 2 to 4 sentence elevator pitch highlighting your title, core competencies, years of experience, and top accomplishments tailored to your target job profile.",
        tip: "Integrate keywords directly from the target job description (e.g. 'Full-Stack Development', 'React', 'TypeScript', 'Project Management').",
      },
      {
        stepNumber: 3,
        title: "Format Work Experience in Reverse Chronological Order",
        description:
          "List your jobs starting with the most recent. Include Job Title, Company Name, Location, and Employment Dates (Month Year – Month Year). Use bullet points starting with strong action verbs (e.g. 'Spearheaded', 'Optimized', 'Automated').",
        tip: "Quantify achievements with metrics wherever possible (e.g. 'Reduced page load times by 40%', 'Managed budget of ₹15 Lakhs').",
      },
      {
        stepNumber: 4,
        title: "Structure Education, Skills, and Projects",
        description:
          "Add your highest degrees, graduating institution, and graduation year. Group your skills into logical buckets (e.g., Programming Languages, Frameworks, Tools, Soft Skills). List 2–3 key projects with brief descriptions and technologies used.",
        tip: "Avoid visual rating bars (e.g. 4/5 stars for Python); ATS systems cannot interpret visual rating icons.",
      },
      {
        stepNumber: 5,
        title: "Preview & Download True Vector PDF",
        description:
          "Use the Free Resume / CV Maker to preview your layout in real time. Choose an ATS-optimized clean template and export your resume as a pure vector PDF rendered locally via pdf-lib.",
        tip: "Test your downloaded PDF by opening it and copying text with Ctrl+A and Ctrl+C. If you can paste the text into Notepad cleanly, ATS parsers will read it flawlessly.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Exporting resumes from graphic design tools as flat images",
        fix: "Many candidates design resumes in image-based tools and export as PDF where text is converted to flat bitmap pixels. An ATS parser sees this as a blank page. Always export true vector text.",
      },
      {
        mistake: "Using complex tables or floating text boxes",
        fix: "When an ATS parses tables, it often reads across cells horizontally, blending job titles with dates and companies into unreadable gibberish. Use linear semantic layouts.",
      },
      {
        mistake: "Using non-standard section headers",
        fix: "Avoid creative section titles like 'Where I Have Been' or 'Superpowers'. Stick to standard titles like 'Professional Experience', 'Education', 'Skills', and 'Projects'.",
      },
    ],
    faqs: [
      {
        question: "What makes a resume truly ATS-compliant?",
        answer:
          "An ATS-compliant resume uses selectable vector text, simple linear formatting, standard headings, clear chronological dates, and relevant keywords that match the job description, allowing automated parsers to index every field accurately.",
      },
      {
        question: "Should I include a photograph on my resume?",
        answer:
          "In the United States, UK, and Canada, photographs are strongly discouraged to prevent hiring bias. In India and parts of Europe, photographs are acceptable for customer-facing or corporate roles. Our Resume Maker lets you toggle photos on or off with a single click.",
      },
      {
        question: "Is single-column always better than two-column?",
        answer:
          "Modern ATS parsers handle clean two-column layouts well as long as sections are separated into distinct structural columns without overlapping layers. Single-column layouts offer maximum backwards compatibility with older corporate systems.",
      },
      {
        question: "Do I have to pay or sign up to download my PDF?",
        answer:
          "No. Print Ready Designs requires no account creation, no email address, and no subscription fees. Your resume data is saved in your browser's private localStorage and you can download unlimited vector PDFs free of charge.",
      },
    ],
    relatedTool: {
      id: "resume-maker",
      name: "Free Resume / CV Maker",
      route: "/tools/resume-maker",
      description: "Build clean, ATS-optimized resumes with live preview and instant client-side vector PDF generation.",
      badge: "ATS Ready",
    },
    relatedGuides: [
      "indian-passport-size-photo-guide",
      "straighten-crooked-document-photo",
    ],
  },
  {
    slug: "how-to-make-question-paper-online-free",
    title: "How to Make a Question Paper Online for Free",
    seoTitle: "How to Make a Question Paper Online for Free (Step-by-Step) | Print Ready Designs",
    metaDescription:
      "Learn how to create school, college, and university question papers online for free with automatic marks calculation, 6 templates, 15 languages, and print-ready PDF export.",
    primaryKeyword: "how to make a question paper online for free",
    category: "Education Tools",
    readTime: "5 min read",
    publishedAt: "2026-12-12",
    updatedAt: "2026-12-12",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Complete workflow for setting up exam metadata, adding multiple question types, calculating marks automatically, choosing a print template, and exporting PDFs in your browser.",
    introduction:
      "Formatting an examination paper in a generic word processor often causes misaligned marks, broken columns, and shifting question numbers. With the Print Ready Designs Question Paper Maker, teachers can author structured question papers in browser memory, calculate marks automatically, and export consistent PDF, PNG, JPG, or printed pages without creating an account.",
    keySpecs: [
      { label: "Supported Question Types", value: "16 formats (MCQ to Case Study)" },
      { label: "Paper Templates", value: "6 print-ready layouts" },
      { label: "Paper Sizes", value: "A4, A5, A3, Letter, Legal" },
      { label: "Account / Storage", value: "No login • Temporary browser memory" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Select Education Level & Exam Details",
        description:
          "Open the Exam Settings panel and select your education category (Pre-primary, Primary, Secondary, Higher Secondary, Undergraduate, Postgraduate, Competitive, or Custom). Enter the institution name, optional logo, subject, paper code, date, and duration.",
        tip: "Use the built-in examination name presets or type any custom exam title.",
      },
      {
        stepNumber: 2,
        title: "Add Question Sections & Questions",
        description:
          "Use the Question Editor on the left to add sections such as Multiple Choice, Fill in the Blanks, True/False, Match the Columns, Short Answer, or Long Answer. You can add multiple sections of the same type and reorder them at any time.",
      },
      {
        stepNumber: 3,
        title: "Configure Marks & Attempt Rules",
        description:
          "Set default marks per question at the section level, apply individual question overrides (including decimal marks), or specify attempt rules such as 'Attempt any 5 out of 7'. The marks engine updates full marks automatically.",
      },
      {
        stepNumber: 4,
        title: "Choose a Template & Export PDF",
        description:
          "Pick from Classic School, Compact Exam, University, Kids Worksheet, Coaching Test, or Modern Exam, review the live paginated preview, and download print-ready PDF, PNG, JPG, ZIP, or an editable .qpaper project file.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Leaving empty placeholder questions counted in manual totals",
        fix: "The built-in marks engine ignores blank draft placeholders and warns you if your manual Full Marks differs from the calculated section total.",
      },
      {
        mistake: "Closing the tab without downloading a project backup",
        fix: "Because examination content is kept strictly in temporary browser memory and never auto-saved, always click Save Project (.qpaper) before closing if you want to edit later.",
      },
      {
        mistake: "Using a single question type for mixed-format exams",
        fix: "Add separate sections for objective, matching, comprehension, and descriptive questions so each section gets its own default marks, instructions, and numbering.",
      },
    ],
    faqs: [
      {
        question: "Do I need to install any font or software to make a paper?",
        answer:
          "No. Everything runs in your browser and regional Noto fonts are loaded on demand when you select a regional language.",
      },
      {
        question: "Can I print a double-column question paper to save pages?",
        answer:
          "Yes. In Page Layout settings (or by selecting Compact Exam / Coaching Test), switch to Double Column and the layout engine wraps and paginates both columns cleanly.",
      },
      {
        question: "Is there any limit on the number of questions or pages?",
        answer:
          "No artificial limit is enforced. The pagination engine flows multi-page papers cleanly across A4, A5, A3, Letter, and Legal paper sizes.",
      },
    ],
    relatedTool: {
      id: "question-paper-maker",
      name: "Question Paper Maker",
      route: "/question-paper-maker",
      description:
        "Create professional examination papers with automatic marks, 15 languages, 6 templates, and print-ready PDF downloads.",
      badge: "New",
    },
    relatedGuides: [
      "create-bengali-question-paper-english-keyboard",
      "make-maths-question-paper-with-equations",
      "create-question-papers-with-answer-keys-multiple-sets",
    ],
  },
  {
    slug: "create-bengali-question-paper-english-keyboard",
    title: "How to Create a Bengali Question Paper Using an English Keyboard",
    seoTitle: "How to Create a Bengali Question Paper Using an English Keyboard | Print Ready Designs",
    metaDescription:
      "Type Bengali (বাংলা) question papers using a normal English QWERTY keyboard with offline browser-side phonetic transliteration, word suggestions, and Noto Serif Bengali PDF export.",
    primaryKeyword: "create bengali question paper using english keyboard",
    category: "Education Tools",
    readTime: "4 min read",
    publishedAt: "2026-12-12",
    updatedAt: "2026-12-12",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Step-by-step guide to typing Bengali question papers phonetically with an English keyboard, handling mixed English-Bengali terms, and exporting crisp Bengali Unicode PDFs.",
    introduction:
      "Teachers preparing Bengali-medium or bilingual school and college question papers often struggle with desktop Bijoy/Avro installations. Our Question Paper Maker includes an offline, browser-side Bengali phonetic typing engine that lets you type naturally on a standard English keyboard and select accurate Bengali Unicode suggestions.",
    keySpecs: [
      { label: "Typing Mode", value: "Offline browser-side phonetic" },
      { label: "Bengali Fonts", value: "Noto Sans Bengali & Noto Serif Bengali" },
      { label: "Numbering Support", value: "Bengali numerals (১, ২, ৩) & letters (ক, খ, গ)" },
      { label: "Privacy", value: "Zero remote transliteration APIs" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Set Paper & Typing Language to Bengali",
        description:
          "Open Exam Settings → Language and set Paper Language to Bengali (বাংলা) for localized headings and numerals, and set Typing Language to Bengali for phonetic input.",
        tip: "Interface Language can remain English or switch to Bengali independently without altering your typed questions.",
      },
      {
        stepNumber: 2,
        title: "Type Phonetically with Your English Keyboard",
        description:
          "Click any question prompt or option field and type Romanized Bengali words (for example, 'bangla', 'prashna', 'uttar', or 'shrenibibhag'). Pick from the floating suggestion bar or press Space/Enter to commit.",
      },
      {
        stepNumber: 3,
        title: "Mix English Terms Effortlessly",
        description:
          "Use the English Bypass toggle in the Language Input Toolbar (or choose the original Roman word from the candidate list) whenever you need scientific terms, formulas, or English words inside a Bengali question.",
      },
      {
        stepNumber: 4,
        title: "Preview & Export Bengali Print-Ready PDF",
        description:
          "Wait for the Bengali font readiness indicator, inspect line wrapping and Bengali numbering in the live preview, and export as PDF, PNG, JPG, or Print.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Expecting changing Paper Language to auto-translate existing English text",
        fix: "Changing Paper Language updates paper labels, default section instructions, and numeral styles without overwriting your authored question text.",
      },
      {
        mistake: "Copying legacy ANSI/Bijoy encoded text into Unicode fields",
        fix: "Use standard Unicode Bengali or type directly with the built-in phonetic engine so conjuncts and PDFs render cleanly.",
      },
      {
        mistake: "Exporting before regional fonts finish loading",
        fix: "Check the font readiness status in Language Settings; the export controller waits for required Noto Bengali fonts before building your PDF or PNG.",
      },
    ],
    faqs: [
      {
        question: "Does Bengali phonetic typing send my text to any external server?",
        answer:
          "No. All phonetic conversion and word suggestions run locally inside your browser using offline adapters.",
      },
      {
        question: "Which other Indian languages support offline phonetic typing?",
        answer:
          "Alongside Bengali, offline phonetic adapters are active for Hindi, Assamese, Odia, Urdu, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi (Gurmukhi), Sanskrit, and Nepali.",
      },
      {
        question: "Can I use Bengali numerals and letters for question numbering?",
        answer:
          "Yes. Setting the paper language to Bengali enables Bengali numerals (১, ২, ৩) and Bengali option/section labels (ক, খ, গ) automatically.",
      },
    ],
    relatedTool: {
      id: "question-paper-maker",
      name: "Question Paper Maker",
      route: "/question-paper-maker",
      description:
        "Create Bengali and multilingual question papers with offline phonetic typing and Noto fonts.",
      badge: "New",
    },
    relatedGuides: [
      "how-to-make-question-paper-online-free",
      "make-maths-question-paper-with-equations",
    ],
  },
  {
    slug: "make-maths-question-paper-with-equations",
    title: "How to Make a Mathematics Question Paper with Equations",
    seoTitle: "How to Make a Mathematics Question Paper with Equations | Print Ready Designs",
    metaDescription:
      "Build mathematics and science question papers online with fractions, square roots, exponents, Greek symbols, scientific notation, and crisp PDF export.",
    primaryKeyword: "make mathematics question paper with equations",
    category: "Education Tools",
    readTime: "4 min read",
    publishedAt: "2026-12-12",
    updatedAt: "2026-12-12",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Learn how to use the visual Math Equation Modal and Special Character Picker to write fractions, roots, powers, and numerical problems cleanly.",
    introduction:
      "Typing algebraic expressions, fractions, surds, and trigonometric identities in plain text quickly becomes unreadable for students. Our Question Paper Maker includes a visual equation builder and symbol picker so mathematics and physics teachers can compose clean equations inside MCQs, numericals, and long-answer questions.",
    keySpecs: [
      { label: "Equation Structures", value: "Fractions, roots, powers, subscripts, matrices" },
      { label: "Symbol Picker", value: "Greek letters, operators, geometry & set symbols" },
      { label: "Question Types", value: "Numerical Problems, MCQ, Short & Long Answer" },
      { label: "Export Fidelity", value: "Exact match between live preview and PDF/PNG" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Add a Numerical or Math Question Section",
        description:
          "Select Numerical Problems, Multiple Choice, Short Answer, or Long Answer from the Question Editor to create your mathematics section.",
      },
      {
        stepNumber: 2,
        title: "Open the Math Equation Editor",
        description:
          "Click the Equation button in the question's Rich Content Toolbar to open the visual Math Equation Modal. Insert fractions, square roots, nth roots, superscripts, subscripts, or Greek symbols.",
        tip: "You can also insert common math and science symbols directly via the Special Character Picker.",
      },
      {
        stepNumber: 3,
        title: "Attach Diagrams or Graph Images if Needed",
        description:
          "For geometry, mensuration, or physics problems, use Image-based or Diagram question fields to attach clean local figures with optional captions.",
      },
      {
        stepNumber: 4,
        title: "Verify Equation Spacing & Export",
        description:
          "Check how equations wrap across single or double columns in the live preview, then download a print-ready PDF or PNG sheet.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Using ambiguous slash notation like 1/2x+3 instead of structured fractions",
        fix: "Use the Equation Editor fraction builder so numerators and denominators render clearly for students.",
      },
      {
        mistake: "Forgetting to allocate answer space for rough work or steps",
        fix: "Enable answer writing lines or box spaces in Numerical Problems and Short/Long Answer sections for worksheet-style printouts.",
      },
      {
        mistake: "Placing wide equations in narrow columns without checking preview",
        fix: "Always inspect the live preview when using Double Column layout so long equations wrap or stay legible without clipping.",
      },
    ],
    faqs: [
      {
        question: "Can I include decimal marks like 1.5 or 2.5 for step-marked math questions?",
        answer:
          "Yes. Both section default marks and individual question mark overrides support decimal values.",
      },
      {
        question: "Can I write equations inside MCQ answer options too?",
        answer:
          "Yes. Equations and mathematical symbols can be inserted in both question prompts and MCQ options.",
      },
      {
        question: "Do math equations export crisply in PDF and PNG?",
        answer:
          "Yes. Both live preview and PDF/PNG/JPG exports use the same authoritative layout representation.",
      },
    ],
    relatedTool: {
      id: "question-paper-maker",
      name: "Question Paper Maker",
      route: "/question-paper-maker",
      description:
        "Author mathematics question papers with visual equations, numericals, and print-ready PDFs.",
      badge: "New",
    },
    relatedGuides: [
      "how-to-make-question-paper-online-free",
      "create-question-papers-with-answer-keys-multiple-sets",
    ],
  },
  {
    slug: "create-question-papers-with-answer-keys-multiple-sets",
    title: "How to Create Question Papers with Answer Keys and Multiple Sets",
    seoTitle: "How to Create Question Papers with Answer Keys and Multiple Sets | Print Ready Designs",
    metaDescription:
      "Generate teacher-entered Answer Keys and shuffled Set A, Set B, Set C, and Set D examination papers in your browser with matching set-wise keys.",
    primaryKeyword: "question paper maker with answer key and multiple sets",
    category: "Education Tools",
    readTime: "4 min read",
    publishedAt: "2026-12-12",
    updatedAt: "2026-12-12",
    author: "Print Ready Designs Editorial Team",
    summary:
      "How to record expected answers during authoring, switch to Answer Key mode, and generate shuffled Set A/B/C/D papers with matching answer keys.",
    introduction:
      "Coaching institutes and schools often need multiple shuffled examination sets (Set A, Set B, Set C, Set D) along with an accurate answer key for evaluation. Our Question Paper Maker lets you record optional correct answers while authoring and generate both set-specific papers and matching answer keys locally in your browser.",
    keySpecs: [
      { label: "Answer Key Source", value: "Teacher-entered correct options & expected answers" },
      { label: "Exam Sets", value: "Shuffled Set A / B / C / D variants" },
      { label: "Student Paper Privacy", value: "Answers never shown on student paper output" },
      { label: "Reusable Collections", value: "Manual .qbank Question Bank export/import" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Enter Optional Correct Answers While Authoring",
        description:
          "For MCQs, Multiple Correct, True/False, Assertion-Reason, or descriptive questions, mark the correct option or fill in the expected answer field. Student papers keep these hidden.",
      },
      {
        stepNumber: 2,
        title: "Generate Shuffled Examination Sets",
        description:
          "Click Exam Sets in the workspace header to configure Set A, Set B, Set C, or Set D with deterministic question/option shuffling and clear set labels.",
      },
      {
        stepNumber: 3,
        title: "Preview & Export Set-Specific Answer Keys",
        description:
          "Switch the preview output mode to Answer Key (Compact or Detailed) to verify each set's answers, then export as PDF, PNG, JPG, or Print.",
      },
      {
        stepNumber: 4,
        title: "Save Reusable Questions to a Question Bank",
        description:
          "Open the Question Bank dialog to save selected questions into a local .qbank file that you can import into future examinations.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Assuming answer keys are AI-generated automatically",
        fix: "Answer keys are compiled strictly from the correct options and expected answers entered by the teacher—no external AI services are used.",
      },
      {
        mistake: "Printing Set B with Set A's answer key",
        fix: "Always preview and export the matching set-specific Answer Key directly from the Exam Sets dialog.",
      },
      {
        mistake: "Expecting deleted MCQ options to keep stale answer references",
        fix: "Options use stable identifiers so reordering or deleting options never corrupts the selected correct answer.",
      },
    ],
    faqs: [
      {
        question: "Do student question papers accidentally show the selected correct answers?",
        answer:
          "No. Correct answers are only displayed when you explicitly switch to Answer Key output mode.",
      },
      {
        question: "How many examination sets can I generate?",
        answer:
          "You can generate Set A, Set B, Set C, and Set D variants with shuffled question and option orders.",
      },
      {
        question: "Can I reuse questions across different exams?",
        answer:
          "Yes. Save questions to a local .qbank file via the Question Bank dialog and import them into any future paper.",
      },
    ],
    relatedTool: {
      id: "question-paper-maker",
      name: "Question Paper Maker",
      route: "/question-paper-maker",
      description:
        "Build exam papers with shuffled Set A/B/C/D variants, teacher Answer Keys, and .qbank collections.",
      badge: "New",
    },
    relatedGuides: [
      "how-to-make-question-paper-online-free",
      "make-maths-question-paper-with-equations",
    ],
  },
  {
    slug: "create-bulk-id-cards-from-excel",
    title: "How to Create Bulk ID Cards from Excel with Photos",
    seoTitle: "How to Create Bulk ID Cards from Excel with Photos | Print Ready Designs",
    metaDescription:
      "Learn how to generate student, employee, and event ID cards in bulk from Excel or CSV spreadsheets with automatic photo matching and print-ready PDF/ZIP exports.",
    primaryKeyword: "create bulk id cards from excel",
    category: "ID Card Printing",
    readTime: "6 min read",
    publishedAt: "2026-12-20",
    updatedAt: "2026-12-20",
    author: "Print Ready Designs Editorial",
    summary:
      "Step-by-step guide to creating student, employee, and event ID cards in bulk from Excel or CSV spreadsheets with automatic photo matching and print-ready PDF/ZIP downloads.",
    introduction:
      "Designing ID cards individually for an entire school, college, company, or conference takes hours of repetitive work. With the Free Bulk ID Card Maker, you can customize one shared master ID card template, import your Excel or CSV roster, match a folder or ZIP of photographs automatically, review every card, and download print-ready A4/4×6 sheets or individual PNG/PDF ZIPs—100% locally in your browser.",
    keySpecs: [
      { label: "Standard Card Size", value: "ISO CR80 (85.6 × 53.98 mm) or Custom" },
      { label: "Spreadsheets", value: ".xlsx, .xls, .csv (arbitrary columns)" },
      { label: "Photo Uploads", value: "Folder, ZIP (STORE/DEFLATE), or Multi-Image" },
      { label: "Output Modes", value: "Print-Ready PDF, PNG ZIP, PDF ZIP, Combined PDF" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Prepare Your Excel or CSV Spreadsheet",
        description:
          "Put one person's details per row using any column names you like (for example: Name, Roll No, Department, Blood Group). Format IDs with leading zeros as Text in Excel so values like 00241 are preserved.",
        tip: "A photograph filename column is optional—you can also match photos by ID or person name.",
      },
      {
        stepNumber: 2,
        title: "Prepare Your Photograph Collection",
        description:
          "Keep all JPG, PNG, or WebP portraits in a single folder or ZIP archive. Name each photo using the person's unique ID (e.g. 00241.jpg), full name (e.g. Aarav_Sharma.png), or explicit filename listed in your sheet.",
      },
      {
        stepNumber: 3,
        title: "Customize the Shared Master ID Card Design",
        description:
          "Open the Free Bulk ID Card Maker, select from 8 CR80 templates (Corporate, Student Campus, Modern School Student, Event, Healthcare, Industrial, Membership, or Visitor Pass) or a custom blank canvas, and customize your organization's logo, colors, and front/back layout.",
      },
      {
        stepNumber: 4,
        title: "Import Spreadsheet & Map Dynamic Fields",
        description:
          "Upload your .xlsx, .xls, or .csv file, pick the data worksheet and header row, and map columns onto single-line or composite multi-line text elements. Mark your photo frame as a Photograph Target.",
      },
      {
        stepNumber: 5,
        title: "Upload & Match Photographs",
        description:
          "Select your photo folder, ZIP, or image files and run deterministic matching. Any missing or ambiguous matches are flagged clearly so you can assign them manually.",
      },
      {
        stepNumber: 6,
        title: "Review Individual Cards & Export",
        description:
          "Inspect personalized cards, fix typos or adjust photo zoom/pan per person, exclude unneeded rows, and download your Print-Ready A4/4×6 Duplex PDF or individual PNG/PDF ZIP archive.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Losing leading zeros in Excel Roll Numbers or Employee IDs",
        fix: "Format ID columns as Text in Excel before typing leading-zero numbers, or use CSV.",
      },
      {
        mistake: "Assuming a fixed spreadsheet template is required",
        fix: "You can use any custom column headers and order—map them to your design in Step 3.",
      },
      {
        mistake: "Printing duplex backs with the wrong flip edge",
        fix: "Match the Flip Long Edge or Flip Short Edge setting in Step 6 to your printer's duplex binding setting.",
      },
    ],
    faqs: [
      {
        question: "Do my Excel files or student photos get uploaded to a server?",
        answer:
          "No. All spreadsheet parsing, photo matching, card rendering, and PDF/ZIP generation run strictly inside your browser memory.",
      },
      {
        question: "Can I download each person's ID card as a separate file?",
        answer:
          "Yes. Choose Individual PNG Cards (ZIP) or Individual PDF Cards (ZIP) with customizable filenames based on your spreadsheet columns.",
      },
      {
        question: "Are Bengali and Hindi names supported?",
        answer:
          "Yes. Unicode text in Bengali, Hindi, and other scripts is preserved during import and rendered in high-resolution PNG and PDF exports.",
      },
    ],
    relatedTool: {
      id: "bulk-id-card-maker",
      name: "Free Bulk ID Card Maker",
      route: "/tools/bulk-id-card-maker",
      description:
        "Generate personalized ID cards in bulk from Excel or CSV with automatic photo matching.",
      badge: "New",
    },
    relatedGuides: [
      "crop-aadhaar-card-pvc-printing",
      "indian-passport-size-photo-guide",
    ],
  },
  {
    slug: "resize-compress-photos-signatures-online",
    title: "How to Resize & Compress Photos and Signatures for Online Forms",
    seoTitle: "Resize & Compress Photos and Signatures to Exact KB | Print Ready Designs",
    metaDescription:
      "Learn how to crop, resize in px, cm, or mm, and compress passport photos and signatures to exact KB limits for online application forms directly in your browser.",
    primaryKeyword: "resize and compress photo signature to kb online",
    category: "Passport Photos",
    readTime: "5 min read",
    publishedAt: "2026-12-27",
    updatedAt: "2026-12-27",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Step-by-step workflow to crop signatures, convert cm/mm dimensions into exact pixels using DPI, and compress JPEG or WebP files to fit strict online form KB limits.",
    introduction:
      "Online job, university, and passport portals frequently reject photo and signature uploads due to strict pixel dimensions or file-size thresholds (such as 20 KB to 50 KB). Always check the latest official instructions on the portal you are applying to, then use a single-pass browser resizer to hit those exact specifications without sending personal images to a remote server.",
    keySpecs: [
      { label: "Dimension Units", value: "Pixels (px), Millimeters (mm), Centimeters (cm), Inches" },
      { label: "DPI Presets", value: "72, 150, 200, 300, 600, or custom DPI" },
      { label: "Compression Modes", value: "Maximum KB limit or Min–Max KB range" },
      { label: "Output Formats", value: "JPEG, PNG (lossless), WebP" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Check the Portal's Official Specifications",
        description:
          "Note the required width, height, unit (px or cm/mm), DPI, file format (usually JPG/JPEG), and minimum/maximum KB range from your application instructions.",
      },
      {
        stepNumber: 2,
        title: "Crop Tightly Around Your Photo or Signature",
        description:
          "Open the Free Image Resizer & Compressor, upload your image, and enable Crop with 8 adjustable handles to trim excess white space around a scanned signature or portrait.",
        tip: "Cropping margins first prevents small text or signature strokes from shrinking unnecessarily when resized.",
      },
      {
        stepNumber: 3,
        title: "Set Exact Dimensions & DPI",
        description:
          "Enable Resize, select px, cm, mm, or inch, choose your DPI (e.g., 300 DPI for physical units), and enter the exact Width and Height.",
      },
      {
        stepNumber: 4,
        title: "Compress to Target KB & Inspect Clarity",
        description:
          "Choose JPEG or WebP, enter your maximum KB or KB range, and inspect the output preview and validation summary before downloading.",
        tip: "If a PNG exceeds your KB limit, switch to JPEG because PNG is lossless and ignores quality sliders.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Trying to compress a PNG to 20 KB",
        fix: "PNG uses lossless encoding. Switch the output format to JPEG or WebP when a strict KB limit is required.",
      },
      {
        mistake: "Re-compressing an already compressed thumbnail",
        fix: "Always upload your original high-resolution photo or scan; the tool renders in a single pass from the original source.",
      },
      {
        mistake: "Locking aspect ratio when a form requires exact non-proportional pixels",
        fix: "If a portal mandates exact pixel width and height that differ slightly from your photo's ratio, crop to that target ratio first before resizing.",
      },
    ],
    faqs: [
      {
        question: "How are cm or mm converted to pixels?",
        answer:
          "Pixels = (millimeters / 25.4) × DPI. For example, 3.5 × 4.5 cm at 300 DPI equals 413 × 531 pixels.",
      },
      {
        question: "Can compressing to a very small KB limit reduce sharpness?",
        answer:
          "Yes. Extreme KB limits require stronger JPEG/WebP compression. Always zoom in on the processed preview to verify that your face or signature remains clear.",
      },
      {
        question: "Are my photos or signatures uploaded to any server during resizing?",
        answer:
          "No. Cropping, pixel resizing, and KB compression execute strictly in your browser memory with zero file uploads.",
      },
    ],
    relatedTool: {
      id: "image-resizer-compressor",
      name: "Free Image Resizer & Compressor",
      route: "/tools/image-resizer-compressor",
      description: "Crop, resize in px/cm/mm, and compress images to exact KB limits in browser memory.",
      badge: "Universal",
    },
    relatedGuides: [
      "indian-passport-size-photo-guide",
      "print-multiple-passport-photos-a4",
    ],
  },
  {
    slug: "create-company-school-letterhead-online",
    title: "How to Create a Company or School Letterhead with Your Logo",
    seoTitle: "How to Create a Letterhead Online with Logo (A4 & Letter PDF) | Print Ready Designs",
    metaDescription:
      "Step-by-step guide to designing a business, school, or organization letterhead online with 8 editable templates, custom logos, brand colors, and PDF or PNG export.",
    primaryKeyword: "how to create company letterhead online",
    category: "Document Processing",
    readTime: "4 min read",
    publishedAt: "2026-12-27",
    updatedAt: "2026-12-27",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Design professional business, shop, school, and organization letterheads across A4, US Letter, A5, or custom sizes with real-time Organization Details sync and logo uploads.",
    introduction:
      "Official correspondence for businesses, clinics, schools, and NGOs looks far more credible on a clean, consistent letterhead. Instead of wrestling with word-processor margins, you can pick an editable template, enter your organization details once, upload your logo, and export a full-page PDF or 300 DPI PNG directly in your browser.",
    keySpecs: [
      { label: "Paper Sizes", value: "ISO A4 (210 × 297 mm), US Letter, ISO A5, 8×10 in, Custom" },
      { label: "Orientations", value: "Portrait & Landscape" },
      { label: "Logo Formats", value: "PNG, JPG, WebP, SVG" },
      { label: "Export Options", value: "Full-page PDF, 72/150/300/600 DPI PNG & JPEG, Direct Print" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Open Letterhead Maker & Pick a Template",
        description:
          "Launch the Free Letterhead Maker and choose from 8 templates (Corporate Blue, Emerald Wave, Royal Navy & Gold, Minimal Professional, Crimson Executive, Academic Classic, Modern Geometric, Green Institutional) or start from a blank canvas.",
      },
      {
        stepNumber: 2,
        title: "Select Paper Size & Orientation",
        description:
          "Keep ISO A4 Portrait or switch to US Letter, A5, Executive 8×10 in, Landscape, or custom millimeter dimensions.",
      },
      {
        stepNumber: 3,
        title: "Fill Organization Details & Upload Logo",
        description:
          "Enter your organization name, tagline, address, phone, email, website, reference/date labels, and GSTIN/registration number, then upload your logo.",
        tip: "Use a transparent PNG or crisp SVG logo for the cleanest header integration.",
      },
      {
        stepNumber: 4,
        title: "Customize Brand Colors & Export PDF or PNG",
        description:
          "Adjust primary and secondary brand colors, optionally fine-tune layers in Advanced Design, and download your full-page PDF or 300 DPI PNG.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Using a low-resolution screenshot as a company logo",
        fix: "Upload a high-resolution PNG or vector SVG so the logo stays sharp in 300 DPI prints and PDFs.",
      },
      {
        mistake: "Choosing US Letter when your office printer uses A4 paper",
        fix: "Match the paper size selector (ISO A4, US Letter, or A5) to the physical sheets loaded in your printer tray.",
      },
      {
        mistake: "Placing body contact details too close to the outer page edge",
        fix: "Keep header and footer text within the safe margin guides so desktop inkjet and laser printers do not clip lines.",
      },
    ],
    faqs: [
      {
        question: "Are my uploaded logos and organization details sent to a server?",
        answer:
          "No. All logo uploads, canvas edits, and PDF/PNG exports run locally in your browser memory.",
      },
      {
        question: "Can I download my letterhead in formats other than A4?",
        answer:
          "Yes. In addition to ISO A4, you can choose US Letter, ISO A5, Executive 8×10 in, Landscape orientation, or custom millimeter sizes.",
      },
      {
        question: "Can I edit the template colors and fonts after filling Organization Details?",
        answer:
          "Yes. You can adjust primary and secondary brand colors in the Organization Details panel or switch to Advanced Design for full layer and font control.",
      },
    ],
    relatedTool: {
      id: "letterhead-maker",
      name: "Free Letterhead Maker",
      route: "/tools/letterhead-maker",
      description: "Create customizable business and school letterheads with PDF and PNG download.",
      badge: "PDF & PNG",
    },
    relatedGuides: [
      "design-school-college-project-front-page",
      "create-ats-friendly-resume",
    ],
  },
  {
    slug: "design-school-college-project-front-page",
    title: "How to Design a School or College Project Cover Page (A4)",
    seoTitle: "How to Design a School & College Project Cover Page (A4 PDF) | Print Ready Designs",
    metaDescription:
      "Create A4 school project front pages, college assignment covers, and practical file title sheets in 15 languages with Quick Edit, borders, logos, and PDF download.",
    primaryKeyword: "how to design school project cover page",
    category: "Education Tools",
    readTime: "4 min read",
    publishedAt: "2026-12-27",
    updatedAt: "2026-12-27",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Build clean A4 project front pages and practical file covers with 16 templates, 15-language typing, Quick Edit form sync, Ink Saver Mode, and 1:1 A4 PDF export.",
    introduction:
      "Whether you are submitting a school science project, a college practical file, or a university assignment, a neat A4 front page sets the tone for your report. With Quick Edit and 16 ready-made templates, you can format your institution header, topic, and student details in minutes without losing text when switching styles.",
    keySpecs: [
      { label: "Standard Size", value: "ISO A4 Portrait (210 × 297 mm) with safe binding margins" },
      { label: "Templates", value: "16 editable A4 templates across school & college themes" },
      { label: "Languages", value: "15 languages with offline phonetic typing" },
      { label: "Print Modes", value: "Full-color or Ink Saver Mode + 1:1 A4 PDF" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Choose a Project Cover Template",
        description:
          "Open Project Cover Maker and pick one of 16 A4 templates suited for school, science, mathematics, geography, computer science, or formal university submissions.",
      },
      {
        stepNumber: 2,
        title: "Fill Quick Edit Details",
        description:
          "Enter your school or college name, academic session, subject, project topic, student name, class, roll number, and teacher submission details.",
      },
      {
        stepNumber: 3,
        title: "Add Logo, Photo & Language Styling",
        description:
          "Upload your school emblem or student photo into the placeholders, switch among 15 supported languages if needed, or customize curved headings and borders in Advanced Design.",
      },
      {
        stepNumber: 4,
        title: "Export 1:1 A4 PDF or PNG",
        description:
          "Optionally toggle Ink Saver Mode for black-and-white printing, then download an exact 210 × 297 mm A4 PDF or high-resolution PNG.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Printing with Shrink-to-Fit enabled",
        fix: "Select Actual Size / 100% Scale when printing the A4 PDF so binding margins remain accurate.",
      },
      {
        mistake: "Printing heavy dark backgrounds on black-and-white printers",
        fix: "Toggle Ink Saver Mode before exporting if you plan to print on a monochrome or economy inkjet printer.",
      },
      {
        mistake: "Ignoring the left-side binding margin for spiral or stick files",
        fix: "Keep decorative borders and text inside the template's calibrated safe area so hole-punching or binding does not cover your title.",
      },
    ],
    faqs: [
      {
        question: "Will switching templates erase my student details?",
        answer:
          "No. Quick Edit preserves your institution, subject, topic, student details, and uploaded images when switching templates.",
      },
      {
        question: "Can I create project covers in Bengali, Hindi, or other Indian languages?",
        answer:
          "Yes. Both Design Language and Typing Language support 15 languages with offline phonetic typing.",
      },
      {
        question: "What paper size do Project Cover Maker exports use?",
        answer:
          "All 16 project cover templates are calibrated to standard ISO A4 portrait dimensions (210 × 297 mm) with 1:1 PDF scaling.",
      },
    ],
    relatedTool: {
      id: "project-cover-maker",
      name: "Free School & College Project Cover Maker",
      route: "/tools/project-cover-maker",
      description: "Design A4 school and college project covers in 15 languages with PDF/PNG export.",
      badge: "A4 Print Ready",
    },
    relatedGuides: [
      "how-to-make-question-paper-online-free",
      "create-company-school-letterhead-online",
    ],
  },
  {
    slug: "create-print-family-tree-chart-online",
    title: "How to Create and Print a Multi-Generation Family Tree (Vanshavali)",
    seoTitle: "How to Create and Print a Family Tree Chart Online | Print Ready Designs",
    metaDescription:
      "Step-by-step guide to creating multi-generation family genealogy charts (Vanshavali) with Smart Auto layouts, manual box editing, Bengali/Hindi typing, and PDF export.",
    primaryKeyword: "how to create and print a family tree chart",
    category: "Document Processing",
    readTime: "5 min read",
    publishedAt: "2026-12-27",
    updatedAt: "2026-12-27",
    author: "Print Ready Designs Editorial Team",
    summary:
      "Build clear, multi-generation family genealogy charts (Vanshavali / বংশলতিকা / वंशावली) with Smart Auto landscape layout, Bengali/Hindi phonetic typing, and A4/A3 PDF export.",
    introduction:
      "Preparing a multi-generation family genealogy chart for family records or administrative documentation can quickly become messy in manual drawing apps. Using a structured family tree workspace with Smart Auto branch arrangement lets you focus on accurate names and relationships while keeping connectors clean and printable.",
    keySpecs: [
      { label: "Paper Sizes", value: "A4, A3, Legal, Custom (Portrait & Landscape)" },
      { label: "Layout Engine", value: "Smart Auto branch folding + manual drag/resize" },
      { label: "Languages", value: "English, Bengali, Hindi UI + Unicode phonetic typing" },
      { label: "Backups & Exports", value: "PDF, 150/300/600 DPI PNG/ZIP, .project.json" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Add the Starting Ancestor",
        description:
          "Open Free Family Tree Maker, optionally estimate family size in Plan Your Family Tree, and enter the starting ancestor's name and optional dates or remarks.",
      },
      {
        stepNumber: 2,
        title: "Add Relatives Sequentially",
        description:
          "Use the Add Relative window to add parents, spouses, sons, daughters, and siblings while watching the live tree update.",
      },
      {
        stepNumber: 3,
        title: "Adjust Paper, Template & Language",
        description:
          "Let Smart Auto select Landscape for 10+ planned members or choose A4/A3 paper, formal monochrome templates, address blocks, and English, Bengali, or Hindi labels.",
      },
      {
        stepNumber: 4,
        title: "Export Printable PDF or Save Project Backup",
        description:
          "Download a single-page or multipage PDF or high-DPI PNG, and save a .project.json backup if you plan to edit the tree later.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Squeezing 20+ members onto Portrait A4",
        fix: "Use Landscape orientation or A3 paper size (or multipage pagination) so member boxes remain readable when printed.",
      },
      {
        mistake: "Forgetting to save an editable project backup before closing the tab",
        fix: "Click Save Project to download a .project.json file if you expect to add relatives or update dates later.",
      },
      {
        mistake: "Using a genealogy chart as a substitute for a government-issued certificate",
        fix: "Use the chart strictly for personal records or user-prepared supporting documentation alongside official applications.",
      },
    ],
    faqs: [
      {
        question: "Does this tool issue an official legal heir certificate?",
        answer:
          "No. It creates user-prepared family genealogy charts for personal or supporting documentation only and does not determine legal heirs or issue government-certified documents.",
      },
      {
        question: "Can I create a family tree in Bengali or Hindi?",
        answer:
          "Yes. Full localized labels are available for English, Bengali, and Hindi, with built-in phonetic typing for names and notes.",
      },
      {
        question: "Is my family tree data uploaded or stored on a server?",
        answer:
          "No. All genealogy members, relationships, and PDF/PNG exports run strictly in browser memory with zero server uploads.",
      },
    ],
    relatedTool: {
      id: "family-tree-maker",
      name: "Free Family Tree Maker",
      route: "/family-tree-maker",
      description: "Create printable multi-generation family genealogy charts locally in your browser.",
      badge: "Free",
    },
    relatedGuides: [
      "crop-aadhaar-card-pvc-printing",
      "create-company-school-letterhead-online",
    ],
  },
];

/**
 * Retrieve a guide by its unique URL slug.
 */
export function getGuideBySlug(slug: string): GuideItem | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

/**
 * Retrieve all guides belonging to a specific category.
 */
export function getGuidesByCategory(category: GuideItem["category"]): GuideItem[] {
  return GUIDES.filter((g) => g.category === category);
}

/**
 * Retrieve all unique guide categories.
 */
export function getAllGuideCategories(): GuideItem["category"][] {
  const categories = new Set(GUIDES.map((g) => g.category));
  return Array.from(categories);
}
