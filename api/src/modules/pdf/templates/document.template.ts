import { PRINT_FONT_FAMILY } from './order-print.shared';

interface HeaderTemplateData {
  companyName: string;
  companyLines: string[];
  /** Inline `data:` URI — header templates can't fetch remote resources. */
  logoSrc?: string;
  documentLabel: string;
  documentNumber: string;
  date: string;
  dueDate?: string;
  expirationDate?: string;
  /** Overrides the "N°" label (e.g. "Commandes" when the value is a count). */
  numberLabel?: string;
  lang?: 'fr' | 'ar';
}

interface FooterTemplateData {
  footerLines: string[];
  hideVAT?: boolean;
  lang?: 'fr' | 'ar';
}

/* ═══════════════════════════════════════════════════════════════
   A5 HEADER — Playwright displayHeaderFooter template
   ═══════════════════════════════════════════════════════════════ */
export function renderHeaderTemplate(data: HeaderTemplateData): string {
  const isRTL = data.lang === 'ar';
  const L = {
    num: data.numberLabel ?? (isRTL ? 'رقم' : 'N°'),
    date: isRTL ? 'التاريخ' : 'Date',
    dueDate: isRTL ? 'الاستحقاق' : 'Échéance',
    validUntil: isRTL ? 'صالح حتى' : "Valide jusqu'au",
  };
  // Only inline images are usable here; anything else would make Chromium
  // try (and fail) to fetch it while printing the header.
  const logoHtml =
    data.logoSrc && data.logoSrc.startsWith('data:image/')
      ? `<img class="hdr-logo" src="${data.logoSrc.replace(/"/g, '&quot;')}" alt="">`
      : '';
  return `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: 100%; height: 100%; margin: 0; padding: 0;
        font-family: ${PRINT_FONT_FAMILY};
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .hdr-wrap {
        width: 100%;
        padding: 3mm 8mm 1mm 8mm;
        font-size: 9pt;
        color: #000000;
      }
      .hdr-inner {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding-bottom: 2mm;
        border-bottom: 2pt solid #14264F;
      }
      /* Company side */
      .hdr-brand { display: flex; align-items: flex-start; gap: 2.5mm; max-width: 62%; }
      .hdr-logo {
        flex: none;
        max-width: 26mm;
        max-height: 16mm;
        object-fit: contain;
      }
      .hdr-company { min-width: 0; }
      .hdr-company-name {
        font-size: 15pt;
        font-weight: 700;
        color: #14264F;
        unicode-bidi: plaintext;
        text-align: start;
        line-height: 1.15;
      }
      .hdr-company-lines {
        margin-top: 0.8mm;
        font-size: 8.5pt;
        line-height: 1.35;
        color: #222222;
        unicode-bidi: plaintext;
        text-align: start;
      }
      /* Document side */
      .hdr-doc { text-align: right; }
      .hdr-doc-label {
        font-size: 15pt;
        font-weight: 700;
        color: #14264F;
        letter-spacing: ${isRTL ? '0pt' : '0.4pt'};
        text-transform: ${isRTL ? 'none' : 'uppercase'};
        line-height: 1.15;
      }
      .hdr-doc-meta {
        margin-top: 1mm;
        font-size: 9.5pt;
        color: #000000;
        line-height: 1.45;
        direction: ${isRTL ? 'rtl' : 'ltr'};
        text-align: ${isRTL ? 'right' : 'right'};
      }
      .hdr-doc-meta .meta-label {
        color: #333333;
        font-size: 8pt;
        text-transform: uppercase;
      }
      .hdr-doc-meta .meta-value {
        font-weight: 700;
        font-size: 10.5pt;
        color: #000000;
      }
    </style>
    <div class="hdr-wrap" dir="ltr">
      <div class="hdr-inner">
        <div class="hdr-brand">
          ${logoHtml}
          <div class="hdr-company">
            <div class="hdr-company-name" dir="auto">${data.companyName}</div>
            <div class="hdr-company-lines">
              ${data.companyLines.map((line) => `<div dir="auto">${line}</div>`).join('')}
            </div>
          </div>
        </div>
        <div class="hdr-doc">
          <div class="hdr-doc-label">${data.documentLabel}</div>
          <div class="hdr-doc-meta">
            <div><span class="meta-label">${L.num}</span> <span class="meta-value">${data.documentNumber}</span></div>
            <div><span class="meta-label">${L.date}</span> <span class="meta-value">${data.date}</span></div>
            ${data.dueDate ? `<div><span class="meta-label">${L.dueDate}</span> <span class="meta-value">${data.dueDate}</span></div>` : ''}
            ${data.expirationDate ? `<div><span class="meta-label">${L.validUntil}</span> <span class="meta-value">${data.expirationDate}</span></div>` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ═══════════════════════════════════════════════════════════════
   A5 FOOTER — Playwright displayHeaderFooter template
   ═══════════════════════════════════════════════════════════════ */
export function renderFooterTemplate(data: FooterTemplateData): string {
  const isRTL = data.lang === 'ar';
  const thanks = isRTL ? 'شكراً لثقتكم!' : 'Merci pour votre confiance !';
  const pageLbl = isRTL ? 'صفحة' : 'Page';
  return `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: 100%; height: 100%; margin: 0; padding: 0;
        font-family: ${PRINT_FONT_FAMILY};
      }
      .ftr-wrap {
        width: 100%;
        padding: 0 8mm 1mm 8mm;
        font-size: 8.5pt;
        color: #222222;
      }
      .ftr-inner {
        border-top: 1pt solid #555555;
        padding-top: 1.5mm;
      }
      .ftr-legal {
        font-weight: 700;
        color: #222222;
        font-size: 8pt;
      }
      .ftr-bottom {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 1mm;
      }
      .ftr-thanks {
        font-style: italic;
        color: #222222;
      }
      .ftr-page {
        font-weight: 700;
        font-size: 9.5pt;
        color: #000000;
      }
    </style>
    <div class="ftr-wrap" dir="${isRTL ? 'rtl' : 'ltr'}">
      <div class="ftr-inner">
        ${!data.hideVAT ? data.footerLines.map((line) => `<div class="ftr-legal">${line}</div>`).join('') : ''}
        <div class="ftr-bottom">
          <div class="ftr-thanks">${thanks}</div>
          <div class="ftr-page">${pageLbl} <span class="pageNumber"></span> / <span class="totalPages"></span></div>
        </div>
      </div>
    </div>
  `;
}
