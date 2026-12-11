function formatField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function sanitizeAscii(input: string, maxLen: number): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .\-/_@+]/g, '')
    .trim()
    .slice(0, maxLen);
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Gera payload EMV BR Code (PIX Copia e Cola) válido com CRC16-CCITT.
 */
export function buildPixPayload(params: {
  pixKey: string;
  merchantName: string;
  city: string;
  amount: number;
  txId: string;
}): string {
  const key = sanitizeAscii(params.pixKey, 77) || 'lavajatodofaro@pix.com.br';
  const merchant = sanitizeAscii(params.merchantName.toUpperCase(), 25) || 'LAVA JATO DO FARO';
  const city = sanitizeAscii(params.city.toUpperCase(), 15) || 'SALVADOR';
  const safeTxId = sanitizeAscii(params.txId.replace(/[^A-Za-z0-9]/g, ''), 25) || 'FARO001';
  const amountStr = Math.max(0.01, params.amount).toFixed(2);

  const gui = formatField('00', 'br.gov.bcb.pix');
  const keyField = formatField('01', key);
  const merchantAccount = formatField('26', `${gui}${keyField}`);
  const additionalData = formatField('62', formatField('05', safeTxId));

  const body =
    formatField('00', '01') +
    merchantAccount +
    formatField('52', '0000') +
    formatField('53', '986') +
    formatField('54', amountStr) +
    formatField('58', 'BR') +
    formatField('59', merchant) +
    formatField('60', city) +
    additionalData +
    '6304';

  return `${body}${crc16Ccitt(body)}`;
}
