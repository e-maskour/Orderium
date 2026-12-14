/**
 * A4 consolidated orders recap ("merge").
 *
 * Body only — the page header and footer come from the shared
 * renderHeaderTemplate / renderFooterTemplate used by every other document,
 * so branding stays identical. Styles are declared here rather than reusing
 * getDocumentStyles() because those are tuned for the A5 single-document
 * layout; the tokens and font stack are kept in sync on purpose.
 */

import {
  formatAmount,
  formatQuantity,
} from '../../../common/utils/french-format';
import { PRINT_FONT_FAMILY, PRINT_FONTS_LINK } from './order-print.shared';

export interface OrdersMergeItem {
  productId?: number | null;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface OrdersMergeOrder {
  id: number;
  orderNumber: string;
  partnerName: string;
  total: number;
  items: OrdersMergeItem[];
}

export interface OrdersMergeConsolidatedLine {
  productId: number | null;
  description: string;
  quantity: number;
  orderCount: number;
}

/** Which of the two modal tabs is being printed. */
export type OrdersMergeView = 'consolidated' | 'detailed';

export interface OrdersMergeTemplateData {
  orders: OrdersMergeOrder[];
  consolidated?: OrdersMergeConsolidatedLine[];
  orderCount: number;
  grandTotal: number;
  totalQuantity: number;
  lang?: 'fr' | 'ar';
  view?: OrdersMergeView;
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(value: number): string {
  return formatAmount(value);
}

function qty(value: number): string {
  return formatQuantity(value);
}

export function renderOrdersMergeTemplate(
  data: OrdersMergeTemplateData,
): string {
  const isRTL = data.lang === 'ar';

  const L = isRTL
    ? {
        client: 'العميل',
        total: 'المجموع',
        designation: 'التسمية',
        qty: 'الكمية',
        unitPrice: 'سعر الوحدة',
        lineTotal: 'المجموع',
        noItems: 'لا توجد عناصر',
        summary: 'ملخص',
        orderCount: 'عدد الطلبات',
        totalQuantity: 'إجمالي الكمية',
        grandTotal: 'المجموع الإجمالي',
        pickingTitle: 'المنتجات المطلوب تجميعها',
        totalQty: 'الكمية الإجمالية',
        ordersColumn: 'الطلبات',
      }
    : {
        client: 'Client',
        total: 'Total',
        designation: 'Désignation',
        qty: 'Qté',
        unitPrice: 'P.U.',
        lineTotal: 'Total',
        noItems: 'Aucun article',
        summary: 'Récapitulatif',
        orderCount: 'Nombre de commandes',
        totalQuantity: 'Quantité totale',
        grandTotal: 'Total général',
        pickingTitle: 'Articles à collecter',
        totalQty: 'Qté totale',
        ordersColumn: 'Commandes',
      };

  const view: OrdersMergeView = data.view ?? 'detailed';

  const consolidatedHtml = (() => {
    const lines = data.consolidated ?? [];
    const rowsHtml = lines.length
      ? lines
          .map(
            (line, index) => `
            <tr>
              <td class="col-idx">${index + 1}</td>
              <td class="col-desc bidi">${esc(line.description)}</td>
              <td class="col-num col-total">${qty(line.quantity)}</td>
              <td class="col-num">${line.orderCount}</td>
              <td class="col-check"><span class="check-box"></span></td>
            </tr>`,
          )
          .join('')
      : `<tr><td class="col-empty" colspan="5">${L.noItems}</td></tr>`;

    return `
      <section class="order-block">
        <div class="order-head">
          <div class="order-number">${L.pickingTitle}</div>
        </div>
        <table class="items-table">
          <thead>
            <tr>
              <th class="col-idx">#</th>
              <th class="col-desc">${L.designation}</th>
              <th class="col-num">${L.totalQty}</th>
              <th class="col-num">${L.ordersColumn}</th>
              <th class="col-check">✓</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </section>`;
  })();

  const ordersHtml = data.orders
    .map((order) => {
      const rowsHtml = order.items.length
        ? order.items
            .map(
              (item, index) => `
              <tr>
                <td class="col-idx">${index + 1}</td>
                <td class="col-desc bidi">${esc(item.description)}</td>
                <td class="col-num">${qty(item.quantity)}</td>
                <td class="col-num">${money(item.unitPrice)}</td>
                <td class="col-num col-total">${money(item.total)}</td>
              </tr>`,
            )
            .join('')
        : `<tr><td class="col-empty" colspan="5">${L.noItems}</td></tr>`;

      return `
        <section class="order-block">
          <div class="order-head">
            <div class="order-number">${esc(order.orderNumber)}</div>
            <div class="order-partner bidi">
              <span class="order-partner-label">${L.client}:</span>
              ${esc(order.partnerName)}
            </div>
            <div class="order-total">
              <span class="order-total-label">${L.total}</span>
              <span class="order-total-value">${money(order.total)}</span>
            </div>
          </div>
          <table class="items-table">
            <thead>
              <tr>
                <th class="col-idx">#</th>
                <th class="col-desc">${L.designation}</th>
                <th class="col-num">${L.qty}</th>
                <th class="col-num">${L.unitPrice}</th>
                <th class="col-num">${L.lineTotal}</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </section>`;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html lang="${isRTL ? 'ar' : 'fr'}" dir="${isRTL ? 'rtl' : 'ltr'}">
      <head>
        <meta charset="UTF-8" />
        ${PRINT_FONTS_LINK}
        <style>
          /* Print-first: black ink, >= 10pt text, a full grid on every
             table so each row stays readable on paper and photocopies. */
          :root {
            --ink: #000000;
            --ink-soft: #222222;
            --accent: #14264F;
            --grid: #555555;
            --head-bg: #14264F;
            --row-alt: #F2F2F2;
            --band-bg: #E9EDF5;
          }

          * { box-sizing: border-box; margin: 0; padding: 0; }

          body {
            font-family: ${PRINT_FONT_FAMILY};
            background: #FFFFFF;
            width: 100%;
            font-size: 11pt;
            color: var(--ink);
            line-height: 1.35;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .bidi { unicode-bidi: plaintext; text-align: start; }

          /* ── One block per order ─────────────────────────────────── */
          .order-block { margin-bottom: 6mm; }

          .order-head {
            display: flex;
            align-items: baseline;
            gap: 4mm;
            padding: 2.2mm 3mm;
            background: var(--band-bg);
            border: 1pt solid var(--grid);
            border-${isRTL ? 'right' : 'left'}: 4pt solid var(--accent);
            border-bottom: none;
            break-after: avoid;
            page-break-after: avoid;
          }

          .order-number {
            font-weight: 700;
            font-size: 13pt;
            color: var(--accent);
            white-space: nowrap;
          }

          .order-partner {
            flex: 1;
            font-size: 11.5pt;
            font-weight: 700;
            color: var(--ink);
            overflow-wrap: anywhere;
          }

          .order-partner-label,
          .order-total-label {
            color: var(--ink-soft);
            font-size: 9pt;
            font-weight: 400;
            text-transform: uppercase;
          }

          .order-total {
            white-space: nowrap;
            text-align: ${isRTL ? 'left' : 'right'};
          }

          .order-total-label { margin-${isRTL ? 'left' : 'right'}: 1.5mm; }

          .order-total-value {
            font-weight: 700;
            font-size: 13pt;
            color: var(--ink);
          }

          /* ── Item table: full grid, header repeated on every page ── */
          .items-table {
            width: 100%;
            border-collapse: collapse;
            border: 1pt solid var(--grid);
          }

          .items-table thead { display: table-header-group; }

          .items-table thead th {
            background: var(--head-bg);
            color: #FFFFFF;
            font-size: 10pt;
            font-weight: 700;
            text-transform: uppercase;
            padding: 2mm 2.5mm;
            border: 1pt solid var(--grid);
            text-align: ${isRTL ? 'right' : 'left'};
          }

          .items-table tbody tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .items-table tbody tr:nth-child(even) td { background: var(--row-alt); }

          .items-table tbody td {
            padding: 2mm 2.5mm;
            border: 0.75pt solid var(--grid);
            vertical-align: middle;
            font-size: 11pt;
          }

          .col-idx {
            width: 10mm;
            font-weight: 700;
            text-align: center !important;
          }

          .col-desc {
            font-weight: 700;
            font-size: 11.5pt !important;
            overflow-wrap: anywhere;
          }

          .col-num {
            width: 26mm;
            text-align: ${isRTL ? 'left' : 'right'} !important;
            white-space: nowrap;
            font-variant-numeric: tabular-nums;
          }

          .col-total { font-weight: 700; font-size: 12.5pt !important; }

          /* Empty box the picker ticks once the line is collected. */
          .col-check { width: 12mm; text-align: center !important; }
          .check-box {
            display: inline-block;
            width: 5mm;
            height: 5mm;
            border: 1.2pt solid var(--ink);
            border-radius: 1pt;
            vertical-align: middle;
          }

          .col-empty {
            text-align: center !important;
            color: var(--ink-soft);
            font-style: italic;
            padding: 3mm;
          }

          /* ── Grand summary ───────────────────────────────────────── */
          .summary {
            margin-top: 5mm;
            margin-${isRTL ? 'right' : 'left'}: auto;
            width: 60%;
            border: 1pt solid var(--grid);
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .summary-title {
            background: var(--head-bg);
            color: #FFFFFF;
            font-size: 10pt;
            font-weight: 700;
            text-transform: uppercase;
            padding: 1.8mm 3mm;
          }

          .summary-row {
            display: flex;
            justify-content: space-between;
            padding: 1.8mm 3mm;
            font-size: 11pt;
            border-top: 0.75pt solid var(--grid);
          }

          .summary-row span:last-child {
            font-weight: 700;
            font-variant-numeric: tabular-nums;
          }

          .summary-row.grand {
            background: var(--band-bg);
            font-size: 13pt;
            font-weight: 700;
          }
        </style>
      </head>
      <body>
        ${view === 'consolidated' ? consolidatedHtml : ordersHtml}
        <div class="summary">
          <div class="summary-title">${L.summary}</div>
          <div class="summary-row">
            <span>${L.orderCount}</span><span>${data.orderCount}</span>
          </div>
          <div class="summary-row">
            <span>${L.totalQuantity}</span><span>${qty(data.totalQuantity)}</span>
          </div>
          <div class="summary-row grand">
            <span>${L.grandTotal}</span><span>${money(data.grandTotal)}</span>
          </div>
        </div>
      </body>
    </html>`;
}
