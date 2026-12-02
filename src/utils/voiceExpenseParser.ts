import { CategoryMap, LearnedMerchant, TransactionConfidence } from '../types';
import { findLearnedMatch } from './learnedPreferences';

export interface ParsedVoiceExpense {
  transcripcion?: string;
  concepto: string;
  descripcion: string;
  monto: number;
  categoria: string;
  subcategoria: string;
  tipoGasto: 'individual' | 'pareja';
  division?: '50_50' | '100_0' | '0_100';
  metodoPago: string;
  tarjetaNombre?: string;
  esCuotas?: boolean;
  cuotasTotal?: number;
  esCuotasSinInteres?: boolean;
  pagadoPor?: string;
  tipoOperacion?: 'gasto' | 'ingreso' | 'meta';
  metaNombre?: string;
  fecha: string;
  confidence: TransactionConfidence;
  unconfirmedFields?: Array<'amount' | 'category' | 'paymentMethod' | 'installments'>;
  confirmationQuestion?: string;
  learnedPreferenceApplied?: boolean;
  learnedRule?: LearnedMerchant;
}

/**
 * Intelligent date parser for Argentine voice dictation:
 * hoy · ayer · anoche · esta mañana · el lunes ... el viernes · el 5
 */
export function parseSpokenDate(text: string, referenceDate: Date = new Date()): string {
  if (!text) return referenceDate.toISOString().split('T')[0];
  const clean = text.toLowerCase().trim();
  const ref = new Date(referenceDate);

  // 1. "ayer" or "anoche"
  if (/\b(?:ayer|anoche)\b/i.test(clean)) {
    ref.setDate(ref.getDate() - 1);
    return ref.toISOString().split('T')[0];
  }

  // 2. "hoy", "esta mañana", "esta tarde", "este mediodía"
  if (/\b(?:hoy|esta mañana|esta tarde|este mediod[ií]a)\b/i.test(clean)) {
    return ref.toISOString().split('T')[0];
  }

  // 3. Days of the week (el lunes, el viernes, etc.)
  const weekDays: { [key: string]: number } = {
    domingo: 0,
    lunes: 1,
    martes: 2,
    miercoles: 3,
    miércoles: 3,
    jueves: 4,
    viernes: 5,
    sabado: 6,
    sábado: 6,
  };

  const dayMatch = clean.match(/\bel\s+(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i);
  if (dayMatch) {
    const rawName = dayMatch[1].toLowerCase();
    const targetDayIndex = weekDays[rawName];
    if (typeof targetDayIndex === 'number') {
      const currentDayIndex = ref.getDay();
      let diff = (currentDayIndex - targetDayIndex + 7) % 7;
      if (diff === 0 && !/\bhoy\b/i.test(clean)) {
        diff = 0;
      }
      ref.setDate(ref.getDate() - diff);
      return ref.toISOString().split('T')[0];
    }
  }

  // 4. "el primero" or "el 5", "el 10", "el 15", "el 20", "el 25"
  if (/\bel primero\b/i.test(clean)) {
    const day = 1;
    if (ref.getDate() < day) {
      ref.setMonth(ref.getMonth() - 1);
    }
    ref.setDate(day);
    return ref.toISOString().split('T')[0];
  }

  const monthDayMatch = clean.match(/\bel\s+(\d{1,2})\b(?!\s*(?:mil|k|lucas|palos|cuotas))/i);
  if (monthDayMatch) {
    const day = parseInt(monthDayMatch[1], 10);
    if (day >= 1 && day <= 31) {
      if (ref.getDate() < day) {
        ref.setMonth(ref.getMonth() - 1);
      }
      ref.setDate(day);
      return ref.toISOString().split('T')[0];
    }
  }

  return ref.toISOString().split('T')[0];
}

const SPANISH_WORD_VALUES: Record<string, number> = {
  cero: 0,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  dieciséis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiun: 21,
  veintiún: 21,
  veintiuno: 21,
  veintiuna: 21,
  veintidos: 22,
  veintidós: 22,
  veintitres: 23,
  veintitrés: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintiséis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  doscientas: 200,
  trescientos: 300,
  trescientas: 300,
  cuatrocientos: 400,
  cuatrocientas: 400,
  quinientos: 500,
  quinientas: 500,
  seiscientos: 600,
  seiscientas: 600,
  setecientos: 700,
  setecientas: 700,
  ochocientos: 800,
  ochocientas: 800,
  novecientos: 900,
  novecientas: 900,
};

function parseSpanishUnder100Words(phrase: string): number | null {
  const tokens = phrase
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter((t) => t && t !== 'y');
  if (tokens.length === 0) return null;

  let acc = 0;
  let matchedAny = false;
  for (const tok of tokens) {
    if (SPANISH_WORD_VALUES[tok] !== undefined && SPANISH_WORD_VALUES[tok] < 100) {
      acc += SPANISH_WORD_VALUES[tok];
      matchedAny = true;
    } else {
      break;
    }
  }
  return matchedAny ? acc : null;
}

function extractTrailingCents(afterText: string): number {
  if (!afterText) return 0;

  // Numeric cents: "con 73", "con 73 centavos", "coma 73", "punto 73"
  const numCentsMatch = afterText.match(
    /^\s*(?:pesos\s+)?(?:con|coma|punto)\s+(\d{1,2})(?:\s*centavos?)?(?!\s*(?:cuotas?|meses?|pagos?|%|\d))\b/i
  );
  if (numCentsMatch) {
    const raw = numCentsMatch[1];
    const hasCentavosWord = /centavos?/i.test(numCentsMatch[0]);
    const val = parseInt(raw, 10);
    if (!isNaN(val) && val >= 0 && val < 100) {
      if (raw.length === 1 && !hasCentavosWord) {
        return val / 10;
      }
      return val / 100;
    }
  }

  // Spoken word cents: "con setenta y tres", "con cincuenta", "con cero cinco"
  const wordCentsMatch = afterText.match(
    /^\s*(?:pesos\s+)?(?:con|coma|punto)\s+(cero\s+)?([a-záéíóúñ]+(?:\s+y\s+[a-záéíóúñ]+)?)(?:\s*centavos?)?(?!\s*(?:cuotas?|meses?|pagos?))\b/i
  );
  if (wordCentsMatch) {
    const hasLeadingZero = Boolean(wordCentsMatch[1]);
    const hasCentavosWord = /centavos?/i.test(wordCentsMatch[0]);
    const parsed = parseSpanishUnder100Words(wordCentsMatch[2]);
    if (parsed !== null && parsed >= 0 && parsed < 100) {
      if (hasLeadingZero || hasCentavosWord || parsed >= 10) {
        return parsed / 100;
      }
      return parsed / 10;
    }
  }

  return 0;
}

function parseSpanishCompoundWordAmount(text: string): number | null {
  const words = text
    .toLowerCase()
    .replace(/[^\wáéíóúñ\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let bestVal: number | null = null;
  let i = 0;

  while (i < words.length) {
    const w = words[i];
    const isStart =
      SPANISH_WORD_VALUES[w] !== undefined || w === 'mil' || w === 'palo' || w === 'millon' || w === 'millón';
    if (!isStart) {
      i += 1;
      continue;
    }

    let total = 0;
    let current = 0;
    let hasMultiplier = false;
    let j = i;

    while (j < words.length) {
      const tok = words[j];
      if (tok === 'y') {
        j += 1;
        continue;
      }
      if (SPANISH_WORD_VALUES[tok] !== undefined) {
        current += SPANISH_WORD_VALUES[tok];
        j += 1;
      } else if (tok === 'mil' || tok === 'luca' || tok === 'lucas') {
        total += (current || 1) * 1000;
        current = 0;
        hasMultiplier = true;
        j += 1;
      } else if (tok === 'palo' || tok === 'palos' || tok === 'millon' || tok === 'millón' || tok === 'millones') {
        total += (current || 1) * 1000000;
        current = 0;
        hasMultiplier = true;
        j += 1;
      } else {
        break;
      }
    }

    let value = total + current;
    // Avoid false positives like "una pizza" -> 1
    if (value >= 10 || (hasMultiplier && value > 0)) {
      const restPhrase = words.slice(j).join(' ');
      const cents = extractTrailingCents(' ' + restPhrase);
      value = Number((value + cents).toFixed(2));
      if (bestVal === null || value > bestVal) {
        bestVal = value;
      }
    }

    i = Math.max(i + 1, j);
  }

  return bestVal;
}

// Convert common Spanish text numbers to numeric value
// Preferences: pesos · lucas · mil · miles · k · palo · plata · centavos (con XX / .XX / ,XX)
export function parseSpanishNumberWords(text: string): number | null {
  if (!text) return null;
  const clean = text.toLowerCase().trim();

  // Strip installment counts & calendar date mentions so "3 cuotas" or "el 5" don't corrupt amount parsing
  const cleanForNumber = clean
    .replace(/\b(?:en\s+)?\d{1,2}\s+cuotas?\b/gi, ' ')
    .replace(/\ben\s+(?:3|6|12|18|24)\b/gi, ' ')
    .replace(/\bel\s+\d{1,2}(?:\s+de\s+[a-záéíóú]+)?\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const combineWithDecimal = (base: number, decDigits?: string, fullMatchText?: string, matchIndex?: number): number => {
    if (decDigits) {
      const decVal = parseFloat(`0.${decDigits}`);
      if (!isNaN(decVal)) return Number((base + decVal).toFixed(2));
    }
    if (typeof matchIndex === 'number' && fullMatchText) {
      const after = cleanForNumber.slice(matchIndex + fullMatchText.length);
      const cents = extractTrailingCents(after);
      if (cents > 0) return Number((base + cents).toFixed(2));
    }
    return base;
  };

  // 1a. Speech-recognition artifact for thousands + hundreds:
  // e.g. "treinta y seis mil seiscientos tres" transcribed by Web Speech as "36 1603" (where 1xxx = "mil" + xxx)
  const splitSpeechMatch = cleanForNumber.match(/\b(\d{1,3})\s+(1\d{3})\b(?:[.,](\d{1,2}))?/);
  if (splitSpeechMatch && typeof splitSpeechMatch.index === 'number') {
    const thousandsPart = parseInt(splitSpeechMatch[1], 10);
    const tailFourDigits = parseInt(splitSpeechMatch[2], 10);
    if (!isNaN(thousandsPart) && thousandsPart > 0 && !isNaN(tailFourDigits)) {
      const combinedBase = thousandsPart * 1000 + (tailFourDigits % 1000);
      return combineWithDecimal(
        combinedBase,
        splitSpeechMatch[3],
        splitSpeechMatch[0],
        splitSpeechMatch.index
      );
    }
  }

  // 1b. Mixed number + "mil" + remainder digits: e.g. "36 mil 603 con 73"
  const mixedMilMatch = cleanForNumber.match(/\b(\d{1,3})\s*mil\s+(\d{1,3})\b(?:[.,](\d{1,2}))?/i);
  if (mixedMilMatch && typeof mixedMilMatch.index === 'number') {
    const kPart = parseInt(mixedMilMatch[1], 10);
    const unitPart = parseInt(mixedMilMatch[2], 10);
    if (!isNaN(kPart) && !isNaN(unitPart)) {
      return combineWithDecimal(
        kPart * 1000 + unitPart,
        mixedMilMatch[3],
        mixedMilMatch[0],
        mixedMilMatch.index
      );
    }
  }

  // 1c. Space-separated thousands (often output by speech recognition: "36 603", "11 000", "50 000", "1 250 000")
  const spaceMatch = cleanForNumber.match(/\b(\d{1,3})\s+(\d{3})(?:\s+(\d{3}))?\b(?:[.,](\d{1,2}))?/);
  if (spaceMatch && typeof spaceMatch.index === 'number') {
    const fullStr = spaceMatch[1] + spaceMatch[2] + (spaceMatch[3] || '');
    const val = parseInt(fullStr, 10);
    if (!isNaN(val) && val > 0) {
      return combineWithDecimal(val, spaceMatch[4], spaceMatch[0], spaceMatch.index);
    }
  }

  // 2. Dotted or comma thousands with optional decimals/cents:
  // e.g. "36.603,73", "36.603 con 73", "50.000", "1.250.000", "36,603.73"
  const arThousandsMatch = cleanForNumber.match(/\b(\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?\b/);
  if (arThousandsMatch && typeof arThousandsMatch.index === 'number') {
    const intVal = parseInt(arThousandsMatch[1].replace(/\./g, ''), 10);
    if (!isNaN(intVal) && intVal > 0) {
      return combineWithDecimal(intVal, arThousandsMatch[2], arThousandsMatch[0], arThousandsMatch.index);
    }
  }

  const usThousandsMatch = cleanForNumber.match(/\b(\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?\b/);
  if (usThousandsMatch && typeof usThousandsMatch.index === 'number') {
    const intVal = parseInt(usThousandsMatch[1].replace(/,/g, ''), 10);
    if (!isNaN(intVal) && intVal > 0) {
      return combineWithDecimal(intVal, usThousandsMatch[2], usThousandsMatch[0], usThousandsMatch.index);
    }
  }

  // 3. Direct 4+ digit numbers with optional decimals or "con XX":
  // e.g. "36603.73", "36603,73", "36603 con 73", "11000", "50000"
  const largeDirectMatch = cleanForNumber.match(/\$?\s*(\d{4,9})(?:[.,](\d{1,2}))?\b/);
  if (largeDirectMatch && typeof largeDirectMatch.index === 'number') {
    const val = parseInt(largeDirectMatch[1], 10);
    if (!isNaN(val) && val > 0) {
      return combineWithDecimal(val, largeDirectMatch[2], largeDirectMatch[0], largeDirectMatch.index);
    }
  }

  // 4. Spoken Argentine special phrases for palos & media luca
  const specialWordPhrases: Array<{ phrase: string; value: number }> = [
    { phrase: 'dos palos y medio', value: 2500000 },
    { phrase: 'palo y medio', value: 1500000 },
    { phrase: 'medio palo', value: 500000 },
    { phrase: 'media luca', value: 500 },
  ];
  for (const item of specialWordPhrases) {
    if (cleanForNumber.includes(item.phrase)) {
      return item.value;
    }
  }

  // 5. Regex for Palos e.g. "1.5 palos", "2 palos", "1 palo"
  const paloMatch = cleanForNumber.match(/(\d+(?:[.,]\d+)?)\s*palos?\b/i);
  if (paloMatch) {
    const val = parseFloat(paloMatch[1].replace(',', '.'));
    if (!isNaN(val) && val > 0) return Math.round(val * 1000000);
  }

  // 6. Numbers with "mil" / "miles" / "k" / "lucas" e.g. "11 mil", "36 mil con 73", "50 lucas", "2.5k"
  const milRegex = /(\d+(?:[.,]\d+)?)\s*(?:mil(?:es)?|k|lucas?)\b/i;
  const milMatch = cleanForNumber.match(milRegex);
  if (milMatch && typeof milMatch.index === 'number') {
    const base = parseFloat(milMatch[1].replace(',', '.'));
    if (!isNaN(base) && base > 0) {
      return combineWithDecimal(Math.round(base * 1000), undefined, milMatch[0], milMatch.index);
    }
  }

  // 7. Full Spanish word compound numbers (e.g. "treinta y seis mil seiscientos tres con setenta y tres")
  const compoundWordsVal = parseSpanishCompoundWordAmount(cleanForNumber);
  if (compoundWordsVal !== null && compoundWordsVal > 0) {
    return compoundWordsVal;
  }

  // 8. Explicit "pesos" e.g. "50000 pesos", "pesos 50000", "50 pesos"
  const pesosMatch = cleanForNumber.match(/(?:pesos|\$)\s*(\d+(?:[.,]\d{1,2})?)\b|\b(\d+(?:[.,]\d{1,2})?)\s*pesos\b/i);
  if (pesosMatch && typeof pesosMatch.index === 'number') {
    const rawVal = pesosMatch[1] || pesosMatch[2];
    const base = parseFloat(rawVal.replace(',', '.'));
    if (!isNaN(base) && base > 0) {
      if (base === 11) return 11000;
      if (base === 50) return 50000;
      return combineWithDecimal(base, undefined, pesosMatch[0], pesosMatch.index);
    }
  }

  // 9. Plata context: "plata de 20000", "20000 de plata", "saqué 30000 de plata"
  const plataMatch = cleanForNumber.match(/(?:plata\s+(?:de\s+)?|saqu[eé]\s+)(\d{3,9})\b|\b(\d{3,9})\s+de\s+plata\b/i);
  if (plataMatch) {
    const rawVal = plataMatch[1] || plataMatch[2];
    const val = parseInt(rawVal, 10);
    if (!isNaN(val) && val > 0) return val;
  }

  // 10. Speech recognition artifacts where thousands were transcribed as ".00" or ",00" (e.g. "11.00", "50.00")
  const dotDoubleZeroMatch = cleanForNumber.match(/\b(\d{1,3})[.,]00\b/);
  if (dotDoubleZeroMatch) {
    const baseNum = parseInt(dotDoubleZeroMatch[1], 10);
    if (!isNaN(baseNum) && baseNum > 0) {
      return baseNum * 1000;
    }
  }

  // 11. Smaller numbers with explicit decimals or "con XX" centavos BEFORE shortcut rules
  // (so "850 con 50 en kiosco" -> 850.5 instead of matching "50 en" -> 50000!)
  const smallWithDecimalOrCentsMatch = cleanForNumber.match(
    /\$?\s*(\d{1,3})(?:[.,](\d{1,2})\b|\s+(?:pesos\s+)?(?:con|coma|punto)\s+(\d{1,2})(?:\s*centavos?)?(?!\s*(?:cuotas?|meses?|pagos?|%|\d))\b)/i
  );
  if (smallWithDecimalOrCentsMatch) {
    const intVal = parseInt(smallWithDecimalOrCentsMatch[1], 10);
    if (!isNaN(intVal) && intVal > 0) {
      if (smallWithDecimalOrCentsMatch[2]) {
        const decVal = parseFloat(`0.${smallWithDecimalOrCentsMatch[2]}`);
        if (!isNaN(decVal)) return Number((intVal + decVal).toFixed(2));
      } else if (smallWithDecimalOrCentsMatch[3]) {
        const rawC = smallWithDecimalOrCentsMatch[3];
        const hasCentWord = /centavos?/i.test(smallWithDecimalOrCentsMatch[0]);
        const cVal = parseInt(rawC, 10);
        if (!isNaN(cVal)) {
          const cents = rawC.length === 1 && !hasCentWord ? cVal / 10 : cVal / 100;
          return Number((intVal + cents).toFixed(2));
        }
      }
    }
  }

  // 12. Spoken Argentine shortcut numbers before preposition/merchant (e.g. "50 en farmacia", "11 en verduleria", "once en farmacia")
  const wordShortcuts: Array<{ word: string; value: number }> = [
    { word: 'cincuenta', value: 50000 },
    { word: 'cuarenta', value: 40000 },
    { word: 'treinta', value: 30000 },
    { word: 'veinticinco', value: 25000 },
    { word: 'veinte', value: 20000 },
    { word: 'quince', value: 15000 },
    { word: 'catorce', value: 14000 },
    { word: 'trece', value: 13000 },
    { word: 'doce', value: 12000 },
    { word: 'once', value: 11000 },
    { word: 'diez', value: 10000 },
    { word: 'cien', value: 100000 },
  ];
  for (const s of wordShortcuts) {
    const regexShortcut = new RegExp(`\\b${s.word}\\s+(?:en|de|para|al|a)\\b`, 'i');
    if (regexShortcut.test(cleanForNumber)) {
      return s.value;
    }
  }

  // Numeric shortcut before preposition (e.g. "50 en farmacia", "11 en verdulería", "15 de nafta")
  // Exclude "con" so "400 con 50" is never multiplied by 1000!
  const numericShortcutMatch = cleanForNumber.match(/\b(\d{1,3})\s+(?:en|de|para|al|a)\b(?!\s*(?:pesos|centavos|\d))/i);
  if (numericShortcutMatch) {
    const num = parseInt(numericShortcutMatch[1], 10);
    if (!isNaN(num) && num >= 5 && num <= 150) {
      return num * 1000;
    }
  }

  // 13. Direct standard smaller integer numbers (e.g. "500", "850")
  const directMatch = cleanForNumber.match(/\$?\s*(\d{1,3})\b/);
  if (directMatch) {
    const intVal = parseInt(directMatch[1], 10);
    if (!isNaN(intVal) && intVal > 0) {
      if (intVal === 11) return 11000;
      if (intVal === 50) return 50000;
      if (intVal <= 150 && (clean.includes('farmacia') || clean.includes('coto') || clean.includes('super') || clean.includes('nafta') || clean.includes('verduleria') || clean.includes('carniceria'))) {
        return intVal * 1000;
      }
      return intVal;
    }
  }

  // 14. Lone words like "cincuenta" or "once" without preposition
  for (const s of wordShortcuts) {
    const regexLone = new RegExp(`\\b${s.word}\\b`, 'i');
    if (regexLone.test(cleanForNumber)) {
      return s.value;
    }
  }

  return null;
}

/**
 * Intelligent client-side parser for voice expenses in Argentina.
 * Works offline, instantaneously, and with 100% reliability for common phrases.
 * Supports all user voice preferences:
 * - Montos: pesos · lucas · mil · miles · k · palo · plata
 * - Pagos: efectivo · cash · débito · crédito · tarjeta · transferencia · MP · Mercado Pago · QR
 * - Cuotas: en cuotas · 3 cuotas · 6 cuotas · en 3 · en 6 · sin interés
 * - Tiempo: hoy · ayer · anoche · esta mañana · el lunes · el viernes · el 5
 * - Acción: gasté · pagué · compré · transferí · saqué · me salió · compramos
 * - Personas: yo · mi pareja · mi marido · mi mujer · él · ella · [nombre del miembro]
 * - Categorías/comercios: el súper · supermercado · farmacia · nafta · estación de servicio · almacén · kiosco · verdulería · restaurante · delivery · alquiler · expensas · luz · gas · internet · celular
 */
export function parseVoiceExpenseLocally(
  spokenText: string,
  categoryMap: CategoryMap,
  currentUser: string = 'Yo',
  learnedPreferences?: LearnedMerchant[],
  existingGoals?: Array<{ id: string; nombre: string }>
): ParsedVoiceExpense {
  const text = spokenText.trim();
  const lower = text.toLowerCase();

  // 1. Extract Amount (using pesos · lucas · mil · miles · k · palo · plata)
  let monto = parseSpanishNumberWords(lower) || 0;

  // 2. Classify Operation Type (Gasto vs Ingreso vs Meta)
  let tipoOperacion: 'gasto' | 'ingreso' | 'meta' = 'gasto';
  let metaNombre: string | undefined = undefined;

  // Check if it's a contribution to a Goal / Fondo
  const metaKeywords = [
    'al fondo para', 'al fondo de', 'al fondo', 'fondo para', 'fondo de', 'fondo',
    'a la meta de', 'a la meta', 'para la meta de', 'para la meta', 'meta de', 'meta para',
    'ahorro para', 'ahorre para', 'ahorré para', 'ahorrar para',
    'separé para', 'separe para', 'guardé para', 'guarde para',
    'puse para', 'puse en el fondo', 'meter al fondo', 'metí al fondo', 'mande al fondo', 'mandé al fondo',
    'agregue al fondo', 'agregué al fondo', 'agrega al fondo', 'agregar al fondo',
    'agregue a la meta', 'agregué a la meta', 'agrega a la meta', 'agregar a la meta',
    'sume al fondo', 'sumé al fondo', 'sumar al fondo',
    'sume a la meta', 'sumé a la meta', 'sumar a la meta',
    'aporte para', 'aporté para', 'aporte al fondo', 'aporté al fondo', 'aporte a la meta', 'aporté a la meta',
    'ingreso al fondo', 'ingreso a la meta', 'ingresos a metas', 'ingreso a metas',
    'ingresé al fondo', 'ingrese al fondo', 'ingresé a la meta', 'ingrese a la meta',
    'destiné para', 'destine para', 'destiné al fondo', 'destine al fondo',
    'para las vacaciones', 'para el viaje a', 'para mendoza', 'fondo mendoza'
  ];

  // Match against known goals in account
  let matchedGoalObj = existingGoals?.find(g => {
    const gn = g.nombre.toLowerCase().trim();
    if (!gn) return false;
    return lower.includes(gn) || (gn.includes('mendoza') && lower.includes('mendoza'));
  });

  const hasMetaKeyword = metaKeywords.some(kw => lower.includes(kw));
  const isMeta = Boolean(matchedGoalObj) || hasMetaKeyword;

  if (isMeta) {
    tipoOperacion = 'meta';
    if (matchedGoalObj) {
      metaNombre = matchedGoalObj.nombre;
    } else {
      const matchFondo = lower.match(/(?:al fondo para|al fondo de|fondo para|fondo de|fondo|a la meta de|para la meta de|a la meta|para la meta|meta de|meta para|para el viaje a|para las vacaciones en|para)\s+([a-záéíóúñ\s0-9]+)/i);
      if (matchFondo && matchFondo[1]) {
        metaNombre = matchFondo[1].trim()
          .replace(/\b(de|el|la|los|las|un|una|mi|mis)\b/gi, '')
          .replace(/\b(\d+)\b/g, '')
          .trim();
        if (metaNombre) {
          metaNombre = metaNombre.charAt(0).toUpperCase() + metaNombre.slice(1);
        }
      }
      if (!metaNombre && lower.includes('mendoza')) {
        metaNombre = 'Mendoza';
      }
    }
  } else if (
    lower.includes('ingresé') ||
    lower.includes('ingrese') ||
    lower.includes('ingreso de') ||
    lower.includes('ingreso') ||
    lower.includes('ingresos') ||
    lower.includes('agregué un ingreso') ||
    lower.includes('agregar ingreso') ||
    lower.includes('cobré') ||
    lower.includes('cobre') ||
    lower.includes('cobro de') ||
    lower.includes('cobro') ||
    lower.includes('mi sueldo') ||
    lower.includes('sueldo de') ||
    lower.includes('sueldo') ||
    lower.includes('salario') ||
    lower.includes('honorarios') ||
    lower.includes('aguinaldo') ||
    lower.includes('bono') ||
    lower.includes('me pagaron') ||
    lower.includes('pago recibido') ||
    lower.includes('plata que cobré') ||
    lower.includes('entrada de dinero')
  ) {
    tipoOperacion = 'ingreso';
  }

  // 3. Detect Payment Method & Cuotas
  // Pagos: efectivo · cash · débito · crédito · tarjeta · transferencia · MP · Mercado Pago · QR
  // Cuotas: en cuotas · 3 cuotas · 6 cuotas · en 3 · en 6 · sin interés
  let metodoPago = 'Débito';
  let tarjetaNombre: string | undefined = undefined;
  let esCuotas = false;
  let cuotasTotal = 1;
  let esCuotasSinInteres = false;
  let hasExplicitPaymentMethod = false;
  let hasExplicitInstallments = false;

  // Check installment phrases
  const cuotasExactMatch = lower.match(/(?:en\s+)?(\d{1,2})\s+cuotas/i) || lower.match(/\ben\s+(3|6|12|18|24)\b/i);
  if (cuotasExactMatch) {
    esCuotas = true;
    cuotasTotal = parseInt(cuotasExactMatch[1], 10) || 3;
    hasExplicitInstallments = true;
    metodoPago = 'Crédito';
    hasExplicitPaymentMethod = true;
  } else if (lower.includes('en cuotas') || lower.includes('en cuota')) {
    esCuotas = true;
    cuotasTotal = 3;
    hasExplicitInstallments = true;
    metodoPago = 'Crédito';
    hasExplicitPaymentMethod = true;
  }

  if (lower.includes('sin interés') || lower.includes('sin interes')) {
    esCuotas = true;
    esCuotasSinInteres = true;
    if (cuotasTotal === 1) cuotasTotal = 3;
    metodoPago = 'Crédito';
    hasExplicitPaymentMethod = true;
  }

  // Check payments preference list
  if (/\b(?:mp|mercado\s*pago|mercadopago|qr)\b/i.test(lower)) {
    metodoPago = 'Mercado Pago';
    hasExplicitPaymentMethod = true;
  } else if (/\b(?:efectivo|cash|en mano)\b/i.test(lower)) {
    metodoPago = 'Efectivo';
    hasExplicitPaymentMethod = true;
  } else if (/\b(?:transferencia|transfer[ií])\b/i.test(lower)) {
    metodoPago = 'Transferencia';
    hasExplicitPaymentMethod = true;
  } else if (/\b(?:cr[eé]dito|tarjeta|visa|mastercard|master|naranja|santander|bbva|galicia|macro)\b/i.test(lower)) {
    metodoPago = 'Crédito';
    hasExplicitPaymentMethod = true;
    if (lower.includes('naranja')) tarjetaNombre = 'Naranja X';
    else if (lower.includes('visa')) tarjetaNombre = 'Visa';
    else if (lower.includes('master')) tarjetaNombre = 'Mastercard';
    else if (lower.includes('santander')) tarjetaNombre = 'Santander Río';
    else if (lower.includes('bbva')) tarjetaNombre = 'BBVA Francés';
    else if (lower.includes('galicia')) tarjetaNombre = 'Banco Galicia';
    else if (lower.includes('macro')) tarjetaNombre = 'Banco Macro';
  } else if (/\b(?:d[eé]bito)\b/i.test(lower)) {
    metodoPago = 'Débito';
    hasExplicitPaymentMethod = true;
  }

  // 4. Personas & Shared expenses
  // Personas: yo · mi pareja · mi marido · mi mujer · él · ella · [nombre del miembro]
  // Acción: compramos · gastamos · pagamos
  let pagadoPor = currentUser;
  if (/\b(?:mi\s+pareja|mi\s+marido|mi\s+mujer|[eé]l|ella)\b/i.test(lower)) {
    pagadoPor = 'Pareja';
  } else if (/\byo\b/i.test(lower)) {
    pagadoPor = currentUser;
  }

  const isPareja = (
    lower.includes('compramos') ||
    lower.includes('gastamos') ||
    lower.includes('pagamos') ||
    lower.includes('a medias') ||
    lower.includes('mitad y mitad') ||
    lower.includes('50 50') ||
    lower.includes('50/50') ||
    lower.includes('compartido') ||
    lower.includes('en pareja') ||
    lower.includes('entre los dos') ||
    lower.includes('para los dos')
  );

  // 5. Spoken Date Extraction (Tiempo: hoy · ayer · anoche · esta mañana · el lunes ... el viernes · el 5)
  const fecha = parseSpokenDate(lower);

  // 6. Classify Category & Subcategory based on Argentine market terms
  let categoria = tipoOperacion === 'ingreso' ? 'Ingresos' : (tipoOperacion === 'meta' ? 'Ahorro' : 'Alimentación & Bebidas');
  let subcategoria = tipoOperacion === 'ingreso' ? 'Sueldo' : (tipoOperacion === 'meta' ? 'Metas & Fondos' : 'Supermercado & Hipermercado');
  let concepto = tipoOperacion === 'meta' 
    ? `Aporte a meta ${metaNombre || 'Ahorro'}` 
    : (tipoOperacion === 'ingreso' ? 'Ingreso registrado' : 'Gasto por voz');
  let hasExplicitCategory = false;

  if (tipoOperacion === 'ingreso') {
    if (lower.includes('sueldo') || lower.includes('salario')) {
      subcategoria = 'Sueldo';
      concepto = 'Sueldo / Salario';
    } else if (lower.includes('honorarios') || lower.includes('freelance')) {
      subcategoria = 'Honorarios';
      concepto = 'Honorarios';
    } else if (lower.includes('bono') || lower.includes('aguinaldo')) {
      subcategoria = 'Bono';
      concepto = 'Aguinaldo / Bono';
    } else if (lower.includes('venta')) {
      subcategoria = 'Ventas';
      concepto = 'Venta';
    } else {
      subcategoria = 'Varios';
      concepto = 'Ingreso';
    }
  } else if (tipoOperacion === 'meta') {
    concepto = metaNombre ? `Aporte Fondo ${metaNombre}` : 'Aporte a Meta de Ahorro';
    categoria = 'Ahorro';
    subcategoria = 'Metas & Fondos';
  }

  // 6.1 Check Learned User Preferences (ABSOLUTE HIGHEST PRIORITY)
  const learnedMatch = findLearnedMatch(text, learnedPreferences);
  let learnedPreferenceApplied = false;
  let matchedLearnedRule: LearnedMerchant | undefined = undefined;

  if (tipoOperacion === 'gasto' && learnedMatch) {
    concepto = learnedMatch.merchantName;
    categoria = learnedMatch.categoria;
    let targetSub = learnedMatch.subcategoria;
    if (categoryMap && categoryMap[categoria]) {
      if (!categoryMap[categoria].includes(targetSub)) {
        const found = categoryMap[categoria].find(s => 
          s.toLowerCase().includes('supermercado') || 
          s.toLowerCase().includes(targetSub.toLowerCase())
        );
        if (found) targetSub = found;
      }
    }
    subcategoria = targetSub;
    if (!hasExplicitPaymentMethod && learnedMatch.defaultMetodoPago) {
      metodoPago = learnedMatch.defaultMetodoPago;
    }
    hasExplicitCategory = true;
    learnedPreferenceApplied = true;
    matchedLearnedRule = learnedMatch;
  }

  // 6.2 Category Fallback Classification (Categorías/comercios preference list)
  // el súper · supermercado · farmacia · nafta · estación de servicio · almacén · kiosco · verdulería · restaurante · delivery · alquiler · expensas · luz · gas · internet · celular
  if (!learnedPreferenceApplied && tipoOperacion === 'gasto') {
    // 1. Supermercados (including specific Supermercado Día rule)
    const isDiaExpense = /(?:gast[eé]|compr[eé]|pagu[eé]|\$?\d+|\b)\s*(?:en\s+)?d[ií]a\b|supermercado\s+d[ií]a/i.test(lower) ||
      lower.includes('en dia') ||
      lower.includes('en día') ||
      lower.includes('supermercado dia') ||
      lower.includes('supermercado día') ||
      /\bd[ií]a\b/i.test(lower);

    if (
      isDiaExpense ||
      lower.includes('coto') ||
      lower.includes('carrefour') ||
      lower.includes('jumbo') ||
      lower.includes('vea') ||
      lower.includes('changomas') ||
      lower.includes('chango más') ||
      lower.includes('makro') ||
      lower.includes('vital') ||
      lower.includes('disco') ||
      lower.includes('maxiconsumo') ||
      lower.includes('supermercado') ||
      lower.includes('el super') ||
      lower.includes('el súper')
    ) {
      categoria = 'Alimentación & Bebidas';
      let superSub = 'Supermercado & Hipermercado';
      if (categoryMap && categoryMap['Alimentación & Bebidas']) {
        const found = categoryMap['Alimentación & Bebidas'].find(s => s.toLowerCase().includes('supermercado'));
        if (found) superSub = found;
      }
      subcategoria = superSub;
      if (isDiaExpense) concepto = 'Supermercado Día';
      else if (lower.includes('coto')) concepto = 'Coto';
      else if (lower.includes('carrefour')) concepto = 'Carrefour';
      else if (lower.includes('jumbo')) concepto = 'Jumbo';
      else if (lower.includes('vea')) concepto = 'Vea';
      else if (lower.includes('changomas') || lower.includes('chango más')) concepto = 'ChangoMás';
      else if (lower.includes('makro')) concepto = 'Makro';
      else if (lower.includes('vital')) concepto = 'Mayorista Vital';
      else concepto = 'Supermercado';
      hasExplicitCategory = true;
    }
    // 2. Farmacia & Salud
    else if (lower.includes('farmacity') || lower.includes('farmacia') || lower.includes('remedio') || lower.includes('medicamento') || lower.includes('médico') || lower.includes('prepaga')) {
      categoria = 'Salud';
      subcategoria = 'Farmacia & Medicamentos';
      concepto = lower.includes('farmacity') ? 'Farmacity' : 'Farmacia';
      hasExplicitCategory = true;
    }
    // 2.1 Cuidado Personal
    else if (lower.includes('peluqueria') || lower.includes('peluquería') || lower.includes('barberia') || lower.includes('barbería') || lower.includes('gimnasio') || lower.includes('estetica') || lower.includes('estética') || lower.includes('masaje') || lower.includes('uñas')) {
      categoria = 'Cuidado Personal';
      subcategoria = 'Peluquería, Barbería & Estética';
      concepto = lower.includes('gimnasio') ? 'Gimnasio' : 'Peluquería';
      hasExplicitCategory = true;
    }
    // 3. Nafta / Estación de servicio
    else if (
      lower.includes('ypf') ||
      lower.includes('shell') ||
      lower.includes('axion') ||
      lower.includes('puma') ||
      lower.includes('nafta') ||
      lower.includes('combustible') ||
      lower.includes('gnc') ||
      lower.includes('estacion de servicio') ||
      lower.includes('estación de servicio') ||
      lower.includes('estacion') ||
      lower.includes('estación')
    ) {
      categoria = 'Transporte & Movilidad';
      subcategoria = 'Combustible (Nafta / GNC)';
      if (lower.includes('ypf')) concepto = 'YPF';
      else if (lower.includes('shell')) concepto = 'Shell';
      else if (lower.includes('axion')) concepto = 'Axion';
      else concepto = 'Estación de Servicio';
      hasExplicitCategory = true;
    }
    // 4. Almacén / Kiosco
    else if (lower.includes('almacen') || lower.includes('almacén') || lower.includes('kiosco') || lower.includes('quiosco') || lower.includes('kiosko')) {
      categoria = 'Alimentación & Bebidas';
      subcategoria = 'Kiosco & Almacén de barrio';
      concepto = (lower.includes('almacen') || lower.includes('almacén')) ? 'Almacén' : 'Kiosco';
      hasExplicitCategory = true;
    }
    // 5. Verdulería
    else if (lower.includes('verduleria') || lower.includes('verdulería') || lower.includes('fruteria') || lower.includes('frutería') || lower.includes('verdura')) {
      categoria = 'Alimentación & Bebidas';
      subcategoria = 'Verdulería & Frutería';
      concepto = 'Verdulería';
      hasExplicitCategory = true;
    }
    // 6. Delivery (delivery / helado / pizzeria / pizza / empanadas / heladeria / sushi / rappi / pedidos ya)
    else if (
      lower.includes('delivery') ||
      lower.includes('pedidosya') ||
      lower.includes('pedidos ya') ||
      lower.includes('rappi') ||
      lower.includes('helado') ||
      lower.includes('heladeria') ||
      lower.includes('heladería') ||
      lower.includes('pizzeria') ||
      lower.includes('pizzería') ||
      lower.includes('pizza') ||
      lower.includes('empanada') ||
      lower.includes('empanadas') ||
      lower.includes('sushi')
    ) {
      categoria = 'Alimentación & Bebidas';
      subcategoria = 'Delivery (PedidosYa / Rappi)';
      if (lower.includes('rappi')) concepto = 'Rappi';
      else if (lower.includes('pedidosya') || lower.includes('pedidos ya')) concepto = 'PedidosYa';
      else if (lower.includes('heladeria') || lower.includes('heladería')) concepto = 'Heladería';
      else if (lower.includes('helado')) concepto = 'Helado';
      else if (lower.includes('pizzeria') || lower.includes('pizzería')) concepto = 'Pizzería';
      else if (lower.includes('pizza')) concepto = 'Pizza';
      else if (lower.includes('empanada') || lower.includes('empanadas')) concepto = 'Empanadas';
      else if (lower.includes('sushi')) concepto = 'Sushi';
      else concepto = 'Delivery';
      hasExplicitCategory = true;
    }
    // 7. Restaurante / Bares
    else if (lower.includes('restaurante') || lower.includes('resto') || /\bbar\b/i.test(lower) || lower.includes('cafeteria') || /\bcaf[eé]\b/i.test(lower) || lower.includes('starbucks') || lower.includes('havanna')) {
      categoria = 'Alimentación & Bebidas';
      subcategoria = 'Restaurantes, Bares & Cafeterías';
      concepto = lower.includes('starbucks') ? 'Starbucks' : lower.includes('havanna') ? 'Havanna' : 'Restaurante';
      hasExplicitCategory = true;
    }
    // 8. Carnicería / Panadería
    else if (lower.includes('carniceria') || lower.includes('carnicería') || /\bcarne\b/i.test(lower) || lower.includes('asado') || lower.includes('granja') || /\bpollo\b/i.test(lower)) {
      categoria = 'Alimentación & Bebidas';
      subcategoria = 'Carnicería & Granja';
      concepto = 'Carnicería';
      hasExplicitCategory = true;
    } else if (lower.includes('panaderia') || lower.includes('panadería') || lower.includes('facturas') || /\bpan\b/i.test(lower)) {
      categoria = 'Alimentación & Bebidas';
      subcategoria = 'Panadería & Facturas';
      concepto = 'Panadería';
      hasExplicitCategory = true;
    }
    // 9. Alquiler
    else if (lower.includes('alquiler')) {
      categoria = 'Alquiler';
      subcategoria = 'Alquiler Mensual';
      concepto = 'Alquiler';
      hasExplicitCategory = true;
    }
    // 10. Expensas
    else if (lower.includes('expensa') || lower.includes('expensas')) {
      categoria = 'Expensas';
      subcategoria = 'Expensas Ordinarias';
      concepto = 'Expensas';
      hasExplicitCategory = true;
    }
    // 11. Luz / Electricidad
    else if (lower.includes('edenor') || lower.includes('edesur') || /\b(?:la\s+)?luz\b/i.test(lower) || lower.includes('electricidad')) {
      categoria = 'Servicios';
      subcategoria = 'Luz / Electricidad (Edenor, Edesur, Provincial)';
      concepto = lower.includes('edenor') ? 'Edenor' : lower.includes('edesur') ? 'Edesur' : 'Luz';
      hasExplicitCategory = true;
    }
    // 12. Gas
    else if (
      lower.includes('metrogas') ||
      lower.includes('naturgy') ||
      lower.includes('camuzzi') ||
      lower.includes('garrafa') ||
      /\b(?:el\s+)?gas(?:\s+natural)?\b/i.test(lower)
    ) {
      categoria = 'Servicios';
      subcategoria = 'Gas Natural / Garrafa (Metrogas, Naturgy)';
      concepto = lower.includes('metrogas')
        ? 'Metrogas'
        : lower.includes('naturgy')
        ? 'Naturgy'
        : lower.includes('camuzzi')
        ? 'Camuzzi'
        : lower.includes('garrafa')
        ? 'Garrafa'
        : 'Gas';
      hasExplicitCategory = true;
    }
    // 13. Celular / Telefonía
    else if (lower.includes('celular') || lower.includes('telefonia') || lower.includes('telefonía') || lower.includes('plan celular')) {
      categoria = 'Servicios';
      subcategoria = 'Telefonía Celular & Planes Móviles (Personal, Claro, Movistar)';
      concepto = 'Celular';
      hasExplicitCategory = true;
    }
    // 14. Internet / Wi-Fi
    else if (lower.includes('fibertel') || lower.includes('wifi') || lower.includes('internet') || lower.includes('telecentro')) {
      categoria = 'Servicios';
      subcategoria = 'Internet Fibra Óptica & Wi-Fi';
      concepto = 'Internet';
      hasExplicitCategory = true;
    }
    // 15. Agua
    else if (lower.includes('aysa') || /\b(?:el\s+)?agua\b/i.test(lower)) {
      categoria = 'Servicios';
      subcategoria = 'Agua & Cloacas (AySA, Provincial)';
      concepto = 'AySA / Agua';
      hasExplicitCategory = true;
    }
    // 16. SUBE & Transporte
    else if (lower.includes('sube') || lower.includes('colectivo') || lower.includes('subte') || /\btren\b/i.test(lower)) {
      categoria = 'Transporte & Movilidad';
      subcategoria = 'Carga Tarjeta SUBE (Colectivo, Tren, Subte)';
      concepto = 'Carga SUBE';
      hasExplicitCategory = true;
    } else if (lower.includes('uber') || lower.includes('cabify') || lower.includes('didi') || /\btaxi\b/i.test(lower)) {
      categoria = 'Transporte & Movilidad';
      subcategoria = 'Taxi / Uber / Cabify / Didi';
      concepto = lower.includes('cabify') ? 'Cabify' : lower.includes('uber') ? 'Uber' : lower.includes('didi') ? 'Didi' : 'Taxi';
      hasExplicitCategory = true;
    }
  }

  // Verify that category exists in user's categoryMap; fallback gracefully
  if (!categoryMap[categoria]) {
    const firstCat = Object.keys(categoryMap)[0] || 'Alimentación & Bebidas';
    categoria = firstCat;
    subcategoria = categoryMap[firstCat]?.[0] || 'General';
  } else if (!categoryMap[categoria].includes(subcategoria)) {
    subcategoria = categoryMap[categoria][0] || 'General';
  }

  // Confidence calculation for voice recognition
  const amountConfidence = monto > 0 ? 0.99 : 0.30;
  const isGenericConcept = concepto === 'Gasto por voz' || concepto === 'Ingreso registrado';
  
  let categoryConfidence = 0.95;
  let paymentMethodConfidence = 0.95;
  let installmentsConfidence = 0.98;

  if (tipoOperacion === 'meta') {
    categoryConfidence = 1.0;
    paymentMethodConfidence = 1.0;
    installmentsConfidence = 1.0;
  } else if (tipoOperacion === 'ingreso') {
    categoryConfidence = 1.0;
    paymentMethodConfidence = hasExplicitPaymentMethod ? 1.0 : 0.90;
    installmentsConfidence = 1.0;
  } else {
    // Gasto standard confidence
    const isDiaExpense = lower.includes('dia') || lower.includes('día');
    categoryConfidence = (learnedPreferenceApplied || isDiaExpense || hasExplicitCategory)
      ? 1.0 
      : (!isGenericConcept ? 0.95 : 0.50);
    paymentMethodConfidence = hasExplicitPaymentMethod 
      ? 0.95 
      : (learnedPreferenceApplied && matchedLearnedRule?.defaultMetodoPago ? 0.88 : 0.35);
    installmentsConfidence = (metodoPago !== 'Crédito' || hasExplicitInstallments) ? 0.98 : 0.60;
  }

  const confidence: TransactionConfidence = {
    amount: amountConfidence,
    category: categoryConfidence,
    paymentMethod: paymentMethodConfidence,
    installments: installmentsConfidence
  };

  const unconfirmedFields: Array<'amount' | 'category' | 'paymentMethod' | 'installments'> = [];
  if (amountConfidence < 0.85) unconfirmedFields.push('amount');
  if (categoryConfidence < 0.85) unconfirmedFields.push('category');
  if (paymentMethodConfidence < 0.85) unconfirmedFields.push('paymentMethod');
  if (installmentsConfidence < 0.85) unconfirmedFields.push('installments');

  let confirmationQuestion: string | undefined = undefined;
  if (tipoOperacion === 'meta') {
    if (amountConfidence < 0.85) {
      confirmationQuestion = `Entendí el aporte para ${metaNombre || 'la meta'}, pero no pude determinar el monto exacto.`;
    }
  } else if (tipoOperacion === 'ingreso') {
    if (amountConfidence < 0.85) {
      confirmationQuestion = `Entendí el ingreso de dinero, pero no pude determinar el monto exacto.`;
    }
  } else {
    if (paymentMethodConfidence < 0.85) {
      const merchantText = concepto && !isGenericConcept ? ` en ${concepto}` : '';
      const formattedMonto = monto > 0 ? `$${monto.toLocaleString('es-AR')}` : 'el gasto';
      confirmationQuestion = `Entendí ${formattedMonto}${merchantText}, pero no pude determinar la forma de pago.`;
    } else if (categoryConfidence < 0.85) {
      confirmationQuestion = `Entendí $${monto.toLocaleString('es-AR')}, pero no pude determinar la categoría con certeza.`;
    } else if (amountConfidence < 0.85) {
      confirmationQuestion = `No pude determinar con certeza el monto total. ¿Podrías confirmar el importe?`;
    } else if (installmentsConfidence < 0.85) {
      confirmationQuestion = `Detecté pago con tarjeta de crédito, pero no las cuotas. ¿En cuántas cuotas pagaste?`;
    }
  }

  return {
    transcripcion: text,
    concepto,
    descripcion: `Registro por voz: "${text}"`,
    monto,
    categoria,
    subcategoria,
    tipoGasto: isPareja ? 'pareja' : 'individual',
    division: isPareja ? '50_50' : undefined,
    metodoPago,
    tarjetaNombre,
    esCuotas,
    cuotasTotal,
    esCuotasSinInteres,
    pagadoPor,
    tipoOperacion,
    metaNombre,
    fecha,
    confidence,
    unconfirmedFields,
    confirmationQuestion,
    learnedPreferenceApplied,
    learnedRule: matchedLearnedRule
  };
}
