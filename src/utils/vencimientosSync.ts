import { Vencimiento } from '../types';
import { convertDueDayToDateStr } from '../services/localNotificationService';
import type { AlertItemCategory, DueAlertItem } from '../components/AlertsSection';

export const DEMO_ALERT_ITEM_IDS = new Set([
  'e1',
  's1',
  's2',
  's3',
  's4',
  'a1',
  'c1',
  'c2',
  'i1',
]);

/**
 * Parses localized Argentine or standard decimal numbers cleanly:
 * - "36.603,73" -> 36603.73
 * - "36603,73" -> 36603.73
 * - "85.000" -> 85000
 * - "36603.73" -> 36603.73
 */
export function parseDueAmount(raw: string | number | undefined): number | undefined {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : undefined;
  }
  if (!raw || typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/[^0-9.,]/g, '').trim();
  if (!cleaned) return undefined;

  let normalized = cleaned;
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    // Decide which is decimal separator by last occurrence
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = cleaned.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = `${parts[0]}.${parts[1]}`;
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasDot) {
    const parts = cleaned.split('.');
    // "85.000" or "1.200.000" -> thousands dots
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && Number(parts[0]) >= 1)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function getEmojiForAlertItem(item: DueAlertItem): string {
  const n = (item.name || '').toLowerCase();
  if (n.includes('luz') || n.includes('edenor') || n.includes('edesur') || n.includes('epec')) return '⚡';
  if (n.includes('agua') || n.includes('aysa')) return '💧';
  if (n.includes('gas') || n.includes('metrogas') || n.includes('naturgy') || n.includes('camuzzi')) return '🔥';
  if (n.includes('internet') || n.includes('wifi') || n.includes('fibertel') || n.includes('flow')) return '🌐';
  if (item.category === 'tarjeta' || n.includes('visa') || n.includes('master') || n.includes('amex')) return '💳';
  if (item.category === 'alquiler' || n.includes('alquiler')) return '🏠';
  if (item.category === 'expensas' || n.includes('expen')) return '🏢';
  if (item.category === 'impuesto') return '🏛️';
  if (item.category === 'suscripcion') return '📺';
  if (item.category === 'salud') return '🩺';
  if (item.category === 'servicio') return '💡';
  return '📅';
}

function getCategoryLabelForAlert(category: AlertItemCategory): string {
  switch (category) {
    case 'tarjeta':
      return 'Tarjeta de crédito';
    case 'alquiler':
      return 'Vivienda';
    case 'expensas':
      return 'Hogar';
    case 'servicio':
      return 'Servicios';
    case 'impuesto':
      return 'Impuestos';
    case 'suscripcion':
      return 'Suscripciones';
    case 'salud':
      return 'Salud';
    default:
      return 'Varios';
  }
}

export function dueAlertItemToVencimiento(item: DueAlertItem): Vencimiento {
  return {
    id: item.id,
    icon: getEmojiForAlertItem(item),
    title: item.name || 'Vencimiento',
    cat: getCategoryLabelForAlert(item.category),
    amount: Number(item.estimatedAmount) || 0,
    dueDate: convertDueDayToDateStr(Number(item.dueDay) || 10),
    isPaid: Boolean(item.paidThisMonth),
    isRecurring: true,
    notes: item.notes,
    provider: item.provider,
    categorySlug: item.category,
    closeDay: item.closeDay,
    paymentCode: item.paymentCode,
    autoDebit: Boolean(item.autoDebit),
    lastDigits: item.lastDigits,
    reminderDaysBeforeDue: item.reminderDaysBeforeDue,
    paidAt: item.paidAt,
    paidMonth: item.paidMonth,
    updatedAt: (item as DueAlertItem & { updatedAt?: number }).updatedAt,
  };
}

export function dueAlertItemsToVencimientos(items: DueAlertItem[]): Vencimiento[] {
  return (items || [])
    .filter((item) => Boolean(item && item.id))
    .map(dueAlertItemToVencimiento)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function vencimientoToDueAlertItem(v: Vencimiento): DueAlertItem {
  const validSlugs = new Set<AlertItemCategory>([
    'tarjeta',
    'alquiler',
    'expensas',
    'servicio',
    'impuesto',
    'suscripcion',
    'salud',
    'otro',
  ]);
  let category: AlertItemCategory = 'otro';
  if (v.categorySlug && validSlugs.has(v.categorySlug as AlertItemCategory)) {
    category = v.categorySlug as AlertItemCategory;
  } else {
    const catLower = (v.cat || '').toLowerCase();
    if (catLower.includes('tarjeta')) category = 'tarjeta';
    else if (catLower.includes('vivienda') || catLower.includes('alquiler')) category = 'alquiler';
    else if (catLower.includes('hogar') || catLower.includes('expen')) category = 'expensas';
    else if (catLower.includes('serv')) category = 'servicio';
    else if (catLower.includes('impuest')) category = 'impuesto';
    else if (catLower.includes('suscrip')) category = 'suscripcion';
    else if (catLower.includes('salud')) category = 'salud';
  }

  const parsedDay = v.dueDate ? parseInt(v.dueDate.split('-')[2] || '10', 10) : 10;
  return {
    id: v.id,
    category,
    name: v.title || 'Vencimiento',
    provider: v.provider || v.cat || 'Proveedor',
    dueDay: Number.isFinite(parsedDay) ? Math.min(31, Math.max(1, parsedDay)) : 10,
    closeDay: v.closeDay,
    estimatedAmount: Number(v.amount) > 0 ? Number(v.amount) : undefined,
    paymentCode: v.paymentCode,
    autoDebit: Boolean(v.autoDebit),
    lastDigits: v.lastDigits,
    reminderDaysBeforeDue: v.reminderDaysBeforeDue ?? 2,
    notes: v.notes,
    paidThisMonth: Boolean(v.isPaid),
    paidAt: v.paidAt,
    paidMonth: v.paidMonth,
  };
}

export function loadSavedDueAlertItems(isDemoMode: boolean): DueAlertItem[] {
  try {
    const saved = localStorage.getItem('gastoar_vencimientos_alerts_v5');
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    if (!isDemoMode) {
      return parsed.filter((it: DueAlertItem) => it && it.id && !DEMO_ALERT_ITEM_IDS.has(it.id));
    }
    return parsed;
  } catch {
    return [];
  }
}
