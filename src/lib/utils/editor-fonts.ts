const EDITOR_FONTS_LINK_ID = "prd-editor-fonts";
const EDITOR_FONTS_STYLESHEET_URL =
  "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Lato:ital,wght@0,300;0,400;0,700;1,400&family=Merriweather:ital,wght@0,300;0,400;0,700;1,300;1,400&family=Open+Sans:ital,wght@0,300;0,400;0,600;0,700;1,400&family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Roboto:ital,wght@0,300;0,400;0,500;0,700;1,400&display=swap";

/**
 * Loads Google Fonts required by Design Studio and Resume Maker on demand
 * so non-editor routes avoid render-blocking CSS @import overhead.
 */
export function ensureEditorFontsLoaded(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(EDITOR_FONTS_LINK_ID)) return;

  const link = document.createElement("link");
  link.id = EDITOR_FONTS_LINK_ID;
  link.rel = "stylesheet";
  link.href = EDITOR_FONTS_STYLESHEET_URL;
  document.head.appendChild(link);
}
