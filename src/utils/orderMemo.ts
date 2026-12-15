import { Order, ShopSettings } from '../types';
import { drawCode128OnCanvas } from './barcode';
import { formatDateTimeBn, formatTaka, getOrderStatusLabel, getPaymentMethodLabel } from './format';

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = (text || '').split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * Renders a crisp, print-grade Bangladeshi Order Memo / Cash Receipt with
 * Shop Logo, Auto Code-128 Barcode, Itemized Table, and Totals onto an HTML5 Canvas.
 */
export async function renderOrderMemoCanvas(
  order: Order,
  settings: ShopSettings
): Promise<HTMLCanvasElement> {
  const W = 1080;
  const pad = 64;
  const contentW = W - pad * 2;
  const rowHeight = 56;
  const itemsHeight = Math.max(1, order.items.length) * rowHeight + 58;
  const extraAddrHeight = order.shippingAddress ? 40 : 0;
  const extraNoteHeight = order.note ? 44 : 0;
  const H = 680 + itemsHeight + extraAddrHeight + extraNoteHeight;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // White paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Subtle outer invoice border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Top accent strip
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(24, 24, W - 48, 12);

  let y = 84;

  // Left: Shop Logo / Name + Contact
  const logoImg = settings.logoUrl ? await loadImageSafe(settings.logoUrl) : null;
  if (logoImg) {
    const ratio = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    const drawH = 54;
    const drawW = Math.min(240, Math.round(drawH * ratio));
    ctx.drawImage(logoImg, pad, y - 8, drawW, drawH);
    y += 62;
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 36px "Anek Bangla", "Noto Sans Bengali", sans-serif';
    ctx.fillText(settings.shopName || 'বইঘর ইবুক', pad, y + 26);
    y += 46;
  }

  ctx.fillStyle = '#475569';
  ctx.font = '400 18px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  if (settings.address) {
    ctx.fillText(settings.address.slice(0, 65), pad, y + 8);
    y += 26;
  }
  const contactLine = [settings.supportPhone, settings.supportEmail].filter(Boolean).join('  |  ');
  if (contactLine) {
    ctx.fillText(contactLine, pad, y + 8);
  }

  // Right: Cash Memo title + Auto Barcode
  const barcodeW = 310;
  const barcodeH = 66;
  const barcodeX = W - pad - barcodeW;
  const barcodeY = 76;

  ctx.fillStyle = '#0284C7';
  ctx.font = '700 22px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('অর্ডার মেমো / ক্যাশ রিসিট', W - pad, 64);

  drawCode128OnCanvas(ctx, order.orderNumber, barcodeX, barcodeY, barcodeW, barcodeH);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(order.orderNumber, barcodeX + barcodeW / 2, barcodeY + barcodeH + 22);
  ctx.textAlign = 'left';

  // Divider
  y = Math.max(y + 38, barcodeY + barcodeH + 46);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();

  y += 32;

  // Customer & Order Meta Grid (2 columns)
  const colMid = pad + contentW * 0.54;
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('গ্রাহকের তথ্য', pad, y);
  ctx.fillText('অর্ডার ও পেমেন্ট তথ্য', colMid, y);

  y += 28;
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 21px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText(order.customerName || 'গ্রাহক', pad, y);

  ctx.font = '600 18px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText(`তারিখ: ${formatDateTimeBn(order.createdAt)}`, colMid, y);

  y += 28;
  ctx.fillStyle = '#334155';
  ctx.font = '400 18px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    `মোবাইল: ${order.customerPhone ? order.customerPhone : 'দেওয়া হয়নি'}`,
    pad,
    y
  );
  ctx.fillText(
    `পেমেন্ট: ${getPaymentMethodLabel(order.paymentMethod)}${
      order.senderNumber && order.senderNumber !== 'N/A' ? ` (${order.senderNumber})` : ''
    }`,
    colMid,
    y
  );

  y += 28;
  ctx.fillText(`স্ট্যাটাস: ${getOrderStatusLabel(order.status)}`, pad, y);
  ctx.fillText(`TrxID / কোড: ${order.transactionId}`, colMid, y);

  if (order.shippingAddress) {
    y += 28;
    const addrLines = wrapText(ctx, `ঠিকানা: ${order.shippingAddress}`, contentW);
    ctx.fillText(addrLines[0], pad, y);
  }

  y += 34;

  // Table Header
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(pad, y, contentW, 46);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 17px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('#', pad + 18, y + 30);
  ctx.fillText('পণ্য / ইবুকের বিবরণ', pad + 62, y + 30);
  ctx.textAlign = 'right';
  ctx.fillText('মূল্য', W - pad - 20, y + 30);
  ctx.textAlign = 'left';

  y += 46;

  // Table Rows
  order.items.forEach((item, idx) => {
    if (idx % 2 === 1) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(pad, y, contentW, rowHeight);
    }
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, y + rowHeight);
    ctx.lineTo(W - pad, y + rowHeight);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText(String(idx + 1).padStart(2, '0'), pad + 16, y + 34);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 18px "Anek Bangla", "Noto Sans Bengali", sans-serif';
    const titleShort = item.title.length > 52 ? `${item.title.slice(0, 50)}…` : item.title;
    ctx.fillText(titleShort, pad + 62, y + 25);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 14px "Anek Bangla", "Noto Sans Bengali", sans-serif';
    ctx.fillText(item.author || '', pad + 62, y + 45);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 18px "Anek Bangla", "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(item.price === 0 ? 'ফ্রি' : formatTaka(item.price), W - pad - 20, y + 34);
    ctx.textAlign = 'left';

    y += rowHeight;
  });

  // Totals Box
  y += 24;
  const totalsX = W - pad - 340;

  ctx.fillStyle = '#475569';
  ctx.font = '500 18px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('সাবটোটাল', totalsX, y);
  ctx.textAlign = 'right';
  ctx.fillText(formatTaka(order.subtotal), W - pad - 16, y);
  ctx.textAlign = 'left';

  if (order.deliveryCharge && order.deliveryCharge > 0) {
    y += 30;
    ctx.fillStyle = '#475569';
    ctx.fillText('ডেলিভারি চার্জ', totalsX, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatTaka(order.deliveryCharge), W - pad - 16, y);
    ctx.textAlign = 'left';
  }

  if (order.discount > 0) {
    y += 30;
    ctx.fillStyle = '#059669';
    ctx.fillText(`কুপন ছাড় (${order.couponCode || 'ডিসকাউন্ট'})`, totalsX, y);
    ctx.textAlign = 'right';
    ctx.fillText(`-${formatTaka(order.discount)}`, W - pad - 16, y);
    ctx.textAlign = 'left';
  }

  y += 18;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(totalsX - 16, y, 356, 52);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('সর্বমোট বিল', totalsX, y + 34);
  ctx.textAlign = 'right';
  ctx.fillText(
    order.totalAmount === 0 ? 'ফ্রি' : formatTaka(order.totalAmount),
    W - pad - 16,
    y + 34
  );
  ctx.textAlign = 'left';

  if (order.note) {
    y += 80;
    ctx.fillStyle = '#334155';
    ctx.font = '500 16px "Anek Bangla", "Noto Sans Bengali", sans-serif';
    ctx.fillText(`অর্ডার নোট: ${order.note.slice(0, 95)}`, pad, y);
  }

  // Footer
  const footerY = H - 56;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 26);
  ctx.lineTo(W - pad, footerY - 26);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '400 15px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    `ধন্যবাদ! ${settings.shopName} থেকে কেনাকাটার জন্য কৃতজ্ঞতা। বারকোড নম্বর দিয়ে যেকোনো সময় অর্ডার ট্র্যাক করুন।`,
    pad,
    footerY
  );

  return canvas;
}

export async function downloadOrderMemoJpeg(
  order: Order,
  settings: ShopSettings
): Promise<void> {
  const canvas = await renderOrderMemoCanvas(order, settings);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `memo-${order.orderNumber}.jpg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates a genuine single-page PDF file embedding the crisp rendered JPEG invoice,
 * guaranteeing 100% accurate Bengali Unicode conjuncts and scannable Code-128 barcode
 * across desktop & mobile PDF viewers with zero font-encoding breakage.
 */
function buildSinglePageJpegPdf(jpegBytes: Uint8Array, imgW: number, imgH: number): Blob {
  // Fit cleanly inside A4 portrait (595.28 x 841.89 pt) with 24pt margin
  const pageW = 595.28;
  const pageH = 841.89;
  const margin = 24;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;
  const scale = Math.min(maxW / imgW, maxH / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const drawX = (pageW - drawW) / 2;
  const drawY = pageH - margin - drawH;

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLen = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    byteLen += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLen += b.length;
  };
  const markObj = () => {
    offsets.push(byteLen);
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  markObj();
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  markObj();
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  markObj();
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(
      2
    )}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode JPEG)
  markObj();
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Content stream
  const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX.toFixed(
    2
  )} ${drawY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  markObj();
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  // Cross-reference table
  const xrefPos = byteLen;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`
  );

  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

export async function downloadOrderMemoPdf(
  order: Order,
  settings: ShopSettings
): Promise<void> {
  const canvas = await renderOrderMemoCanvas(order, settings);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = dataUrl.split(',')[1];
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }

  const pdfBlob = buildSinglePageJpegPdf(bytes, canvas.width, canvas.height);
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `memo-${order.orderNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
