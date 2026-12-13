# Question Paper Maker — Architecture & Data Flow

## 1. Core Privacy & Ephemeral Memory Principles

- **100% Client-Side Processing**: Zero backend API routes, server actions, databases, or external AI APIs.
- **Zero Persistent Storage**: Examination content is never written to `localStorage`, `sessionStorage`, `IndexedDB`, or service worker caches.
- **Ephemeral Asset Lifecycle**: Images/logos are stored as session-only `Blob` / `ObjectURL` references managed in browser RAM and released via `src/lib/utils/memory.ts` (`revokeObjectUrlSafely`). History snapshots store only lightweight `assetId` strings.

## 2. Intended Shared Rendering Pipeline (Future Phases)

All output formats must consume a single authoritative layout representation so live preview and exported documents never diverge:

```text
Question Paper Document State
            ↓
Marks and Validation Engine
            ↓
Typography and Text Shaping
            ↓
Shared Layout and Pagination Engine
            ↓
Unified Page Representation
            ↓
Live Preview / PDF / PNG / JPG / Print
```

### Technical Integration Notes for Later Phases

1. **Physical Units**: Page geometry uses millimeters (`mm`) and PostScript points (`pt`) via `mmToPoints`, `pointsToMm`, and `mmToPixels` from `@/constants/design-dimensions`.
2. **Multilingual Script Shaping & PDF Embedding**:
   - `pdf-lib`'s built-in `StandardFonts` only support WinAnsi/Latin characters.
   - Bengali, Hindi, Assamese, Odia, Urdu (RTL), and other Indic scripts will require embedding Unicode/Noto fonts (or `@pdf-lib/fontkit` + HarfBuzz/Canvas-assisted text shaping) during the Typography & Rendering phases.
   - `LANGUAGE_REGISTRY` records `fontConfig.integrationNote`, `direction`, and `numberingSystem` for each language.
3. **Phonetic Transliteration & Voice Typing**:
   - All unimplemented transliteration and Web Speech API capabilities are explicitly marked `"planned"` (or `"unavailable"`) in `LANGUAGE_REGISTRY`.
   - `interfaceLanguage`, `paperLanguage`, and `typingLanguage` are strictly decoupled; switching any language setting never auto-translates or overwrites authored question content.
4. **Versioned Project & Question Bank Files**:
   - `.qpaper` (`QPAPER_FORMAT_ID`, schema v1) and `.qbank` (`QBANK_FORMAT_ID`, schema v1) support JSON for text-only papers and ZIP packaging (via `src/lib/utils/zip.ts`) for image-heavy projects.
   - Imported payloads are validated structurally as untrusted data before entering state.
