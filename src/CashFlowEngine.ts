// CashFlowEngine.ts
// Motor de Proyección de Flujo de Caja — GastoAR
// Calcula cuánto dinero va a tener el usuario en los próximos N días,
// cuánto puede gastar hoy, el calendario mensual de tensión y alertas proactivas.

import { Transaction, Vencimiento } from './types';
import { getInstallmentPlanDetails } from './utils/installmentCalculations';
import {
  ProactiveAlertSnapshot,
  ProactivePushAlert,
  evaluateProactiveAlerts,
  getLocalDateStr,
} from './utils/proactiveAlertsEvaluator';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface RecurringPattern {
  category: string;
  averageMonthly: number;   // gasto mensual promedio en esta categoría
  frequency: 'daily' | 'weekly' | 'monthly';
  confidence: number;       // 0–1, qué tan seguro es el patrón
}

export interface ScheduledPayment {
  id: string;
  label: string;
  amount: number;
  dueDate: string;         // YYYY-MM-DD
  type: 'expense' | 'income';
  category: string;
  isRecurring: boolean;
  emoji: string;
  sourceType?: 'vencimiento' | 'cuota' | 'simulated';
}

export interface DayProjection {
  date: string;            // YYYY-MM-DD
  dayLabel: string;        // "Lun 15 Sep"
  balance: number;         // saldo proyectado al final del día
  dailyExpense: number;    // gasto estimado del día
  dailyIncome: number;     // ingreso esperado ese día
  scheduledPayments: ScheduledPayment[];
  isCritical: boolean;     // saldo peligrosamente bajo
  isPayday: boolean;       // día de cobro
  netFlow: number;         // ingresos - gastos del día
}

export interface CashFlowProjection {
  days: DayProjection[];
  currentBalance: number;
  projectedBalanceIn7Days: number;
  projectedBalanceIn15Days: number;
  projectedBalanceIn30Days: number;
  criticalDays: DayProjection[];
  nextPayday?: string;
  averageDailyExpense: number;
  daysUntilZero: number | null;   // null si nunca llega a 0 en el rango
  alerts: CashFlowAlert[];
  generatedAt: number;
}

export interface CashFlowAlert {
  type: 'critical_balance' | 'large_expense_ahead' | 'income_expected' | 'burn_rate_high';
  message: string;
  date?: string;
  amount?: number;
  severity: 'high' | 'medium' | 'low';
}

export interface SafeToSpendResult {
  dailySafeSpend: number;
  freeAvailable: number;
  currentBalance: number;
  committedTotal: number;
  committedVencimientos: number;
  committedCuotas: number;
  commitmentItems: ScheduledPayment[];
  nextPaydayDate: string;
  nextPaydayLabel: string;
  daysUntilPayday: number;
  detectedPaydays: number[];
  isCustomPayday: boolean;
  isOvercommitted: boolean;
  shortfallAmount: number;
}

export type TensionLevel = 'safe' | 'warning' | 'critical' | 'past';

export interface TensionCalendarDay {
  date: string;            // YYYY-MM-DD
  dayNumber: number;       // 1..31
  dayOfWeek: number;       // 0..6 (Dom..Sáb)
  dayLabel: string;
  isToday: boolean;
  isPast: boolean;
  isPayday: boolean;
  balance: number;
  dailyExpense: number;
  dailyIncome: number;
  scheduledPayments: ScheduledPayment[];
  tension: TensionLevel;
  tensionReason: string;
}

export interface TensionWeekSummary {
  weekIndex: number;
  rangeLabel: string;
  worstTension: Exclude<TensionLevel, 'past'> | 'past';
  minBalance: number;
  criticalDaysCount: number;
  warningDaysCount: number;
  commitmentsTotal: number;
}

export interface TensionCalendarMonth {
  year: number;
  month: number;           // 0-indexed
  monthLabel: string;      // "Diciembre 2026"
  days: TensionCalendarDay[];
  leadingEmptyCells: number; // Mon-first grid offset (0=Lun .. 6=Dom)
  weeks: TensionWeekSummary[];
  safeDaysCount: number;
  warningDaysCount: number;
  criticalDaysCount: number;
  lowestDay: TensionCalendarDay | null;
  tightestWeek: TensionWeekSummary | null;
  yellowThreshold: number;
  redThreshold: number;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_NAMES_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTH_NAMES_FULL = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const LOW_BALANCE_THRESHOLD = 0.15;    // 15% del ingreso mensual
const CRITICAL_BALANCE_THRESHOLD = 0.05; // 5% del ingreso mensual

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function normalizeText(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// ─── Motor ────────────────────────────────────────────────────────────────────

export class CashFlowEngine {

  /**
   * Calcula la proyección de flujo de caja para los próximos N días
   */
  static calculate(
    transactions: Transaction[],
    currentBalance: number,
    scheduledPayments: ScheduledPayment[],
    daysAhead = 30,
    customPaydayDay?: number | null,
  ): CashFlowProjection {

    const now = new Date();

    // 1. Analizar patrones de gasto de los últimos 60 días
    const patterns = CashFlowEngine.analyzePatterns(transactions);
    const avgDailyExpense = patterns.reduce((s, p) => s + p.averageMonthly / 30, 0);

    // 2. Estimar ingreso mensual
    const monthlyIncome = CashFlowEngine.estimateMonthlyIncome(transactions);
    const criticalThreshold = monthlyIncome * CRITICAL_BALANCE_THRESHOLD;

    // 3. Detectar día de pago habitual (o usar personalizado)
    const detected = CashFlowEngine.detectPaydays(transactions);
    const paydays = customPaydayDay && customPaydayDay >= 1 && customPaydayDay <= 31
      ? [customPaydayDay]
      : detected;

    // 4. Generar días proyectados
    const days: DayProjection[] = [];
    let runningBalance = currentBalance;

    for (let i = 0; i < daysAhead; i++) {
      const date = new Date(now);
      date.setDate(now.getDate() + i);
      const dateStr = toDateStr(date);
      const dayName = DAY_NAMES[date.getDay()];
      const dayLabel = `${dayName} ${date.getDate()} ${MONTH_NAMES_SHORT[date.getMonth()]}`;

      // Pagos programados para este día
      const dayScheduled = scheduledPayments.filter(p => p.dueDate === dateStr);
      const scheduledExpense = dayScheduled
        .filter(p => p.type === 'expense')
        .reduce((s, p) => s + p.amount, 0);
      const scheduledIncome = dayScheduled
        .filter(p => p.type === 'income')
        .reduce((s, p) => s + p.amount, 0);

      // ¿Es día de cobro?
      const isPayday = paydays.includes(date.getDate());

      // Ingreso esperado (solo a partir de mañana si ya pasó el cobro de hoy o si i > 0)
      const estimatedDailyIncome = isPayday && i > 0 ? (monthlyIncome / paydays.length) : 0;
      const totalIncome = scheduledIncome + estimatedDailyIncome;

      // Gasto estimado del día
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      const weekendMultiplier = isWeekend ? 1.2 : 1.0;
      const estimatedDailyExpense = avgDailyExpense * weekendMultiplier;
      const totalExpense = scheduledExpense + estimatedDailyExpense;

      runningBalance = runningBalance + totalIncome - totalExpense;

      days.push({
        date: dateStr,
        dayLabel,
        balance: Math.round(runningBalance),
        dailyExpense: Math.round(totalExpense),
        dailyIncome: Math.round(totalIncome),
        scheduledPayments: dayScheduled,
        isCritical: runningBalance < criticalThreshold || runningBalance <= 0,
        isPayday: isPayday || scheduledIncome > 0,
        netFlow: Math.round(totalIncome - totalExpense),
      });
    }

    // 5. Calcular métricas
    const criticalDays = days.filter(d => d.isCritical);
    const daysUntilZeroIdx = days.findIndex(d => d.balance <= 0);

    // 6. Próximo día de cobro
    const nextPayday = days.find((d, idx) => idx > 0 && d.isPayday)?.date || days.find(d => d.isPayday)?.date;

    // 7. Generar alertas
    const alerts = CashFlowEngine.generateAlerts(
      days, currentBalance, monthlyIncome, avgDailyExpense,
    );

    return {
      days,
      currentBalance,
      projectedBalanceIn7Days:  days[Math.min(6, days.length - 1)]?.balance  ?? currentBalance,
      projectedBalanceIn15Days: days[Math.min(14, days.length - 1)]?.balance ?? currentBalance,
      projectedBalanceIn30Days: days[Math.min(29, days.length - 1)]?.balance ?? currentBalance,
      criticalDays,
      nextPayday,
      averageDailyExpense: Math.round(avgDailyExpense),
      daysUntilZero: daysUntilZeroIdx === -1 ? null : daysUntilZeroIdx,
      alerts,
      generatedAt: Date.now(),
    };
  }

  /**
   * Convierte cuotas pendientes futuras en ScheduledPayment[] evitando duplicar tarjetas ya cargadas en vencimientos
   */
  static cuotasToScheduled(
    transactions: Transaction[],
    existingVencimientos: Vencimiento[] = [],
  ): ScheduledPayment[] {
    const todayStr = toDateStr(new Date());
    const cardVencimientos = (existingVencimientos || []).filter(v => {
      if (!v || v.isPaid || v.deletedAt) return false;
      const cat = normalizeText(v.cat || '');
      const title = normalizeText(v.title || '');
      return cat.includes('tarjet') || title.includes('visa') || title.includes('master') || title.includes('amex') || title.includes('tarjeta');
    });

    const items: ScheduledPayment[] = [];

    for (const tx of transactions || []) {
      if (!tx || tx.deletedAt || tx.tipoTransaccion === 'ingreso') continue;
      if (!(tx.esCuotas || (tx.cuotasTotal && tx.cuotasTotal > 1))) continue;

      const details = getInstallmentPlanDetails(tx);
      const cardNorm = normalizeText(tx.tarjetaNombre || '');

      for (const q of details.schedule) {
        if (q.isPaid || q.dueDate < todayStr) continue;

        // Evitar doble conteo si ya existe un vencimiento de resumen para la misma tarjeta en el mismo mes
        const coveredByCardVencimiento = cardVencimientos.some(v => {
          const vMonth = (v.dueDate || '').slice(0, 7);
          if (vMonth !== q.monthKey) return false;
          if (Number(v.amount || 0) < q.amount) return false;
          const vName = normalizeText(`${v.title || ''} ${v.provider || ''}`);
          if (!cardNorm) return true;
          return vName.includes(cardNorm) || cardNorm.split(' ').some(w => w.length > 3 && vName.includes(w));
        });

        if (coveredByCardVencimiento) continue;

        items.push({
          id: `cuota-${tx.id}-${q.cuotaNum}`,
          label: `${tx.concepto || 'Cuota'} (${q.cuotaNum}/${q.cuotasTotal})`,
          amount: Math.round(q.amount),
          dueDate: q.dueDate,
          type: 'expense',
          category: tx.tarjetaNombre || tx.categoria || 'Cuotas',
          isRecurring: false,
          emoji: '💳',
          sourceType: 'cuota',
        });
      }
    }

    return items;
  }

  /**
   * Unifica vencimientos impagos + cuotas pendientes + simulaciones
   */
  static collectAllCommitments(
    transactions: Transaction[],
    vencimientos: Vencimiento[] = [],
    extraScheduled: ScheduledPayment[] = [],
  ): ScheduledPayment[] {
    const fromVencimientos = CashFlowEngine.vencimientosToScheduled(vencimientos);
    const fromCuotas = CashFlowEngine.cuotasToScheduled(transactions, vencimientos);
    return [...fromVencimientos, ...fromCuotas, ...extraScheduled];
  }

  /**
   * Determina la próxima fecha exacta de cobro estrictamente posterior a hoy
   */
  static getNextPayday(
    transactions: Transaction[],
    customPaydayDay?: number | null,
    now: Date = new Date(),
  ): {
    nextPaydayDate: string;
    nextPaydayLabel: string;
    daysUntilPayday: number;
    detectedPaydays: number[];
    isCustomPayday: boolean;
  } {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const detectedPaydays = CashFlowEngine.detectPaydays(transactions);
    const isCustomPayday = Boolean(customPaydayDay && customPaydayDay >= 1 && customPaydayDay <= 31);
    const candidateDays = isCustomPayday ? [Number(customPaydayDay)] : detectedPaydays;

    let earliestDate: Date | null = null;

    for (const dayOfMonth of candidateDays) {
      for (let monthOffset = 0; monthOffset <= 2; monthOffset++) {
        const y = today.getFullYear();
        const m = today.getMonth() + monthOffset;
        const maxDaysInMonth = new Date(y, m + 1, 0).getDate();
        const clampedDay = Math.min(Math.max(1, dayOfMonth), maxDaysInMonth);
        const candidate = new Date(y, m, clampedDay);
        if (candidate.getTime() > today.getTime()) {
          if (!earliestDate || candidate.getTime() < earliestDate.getTime()) {
            earliestDate = candidate;
          }
          break;
        }
      }
    }

    if (!earliestDate) {
      earliestDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    }

    const diffDays = Math.max(1, Math.round((earliestDate.getTime() - today.getTime()) / 86400000));
    const nextPaydayDate = toDateStr(earliestDate);
    const nextPaydayLabel = `${earliestDate.getDate()} ${MONTH_NAMES_SHORT[earliestDate.getMonth()]}`;

    return {
      nextPaydayDate,
      nextPaydayLabel,
      daysUntilPayday: diffDays,
      detectedPaydays,
      isCustomPayday,
    };
  }

  /**
   * 1) "Podés gastar hoy":
   * Resta del saldo disponible lo que ya comprometiste (vencimientos y cuotas hasta el próximo cobro)
   * y lo divide por los días que quedan hasta cobrar.
   */
  static calculateSafeToSpendToday(
    transactions: Transaction[],
    currentBalance: number,
    vencimientos: Vencimiento[] = [],
    options?: {
      customPaydayDay?: number | null;
      extraScheduled?: ScheduledPayment[];
    },
  ): SafeToSpendResult {
    const now = new Date();
    const todayStr = toDateStr(now);
    const paydayInfo = CashFlowEngine.getNextPayday(transactions, options?.customPaydayDay, now);
    const allCommitments = CashFlowEngine.collectAllCommitments(
      transactions,
      vencimientos,
      options?.extraScheduled || [],
    );

    // Compromisos vigentes entre hoy y el día previo al próximo cobro
    const commitmentItems = allCommitments
      .filter(c => c.type === 'expense' && c.dueDate >= todayStr && c.dueDate < paydayInfo.nextPaydayDate && c.amount > 0)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const committedVencimientos = commitmentItems
      .filter(c => c.sourceType !== 'cuota')
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const committedCuotas = commitmentItems
      .filter(c => c.sourceType === 'cuota')
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const committedTotal = Math.round(committedVencimientos + committedCuotas);
    const freeAvailable = Math.round(currentBalance - committedTotal);
    const dailySafeSpend = freeAvailable > 0
      ? Math.floor(freeAvailable / paydayInfo.daysUntilPayday)
      : 0;

    return {
      dailySafeSpend,
      freeAvailable,
      currentBalance: Math.round(currentBalance),
      committedTotal,
      committedVencimientos: Math.round(committedVencimientos),
      committedCuotas: Math.round(committedCuotas),
      commitmentItems,
      nextPaydayDate: paydayInfo.nextPaydayDate,
      nextPaydayLabel: paydayInfo.nextPaydayLabel,
      daysUntilPayday: paydayInfo.daysUntilPayday,
      detectedPaydays: paydayInfo.detectedPaydays,
      isCustomPayday: paydayInfo.isCustomPayday,
      isOvercommitted: freeAvailable < 0,
      shortfallAmount: freeAvailable < 0 ? Math.abs(freeAvailable) : 0,
    };
  }

  /**
   * 2) "Calendario de tensión" mensual:
   * Pinta cada día del mes en verde, amarillo o rojo según el saldo proyectado
   * y resume por semana en qué semana se ajusta/ahorca el presupuesto.
   */
  static buildTensionCalendar(
    transactions: Transaction[],
    currentBalance: number,
    scheduledPayments: ScheduledPayment[],
    year: number,
    month: number, // 0-indexed
    options?: {
      lowBalanceThreshold?: number;
      customPaydayDay?: number | null;
    },
  ): TensionCalendarMonth {
    const now = new Date();
    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayStr = toDateStr(todayDate);

    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0);
    const totalDaysInMonth = monthEnd.getDate();

    const diffFromTodayToMonthEnd = Math.ceil((monthEnd.getTime() - todayDate.getTime()) / 86400000) + 2;
    const daysAhead = Math.max(35, Math.min(120, diffFromTodayToMonthEnd));

    const projection = CashFlowEngine.calculate(
      transactions,
      currentBalance,
      scheduledPayments,
      daysAhead,
      options?.customPaydayDay,
    );

    const monthlyIncome = CashFlowEngine.estimateMonthlyIncome(transactions);
    const userThreshold = Number(options?.lowBalanceThreshold ?? 50000);
    const yellowThreshold = Math.max(
      userThreshold,
      Math.round(monthlyIncome * LOW_BALANCE_THRESHOLD),
      Math.round(projection.averageDailyExpense * 4),
    );
    const redThreshold = Math.max(
      0,
      Math.min(
        Math.round(userThreshold * 0.4),
        Math.round(monthlyIncome * CRITICAL_BALANCE_THRESHOLD),
      ),
    );

    const projMap = new Map<string, DayProjection>();
    projection.days.forEach(d => projMap.set(d.date, d));

    const days: TensionCalendarDay[] = [];
    let safeDaysCount = 0;
    let warningDaysCount = 0;
    let criticalDaysCount = 0;

    for (let dayNum = 1; dayNum <= totalDaysInMonth; dayNum++) {
      const dt = new Date(year, month, dayNum);
      const dateStr = toDateStr(dt);
      const dow = dt.getDay();
      const dayLabel = `${DAY_NAMES[dow]} ${dayNum} ${MONTH_NAMES_SHORT[month]}`;
      const isToday = dateStr === todayStr;
      const isPast = dateStr < todayStr;
      const proj = projMap.get(dateStr);

      if (isPast) {
        const pastScheduled = scheduledPayments.filter(p => p.dueDate === dateStr);
        days.push({
          date: dateStr,
          dayNumber: dayNum,
          dayOfWeek: dow,
          dayLabel,
          isToday: false,
          isPast: true,
          isPayday: false,
          balance: Math.round(currentBalance),
          dailyExpense: 0,
          dailyIncome: 0,
          scheduledPayments: pastScheduled,
          tension: 'past',
          tensionReason: 'Día ya transcurrido',
        });
        continue;
      }

      const balance = proj ? proj.balance : Math.round(currentBalance);
      const dailyExpense = proj ? proj.dailyExpense : 0;
      const dailyIncome = proj ? proj.dailyIncome : 0;
      const dayScheduled = proj ? proj.scheduledPayments : scheduledPayments.filter(p => p.dueDate === dateStr);
      const isPayday = proj ? proj.isPayday : false;

      let tension: Exclude<TensionLevel, 'past'> = 'safe';
      let tensionReason = 'Margen holgado para cubrir tus gastos.';

      if (balance <= 0 || balance < redThreshold) {
        tension = 'critical';
        criticalDaysCount++;
        tensionReason = balance <= 0
          ? 'Saldo proyectado en negativo. Posible falta de fondos.'
          : 'Saldo por debajo del mínimo crítico de seguridad.';
      } else if (balance <= yellowThreshold) {
        tension = 'warning';
        warningDaysCount++;
        tensionReason = 'Margen ajustado: evitá gastos variables extra.';
      } else {
        tension = 'safe';
        safeDaysCount++;
      }

      days.push({
        date: dateStr,
        dayNumber: dayNum,
        dayOfWeek: dow,
        dayLabel,
        isToday,
        isPast: false,
        isPayday,
        balance,
        dailyExpense,
        dailyIncome,
        scheduledPayments: dayScheduled,
        tension,
        tensionReason,
      });
    }

    // Lunes=0 .. Domingo=6
    const firstDow = monthStart.getDay();
    const leadingEmptyCells = (firstDow + 6) % 7;

    // Agrupar por semanas del calendario (Lun-Dom)
    const weeks: TensionWeekSummary[] = [];
    const totalGridCells = leadingEmptyCells + days.length;
    const totalWeeks = Math.ceil(totalGridCells / 7);

    for (let w = 0; w < totalWeeks; w++) {
      const sliceStart = Math.max(0, w * 7 - leadingEmptyCells);
      const sliceEnd = Math.min(days.length, (w + 1) * 7 - leadingEmptyCells);
      const weekDays = days.slice(sliceStart, sliceEnd);
      if (weekDays.length === 0) continue;

      const futureWeekDays = weekDays.filter(d => !d.isPast);
      const firstDay = weekDays[0].dayNumber;
      const lastDay = weekDays[weekDays.length - 1].dayNumber;
      const rangeLabel = firstDay === lastDay
        ? `${firstDay} ${MONTH_NAMES_SHORT[month]}`
        : `${firstDay}–${lastDay} ${MONTH_NAMES_SHORT[month]}`;

      const critCount = futureWeekDays.filter(d => d.tension === 'critical').length;
      const warnCount = futureWeekDays.filter(d => d.tension === 'warning').length;
      const minBalance = futureWeekDays.length > 0
        ? Math.min(...futureWeekDays.map(d => d.balance))
        : weekDays[weekDays.length - 1].balance;

      const commitmentsTotal = weekDays.reduce(
        (sum, d) => sum + d.scheduledPayments.filter(p => p.type === 'expense').reduce((s, p) => s + p.amount, 0),
        0,
      );

      let worstTension: TensionWeekSummary['worstTension'] = 'past';
      if (futureWeekDays.length > 0) {
        worstTension = critCount > 0 ? 'critical' : warnCount > 0 ? 'warning' : 'safe';
      }

      weeks.push({
        weekIndex: w + 1,
        rangeLabel,
        worstTension,
        minBalance,
        criticalDaysCount: critCount,
        warningDaysCount: warnCount,
        commitmentsTotal: Math.round(commitmentsTotal),
      });
    }

    const futureDays = days.filter(d => !d.isPast);
    const lowestDay = futureDays.length > 0
      ? [...futureDays].sort((a, b) => a.balance - b.balance)[0]
      : null;

    const activeWeeks = weeks.filter(w => w.worstTension !== 'past');
    const tightestWeek = activeWeeks.length > 0
      ? [...activeWeeks].sort((a, b) => a.minBalance - b.minBalance)[0]
      : null;

    return {
      year,
      month,
      monthLabel: `${MONTH_NAMES_FULL[month]} ${year}`,
      days,
      leadingEmptyCells,
      weeks,
      safeDaysCount,
      warningDaysCount,
      criticalDaysCount,
      lowestDay,
      tightestWeek,
      yellowThreshold,
      redThreshold,
    };
  }

  /**
   * Construye el snapshot liviano para evaluar y sincronizar Alertas Push Proactivas
   */
  static buildProactiveSnapshot(
    transactions: Transaction[],
    currentBalance: number,
    vencimientos: Vencimiento[] = [],
    lowBalanceThreshold = 50000,
    options?: {
      customPaydayDay?: number | null;
      enableLowBalanceAlerts?: boolean;
      enableDueShortfallAlerts?: boolean;
    },
  ): ProactiveAlertSnapshot {
    const patterns = CashFlowEngine.analyzePatterns(transactions);
    const avgDailyExpense = patterns.reduce((s, p) => s + p.averageMonthly / 30, 0);
    const monthlyIncome = CashFlowEngine.estimateMonthlyIncome(transactions);
    const detected = CashFlowEngine.detectPaydays(transactions);
    const paydays = options?.customPaydayDay && options.customPaydayDay >= 1 && options.customPaydayDay <= 31
      ? [options.customPaydayDay]
      : detected;
    const scheduledCommitments = CashFlowEngine.collectAllCommitments(transactions, vencimientos);

    return {
      currentBalance: Math.round(currentBalance),
      avgDailyExpense: Math.round(avgDailyExpense),
      monthlyIncome: Math.round(monthlyIncome),
      paydays,
      lowBalanceThreshold: Number(lowBalanceThreshold ?? 50000),
      scheduledCommitments,
      enableLowBalanceAlerts: options?.enableLowBalanceAlerts ?? true,
      enableDueShortfallAlerts: options?.enableDueShortfallAlerts ?? true,
      todayStr: getLocalDateStr(new Date()),
    };
  }

  static evaluateProactivePushAlerts(
    transactions: Transaction[],
    currentBalance: number,
    vencimientos: Vencimiento[] = [],
    lowBalanceThreshold = 50000,
    options?: {
      customPaydayDay?: number | null;
      enableLowBalanceAlerts?: boolean;
      enableDueShortfallAlerts?: boolean;
    },
  ): ProactivePushAlert[] {
    const snapshot = CashFlowEngine.buildProactiveSnapshot(
      transactions,
      currentBalance,
      vencimientos,
      lowBalanceThreshold,
      options,
    );
    return evaluateProactiveAlerts(snapshot, 30);
  }

  /**
   * Analiza patrones de gasto de los últimos 60 días
   */
  private static analyzePatterns(transactions: Transaction[]): RecurringPattern[] {
    const now = new Date();
    const sixtyDaysAgo = new Date(now);
    sixtyDaysAgo.setDate(now.getDate() - 60);
    const cutoffStr = toDateStr(sixtyDaysAgo);

    const recent = (transactions || []).filter(
      t => t && !t.deletedAt && t.tipoTransaccion !== 'ingreso' && t.fecha >= cutoffStr
    );

    const byCat: Record<string, number> = {};
    recent.forEach(t => {
      byCat[t.categoria] = (byCat[t.categoria] || 0) + t.monto;
    });

    return Object.entries(byCat).map(([category, total60Days]) => ({
      category,
      averageMonthly: (total60Days / 60) * 30,
      frequency: 'monthly' as const,
      confidence: Math.min(1, recent.filter(t => t.categoria === category).length / 10),
    }));
  }

  /**
   * Estima el ingreso mensual de los últimos 2 meses
   */
  static estimateMonthlyIncome(transactions: Transaction[]): number {
    const now = new Date();
    const sixtyDaysAgo = new Date(now);
    sixtyDaysAgo.setDate(now.getDate() - 60);
    const cutoffStr = toDateStr(sixtyDaysAgo);

    const totalIncome = (transactions || [])
      .filter(t => t && !t.deletedAt && t.tipoTransaccion === 'ingreso' && t.fecha >= cutoffStr)
      .reduce((s, t) => s + t.monto, 0);

    return totalIncome / 2; // promedio mensual de 2 meses
  }

  /**
   * Detecta el/los días de cobro habituales
   */
  static detectPaydays(transactions: Transaction[]): number[] {
    const incomeDays = (transactions || [])
      .filter(t => t && !t.deletedAt && t.tipoTransaccion === 'ingreso' && t.monto > 10000 && t.fecha)
      .map(t => new Date(t.fecha + 'T00:00:00').getDate())
      .filter(d => !isNaN(d) && d >= 1 && d <= 31);

    if (incomeDays.length === 0) return [1, 15]; // fallback

    // Agrupar por día del mes y encontrar los más frecuentes
    const freq: Record<number, number> = {};
    incomeDays.forEach(d => { freq[d] = (freq[d] || 0) + 1; });

    const sorted = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([day]) => parseInt(day, 10));

    return sorted.length > 0 ? sorted : [1];
  }

  /**
   * Genera alertas inteligentes sobre el flujo de caja
   */
  private static generateAlerts(
    days: DayProjection[],
    currentBalance: number,
    monthlyIncome: number,
    avgDailyExpense: number,
  ): CashFlowAlert[] {
    const alerts: CashFlowAlert[] = [];
    const ars = (n: number) => (n < 0 ? '-$\u00A0' : '$\u00A0') + Math.round(Math.abs(n)).toLocaleString('es-AR');

    // Tasa de quema alta
    if (monthlyIncome > 0) {
      const burnRate = (avgDailyExpense * 30) / monthlyIncome;
      if (burnRate > 0.9) {
        alerts.push({
          type: 'burn_rate_high',
          message: `Estás gastando el ${Math.round(burnRate * 100)}% de tu ingreso mensual. Quedan pocos márgenes de ahorro.`,
          severity: 'high',
        });
      }
    }

    // Saldo crítico en los próximos 15 días
    const criticalIn15 = days.slice(0, 15).find(d => d.isCritical);
    if (criticalIn15) {
      alerts.push({
        type: 'critical_balance',
        message: `Tu saldo podría bajar a ${ars(criticalIn15.balance)} el ${criticalIn15.dayLabel}. Considerá reducir gastos variables.`,
        date: criticalIn15.date,
        amount: criticalIn15.balance,
        severity: 'high',
      });
    }

    // Gasto grande programado
    const bigPayment = days
      .slice(0, 30)
      .flatMap(d => d.scheduledPayments)
      .filter(p => p.type === 'expense' && p.amount > (avgDailyExpense * 5))
      .sort((a, b) => b.amount - a.amount)[0];

    if (bigPayment) {
      alerts.push({
        type: 'large_expense_ahead',
        message: `${bigPayment.label} de ${ars(bigPayment.amount)} vence el ${bigPayment.dueDate}. Reservá los fondos.`,
        date: bigPayment.dueDate,
        amount: bigPayment.amount,
        severity: 'medium',
      });
    }

    // Ingreso esperado
    const nextIncome = days.slice(0, 30).find((d, idx) => idx > 0 && d.isPayday && d.dailyIncome > 0);
    if (nextIncome) {
      alerts.push({
        type: 'income_expected',
        message: `Ingreso estimado de ${ars(nextIncome.dailyIncome)} el ${nextIncome.dayLabel}.`,
        date: nextIncome.date,
        amount: nextIncome.dailyIncome,
        severity: 'low',
      });
    }

    return alerts;
  }

  /**
   * Convierte pagos de vencimientos al formato ScheduledPayment
   */
  static vencimientosToScheduled(
    vencimientos: Array<{
      id: string; icon?: string; title: string; cat?: string;
      amount: number; dueDate: string; isPaid?: boolean; deletedAt?: number;
    }>,
  ): ScheduledPayment[] {
    return (vencimientos || [])
      .filter(v => v && !v.isPaid && !v.deletedAt && v.dueDate)
      .map(v => ({
        id: v.id,
        label: v.title || 'Vencimiento',
        amount: Number(v.amount || 0),
        dueDate: v.dueDate,
        type: 'expense' as const,
        category: v.cat || 'Servicios',
        isRecurring: true,
        emoji: v.icon || '📅',
        sourceType: 'vencimiento' as const,
      }));
  }
}
