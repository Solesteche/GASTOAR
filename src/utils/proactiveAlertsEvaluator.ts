// src/utils/proactiveAlertsEvaluator.ts
// Evaluador puro de alertas proactivas de flujo de caja y vencimientos (compatible con navegador y Node.js)

export type ProactiveAlertType = 'low_balance_drop' | 'insufficient_for_due' | 'negative_balance';

export interface ProactiveScheduledItem {
  id: string;
  label: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  type: 'expense' | 'income';
  emoji?: string;
  category?: string;
  sourceType?: 'vencimiento' | 'cuota' | 'simulated';
}

export interface ProactiveAlertSnapshot {
  currentBalance: number;
  avgDailyExpense: number;
  monthlyIncome: number;
  paydays: number[];
  lowBalanceThreshold: number;
  scheduledCommitments: ProactiveScheduledItem[];
  enableLowBalanceAlerts?: boolean;
  enableDueShortfallAlerts?: boolean;
  todayStr?: string; // YYYY-MM-DD in user's local timezone
}

export interface ProactivePushAlert {
  key: string;
  type: ProactiveAlertType;
  severity: 'critical' | 'warning';
  title: string;
  body: string;
  daysUntil: number;
  date: string;
  amount?: number;
  shortfall?: number;
  url: string;
  tag: string;
}

const DAY_NAMES_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_NAMES_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function formatArs(amount: number): string {
  const abs = Math.round(Math.abs(amount));
  const prefix = amount < 0 ? '-$' : '$';
  return `${prefix}${abs.toLocaleString('es-AR')}`;
}

/**
 * Computes YYYY-MM-DD in Argentina timezone (UTC-3) by default on server, or explicit local Date
 */
export function getLocalDateStr(date: Date = new Date(), tzOffsetMinutes?: number): string {
  if (typeof tzOffsetMinutes === 'number') {
    const shifted = new Date(date.getTime() + tzOffsetMinutes * 60000);
    const y = shifted.getUTCFullYear();
    const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const d = String(shifted.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToDateStr(baseDateStr: string, addDays: number): {
  dateStr: string;
  dayOfMonth: number;
  dayOfWeek: number;
  dayLabel: string;
} {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + addDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const dow = dt.getUTCDay();
  const dom = dt.getUTCDate();
  return {
    dateStr: `${yy}-${mm}-${dd}`,
    dayOfMonth: dom,
    dayOfWeek: dow,
    dayLabel: `${DAY_NAMES_SHORT[dow]} ${dom} ${MONTH_NAMES_SHORT[dt.getUTCMonth()]}`,
  };
}

/**
 * Evaluates proactive financial alerts from a user's snapshot.
 * Runs identically in browser (live UI + SW) and Node.js server (background Web Push).
 */
export function evaluateProactiveAlerts(
  snapshot: ProactiveAlertSnapshot,
  horizonDays = 30
): ProactivePushAlert[] {
  const alerts: ProactivePushAlert[] = [];
  const todayStr = snapshot.todayStr || getLocalDateStr(new Date());
  const threshold = Number(snapshot.lowBalanceThreshold ?? 50000);
  const enableLowBalance = snapshot.enableLowBalanceAlerts !== false;
  const enableDueShortfall = snapshot.enableDueShortfallAlerts !== false;
  const paydays = Array.isArray(snapshot.paydays) && snapshot.paydays.length > 0 ? snapshot.paydays : [1, 15];
  const avgDailyExpense = Math.max(0, Number(snapshot.avgDailyExpense || 0));
  const monthlyIncome = Math.max(0, Number(snapshot.monthlyIncome || 0));
  const commitments = Array.isArray(snapshot.scheduledCommitments) ? snapshot.scheduledCommitments : [];

  let runningBalance = Number(snapshot.currentBalance || 0);
  let lowBalanceAlertAdded = false;
  let negativeBalanceAlertAdded = false;
  const alertedDueIds = new Set<string>();

  for (let i = 0; i < horizonDays; i++) {
    const dayInfo = addDaysToDateStr(todayStr, i);
    const dayItems = commitments.filter(c => c.dueDate === dayInfo.dateStr);

    const scheduledIncome = dayItems
      .filter(c => c.type === 'income')
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const isPayday = paydays.includes(dayInfo.dayOfMonth);
    const estimatedPaydayIncome = isPayday ? monthlyIncome / paydays.length : 0;
    const balanceWithIncome = runningBalance + scheduledIncome + estimatedPaydayIncome;

    // Check individual expense bills/cuotas in next 7 days
    const expenseItems = dayItems.filter(c => c.type === 'expense' && Number(c.amount || 0) > 0);
    let balanceAfterBills = balanceWithIncome;

    for (const bill of expenseItems) {
      const billAmt = Number(bill.amount || 0);
      const nextAfterBill = balanceAfterBills - billAmt;

      if (enableDueShortfall && i <= 7 && nextAfterBill < 0 && !alertedDueIds.has(bill.id)) {
        alertedDueIds.add(bill.id);
        const shortfall = Math.abs(Math.round(nextAfterBill));
        const whenTitle =
          i === 0
            ? `Hoy vence ${bill.label} y no te alcanza`
            : i === 1
              ? `Mañana vence ${bill.label} y no te alcanza`
              : `En ${i} días vence ${bill.label} y no te alcanza`;

        const whenText = i === 0 ? 'hoy' : i === 1 ? 'mañana' : `el ${dayInfo.dayLabel}`;
        alerts.push({
          key: `due_shortfall:${bill.id}:${dayInfo.dateStr}`,
          type: 'insufficient_for_due',
          severity: i <= 1 ? 'critical' : 'warning',
          title: whenTitle,
          body: `Vence ${whenText} por ${formatArs(billAmt)} y te faltarían ${formatArs(shortfall)} según tu saldo proyectado.`,
          daysUntil: i,
          date: dayInfo.dateStr,
          amount: billAmt,
          shortfall,
          url: '/vencimientos',
          tag: `gastoar-due-shortfall-${bill.id}`,
        });
      }

      balanceAfterBills = nextAfterBill;
    }

    const isWeekend = dayInfo.dayOfWeek === 0 || dayInfo.dayOfWeek === 6;
    const variableSpend = avgDailyExpense * (isWeekend ? 1.2 : 1.0);
    runningBalance = balanceAfterBills - variableSpend;

    // Check drop below configured lowBalanceThreshold (default $50.000)
    if (enableLowBalance && threshold > 0 && !lowBalanceAlertAdded && runningBalance < threshold) {
      lowBalanceAlertAdded = true;
      const title =
        i === 0
          ? `Tu saldo actual está por debajo de ${formatArs(threshold)}`
          : i === 1
            ? `Mañana tu saldo baja de ${formatArs(threshold)}`
            : `En ${i} días tu saldo baja de ${formatArs(threshold)}`;

      const body =
        i === 0
          ? `Tenés ${formatArs(runningBalance)} disponibles hoy. Revisá tus próximos vencimientos para no quedar en rojo.`
          : `Para el ${dayInfo.dayLabel} tu saldo proyectado sería de ${formatArs(runningBalance)}. Ajustá gastos o sumá un ingreso.`;

      alerts.push({
        key: `low_drop:${threshold}:${dayInfo.dateStr}`,
        type: 'low_balance_drop',
        severity: runningBalance <= 0 || i <= 3 ? 'critical' : 'warning',
        title,
        body,
        daysUntil: i,
        date: dayInfo.dateStr,
        amount: Math.round(runningBalance),
        url: '/flujo-caja',
        tag: 'gastoar-low-balance-drop',
      });
    }

    // Check negative balance crossover in next 14 days (if not already covered at same day by threshold=0)
    if (!negativeBalanceAlertAdded && i > 0 && i <= 14 && runningBalance <= 0 && (!lowBalanceAlertAdded || threshold <= 0)) {
      negativeBalanceAlertAdded = true;
      alerts.push({
        key: `negative:${dayInfo.dateStr}`,
        type: 'negative_balance',
        severity: 'critical',
        title:
          i === 1
            ? 'Mañana tu saldo proyectado entra en negativo'
            : `En ${i} días tu saldo proyectado entra en negativo`,
        body: `Para el ${dayInfo.dayLabel} proyectás ${formatArs(runningBalance)}. Revisá el calendario de tensión para anticiparte.`,
        daysUntil: i,
        date: dayInfo.dateStr,
        amount: Math.round(runningBalance),
        url: '/flujo-caja',
        tag: 'gastoar-negative-balance',
      });
    }
  }

  // Sort: critical first, then closest daysUntil
  alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
    return a.daysUntil - b.daysUntil;
  });

  return alerts;
}
