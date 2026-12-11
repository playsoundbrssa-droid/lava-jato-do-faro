import { BusinessInfo, CustomerRecord, SiteThemeId, WashOrder } from '../types';

export interface ReceiptRenderOptions {
  order: WashOrder;
  business: BusinessInfo;
  logoUrl: string;
  theme: SiteThemeId;
  washStepTitle: string;
  loyaltyGoal: number;
  customer?: CustomerRecord | null;
}

function getPaymentStatusLabel(order: WashOrder): string {
  if (order.paymentStatus === 'paid') return 'PAGO • CONFIRMADO';
  if (order.paymentStatus === 'on_pickup') return 'PAGAR NA RETIRADA';
  return 'AGUARDANDO PAGAMENTO';
}

function formatBrDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

export function normalizeWhatsappDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export function buildReceiptText(options: ReceiptRenderOptions): string {
  const { order, business, washStepTitle, loyaltyGoal, customer } = options;
  const brandName = `${business.nameFirst} ${business.nameHighlight}`.trim();
  const addonsText = order.addons.length > 0 ? order.addons.join(', ') : 'Nenhum';
  const totalWithTip = order.totalPrice + (order.tipAmount ?? 0);

  const lines = [
    `*${brandName.toUpperCase()} — RECIBO DIGITAL*`,
    `----------------------------------------`,
    `*Pedido:* ${order.code}`,
    `*Autenticação:* #${order.code}-AUTH`,
    `*Status no Box:* Etapa ${order.currentStep}/5 (${washStepTitle})`,
    ``,
    `*Cliente:* ${order.customerName}`,
    `*WhatsApp:* ${order.customerPhone}`,
    ...(order.customerCpf ? [`*CPF:* ${order.customerCpf}`] : []),
    `*Veículo:* ${order.category === 'moto' ? 'Moto' : 'Carro'} • ${order.vehicleModel}`,
    `*Placa:* ${order.plate}`,
    ``,
    `*Serviço:* ${order.serviceName}`,
    `*Adicionais:* ${addonsText}`,
    `*Agendamento:* ${formatBrDate(order.date)} às ${order.time}`,
    `*Pagamento:* ${order.paymentMethod} (${getPaymentStatusLabel(order)})`,
    ...(order.tipAmount && order.tipAmount > 0
      ? [`*Gorjeta:* R$ ${order.tipAmount},00`]
      : []),
    `*Valor Total:* R$ ${totalWithTip},00`,
    ...(customer
      ? [
          ``,
          `*Clube VIP:* ${Math.min(loyaltyGoal, customer.loyaltyStamps)}/${loyaltyGoal} lavagens` +
            (customer.freeWashesAvailable > 0
              ? ` (${customer.freeWashesAvailable} lavagem grátis disponível!)`
              : '')
        ]
      : []),
    `----------------------------------------`,
    ...(business.address ? [`Endereço: ${business.address}`] : []),
    ...(business.phoneDisplay ? [`Contato: ${business.phoneDisplay}`] : []),
    ...(business.hours ? [`Horário: ${business.hours}`] : []),
    `Obrigado pela preferência!`
  ];

  return lines.join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
  return currentY;
}

export async function renderReceiptPngBlob(
  options: ReceiptRenderOptions
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const { order, business, logoUrl, theme, washStepTitle, loyaltyGoal, customer } = options;
  const isBlue = theme === 'azul-eletrico';

  const palette = isBlue
    ? {
        bgOuter: '#020408',
        bgCard: '#060B14',
        bgBox: '#0A1324',
        border: '#1E3A8A',
        accent: '#00D4FF',
        primary: '#0066FF',
        highlight: '#00D4FF',
        badgeBg: 'rgba(0, 102, 255, 0.20)',
        badgeBorder: 'rgba(0, 212, 255, 0.55)'
      }
    : {
        bgOuter: '#040203',
        bgCard: '#0D0507',
        bgBox: '#1A080C',
        border: '#7F1D1D',
        accent: '#F87171',
        primary: '#DC2626',
        highlight: '#FCD34D',
        badgeBg: 'rgba(220, 38, 38, 0.22)',
        badgeBorder: 'rgba(248, 113, 113, 0.55)'
      };

  const width = 920;
  const height = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fundo principal
  ctx.fillStyle = palette.bgOuter;
  ctx.fillRect(0, 0, width, height);

  // Brilho radial ambiental igual ao site
  const radial = ctx.createRadialGradient(width / 2, 160, 40, width / 2, 240, 560);
  radial.addColorStop(
    0,
    isBlue ? 'rgba(0, 102, 255, 0.28)' : 'rgba(220, 38, 38, 0.28)'
  );
  radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Cartão do recibo
  const pad = 42;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  drawRoundedRect(ctx, pad, pad, cardW, cardH, 34);
  ctx.fillStyle = palette.bgCard;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Faixa superior brilhante
  const topBarGrad = ctx.createLinearGradient(pad + 60, pad, width - pad - 60, pad);
  topBarGrad.addColorStop(0, palette.primary);
  topBarGrad.addColorStop(0.5, palette.highlight);
  topBarGrad.addColorStop(1, palette.primary);
  ctx.fillStyle = topBarGrad;
  ctx.fillRect(pad + 60, pad, cardW - 120, 4);

  // Logo do Lava Jato
  const logoImg = await loadImage(logoUrl);
  let cursorY = pad + 42;

  if (logoImg) {
    const maxLogoW = 148;
    const maxLogoH = 132;
    const scale = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height);
    const drawW = logoImg.width * scale;
    const drawH = logoImg.height * scale;
    ctx.drawImage(logoImg, (width - drawW) / 2, cursorY, drawW, drawH);
    cursorY += drawH + 18;
  } else {
    cursorY += 32;
  }

  // Nome da marca
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText(
    `${business.nameFirst} ${business.nameHighlight}`.toUpperCase(),
    width / 2,
    cursorY
  );
  cursorY += 30;

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText(business.subtitle || 'Estética Automotiva', width / 2, cursorY);
  cursorY += 34;

  // Pill de RECIBO OFICIAL + Status pagamento
  const badgeText = `RECIBO DIGITAL • ${getPaymentStatusLabel(order)}`;
  ctx.font = '800 16px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  const badgeW = Math.min(cardW - 80, ctx.measureText(badgeText).width + 48);
  const badgeX = (width - badgeW) / 2;
  drawRoundedRect(ctx, badgeX, cursorY, badgeW, 38, 19);
  ctx.fillStyle =
    order.paymentStatus === 'paid' ? 'rgba(16, 185, 129, 0.18)' : palette.badgeBg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle =
    order.paymentStatus === 'paid' ? 'rgba(52, 211, 153, 0.6)' : palette.badgeBorder;
  ctx.stroke();

  ctx.fillStyle = order.paymentStatus === 'paid' ? '#6EE7B7' : palette.highlight;
  ctx.fillText(badgeText, width / 2, cursorY + 25);
  cursorY += 66;

  // Linha pontilhada separadora
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad + 34, cursorY);
  ctx.lineTo(width - pad - 34, cursorY);
  ctx.stroke();
  ctx.restore();
  cursorY += 36;

  // Código & Autenticação
  const innerX = pad + 44;
  const innerW = cardW - 88;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 15px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText('CÓDIGO DO PEDIDO', innerX, cursorY);
  ctx.textAlign = 'right';
  ctx.fillText('AUTENTICAÇÃO DIGITAL', innerX + innerW, cursorY);
  cursorY += 30;

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.accent;
  ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(order.code, innerX, cursorY);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`#${order.code}-AUTH`, innerX + innerW, cursorY);
  cursorY += 34;

  // Caixa de Dados do Cliente e Veículo
  const drawDetailRow = (label: string, value: string, yPos: number, accentValue = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(label, innerX + 20, yPos);

    ctx.textAlign = 'right';
    ctx.fillStyle = accentValue ? palette.highlight : '#FFFFFF';
    ctx.font = '700 19px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    const maxText = value.length > 36 ? `${value.slice(0, 35)}…` : value;
    ctx.fillText(maxText, innerX + innerW - 20, yPos);
  };

  const rows: { label: string; value: string; accent?: boolean }[] = [
    { label: 'Cliente', value: order.customerName },
    { label: 'WhatsApp', value: order.customerPhone },
    ...(order.customerCpf ? [{ label: 'CPF (Fidelidade)', value: order.customerCpf }] : []),
    {
      label: order.category === 'moto' ? 'Moto' : 'Veículo',
      value: `${order.vehicleModel} (${order.plate})`
    },
    { label: 'Serviço', value: order.serviceName },
    {
      label: 'Adicionais',
      value: order.addons.length > 0 ? order.addons.join(', ') : 'Nenhum'
    },
    { label: 'Data & Horário', value: `${formatBrDate(order.date)} às ${order.time}` },
    { label: 'Status no Box', value: `Etapa ${order.currentStep}/5 • ${washStepTitle}` },
    { label: 'Pagamento', value: order.paymentMethod, accent: true },
    ...(order.tipAmount && order.tipAmount > 0
      ? [{ label: 'Gorjeta Equipe', value: `R$ ${order.tipAmount},00`, accent: true }]
      : [])
  ];

  const rowHeight = 42;
  const boxHeight = rows.length * rowHeight + 24;
  drawRoundedRect(ctx, innerX, cursorY, innerW, boxHeight, 22);
  ctx.fillStyle = palette.bgBox;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  let rowY = cursorY + 38;
  rows.forEach((row) => {
    drawDetailRow(row.label, row.value, rowY, row.accent);
    rowY += rowHeight;
  });

  cursorY += boxHeight + 24;

  // Fidelidade VIP (quando cliente identificado)
  if (customer) {
    drawRoundedRect(ctx, innerX, cursorY, innerW, 52, 16);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '700 18px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    const vipText =
      customer.freeWashesAvailable > 0
        ? `Clube VIP: ${customer.freeWashesAvailable} lavagem grátis liberada!`
        : `Clube VIP: ${Math.min(loyaltyGoal, customer.loyaltyStamps)} de ${loyaltyGoal} lavagens acumuladas`;
    ctx.fillText(vipText, width / 2, cursorY + 33);
    cursorY += 72;
  }

  // Bloco Total Pago / Total
  const totalWithTip = order.totalPrice + (order.tipAmount ?? 0);
  drawRoundedRect(ctx, innerX, cursorY, innerW, 88, 22);
  ctx.fillStyle = palette.badgeBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.badgeBorder;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '800 22px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText(
    order.paymentStatus === 'paid' ? 'VALOR TOTAL PAGO' : 'VALOR TOTAL DO SERVIÇO',
    innerX + 24,
    cursorY + 52
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.highlight;
  ctx.font = '900 36px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText(`R$ ${totalWithTip},00`, innerX + innerW - 24, cursorY + 56);

  // Rodapé do estabelecimento no final do card
  const footerY = height - pad - 74;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 16px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  const footerInfo = [business.address, business.phoneDisplay, business.hours]
    .filter(Boolean)
    .join('  •  ');
  if (footerInfo) {
    drawWrappedText(ctx, footerInfo, width / 2, footerY, innerW, 24);
  }
  ctx.fillStyle = palette.accent;
  ctx.font = '700 15px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText(
    'Recibo emitido digitalmente — Obrigado pela preferência!',
    width / 2,
    height - pad - 24
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
  });
}
