// /src/CashFlowSection.tsx
// Vista completa de Flujo de Caja:
// 1) "Podés gastar hoy" (saldo - compromisos hasta cobro / días)
// 2) "Calendario de tensión" mensual (verde/amarillo/rojo + resumen semanal)
// 3) "Alertas push proactivas" (configuración en segundo plano + alertas detectadas)
// 4) Curva proyectada a 7 / 15 / 30 días, KPIs reales y agenda de vencimientos/cuotas

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCw,
  Lightbulb,
  ChevronRight,
  Calendar,
  AlertTriangle,
  AlertOctagon,
  CreditCard,
  Lock,
  X,
  CheckCircle2,
  BellRing,
  TrendingUp,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { Transaction, Vencimiento } from './types';
import { CashFlowEngine, ScheduledPayment } from './CashFlowEngine';
import { TensionCalendarView } from './components/TensionCalendarView';
import { ProactivePushSettingsPanel } from './components/ProactivePushSettingsPanel';
import { ProactivePushAlert } from './utils/proactiveAlertsEvaluator';
import {
  LocalNotificationSettings,
  getNotificationSettings,
  saveNotificationSettings,
  getNotificationPermission,
  requestNotificationPermission,
  subscribeToProactiveWebPush,
  unsubscribeFromProactiveWebPush,
  sendTestNotification,
  getActivePushEndpoint,
} from './services/localNotificationService';
import { NOTIF_SETTINGS_EVENT } from './hooks/useVencimientoNotifications';

export interface CashFlowPushState {
  permission: string;
  settings: LocalNotificationSettings;
  isWebPushActive: boolean;
  proactiveAlerts: ProactivePushAlert[];
  onEnablePush: () => Promise<any>;
  onDisablePush: () => Promise<void>;
  onTriggerTest: () => Promise<boolean>;
  onUpdateSettings: (partial: Partial<LocalNotificationSettings>) => void;
}

export interface CashFlowSectionProps {
  transactions: Transaction[];
  currentBalance: number;
  scheduledPayments?: ScheduledPayment[];
  vencimientos?: Vencimiento[];
  initialView?: 'overview' | 'calendar' | 'alerts';
  isPro: boolean;
  onUpgradePro?: () => void;
  isDarkMode?: boolean;
  pushState?: CashFlowPushState;
  ownerKey?: string;
}

const formatCurrencyFlow = (amount: number): string => {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded).toLocaleString('es-AR');
  return rounded < 0 ? `- $ ${formatted}` : `$ ${formatted}`;
};

const formatYAxisTick = (val: number): string => {
  if (val === 0) return '$ 0';
  const abs = Math.abs(val);
  const sign = val < 0 ? '- ' : '';
  if (abs >= 1000000) {
    const m = (abs / 1000000).toFixed(1).replace(/\.0$/, '');
    return `${sign}$ ${m}M`;
  }
  if (abs >= 1000) {
    const k = Math.round(abs / 1000);
    return `${sign}$ ${k}K`;
  }
  return `${sign}$ ${abs}`;
};

const CustomFlowTooltip: React.FC<any> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;

  return (
    <div className="bg-slate-900/95 text-white rounded-2xl p-3.5 text-xs shadow-2xl border border-slate-700/80 min-w-[190px] backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
        <span className="font-extrabold text-purple-300">{d.dayLabel || d.formattedDate}</span>
        {d.isCritical && (
          <span className="text-[10px] font-bold text-rose-300">Crítico</span>
        )}
      </div>
      <div className="space-y-1.5 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Saldo previsto:</span>
          <span className={`font-black ${d.balance < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {formatCurrencyFlow(d.balance)}
          </span>
        </div>
        {d.dailyIncome > 0 && (
          <div className="flex justify-between gap-4 text-emerald-400">
            <span>↑ Ingreso:</span>
            <span className="font-semibold">{formatCurrencyFlow(d.dailyIncome)}</span>
          </div>
        )}
        {d.dailyExpense > 0 && (
          <div className="flex justify-between gap-4 text-rose-400">
            <span>↓ Gasto est.:</span>
            <span className="font-semibold">{formatCurrencyFlow(-d.dailyExpense)}</span>
          </div>
        )}
        {d.scheduledPayments && d.scheduledPayments.length > 0 && (
          <div className="pt-1.5 border-t border-slate-800 space-y-1">
            <span className="text-[10px] font-bold text-amber-400 block">Compromisos del día:</span>
            {d.scheduledPayments.map((p: any) => (
              <div key={p.id} className="flex justify-between gap-2 text-[11px] text-slate-300">
                <span className="truncate">{p.label}</span>
                <span className="font-mono text-amber-300 shrink-0">{formatCurrencyFlow(-p.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ThreeBarsIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5 text-[#6D28D9]' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="11" width="4.5" height="10" rx="2.25" />
    <rect x="9.75" y="4" width="4.5" height="17" rx="2.25" />
    <rect x="16.5" y="8" width="4.5" height="13" rx="2.25" />
  </svg>
);

export const CashFlowSection: React.FC<CashFlowSectionProps> = ({
  transactions = [],
  currentBalance = 0,
  scheduledPayments = [],
  vencimientos = [],
  initialView = 'overview',
  isPro = true,
  onUpgradePro,
  pushState,
  ownerKey = 'usuario',
}) => {
  const [activeSubView, setActiveSubView] = useState<'overview' | 'calendar' | 'alerts'>(initialView);
  const [daysAhead, setDaysAhead] = useState<7 | 15 | 30>(30);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isHowModalOpen, setIsHowModalOpen] = useState(false);
  const [isAllAlertsModalOpen, setIsAllAlertsModalOpen] = useState(false);
  const [isAllMovementsModalOpen, setIsAllMovementsModalOpen] = useState(false);
  const [selectedDayDetail, setSelectedDayDetail] = useState<any | null>(null);

  // Sync subview when navigated with an explicit initialView (e.g. clicking "Tensión" from Dashboard)
  useEffect(() => {
    setActiveSubView(initialView);
  }, [initialView]);

  // Fallback internal push state if parent didn't pass pushState
  const [localSettings, setLocalSettings] = useState(() => getNotificationSettings());
  const [localPerm, setLocalPerm] = useState(() => getNotificationPermission());
  const [localWebPush, setLocalWebPush] = useState(false);

  useEffect(() => {
    const sync = () => {
      setLocalSettings(getNotificationSettings());
      setLocalPerm(getNotificationPermission());
    };
    window.addEventListener(NOTIF_SETTINGS_EVENT, sync);
    getActivePushEndpoint().then(ep => setLocalWebPush(Boolean(ep)));
    return () => window.removeEventListener(NOTIF_SETTINGS_EVENT, sync);
  }, []);

  const effectiveSettings = pushState?.settings || localSettings;
  const effectivePerm = pushState?.permission || localPerm;
  const effectiveWebPush = pushState?.isWebPushActive ?? localWebPush;

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 450);
  };

  // Unificar compromisos reales: vencimientos + cuotas pendientes + scheduledPayments recibidos
  const mergedScheduledPayments = useMemo<ScheduledPayment[]>(() => {
    const fromVencAndCuotas = CashFlowEngine.collectAllCommitments(transactions, vencimientos);
    const seen = new Set(fromVencAndCuotas.map(i => `${i.id}:${i.dueDate}`));
    const extra = (scheduledPayments || []).filter(p => !seen.has(`${p.id}:${p.dueDate}`));
    return [...fromVencAndCuotas, ...extra];
  }, [transactions, vencimientos, scheduledPayments]);

  // Motor de proyección real
  const projection = useMemo(() => {
    return CashFlowEngine.calculate(
      transactions,
      currentBalance,
      mergedScheduledPayments,
      30,
      effectiveSettings.customPaydayDay
    );
  }, [transactions, currentBalance, mergedScheduledPayments, effectiveSettings.customPaydayDay]);

  // 1) "Podés gastar hoy"
  const safeToSpend = useMemo(() => {
    return CashFlowEngine.calculateSafeToSpendToday(
      transactions,
      currentBalance,
      vencimientos,
      {
        customPaydayDay: effectiveSettings.customPaydayDay,
        extraScheduled: scheduledPayments,
      }
    );
  }, [transactions, currentBalance, vencimientos, scheduledPayments, effectiveSettings.customPaydayDay]);

  // Alertas proactivas calculadas en tiempo real
  const proactiveAlerts = useMemo(() => {
    if (pushState?.proactiveAlerts) return pushState.proactiveAlerts;
    return CashFlowEngine.evaluateProactivePushAlerts(
      transactions,
      currentBalance,
      vencimientos,
      effectiveSettings.lowBalanceThreshold,
      {
        customPaydayDay: effectiveSettings.customPaydayDay,
        enableLowBalanceAlerts: effectiveSettings.enableLowBalanceAlerts,
        enableDueShortfallAlerts: effectiveSettings.enableDueShortfallAlerts,
      }
    );
  }, [
    pushState?.proactiveAlerts,
    transactions,
    currentBalance,
    vencimientos,
    effectiveSettings,
  ]);

  // Datos reales para el gráfico según horizonte 7 / 15 / 30 días
  const chartData = useMemo(() => {
    const daysSlice = projection.days.slice(0, daysAhead);
    return daysSlice.map(d => {
      const parts = d.date.split('-');
      const monthNum = parseInt(parts[1], 10) - 1;
      const dayNum = parseInt(parts[2], 10);
      const monthShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][monthNum] || '';
      return {
        ...d,
        formattedDate: `${monthShort} ${dayNum}`,
      };
    });
  }, [projection.days, daysAhead]);

  // Dominio dinámico del eje Y
  const yDomain = useMemo<[number, number]>(() => {
    const balances = chartData.map(d => d.balance);
    if (balances.length === 0) return [0, 100000];
    const min = Math.min(0, ...balances);
    const max = Math.max(0, ...balances);
    const pad = Math.max(20000, Math.round((max - min) * 0.12));
    return [min - pad, max + pad];
  }, [chartData]);

  // KPIs reales 7, 15 y 30 días
  const kpiData = useMemo(() => {
    const calcDeltaPct = (target: number) => {
      if (Math.abs(currentBalance) < 1) return 0;
      return Math.round(((target - currentBalance) / Math.abs(currentBalance)) * 100);
    };
    return {
      in7Days: {
        amount: projection.projectedBalanceIn7Days,
        deltaPct: calcDeltaPct(projection.projectedBalanceIn7Days),
      },
      in15Days: {
        amount: projection.projectedBalanceIn15Days,
        deltaPct: calcDeltaPct(projection.projectedBalanceIn15Days),
      },
      in30Days: {
        amount: projection.projectedBalanceIn30Days,
        deltaPct: calcDeltaPct(projection.projectedBalanceIn30Days),
      },
    };
  }, [projection, currentBalance]);

  // Alertas combinadas reales (proactivas + flujo de caja)
  const combinedAlerts = useMemo(() => {
    const list: Array<{ id: string; severity: 'critical' | 'warning' | 'info'; title: string; text: string }> = [];
    proactiveAlerts.forEach(a => {
      list.push({
        id: a.key,
        severity: a.severity,
        title: a.title,
        text: a.body,
      });
    });
    projection.alerts.forEach((a, idx) => {
      if (list.some(item => item.text.includes(a.message))) return;
      list.push({
        id: `cf-${idx}`,
        severity: a.severity === 'high' ? 'critical' : a.severity === 'medium' ? 'warning' : 'info',
        title: a.type === 'burn_rate_high' ? 'Ritmo de gasto elevado' : a.type === 'income_expected' ? 'Ingreso próximo' : 'Aviso de flujo',
        text: a.message,
      });
    });
    return list;
  }, [proactiveAlerts, projection.alerts]);

  // Próximos compromisos reales dentro del horizonte seleccionado
  const upcomingCommitments = useMemo(() => {
    const daysSlice = projection.days.slice(0, daysAhead);
    const items: Array<{
      id: string;
      date: string;
      dateLabel: string;
      title: string;
      sourceLabel: string;
      amount: number;
      type: 'expense' | 'income';
      projectedBalance: number;
      category: string;
    }> = [];

    daysSlice.forEach(day => {
      day.scheduledPayments.forEach(p => {
        items.push({
          id: `${day.date}-${p.id}`,
          date: day.date,
          dateLabel: day.dayLabel,
          title: p.label,
          sourceLabel: p.sourceType === 'cuota' ? 'Cuota' : p.type === 'income' ? 'Ingreso' : 'Vencimiento',
          amount: p.amount,
          type: p.type,
          projectedBalance: day.balance,
          category: p.category,
        });
      });
    });

    return items;
  }, [projection.days, daysAhead]);

  // Payday quick update
  const handleUpdatePayday = (day: number | null) => {
    if (pushState?.onUpdateSettings) {
      pushState.onUpdateSettings({ customPaydayDay: day });
    } else {
      const updated = saveNotificationSettings({ customPaydayDay: day });
      setLocalSettings(updated);
      window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));
    }
  };

  // Internal fallback push handlers
  const handleEnablePush = async () => {
    if (pushState?.onEnablePush) return pushState.onEnablePush();
    const res = await requestNotificationPermission();
    setLocalPerm(res);
    if (res === 'granted') {
      const updated = saveNotificationSettings({ enabled: true, proactivePushEnabled: true });
      setLocalSettings(updated);
      window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));
      const snap = CashFlowEngine.buildProactiveSnapshot(transactions, currentBalance, vencimientos, updated.lowBalanceThreshold);
      const sub = await subscribeToProactiveWebPush(ownerKey, snap);
      setLocalWebPush(sub.subscribed);
    }
  };

  const handleDisablePush = async () => {
    if (pushState?.onDisablePush) return pushState.onDisablePush();
    await unsubscribeFromProactiveWebPush(ownerKey);
    setLocalWebPush(false);
    const updated = saveNotificationSettings({ proactivePushEnabled: false });
    setLocalSettings(updated);
    window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));
  };

  const handleTriggerTest = async () => {
    if (pushState?.onTriggerTest) return pushState.onTriggerTest();
    return sendTestNotification(ownerKey);
  };

  const handleUpdatePushSettings = (partial: Partial<LocalNotificationSettings>) => {
    if (pushState?.onUpdateSettings) return pushState.onUpdateSettings(partial);
    const updated = saveNotificationSettings(partial);
    setLocalSettings(updated);
    window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));
  };

  // Paywall si no es Pro
  if (!isPro) {
    return (
      <div className="relative rounded-3xl overflow-hidden border border-purple-200/70 shadow-sm bg-white p-6 sm:p-10 text-center">
        <div className="max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#F95420] text-white flex items-center justify-center mx-auto shadow-lg shadow-purple-500/20">
            <Lock className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-slate-900">Proyección de Flujo de Caja</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Anticipá cuánto podés gastar hoy, revisá tu calendario mensual de tensión y activá alertas push proactivas con el Plan Pro de GastoAR.
          </p>
          <button
            type="button"
            onClick={onUpgradePro}
            className="py-3 px-6 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] hover:opacity-95 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer"
          >
            Activar Plan Pro con 15 Días Gratis →
          </button>
        </div>
      </div>
    );
  }

  const totalScheduledAmount = mergedScheduledPayments
    .filter(p => p.type === 'expense')
    .reduce((acc, p) => acc + (p.amount || 0), 0);

  const selectedHorizonBalance =
    daysAhead === 7 ? kpiData.in7Days.amount : daysAhead === 15 ? kpiData.in15Days.amount : kpiData.in30Days.amount;

  const liquidityProgressPct = (() => {
    const base = Math.max(Math.abs(currentBalance), 1);
    if (selectedHorizonBalance <= 0) return 12;
    return Math.min(100, Math.max(10, Math.round((selectedHorizonBalance / base) * 100)));
  })();

  return (
    <div className="max-w-4xl mx-auto space-y-4 font-sans pb-16 animate-in fade-in duration-200">
      {/* 1. UNIFIED TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <p className="text-sm text-gray-500">Proyección real, margen diario y alertas proactivas</p>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Flujo de Caja</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsHowModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-semibold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>¿Cómo se calcula?</span>
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-4 py-2 rounded-xl bg-[#6936F5] hover:bg-[#5b2bd9] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Recalcular</span>
          </button>
        </div>
      </div>

      {/* SUB-NAVIGATION SEGMENTED TABS */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl border border-slate-200/80 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubView('overview')}
          className={`flex-1 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeSubView === 'overview'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Resumen y curva
        </button>
        <button
          type="button"
          onClick={() => setActiveSubView('calendar')}
          className={`flex-1 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
            activeSubView === 'calendar'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Calendario de tensión</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubView('alerts')}
          className={`flex-1 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
            activeSubView === 'alerts'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BellRing className="w-3.5 h-3.5" />
          <span>Alertas push ({proactiveAlerts.length})</span>
        </button>
      </div>

      {/* 1.5 "PODÉS GASTAR HOY" STRIP (SIEMPRE VISIBLE ARRIBA) */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-semibold">
              <span className="text-slate-900 font-extrabold">Podés gastar hoy</span>
              <span aria-hidden="true">·</span>
              <span>
                Hasta próximo cobro ({safeToSpend.nextPaydayLabel} · {safeToSpend.daysUntilPayday}{' '}
                {safeToSpend.daysUntilPayday === 1 ? 'día' : 'días'})
              </span>
            </div>
            <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
              <span
                className={`text-2xl sm:text-3xl font-black tracking-tight tabular-nums ${
                  safeToSpend.isOvercommitted
                    ? 'text-rose-600'
                    : safeToSpend.dailySafeSpend < 5000
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                {formatCurrencyFlow(safeToSpend.dailySafeSpend)}
              </span>
              <span className="text-xs font-semibold text-slate-500">/ día</span>
              <span className="text-xs text-slate-500 tabular-nums">
                · Libre total: <strong className="text-slate-800">{formatCurrencyFlow(safeToSpend.freeAvailable)}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'Auto', value: null },
              { label: 'Cobro 1', value: 1 },
              { label: 'Cobro 5', value: 5 },
              { label: 'Cobro 10', value: 10 },
              { label: 'Cobro 15', value: 15 },
            ].map(opt => {
              const active = (effectiveSettings.customPaydayDay ?? null) === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => handleUpdatePayday(opt.value)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-[#6936F5] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-slate-500 tabular-nums">
          Cálculo: Saldo actual ({formatCurrencyFlow(safeToSpend.currentBalance)}) − Vencimientos ({formatCurrencyFlow(safeToSpend.committedVencimientos)}) − Cuotas ({formatCurrencyFlow(safeToSpend.committedCuotas)}) ÷ {safeToSpend.daysUntilPayday} días.
        </p>
      </div>

      {/* VIEW B: CALENDARIO DE TENSIÓN MENSUAL */}
      {activeSubView === 'calendar' && (
        <TensionCalendarView
          transactions={transactions}
          currentBalance={currentBalance}
          vencimientos={vencimientos}
          extraScheduled={scheduledPayments}
          lowBalanceThreshold={effectiveSettings.lowBalanceThreshold}
          customPaydayDay={effectiveSettings.customPaydayDay}
        />
      )}

      {/* VIEW C: ALERTAS PUSH PROACTIVAS */}
      {activeSubView === 'alerts' && (
        <ProactivePushSettingsPanel
          permission={effectivePerm}
          settings={effectiveSettings}
          isWebPushActive={effectiveWebPush}
          proactiveAlerts={proactiveAlerts}
          onEnablePush={handleEnablePush}
          onDisablePush={handleDisablePush}
          onTriggerTest={handleTriggerTest}
          onUpdateSettings={handleUpdatePushSettings}
        />
      )}

      {/* VIEW A: RESUMEN Y CURVA */}
      {activeSubView === 'overview' && (
        <>
          {/* HERO PURPLE BALANCE CARD */}
          <div
            className="rounded-3xl p-6 sm:p-7 text-white shadow-lg relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #4C1D95 0%, #6D3FEA 55%, #7C3AED 100%)',
            }}
          >
            <div className="relative z-10 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-purple-200/90">
                    Saldo proyectado en {daysAhead} días
                  </p>
                  <div className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums mt-1">
                    {formatCurrencyFlow(selectedHorizonBalance)}
                  </div>
                </div>
                <div className="text-xs text-purple-100/90 font-medium">
                  Saldo disponible hoy:{' '}
                  <span className="font-bold text-white tabular-nums">
                    {formatCurrencyFlow(currentBalance)}
                  </span>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FFA234] via-[#F97316] to-[#F95420] transition-all duration-500"
                  style={{ width: `${liquidityProgressPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-purple-100/90 pt-0.5 tabular-nums">
                <span>
                  7 días: <strong className="text-white">{formatCurrencyFlow(kpiData.in7Days.amount)}</strong>
                </span>
                <span className="opacity-50">·</span>
                <span>
                  15 días: <strong className="text-white">{formatCurrencyFlow(kpiData.in15Days.amount)}</strong>
                </span>
                <span className="opacity-50">·</span>
                <span>
                  Compromisos ({mergedScheduledPayments.filter(p => p.type === 'expense').length}):{' '}
                  <strong className="text-white">{formatCurrencyFlow(totalScheduledAmount)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* CARD PRINCIPAL DEL GRÁFICO DE SALDO PREVISTO */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                {([7, 15, 30] as const).map(days => {
                  const isActive = daysAhead === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDaysAhead(days)}
                      className={`px-3.5 sm:px-4 py-1.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive ? 'bg-[#5B21B6] text-white shadow-xs' : 'bg-[#F5F3FF] text-slate-700 hover:bg-purple-100/80'
                      }`}
                    >
                      {days} días
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setActiveSubView('calendar')}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                Ver calendario →
              </button>
            </div>

            <div className="h-56 sm:h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 12, right: 10, left: -6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cashflowGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F95420" stopOpacity={0.32} />
                      <stop offset="65%" stopColor="#C084FC" stopOpacity={0.12} />
                      <stop offset="100%" stopColor="#FAF5FF" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="formattedDate"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
                    interval={daysAhead === 30 ? 4 : daysAhead === 15 ? 2 : 0}
                    dy={6}
                  />
                  <YAxis
                    domain={yDomain}
                    tickFormatter={formatYAxisTick}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
                    dx={-4}
                  />
                  <Tooltip content={<CustomFlowTooltip />} />
                  <ReferenceLine y={0} stroke="#CBD5E1" strokeWidth={1} />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="#F95420"
                    strokeWidth={2.75}
                    fill="url(#cashflowGrad)"
                    dot={{ r: 3, fill: '#F95420', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 5.5, fill: '#F95420', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-xs text-slate-500 font-medium">
              <span>Gasto variable promedio: <strong className="text-slate-800 tabular-nums">{formatCurrencyFlow(projection.averageDailyExpense)} / día</strong></span>
              <span>
                {projection.daysUntilZero !== null
                  ? `Cruce a negativo estimado en ${projection.daysUntilZero} días`
                  : 'Sin saldo negativo en el horizonte'}
              </span>
            </div>
          </div>

          {/* TRES CARDS DE SALDO PROYECTADO REALES (7 DÍAS, 15 DÍAS, 30 DÍAS) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Saldo en 7 días', data: kpiData.in7Days, bg: 'bg-[#FAF8FF] border-purple-100/90', iconBg: 'bg-purple-100/80 text-[#6D28D9]', icon: ThreeBarsIcon },
              { label: 'Saldo en 15 días', data: kpiData.in15Days, bg: 'bg-[#FFF9F5] border-orange-100/90', iconBg: 'bg-orange-100/80 text-[#F95420]', icon: Calendar },
              { label: 'Saldo en 30 días', data: kpiData.in30Days, bg: 'bg-[#FFF8F9] border-pink-100/90', iconBg: 'bg-rose-100/80 text-rose-500', icon: Calendar },
            ].map((card, i) => {
              const IconComp = card.icon;
              const isPos = card.data.amount >= 0;
              const isUp = card.data.deltaPct >= 0;
              return (
                <div
                  key={i}
                  className={`${card.bg} border rounded-3xl p-4 sm:p-5 flex items-center justify-between shadow-2xs`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl ${card.iconBg} flex items-center justify-center shrink-0`}>
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-700">{card.label}</div>
                      <div className={`text-xl font-black tracking-tight tabular-nums mt-0.5 truncate ${isPos ? 'text-slate-900' : 'text-[#DC2626]'}`}>
                        {formatCurrencyFlow(card.data.amount)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className={`text-xs font-black flex items-center justify-end gap-0.5 ${isUp ? 'text-emerald-600' : 'text-[#DC2626]'}`}>
                      {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      <span>{Math.abs(card.data.deltaPct)}%</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">vs. hoy</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ALERTAS REALES */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900">Alertas proactivas</h3>
              <button
                type="button"
                onClick={() => setIsAllAlertsModalOpen(true)}
                className="text-xs font-bold text-[#6D28D9] hover:underline cursor-pointer flex items-center gap-0.5"
              >
                <span>Ver todas</span>
                <span className="text-sm">→</span>
              </button>
            </div>

            {combinedAlerts.length === 0 ? (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 text-xs text-emerald-900 flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>No tenés alertas críticas de liquidez ni vencimientos descubiertos en los próximos 30 días.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {combinedAlerts.slice(0, 3).map(a => (
                  <div
                    key={a.id}
                    onClick={() => setActiveSubView('alerts')}
                    className={`border rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-3 shadow-2xs transition-colors cursor-pointer group ${
                      a.severity === 'critical'
                        ? 'bg-[#FFF5F5] border-rose-200/90 hover:border-rose-300'
                        : a.severity === 'warning'
                        ? 'bg-[#FFFBEB] border-amber-200/90 hover:border-amber-300'
                        : 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                          a.severity === 'critical'
                            ? 'bg-rose-100 text-rose-600'
                            : a.severity === 'warning'
                            ? 'bg-amber-100 text-amber-600'
                            : 'bg-emerald-100 text-emerald-600'
                        }`}
                      >
                        {a.severity === 'critical' ? (
                          <AlertOctagon className="w-4 h-4" />
                        ) : a.severity === 'warning' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{a.title}</p>
                        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">{a.text}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AGENDA REAL DE PRÓXIMOS VENCIMIENTOS Y CUOTAS */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[#6D28D9]" />
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                  Compromisos en los próximos {daysAhead} días ({upcomingCommitments.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAllMovementsModalOpen(true)}
                className="text-xs font-bold text-[#6D28D9] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Ver día por día</span>
                <span>→</span>
              </button>
            </div>

            {upcomingCommitments.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No hay vencimientos ni cuotas programadas en los próximos {daysAhead} días.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingCommitments.slice(0, 8).map(item => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedDayDetail(item)}
                    className="py-3 flex items-center justify-between gap-2.5 hover:bg-slate-50/70 rounded-xl px-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-purple-100/70 text-[#6D28D9] flex items-center justify-center shrink-0">
                        {item.sourceLabel === 'Cuota' ? <CreditCard className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.dateLabel} · {item.sourceLabel} · {item.category}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className={`text-xs font-black ${item.type === 'income' ? 'text-emerald-600' : 'text-[#DC2626]'}`}>
                        {item.type === 'income' ? '+' : '−'} {formatCurrencyFlow(item.amount)}
                      </p>
                      <p className="text-[10.5px] text-slate-400">
                        Saldo: {formatCurrencyFlow(item.projectedBalance)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* MODAL: ¿CÓMO SE CALCULA? */}
      <AnimatePresence>
        {isHowModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                    <Lightbulb className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">¿Cómo se calcula tu Flujo de Caja?</h3>
                    <p className="text-[11px] text-slate-500">Cálculo en tiempo real con tus registros</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHowModalOpen(false)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <p className="font-extrabold text-slate-900">1. Podés gastar hoy</p>
                  <p>Resta de tu saldo actual todos los vencimientos y cuotas pendientes hasta tu próximo cobro, y divide el resto por los días que faltan.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <p className="font-extrabold text-slate-900">2. Calendario de tensión</p>
                  <p>Proyecta cada día sumando cobros estimados y restando vencimientos, cuotas y tu gasto diario promedio (con +20% los fines de semana) para pintar los días en verde, amarillo o rojo.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <p className="font-extrabold text-slate-900">3. Alertas push proactivas</p>
                  <p>Evalúa en segundo plano si tu saldo caerá debajo de tu umbral configurado o si algún vencimiento de los próximos 7 días supera tu saldo disponible.</p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsHowModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: TODAS LAS ALERTAS */}
      <AnimatePresence>
        {isAllAlertsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-base text-slate-900">Alertas de Flujo de Caja</h3>
                <button
                  type="button"
                  onClick={() => setIsAllAlertsModalOpen(false)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2.5">
                {combinedAlerts.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin alertas activas.</p>
                ) : (
                  combinedAlerts.map(a => (
                    <div
                      key={a.id}
                      className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                        a.severity === 'critical'
                          ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                          : a.severity === 'warning'
                          ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                          : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <p className="font-extrabold">{a.title}</p>
                      <p className="text-slate-700">{a.text}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAllAlertsModalOpen(false);
                    setActiveSubView('alerts');
                  }}
                  className="px-4 py-2 bg-[#F7F3FC] text-[#6A35E1] font-bold rounded-xl text-xs cursor-pointer"
                >
                  Configurar alertas push
                </button>
                <button
                  type="button"
                  onClick={() => setIsAllAlertsModalOpen(false)}
                  className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: EVOLUCIÓN DÍA POR DÍA */}
      <AnimatePresence>
        {isAllMovementsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-xl shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Evolución día por día</h3>
                  <p className="text-[11px] text-slate-500">Horizonte de {daysAhead} días</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAllMovementsModalOpen(false)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {chartData.map(d => (
                  <div key={d.date} className="py-2.5 flex items-center justify-between gap-3 tabular-nums">
                    <div>
                      <span className="font-bold text-slate-800">{d.dayLabel}</span>
                      {d.scheduledPayments.length > 0 && (
                        <span className="text-[11px] text-slate-500 ml-2">
                          · {d.scheduledPayments.map((p: any) => p.label).join(', ')}
                        </span>
                      )}
                    </div>
                    <span className={`font-black ${d.balance < 0 ? 'text-[#DC2626]' : 'text-slate-900'}`}>
                      {formatCurrencyFlow(d.balance)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsAllMovementsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: DETALLE COMPROMISO */}
      <AnimatePresence>
        {selectedDayDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">{selectedDayDetail.title}</h3>
                  <p className="text-[11px] text-slate-500">{selectedDayDetail.dateLabel} · {selectedDayDetail.sourceLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDayDetail(null)}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2.5 text-xs tabular-nums">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-500">Monto</span>
                  <span className="font-black text-slate-900">{formatCurrencyFlow(selectedDayDetail.amount)}</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-500">Saldo proyectado ese día</span>
                  <span className={`font-black ${selectedDayDetail.projectedBalance < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {formatCurrencyFlow(selectedDayDetail.projectedBalance)}
                  </span>
                </div>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedDayDetail(null)}
                  className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CashFlowSection;
