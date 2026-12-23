import type { PaymentMethod } from '../types';

export interface ParsedReceiptFromOcrResult {
  concepto: string;
  descripcion: string;
  monto: number;
  moneda: 'ARS' | 'USD';
  tipoOperacion: 'gasto' | 'ingreso';
  categoria: string;
  subcategoria: string;
  fecha: string;
  hora?: string;
  metodoPago: PaymentMethod;
  tarjetaNombre?: string;
  esCuotas: boolean;
  cuotasTotal: number;
  cuotaActual: number;
  montoCuota?: number;
  numeroOperacion?: string;
  cashbackInfo?: string;
  textoDetectado?: string;
}

export function parseArgentineReceiptNumber(raw: string): number {
  let clean = raw.replace(/[^\d.,]/g, '').trim();
  if (!clean) return 0;

  if (clean.includes('.') && clean.includes(',')) {
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else if (clean.includes(',')) {
    const parts = clean.split(',');
    if (parts[1] && parts[1].length <= 2) {
      clean = parts[0].replace(/\./g, '') + '.' + parts[1];
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (clean.includes('.')) {
    const dotParts = clean.split('.');
    if (dotParts.length > 2 || (dotParts[1] && dotParts[1].length === 3)) {
      clean = clean.replace(/\./g, '');
    }
  }

  const num = Number(clean);
  return Number.isFinite(num) && num > 0 ? Number(num.toFixed(2)) : 0;
}

export function parseReceiptFromOcrText(params: {
  primaryText: string;
  secondaryText: string;
  catKeys: string[];
  safeCatMap: Record<string, string[]>;
  learnedPreferences: any[];
  todayStr: string;
  currentYear: number;
}): ParsedReceiptFromOcrResult {
  const { primaryText, secondaryText, catKeys, safeCatMap, learnedPreferences, todayStr, currentYear } = params;
  const combinedRaw = [primaryText, secondaryText].filter(Boolean).join('\n');
  const combinedLower = combinedRaw.toLowerCase();

  // 1. Extract cashback/promo info and mask promo lines before reading total paid
  let cashbackInfo: string | undefined;
  const promoMatch = combinedRaw.match(/((?:te\s+devolveremos|devoluci[oó]n|reintegro|ahorraste|cashback)[^\n]*\$?\s*[\d.,]*)/i);
  if (promoMatch?.[1]) {
    const cleanedPromo = promoMatch[1].replace(/^[^a-zA-ZáéíóúñÁÉÍÓÚÑ]+/, '').trim();
    if (cleanedPromo.length >= 6) {
      cashbackInfo = cleanedPromo;
    }
  }

  const maskNonTotals = (src: string) =>
    src
      .replace(/(?:te\s+devolveremos|devoluci[oó]n|reintegro|ahorraste|tope\s+de\s+reintegro|cashback)[^\n]*/gi, ' ')
      .replace(/\b\d{2}-\d{8}-\d\b/g, ' ')
      .replace(/\b20\d{2}-\d{2}\b/g, ' ')
      .replace(/[*+]{2,}\s*\d{4}\b/g, ' ')
      .replace(/[•\-·]\s*\d{4}\b/g, ' ')
      .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
      .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ')
      .replace(/\b\d{7,}\b/g, ' ');

  const extractBestAmount = (src: string): number => {
    const masked = maskNonTotals(src);

    // Priority A: Explicit "Total pagado" / "Total $"
    const totalRegex = /(?:total\s+pagado|total\s+abonado|importe\s+total|total\s+a\s+pagar|total)\s*[:\n\s]*\$?\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/gi;
    const totalMatches = Array.from(masked.matchAll(totalRegex));
    for (const m of totalMatches) {
      const val = parseArgentineReceiptNumber(m[1] || '');
      if (val > 0) return val;
    }

    // Priority B: Currency symbol "$" amounts (e.g. "$ 24.591", "$123.213,25")
    const dollarMatches = Array.from(masked.matchAll(/\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/g));
    const dollarVals = dollarMatches
      .map((m) => parseArgentineReceiptNumber(m[1] || ''))
      .filter((v) => v > 0 && v < 100000000);
    if (dollarVals.length > 0) {
      return Math.max(...dollarVals);
    }

    // Priority C: Argentine decimal amounts without "$" (e.g. "49.527,18")
    const decimalMatches = Array.from(masked.matchAll(/\b(\d{1,3}(?:\.\d{3})*,\d{1,2})\b/g));
    const decimalVals = decimalMatches
      .map((m) => parseArgentineReceiptNumber(m[1] || ''))
      .filter((v) => v > 0 && v < 100000000);
    if (decimalVals.length > 0) {
      return Math.max(...decimalVals);
    }

    // Priority D: Standalone thousands-formatted integer (e.g. "24.591")
    const thousandsMatches = Array.from(masked.matchAll(/\b(\d{1,3}(?:\.\d{3})+)\b/g));
    const thousandsVals = thousandsMatches
      .map((m) => parseArgentineReceiptNumber(m[1] || ''))
      .filter((v) => v > 0 && v < 100000000);
    if (thousandsVals.length > 0) {
      return Math.max(...thousandsVals);
    }

    return 0;
  };

  let monto = extractBestAmount(primaryText);
  if (monto <= 0 && secondaryText) {
    monto = extractBestAmount(secondaryText);
  }

  // 2. Detect operation type
  const hasExpenseCues = /\b(pagaste|pagastea|compra|vep\s+pagado|total\s+pagado|fue\s+aprobada\s+por\s+la\s+tarjeta|transferiste|abonaste)\b/i.test(combinedRaw);
  const hasIncomeCues = /\b(recibiste|te\s+transfirieron|transferencia\s+recibida|acreditaci[oó]n|sueldo\s+acreditado)\b/i.test(combinedRaw);
  const tipoOperacion: 'gasto' | 'ingreso' = !hasExpenseCues && hasIncomeCues ? 'ingreso' : 'gasto';

  // 3. Extract merchant / concepto & details
  let concepto = '';
  const extraDesc: string[] = [];

  const vepNumMatch = combinedRaw.match(/(?:detalle\s+del\s+vep\s+pagado|vep\s+pagado)\s*\n?\s*[#4]?(\d{6,})/i);
  const obligMatch = combinedRaw.match(/obligaci[oó]n\s*[:\n]\s*([^\n]+)/i);
  const cuitMatch = combinedRaw.match(/(\d{2}-\d{8}-\d)/);
  const opMatch = combinedRaw.match(/(?:n[.°*]+\s*de\s+operaci[oó]n|operaci[oó]n)\s*[:\n]\s*(\d{6,})/i);
  const clienteMatch = combinedRaw.match(/(pago\s+factura\s+de\s+cliente\s*\d+|factura\s+de\s+cliente\s*\d+)/i);
  const merpagoMatch = combinedRaw.match(/merpago\*([a-z0-9]+)/i);

  if (/\bvep\s+pagado\b/i.test(combinedRaw) || obligMatch) {
    const obligText = obligMatch?.[1]?.trim() || 'AFIP / ARCA';
    concepto = /vep/i.test(obligText) ? obligText : `VEP ${obligText}`;
    if (vepNumMatch?.[1]) extraDesc.push(`VEP #${vepNumMatch[1]}`);
    if (cuitMatch?.[1]) extraDesc.push(`CUIT ${cuitMatch[1]}`);
  } else if (/\btuenti\b/i.test(combinedRaw)) {
    concepto = 'Tuenti Servicios';
  } else if (/\bpagaste\s*a\s*(?:d[ií]a|dio)\b/i.test(combinedRaw) || (/\bdio\b/i.test(combinedRaw) && /\bpromos\s+acumul[eé]\b/i.test(combinedRaw))) {
    concepto = 'Supermercado Día';
  } else {
    const pagasteMatch = combinedRaw.match(/pagaste\s*a\s+([^\n]+)/i);
    if (pagasteMatch?.[1]) {
      const candidate = pagasteMatch[1].replace(/["”|]/g, '').trim();
      if (candidate.length >= 2 && candidate.length <= 45) {
        concepto = /^d[ií][ao]$/i.test(candidate) ? 'Supermercado Día' : candidate;
      }
    }
    if (!concepto) {
      const knownMerchants: Array<[RegExp, string]> = [
        [/\bsupermercado\s+d[ií]a\b|\bd[ií]a%\b/i, 'Supermercado Día'],
        [/\bcoto\b/i, 'Coto'],
        [/\bcarrefour\b/i, 'Carrefour'],
        [/\bjumbo\b/i, 'Jumbo'],
        [/\bdisco\b/i, 'Disco'],
        [/\bvea\b/i, 'Vea'],
        [/\bfarmacity\b/i, 'Farmacity'],
        [/\bypf\b/i, 'YPF'],
        [/\bshell\b/i, 'Shell'],
        [/\baxion\b/i, 'Axion'],
        [/\bpersonal\b/i, 'Personal'],
        [/\bclaro\b/i, 'Claro'],
        [/\bmovistar\b/i, 'Movistar'],
        [/\bedenor\b/i, 'Edenor'],
        [/\bedesur\b/i, 'Edesur'],
        [/\bmetrogas\b/i, 'Metrogas'],
        [/\baysa\b/i, 'AySA'],
        [/\btelecentro\b/i, 'Telecentro'],
        [/\bpedidosya\b|\bpedidos\s+ya\b/i, 'PedidosYa'],
        [/\brappi\b/i, 'Rappi'],
        [/\bmercado\s+libre\b/i, 'Mercado Libre'],
      ];
      for (const [rx, label] of knownMerchants) {
        if (rx.test(combinedRaw)) {
          concepto = label;
          break;
        }
      }
    }
    if (!concepto && merpagoMatch?.[1]) {
      concepto = merpagoMatch[1].replace(/factura/i, ' Factura').trim();
    }
    if (!concepto) {
      const lines = primaryText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length >= 3 && !/^\$|^[\d.,/:-\s]+$|compartir comprobante|aprobado/i.test(l));
      concepto = lines[1] || lines[0] || 'Comprobante escaneado';
    }
  }

  if (clienteMatch?.[1]) extraDesc.push(clienteMatch[1].trim());
  if (cashbackInfo) extraDesc.push(`Promo: ${cashbackInfo}`);
  if (opMatch?.[1]) extraDesc.push(`Op. #${opMatch[1]}`);

  // 4. Date & time extraction
  const monthMap: Record<string, string> = {
    ene: '01', feb: '02', mar: '03', abr: '04', may: '05', jun: '06',
    jul: '07', ago: '08', sep: '09', set: '09', oct: '10', nov: '11', dic: '12',
  };
  let fecha = todayStr;
  let hora: string | undefined;

  const dateTimeSpMatch = combinedRaw.match(/\b(\d{1,2})\s*\/\s*(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)[a-z]*\s*(?:-|a\s+las)?\s*(\d{1,2}:\d{2})?/i);
  const dateNumMatch = combinedRaw.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (dateTimeSpMatch) {
    const day = dateTimeSpMatch[1].padStart(2, '0');
    const month = monthMap[dateTimeSpMatch[2].toLowerCase().slice(0, 3)] || '01';
    fecha = `${currentYear}-${month}-${day}`;
    if (dateTimeSpMatch[3]) hora = dateTimeSpMatch[3];
  } else if (dateNumMatch) {
    const day = dateNumMatch[1].padStart(2, '0');
    const month = dateNumMatch[2].padStart(2, '0');
    const year = dateNumMatch[3].length === 2 ? `20${dateNumMatch[3]}` : dateNumMatch[3];
    fecha = `${year}-${month}-${day}`;
  }
  if (!hora) {
    const timeMatches = Array.from(combinedRaw.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g));
    if (timeMatches.length > 0) {
      const last = timeMatches[timeMatches.length > 1 ? 1 : 0];
      hora = `${last[1].padStart(2, '0')}:${last[2]}`;
    }
  }

  // 5. Payment method, card, installments
  let metodoPago: PaymentMethod = 'Débito';
  let tarjetaNombre = '';
  let esCuotas = false;
  let cuotasTotal = 1;
  let cuotaActual = 1;

  const isCreditCue = /\b(cr[eé]dito|tarjeta\s+de\s+cr[eé]dito|en\s*1\s*pago|powercard|cuotas?)\b/i.test(combinedRaw) ||
    /\b(visa|mastercard|american\s+express|amex|naranja)\b/i.test(combinedRaw);
  const isDebitCue = /\bd[eé]bito\b/i.test(combinedRaw);

  if (isDebitCue && !/\bcr[eé]dito\b/i.test(combinedRaw)) {
    metodoPago = 'Débito';
  } else if (isCreditCue) {
    metodoPago = 'Crédito';
  } else if (/\bmercado\s+pago\b|\bmerpago\b|\bcompartir\s+comprobante\b/i.test(combinedRaw)) {
    metodoPago = 'Mercado Pago';
  } else if (/\btransferencia\b|\btransferiste\b|\bcbu\b|\bcvu\b/i.test(combinedRaw)) {
    metodoPago = 'Transferencia';
  } else if (/\befectivo\b/i.test(combinedRaw)) {
    metodoPago = 'Efectivo';
  }

  const cuotasPair = combinedRaw.match(/cuota\s*(\d{1,2})\s*(?:de|\/)\s*(\d{1,2})/i);
  const cuotasSimple = combinedRaw.match(/\b(\d{1,2})\s*cuotas?\b/i);
  if (cuotasPair) {
    const curr = parseInt(cuotasPair[1], 10);
    const tot = parseInt(cuotasPair[2], 10);
    if (tot >= 2) {
      esCuotas = true;
      cuotasTotal = tot;
      cuotaActual = Math.max(1, Math.min(tot, curr));
      metodoPago = 'Crédito';
    }
  } else if (cuotasSimple) {
    const tot = parseInt(cuotasSimple[1], 10);
    if (tot >= 2 && tot <= 48) {
      esCuotas = true;
      cuotasTotal = tot;
      metodoPago = 'Crédito';
    }
  }
  if (/\ben\s*1\s*pago\b/i.test(combinedRaw)) {
    esCuotas = false;
    cuotasTotal = 1;
  }

  if (metodoPago === 'Crédito') {
    const hasVisa = /\bvisa\b/i.test(combinedRaw);
    const hasMaster = /\bmastercard\b|\bmaster\b/i.test(combinedRaw);
    const hasGalicia = /galicia|calicia/i.test(combinedRaw);
    const hasSantander = /\bsantander\b/i.test(combinedRaw);
    const hasBbva = /\bbbva\b|\bfranc[eé]s\b/i.test(combinedRaw);
    const hasMacro = /\bmacro\b/i.test(combinedRaw);
    const hasPower = /\bpowercard\b/i.test(combinedRaw);
    const hasNaranja = /\bnaranja\b/i.test(combinedRaw);

    if (hasPower) tarjetaNombre = hasVisa ? 'Visa PowerCard' : 'PowerCard';
    else if (hasNaranja) tarjetaNombre = 'Naranja X';
    else if (hasGalicia) tarjetaNombre = hasMaster ? 'Mastercard Galicia' : 'Visa Galicia';
    else if (hasSantander) tarjetaNombre = hasMaster ? 'Mastercard Santander' : 'Visa Santander';
    else if (hasBbva) tarjetaNombre = hasMaster ? 'Mastercard BBVA' : 'Visa BBVA';
    else if (hasMacro) tarjetaNombre = hasMaster ? 'Mastercard Macro' : 'Visa Macro';
    else if (hasMaster) tarjetaNombre = 'Mastercard';
    else if (hasVisa) tarjetaNombre = 'Visa';
    else tarjetaNombre = 'Visa';
  }

  // 6. Categorization & learned preferences
  let categoria = tipoOperacion === 'ingreso' ? 'Ingresos' : (catKeys[0] || 'Alimentación');
  let subcategoria = tipoOperacion === 'ingreso' ? 'Varios' : (safeCatMap[categoria]?.[0] || 'General');

  if (tipoOperacion === 'gasto') {
    const matchText = `${concepto} ${combinedLower}`;
    if (/\btuenti\b|\bpersonal\b|\bclaro\b|\bmovistar\b/i.test(matchText) && safeCatMap['Servicios']) {
      categoria = 'Servicios';
      subcategoria = safeCatMap['Servicios'].find((s) => /telefon[ií]a|celular|m[oó]vil/i.test(s)) || safeCatMap['Servicios'][0] || subcategoria;
    } else if (/\bsupermercado\b|\bd[ií]a\b|\bcoto\b|\bcarrefour\b|\bjumbo\b|\bdisco\b|\bvea\b/i.test(matchText) && safeCatMap['Alimentación']) {
      categoria = 'Alimentación';
      subcategoria = safeCatMap['Alimentación'].find((s) => /supermercado/i.test(s)) || safeCatMap['Alimentación'][0] || subcategoria;
    } else if (/\bvep\b|\bmonotributo\b|\bafip\b|\barca\b|\bimpuesto/i.test(matchText)) {
      if (safeCatMap['Impuestos']) {
        categoria = 'Impuestos';
        subcategoria = safeCatMap['Impuestos'][0] || 'Monotributo / AFIP';
      } else if (safeCatMap['Servicios']) {
        categoria = 'Servicios';
        subcategoria = safeCatMap['Servicios'].find((s) => /impuesto|monotributo|afip|arca|vep|abl|arba/i.test(s)) || safeCatMap['Servicios'][0] || subcategoria;
      }
    } else if (/\bfarmacia\b|\bfarmacity\b|\bosde\b|\bswiss\b/i.test(matchText) && safeCatMap['Salud y Bienestar']) {
      categoria = 'Salud y Bienestar';
      subcategoria = safeCatMap['Salud y Bienestar'].find((s) => /farmacia|prepaga/i.test(s)) || safeCatMap['Salud y Bienestar'][0] || subcategoria;
    } else if (/\bypf\b|\bshell\b|\baxion\b|\bsube\b|\buber\b|\bcabify\b/i.test(matchText) && safeCatMap['Transporte']) {
      categoria = 'Transporte';
      subcategoria = safeCatMap['Transporte'][0] || subcategoria;
    }

    if (Array.isArray(learnedPreferences)) {
      const matchedRule = learnedPreferences.find((rule: any) => {
        const kw = String(rule.keyword || '').toLowerCase().trim();
        const mn = String(rule.merchantName || '').toLowerCase().trim();
        return (kw && matchText.includes(kw)) || (mn && matchText.includes(mn));
      });
      if (matchedRule && safeCatMap[matchedRule.categoria]) {
        categoria = matchedRule.categoria;
        subcategoria = safeCatMap[categoria].includes(matchedRule.subcategoria)
          ? matchedRule.subcategoria
          : (safeCatMap[categoria][0] || subcategoria);
        if (matchedRule.merchantName) concepto = matchedRule.merchantName;
      }
    }
  }

  return {
    concepto: concepto.trim() || 'Comprobante escaneado',
    descripcion: extraDesc.join(' · '),
    monto,
    moneda: /\busd\b|\bu\$s\b/i.test(combinedRaw) && !/\$/.test(combinedRaw) ? 'USD' : 'ARS',
    tipoOperacion,
    categoria,
    subcategoria,
    fecha,
    hora,
    metodoPago,
    tarjetaNombre: metodoPago === 'Crédito' ? tarjetaNombre : undefined,
    esCuotas,
    cuotasTotal,
    cuotaActual,
    montoCuota: esCuotas ? Number((monto / cuotasTotal).toFixed(2)) : undefined,
    numeroOperacion: vepNumMatch?.[1] || opMatch?.[1],
    cashbackInfo,
    textoDetectado: primaryText.replace(/\s+/g, ' ').trim().slice(0, 220),
  };
}
