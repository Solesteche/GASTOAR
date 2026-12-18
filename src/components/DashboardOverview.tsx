import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  Calendar,
  TrendingUp,
  TrendingDown,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Plus,
  CreditCard,
  Target,
  Users,
  ArrowRightLeft,
  Wallet,
  FileUp,
  X,
  User,
  BellRing,
  SlidersHorizontal,
  Clock,
  FileText,
  Star,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import {
  Budgets,
  CategoryColors,
  CategoryMap,
  CoupleProfile,
  DailyFinancialScore,
  ExpenseMode,
  Goal,
  Transaction,
  UserAccount,
  Vencimiento,
  WalletAccount
} from '../types';
import { auth } from '../lib/firebase';
import { computeDailyFinancialScore, getTodayDateString } from '../utils/scoreEngine';
import { DailyScoreModal } from './DailyScoreModal';
import { CurrencyModal } from './CurrencyModal';
import { CashFlowModal } from './CashFlowModal';
import { BudgetCriticalAlertsModal } from './BudgetCriticalAlertsModal';
import { CashFlowEngine, CashFlowProjection, SafeToSpendResult } from '../CashFlowEngine';
import {
  getNotificationSettings,
  saveNotificationSettings,
} from '../services/localNotificationService';
import { NOTIF_SETTINGS_EVENT } from '../hooks/useVencimientoNotifications';

export type { Vencimiento };

interface DashboardOverviewProps {
  transactions: Transaction[];
  profile: CoupleProfile;
  userAccount?: UserAccount | null;
  categoryColors: CategoryColors;
  categoryMap: CategoryMap;
  budgets: Budgets;
  goals?: Goal[];
  wallets?: WalletAccount[];
  isDemoMode?: boolean;
  activeMode?: ExpenseMode;
  onModeChange?: (mode: ExpenseMode) => void;
  onOpenTransactionModal: (initialType?: 'gasto' | 'ingreso') => void;
  onOpenIncomeModal?: () => void;
  onOpenBudgetModal?: () => void;
  onNavigateTab?: (tab: any) => void;
  onSelectCategory?: (category: string) => void;
  vencimientos?: Vencimiento[];
  onMarkVencimientoPaid?: (id: string) => void;
  onDeleteVencimiento?: (id: string) => void;
  onAddVencimiento?: (v: Omit<Vencimiento, 'id'>) => void;
  onOpenCashFlow?: () => void;
  isPro?: boolean;
  onUpgradeToPro?: () => void;
  onOpenCashFlowTab?: (initialView?: 'overview' | 'calendar' | 'alerts') => void;
  onOpenVoiceModal?: () => void;
  onOpenImageModal?: () => void;
  onToggleSidebar?: () => void;
  isDarkMode?: boolean;
  onOpenProfileModal?: () => void;
  onOpenSettlementModal?: () => void;
  onOpenImportModal?: () => void;
  onRestartTour?: () => void;
}

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const DEFAULT_CATEGORY_COLORS: Record<string, string> = {
  'Alimentación': '#3B82F6',
  'Supermercado': '#3B82F6',
  'Vivienda': '#EC4899',
  'Alquiler': '#EC4899',
  'Transporte': '#8B5CF6',
  'Salud': '#10B981',
  'Farmacia': '#10B981',
  'Ocio': '#F59E0B',
  'Gastronomía': '#F59E0B',
  'Servicios': '#06B6D4',
  'Internet': '#06B6D4',
  'Otros': '#64748B',
};

const getCategoryEmoji = (cat: string): string => {
  const c = (cat || '').toLowerCase();
  if (c.includes('aliment') || c.includes('comida') || c.includes('super')) return '🛒';
  if (c.includes('vivien') || c.includes('alquiler') || c.includes('casa')) return '🏠';
  if (c.includes('transp') || c.includes('auto') || c.includes('uber') || c.includes('nafta') || c.includes('sube')) return '🚗';
  if (c.includes('salud') || c.includes('farm') || c.includes('medic')) return '💊';
  if (c.includes('ocio') || c.includes('entre') || c.includes('salida') || c.includes('cine')) return '🎬';
  if (c.includes('servici') || c.includes('luz') || c.includes('gas') || c.includes('agua') || c.includes('inter')) return '💡';
  if (c.includes('educ') || c.includes('estudio') || c.includes('curso')) return '📚';
  if (c.includes('ropa') || c.includes('indum')) return '👕';
  if (c.includes('caf') || c.includes('resto') || c.includes('gastro')) return '☕';
  if (c.includes('tarjet')) return '💳';
  return '🏷️';
};

const formatDuePill = (dueDateStr?: string, daysLeft?: number) => {
  if (!dueDateStr) return `${daysLeft ?? 0} días`;
  try {
    const parts = dueDateStr.split('-');
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const shortMonths = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
      return `${day} ${shortMonths[monthIdx] || ''}`;
    }
  } catch {}
  return dueDateStr;
};

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  transactions = [],
  profile,
  userAccount,
  categoryColors = {},
  categoryMap,
  budgets,
  goals = [],
  wallets = [],
  isDemoMode = false,
  activeMode = 'all',
  onModeChange,
  onOpenTransactionModal,
  onOpenIncomeModal,
  onOpenBudgetModal,
  onNavigateTab,
  onSelectCategory,
  vencimientos = [],
  onMarkVencimientoPaid,
  onDeleteVencimiento,
  onAddVencimiento,
  onOpenCashFlow,
  isPro = false,
  onUpgradeToPro,
  onOpenCashFlowTab,
  onOpenVoiceModal,
  onOpenImageModal,
  onToggleSidebar,
  isDarkMode = false,
  onOpenProfileModal,
  onOpenSettlementModal,
  onOpenImportModal,
  onRestartTour,
}) => {
  const isUser1 = profile?.currentUser === 'user1';
  const profileName = profile ? (isUser1 ? profile.user1Name : profile.user2Name) : '';

  const displayName = useMemo(() => {
    if (isDemoMode) {
      return (profileName && profileName !== 'Mi Usuario') ? profileName : 'Sol Esteche';
    }

    // 1. From authenticated userAccount
    if (userAccount?.name && userAccount.name.trim() && userAccount.name !== 'Mi Usuario') {
      return userAccount.name.trim();
    }
    // 2. From Firebase auth
    if (auth.currentUser?.displayName && auth.currentUser.displayName.trim() && auth.currentUser.displayName !== 'Mi Usuario') {
      return auth.currentUser.displayName.trim();
    }
    // 3. From profile if customized
    if (profileName && profileName.trim() && profileName !== 'Mi Usuario' && profileName !== 'Sol') {
      return profileName.trim();
    }
    // 4. From email prefix
    const email = userAccount?.email || auth.currentUser?.email;
    if (email) {
      const prefix = email.split('@')[0].replace(/[._-]/g, ' ').trim();
      if (prefix) {
        return prefix
          .split(' ')
          .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ');
      }
    }

    return profileName || 'Usuario';
  }, [isDemoMode, userAccount, profileName]);

  // Modal de Cotizaciones
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);

  // Modal de Flujo de Caja
  const [isCashFlowModalOpen, setIsCashFlowModalOpen] = useState(false);

  // Modal de Alertas de Presupuesto
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);

  // Modal de detalle "Podés gastar hoy"
  const [isSafeSpendModalOpen, setIsSafeSpendModalOpen] = useState(false);
  const [notifSettings, setNotifSettings] = useState(() => getNotificationSettings());

  useEffect(() => {
    const onSync = () => setNotifSettings(getNotificationSettings());
    window.addEventListener(NOTIF_SETTINGS_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(NOTIF_SETTINGS_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const handleUpdatePayday = (day: number | null) => {
    const updated = saveNotificationSettings({ customPaydayDay: day });
    setNotifSettings(updated);
    window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));
  };

  // Ocultar / Mostrar Saldo
  const [isBalanceHidden, setIsBalanceHidden] = useState<boolean>(() => {
    try { return localStorage.getItem('gastoar_is_balance_hidden') === 'true'; } catch { return false; }
  });

  const toggleHideBalance = () => {
    setIsBalanceHidden(prev => {
      const next = !prev;
      try { localStorage.setItem('gastoar_is_balance_hidden', String(next)); } catch {}
      return next;
    });
  };

  const ars = (n: number) =>
    "$ " + Math.round(Math.abs(n)).toLocaleString("es-AR", { maximumFractionDigits: 0 });

  // Score History & Daily Score
  const todayStr = useMemo(() => getTodayDateString(), []);
  const [scoreHistory, setScoreHistory] = useState<Record<string, DailyFinancialScore>>(() => {
    try {
      const saved = localStorage.getItem('gastoar_daily_scores_history');
      return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
  });

  const dailyScore = useMemo(() => {
    return computeDailyFinancialScore(transactions, budgets, scoreHistory, todayStr, vencimientos);
  }, [transactions, budgets, scoreHistory, todayStr, vencimientos]);

  const isScoreUnlockedToday = useMemo(() => {
    return Boolean(scoreHistory[todayStr]?.unlockedAt);
  }, [scoreHistory, todayStr]);

  const [isScoreModalOpen, setIsScoreModalOpen] = useState(false);

  const handleFinalizeDay = () => {
    const updatedScore: DailyFinancialScore = { ...dailyScore, unlockedAt: Date.now() };
    const nextHistory = { ...scoreHistory, [todayStr]: updatedScore };
    setScoreHistory(nextHistory);
    try { localStorage.setItem('gastoar_daily_scores_history', JSON.stringify(nextHistory)); } catch (e) { console.error(e); }
  };

  // Date Filter & Range
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [filterMode, setFilterMode] = useState<
    'today' | 'month' | 'prevMonth' | 'last7' | 'last15' | 'last30' | 'thisYear' | 'custom'
  >(() => {
    try { return (localStorage.getItem('gastoar_dash_filter_mode') as any) || 'month'; } catch { return 'month'; }
  });

  const [isDateRangeOpen, setIsDateRangeOpen] = useState(false);
  const dateRangeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dateRangeRef.current && !dateRangeRef.current.contains(event.target as Node)) {
        setIsDateRangeOpen(false);
      }
    };
    if (isDateRangeOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDateRangeOpen]);

  const yearNumber  = selectedDate.getFullYear();
  const monthNumber = selectedDate.getMonth();
  const monthName   = MONTH_NAMES[monthNumber];

  const rangeLabel = useMemo(() => {
    if (filterMode === 'month') return `${monthName} ${yearNumber}`;
    if (filterMode === 'today') return 'Hoy';
    if (filterMode === 'last7') return 'Últimos 7 días';
    return `${monthName} ${yearNumber}`;
  }, [filterMode, monthName, yearNumber]);

  // Calculations for current period
  const monthTransactions = useMemo(() => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const s = `${yearNumber}-${pad(monthNumber + 1)}-01`;
    const lastDay = new Date(yearNumber, monthNumber + 1, 0).getDate();
    const e = `${yearNumber}-${pad(monthNumber + 1)}-${pad(lastDay)}`;

    return (transactions || []).filter(t => {
      if (!t || !t.fecha) return false;
      if (t.fecha < s || t.fecha > e) return false;
      const isIncome = t.tipoTransaccion === 'ingreso' || t.categoria === 'Ingresos';
      const txTipo = t.tipo || 'individual';
      if (activeMode === 'individual') {
        const isCurrent =
          !t.pagadoPor ||
          !profile?.currentUser ||
          t.pagadoPor === profile?.currentUser ||
          (profileName && t.pagadoPor === profileName);
        if (!isCurrent) return false;
        if (txTipo !== 'individual' && !isIncome) return false;
      } else if (activeMode === 'pareja') {
        // En modo pareja se ven todos los gastos compartidos y los ingresos del hogar
        if (txTipo !== 'pareja' && !isIncome) return false;
      }
      return true;
    });
  }, [transactions, yearNumber, monthNumber, activeMode, profile?.currentUser, profileName]);

  const monthIncomesList  = useMemo(
    () => monthTransactions.filter(t => t.tipoTransaccion === 'ingreso' || t.categoria === 'Ingresos'),
    [monthTransactions]
  );
  const monthExpensesList = useMemo(
    () => monthTransactions.filter(t => t.tipoTransaccion !== 'ingreso' && t.categoria !== 'Ingresos'),
    [monthTransactions]
  );

  const totalIncome   = useMemo(() => monthIncomesList.reduce((acc, t) => acc + (Number(t.monto) || 0), 0), [monthIncomesList]);
  const totalExpenses = useMemo(() => monthExpensesList.reduce((acc, t) => acc + (Number(t.monto) || 0), 0), [monthExpensesList]);

  // Presupuesto efectivo por categoría (misma regla que BudgetSection: max(límite categoría, suma subcategorías))
  const effectiveCategoryBudgets = useMemo<Record<string, number>>(() => {
    const rawCats = budgets?.categories || {};
    const rawSubs = budgets?.subcategories || {};
    const result: Record<string, number> = {};

    const allCats = new Set<string>([
      ...Object.keys(categoryMap || {}),
      ...Object.keys(rawCats),
    ]);

    allCats.forEach(cat => {
      if (cat === 'Ingresos') return;
      const subs = categoryMap?.[cat] || [];
      const subSum = subs.reduce((acc, s) => acc + (Number(rawSubs[s]) || 0), 0);
      const rawCatLimit = Number(rawCats[cat]) || 0;
      const effective = Math.max(rawCatLimit, subSum);
      if (effective > 0) {
        result[cat] = effective;
      }
    });

    return result;
  }, [budgets, categoryMap]);

  // Presupuesto general configurado o fallback (sin dividir ni recortar el límite real del usuario)
  const generalBudget = useMemo(() => {
    const sumEffective = Object.values(effectiveCategoryBudgets).reduce<number>(
      (acc, b) => acc + (Number(b) || 0),
      0
    );
    if (sumEffective > 0) return sumEffective;
    if (totalIncome > 0) return totalIncome;
    return isDemoMode ? 770000 : 0;
  }, [effectiveCategoryBudgets, totalIncome, isDemoMode]);

  // Saldo inicial configurado en cuentas / billeteras (en moneda principal ARS)
  const walletsInitialBalance = useMemo(() => {
    return (wallets || [])
      .filter(w => w.moneda !== 'USD')
      .reduce((acc, w) => acc + (Number(w.saldoInicial) || 0), 0);
  }, [wallets]);

  const hasMoneySource = totalIncome > 0 || walletsInitialBalance > 0;

  // Balance disponible real = Saldo inicial de cuentas + Ingresos - Gastos
  const availableBalance = useMemo(() => {
    if (isDemoMode && !hasMoneySource) {
      return Math.max(0, generalBudget - totalExpenses);
    }
    return Number((walletsInitialBalance + totalIncome - totalExpenses).toFixed(2));
  }, [walletsInitialBalance, totalIncome, totalExpenses, generalBudget, isDemoMode, hasMoneySource]);

  // Proyección de Flujo de Caja (15 o 30 días)
  const [cashFlowDays, setCashFlowDays] = useState<15 | 30>(30);

  const cashFlowProjection = useMemo<CashFlowProjection | null>(() => {
    try {
      const scheduled = CashFlowEngine.collectAllCommitments(transactions, vencimientos || []);
      return CashFlowEngine.calculate(
        transactions,
        availableBalance,
        scheduled,
        cashFlowDays,
        notifSettings.customPaydayDay
      );
    } catch (e) {
      console.error('Error calculando flujo de caja en dashboard:', e);
      return null;
    }
  }, [transactions, availableBalance, vencimientos, cashFlowDays, notifSettings.customPaydayDay]);

  // 1) "Podés gastar hoy" (Saldo - Vencimientos y Cuotas hasta próximo cobro / días restantes)
  const safeToSpend = useMemo<SafeToSpendResult>(() => {
    return CashFlowEngine.calculateSafeToSpendToday(
      transactions,
      availableBalance,
      vencimientos || [],
      { customPaydayDay: notifSettings.customPaydayDay }
    );
  }, [transactions, availableBalance, vencimientos, notifSettings.customPaydayDay]);

  // Alertas proactivas de saldo y vencimientos sin fondos
  const proactiveAlerts = useMemo(() => {
    return CashFlowEngine.evaluateProactivePushAlerts(
      transactions,
      availableBalance,
      vencimientos || [],
      notifSettings.lowBalanceThreshold,
      {
        customPaydayDay: notifSettings.customPaydayDay,
        enableLowBalanceAlerts: notifSettings.enableLowBalanceAlerts,
        enableDueShortfallAlerts: notifSettings.enableDueShortfallAlerts,
      }
    );
  }, [
    transactions,
    availableBalance,
    vencimientos,
    notifSettings.lowBalanceThreshold,
    notifSettings.customPaydayDay,
    notifSettings.enableLowBalanceAlerts,
    notifSettings.enableDueShortfallAlerts,
  ]);

  const cashFlowChartData = useMemo(() => {
    if (!cashFlowProjection?.days) return [];
    return cashFlowProjection.days.map(d => ({
      day: d.dayLabel,
      fullDate: d.date,
      balance: Math.round(d.balance),
      dailyIncome: d.dailyIncome,
      dailyExpense: d.dailyExpense,
    }));
  }, [cashFlowProjection]);

  const cashFlowLowestPoint = useMemo(() => {
    if (!cashFlowProjection?.days?.length) return null;
    return [...cashFlowProjection.days].sort((a, b) => a.balance - b.balance)[0];
  }, [cashFlowProjection]);

  const projectedEndBalance = useMemo(() => {
    if (!cashFlowProjection?.days?.length) return availableBalance;
    const last = cashFlowProjection.days[cashFlowProjection.days.length - 1];
    return last ? last.balance : availableBalance;
  }, [cashFlowProjection, availableBalance]);

  const budgetUsedPercent = generalBudget > 0
    ? Math.max(0, Math.round((totalExpenses / generalBudget) * 100))
    : (isDemoMode ? 81 : 0);

  // Límite diario & Promedio 7 días
  const now = new Date();
  const daysInMonth = new Date(yearNumber, monthNumber + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - now.getDate() + 1);
  const remainingBudget = Math.max(0, generalBudget - totalExpenses);
  const dailyBudgetRemaining = generalBudget > 0
    ? Math.max(0, Math.round(remainingBudget / daysRemaining))
    : (isDemoMode ? 26552 : 0);
  const dailyLimit = useMemo(() => {
    return generalBudget > 0 ? Math.round(generalBudget / 30) : (isDemoMode ? 26000 : 0);
  }, [generalBudget, isDemoMode]);

  const dailyAvailablePercent = useMemo(() => {
    if (dailyLimit <= 0) return isDemoMode ? 100 : 0;
    return Math.min(100, Math.max(0, Math.round((dailyBudgetRemaining / dailyLimit) * 100)));
  }, [dailyBudgetRemaining, dailyLimit, isDemoMode]);

  const last7DaysStats = useMemo(() => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const d7Ago  = new Date(now); d7Ago.setDate(now.getDate() - 6);
    const s7    = `${d7Ago.getFullYear()}-${pad(d7Ago.getMonth() + 1)}-${pad(d7Ago.getDate())}`;
    const sToday = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

    const txsThisWeek = (transactions || []).filter(t => t.tipoTransaccion !== 'ingreso' && t.fecha >= s7 && t.fecha <= sToday);
    const spentThisWeek = txsThisWeek.reduce((acc, t) => acc + (t.monto || 0), 0);
    const avg7Days = spentThisWeek > 0
      ? Math.round(spentThisWeek / 7)
      : (isDemoMode ? 3650 : 0);
    return { avg7Days, diffPct: spentThisWeek > 0 ? 12 : (isDemoMode ? 78 : 0) };
  }, [transactions, now, isDemoMode]);

  // Umbral de alerta de presupuesto configurado (por defecto 80%)
  const alertThreshold = budgets?.alertThresholdPercent || 80;

  // Categorías que están en alerta de presupuesto (excedidas >= 100% o alcanzando el umbral >= alertThreshold%)
  const budgetAlertCategories = useMemo(() => {
    const catSpent: Record<string, number> = {};

    (monthExpensesList || []).forEach(t => {
      if (!t || t.tipoTransaccion === 'ingreso' || t.categoria === 'Ingresos') return;
      const cat = t.categoria || 'Otros';
      catSpent[cat] = (catSpent[cat] || 0) + (Number(t.monto) || 0);
    });

    const configuredEntries = Object.entries(effectiveCategoryBudgets).filter(([, v]) => (Number(v) || 0) > 0);

    if (configuredEntries.length > 0) {
      const list: Array<{
        name: string;
        spent: number;
        budget: number;
        pct: number;
        status: 'exceeded' | 'warning';
        overspent: number;
        color: string;
        emoji: string;
      }> = [];

      configuredEntries.forEach(([cat, budgetVal]) => {
        const budget = Number(budgetVal) || 0;
        if (budget <= 0) return;
        const spent = catSpent[cat] || 0;
        const pct = Math.round((spent / budget) * 100);

        if (pct >= alertThreshold) {
          list.push({
            name: cat,
            spent,
            budget,
            pct,
            status: pct >= 100 ? 'exceeded' : 'warning',
            overspent: Math.max(0, spent - budget),
            color: categoryColors[cat] || DEFAULT_CATEGORY_COLORS[cat] || '#F95420',
            emoji: getCategoryEmoji(cat),
          });
        }
      });

      // Ordenar: primero las de mayor porcentaje consumido
      list.sort((a, b) => b.pct - a.pct);
      return list;
    }

    if (isDemoMode) {
      return [
        {
          name: 'Alimentación',
          spent: 198720,
          budget: 200000,
          pct: 99,
          status: 'warning' as const,
          overspent: 0,
          color: '#3B82F6',
          emoji: '🛒',
        },
        {
          name: 'Ocio',
          spent: 52000,
          budget: 45000,
          pct: 115,
          status: 'exceeded' as const,
          overspent: 7000,
          color: '#F59E0B',
          emoji: '🎬',
        }
      ];
    }

    return [];
  }, [effectiveCategoryBudgets, monthExpensesList, alertThreshold, categoryColors, isDemoMode]);

  // Vencimientos dinámicos (con fallback idéntico al diseño de referencia)
  const upcomingBills = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const realBills = (vencimientos || [])
      .filter(v => !v.isPaid)
      .map(v => {
        const due = new Date(v.dueDate + 'T00:00:00');
        const diffMs = due.getTime() - today.getTime();
        const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        const duePill = formatDuePill(v.dueDate, daysLeft);
        return {
          id: v.id,
          icon: v.icon || '💳',
          title: v.title || 'Servicio',
          cat: v.cat || 'Servicios',
          dueText: daysLeft === 0 ? 'Vence hoy' : daysLeft === 1 ? 'Vence mañana' : (daysLeft < 0 ? `Vencido hace ${Math.abs(daysLeft)} días` : `Vence en ${daysLeft} días`),
          duePill,
          amount: Number(v.amount) || 0,
          daysLeft,
          color: daysLeft <= 3 ? 'text-rose-500' : daysLeft <= 7 ? 'text-amber-500' : 'text-blue-500',
          bg: daysLeft <= 3 ? 'bg-amber-100 text-amber-700' : daysLeft <= 7 ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);

    if (realBills.length > 0) {
      return realBills.slice(0, 5);
    }

    if (isDemoMode) {
      return [
        { id: '1', icon: '💳', title: 'Tarjeta Visa', cat: 'Tarjeta de crédito', dueText: 'Vence en 3 días', duePill: '28 sept', amount: 85000, daysLeft: 3, color: 'text-rose-500', bg: 'bg-amber-100 text-amber-700' },
        { id: '2', icon: '🏢', title: 'Expensas', cat: 'Hogar', dueText: 'Vence en 5 días', duePill: '30 sept', amount: 135000, daysLeft: 5, color: 'text-amber-500', bg: 'bg-blue-100 text-blue-700' },
        { id: '3', icon: '💧', title: 'AySA', cat: 'Servicios', dueText: 'Vence en 8 días', duePill: '2 oct', amount: 28500, daysLeft: 8, color: 'text-cyan-500', bg: 'bg-cyan-100 text-cyan-700' },
        { id: '4', icon: '🌐', title: 'Internet', cat: 'Servicios', dueText: 'Vence en 11 días', duePill: '4 oct', amount: 12000, daysLeft: 11, color: 'text-purple-500', bg: 'bg-purple-100 text-purple-700' },
        { id: '5', icon: '🏠', title: 'Alquiler', cat: 'Vivienda', dueText: 'Vence en 14 días', duePill: '9 oct', amount: 650000, daysLeft: 14, color: 'text-emerald-500', bg: 'bg-emerald-100 text-emerald-700' }
      ];
    }

    return [];
  }, [vencimientos, isDemoMode]);

  const totalUpcomingBillsAmount = useMemo(() => {
    const unpaidReal = (vencimientos || []).filter(v => !v.isPaid);
    if (unpaidReal.length > 0) {
      return unpaidReal.reduce((acc, v) => acc + (Number(v.amount) || 0), 0);
    }
    if (isDemoMode) {
      return upcomingBills.reduce((acc, b) => acc + (Number(b.amount) || 0), 0);
    }
    return 0;
  }, [vencimientos, upcomingBills, isDemoMode]);

  // Distribución de gastos (Pie Data)
  const categoryPieData = useMemo(() => {
    const catMap: Record<string, number> = {};
    (monthExpensesList || []).forEach(t => {
      if (!t) return;
      const cat = t.categoria || 'Otros';
      catMap[cat] = (catMap[cat] || 0) + (t.monto || 0);
    });
    const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((sum, item) => sum + item[1], 0) || 0;

    if (sorted.length > 0 && total > 0) {
      return sorted.slice(0, 6).map(([name, amount], index) => {
        const pct = Math.round((amount / total) * 100);
        const color = categoryColors[name] || DEFAULT_CATEGORY_COLORS[name] || ['#3B82F6', '#EC4899', '#8B5CF6', '#10B981', '#F59E0B', '#64748B'][index % 6];
        return { name, value: amount, pct, color };
      });
    }

    if (isDemoMode) {
      return [
        { name: 'Alimentación & Bebidas', value: 117000, pct: 100, color: '#3B82F6' },
      ];
    }

    return [];
  }, [monthExpensesList, categoryColors, isDemoMode]);

  // Últimos movimientos (incluye ingresos y gastos, filtrados según modo activo)
  const recentMovements = useMemo(() => {
    const modeFiltered = (transactions || []).filter(t => {
      if (!t) return false;
      if (activeMode === 'individual') {
        const isCurrent = !t.pagadoPor || !profile?.currentUser || t.pagadoPor === profile?.currentUser;
        if (!isCurrent) return false;
        if (t.tipo !== 'individual' && t.tipoTransaccion !== 'ingreso') return false;
      } else if (activeMode === 'pareja') {
        if (t.tipo !== 'pareja' && t.tipoTransaccion !== 'ingreso') return false;
      }
      return true;
    });

    const list = modeFiltered
      .slice(0, 4)
      .map(t => {
        const isIncome = t.tipoTransaccion === 'ingreso';
        const catLower = (t.categoria || '').toLowerCase();
        const fallbackEmoji = isIncome
          ? '💵'
          : catLower.includes('aliment') || catLower.includes('super')
          ? '🛒'
          : catLower.includes('cafe') || catLower.includes('gastro') || catLower.includes('restau')
          ? '☕'
          : catLower.includes('transp') || catLower.includes('uber') || catLower.includes('auto')
          ? '🚗'
          : catLower.includes('salud') || catLower.includes('farma')
          ? '💊'
          : catLower.includes('serv') || catLower.includes('luz') || catLower.includes('gas')
          ? '⚡'
          : catLower.includes('vivien') || catLower.includes('alquiler')
          ? '🏠'
          : catLower.includes('tarjet')
          ? '💳'
          : catLower.includes('ocio') || catLower.includes('entrete')
          ? '🍿'
          : '💸';

        const rawConcept = (t.concepto || '').trim();
        const rawDesc = (t.descripcion || '').trim();
        const isVoicePrefix = (val: string) =>
          !val || /^dictado por voz\b/i.test(val) || /^registro (rápido )?por voz\b/i.test(val);

        const title = !isVoicePrefix(rawConcept)
          ? rawConcept
          : (t.subcategoria && t.subcategoria !== 'General' ? t.subcategoria : '') ||
            t.categoria ||
            (!isVoicePrefix(rawDesc) ? rawDesc : '') ||
            (isIncome ? 'Ingreso' : 'Gasto');

        return {
          id: t.id,
          isIncome,
          title,
          subtitle: `${t.fecha || 'Hoy'} · ${t.categoria || (isIncome ? 'Ingresos' : 'Varios')}`,
          amount: t.monto || 0,
          emoji: t.emoji || fallbackEmoji
        };
      });

    if (list.length > 0) {
      return list;
    }

    if (isDemoMode) {
      return [
        { id: 'm1', isIncome: false, title: 'División por mov. "gasté 117,000 en coto"', subtitle: '2026_09_18 · Alimentación & Bebidas', amount: 117000, emoji: '🛒' },
        { id: 'm2', isIncome: false, title: 'Alimentación & Bebidas', subtitle: '2026_09_06 · Alimentación & Bebidas', amount: 20000, emoji: '🍔' },
        { id: 'm3', isIncome: false, title: 'Farmacia & Salud', subtitle: '2026_09_02 · Salud', amount: 12300, emoji: '💊' },
      ];
    }

    return [];
  }, [transactions, activeMode, profile?.currentUser, isDemoMode]);

  // Math para el Ring del Hero Card (Diámetro ~110px)
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringClampedPercent = Math.min(100, Math.max(0, budgetUsedPercent));
  const ringDashOffset = ringCircumference - (ringClampedPercent / 100) * ringCircumference;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-3.5 sm:space-y-4.5 pb-16 font-sans transition-colors duration-300 bg-[#FFFFFF]">

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* GREETING & RESUMEN ROW                                              */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="pt-1">
        <p className="text-xs sm:text-sm font-bold text-[#29344D] truncate">
          Hola, {displayName}
        </p>
        <div className="flex items-center justify-between gap-3 mt-0.5">
          <h1 className="text-2xl sm:text-4xl font-black text-[#F95420] tracking-tight">
            Resumen
          </h1>

          {/* Month selector pill in the top margin on the same line as Resumen at the other end */}
          <div className="relative shrink-0" ref={dateRangeRef}>
            <button
              type="button"
              onClick={() => setIsDateRangeOpen(v => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#F7F3FC] hover:bg-[#EFE8FA] text-[#6A35E1] border border-[#E9E4F2] text-xs font-bold shadow-2xs cursor-pointer transition-all active:scale-95"
            >
              <span className="text-sm">📅</span>
              <span className="capitalize">{rangeLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#6A35E1]" />
            </button>

            {isDateRangeOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-[#FFFFFF] rounded-2xl p-2 shadow-xl border border-[#E9E4F2] z-50 text-xs font-semibold space-y-1">
                <button
                  type="button"
                  onClick={() => { setFilterMode('month'); setIsDateRangeOpen(false); }}
                  className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-[#F7F3FC] text-[#29344D]"
                >
                  Este mes ({monthName})
                </button>
                <button
                  type="button"
                  onClick={() => { setFilterMode('last7'); setIsDateRangeOpen(false); }}
                  className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-[#F7F3FC] text-[#29344D]"
                >
                  Últimos 7 días
                </button>
                <button
                  type="button"
                  onClick={() => { setFilterMode('today'); setIsDateRangeOpen(false); }}
                  className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-[#F7F3FC] text-[#29344D]"
                >
                  Hoy
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 3. HERO "SALDO DISPONIBLE" CARD (ALTURA COMPACTA Y MODERNA)         */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div
        style={{ background: 'linear-gradient(135deg, #3B0C80 0%, #5B21B6 55%, #6D28D9 100%)' }}
        className="text-white rounded-3xl px-5 py-5 sm:px-7 sm:py-6 shadow-xl shadow-purple-950/25 border border-purple-400/25 relative overflow-hidden"
      >
        {/* Subtle decorative light plane + warm orange ambient glow */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-gradient-to-br from-[#FFA234]/55 via-[#F95420]/30 to-transparent blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -right-4 w-56 h-56 rounded-full bg-white/[0.06] rotate-12" />

        <div className="relative z-10 flex items-center justify-between gap-4 sm:gap-6 min-w-0">
          {/* Columna izquierda: Saldo disponible, barra y resumen */}
          <div className="flex-1 min-w-0 space-y-2.5">
            <p className="text-xs sm:text-sm font-medium text-purple-100/90 leading-none">
              Saldo disponible
            </p>

            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <h2 className={`text-[28px] xs:text-[32px] sm:text-[38px] lg:text-[42px] font-black font-outfit tracking-tight leading-none tabular-nums break-words ${
                availableBalance < 0 ? 'text-amber-200' : 'text-white'
              }`}>
                {isBalanceHidden
                  ? '$ ••••••'
                  : `${availableBalance < 0 ? '- ' : ''}$ ${Math.abs(availableBalance).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
              </h2>
              <button
                type="button"
                onClick={toggleHideBalance}
                className="text-purple-100/80 hover:text-white transition-colors cursor-pointer p-1 shrink-0"
                title={isBalanceHidden ? 'Mostrar saldo' : 'Ocultar saldo'}
                aria-label={isBalanceHidden ? 'Mostrar saldo' : 'Ocultar saldo'}
              >
                {isBalanceHidden ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {/* Barra de progreso del presupuesto mensual */}
            <div className="h-2 rounded-full bg-white/20 overflow-hidden w-full max-w-md shadow-inner">
              <div
                className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-[#FFA234] to-[#F95420]"
                style={{ width: `${Math.min(100, Math.max(0, budgetUsedPercent))}%` }}
              />
            </div>

            {/* Resumen compacto de ingresos y gastos */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs font-medium text-purple-100/95">
              {walletsInitialBalance > 0 && (
                <span>
                  Cuentas:{' '}
                  <strong className="font-bold text-white tabular-nums">
                    {isBalanceHidden ? '$ •••' : `$ ${walletsInitialBalance.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
                  </strong>
                </span>
              )}
              <span>
                Ingresos:{' '}
                <strong className="font-bold text-white tabular-nums">
                  {isBalanceHidden ? '$ •••' : `+$ ${totalIncome.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
                </strong>
              </span>
              <span>
                Gastos:{' '}
                <strong className="font-bold text-white tabular-nums">
                  {isBalanceHidden ? '$ •••' : `$ ${totalExpenses.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
                </strong>
              </span>
            </div>
          </div>

          {/* Separador vertical */}
          <div className="hidden min-[380px]:block w-px self-stretch my-1 bg-white/25 shrink-0" aria-hidden="true" />

          {/* Columna derecha: Círculo de porcentaje usado */}
          <div className="relative flex-shrink-0 w-18 h-18 xs:w-20 xs:h-20 sm:w-24 sm:h-24 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.28)"
                strokeWidth="7"
              />
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke={budgetUsedPercent > 100 ? '#F95420' : '#FFA234'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                strokeOpacity={budgetUsedPercent > 0 ? 1 : 0}
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-1 text-center">
              <span className="text-base xs:text-lg sm:text-2xl font-black text-white leading-none tracking-tight tabular-nums">
                {budgetUsedPercent}%
              </span>
              <span className="text-[9px] sm:text-[11px] text-purple-100 font-medium leading-tight mt-0.5">
                usado
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Dos tarjetas compactas: Podés gastar hoy & Presupuesto mensual */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3.5 min-w-0">
        {/* Card 1: Podés gastar hoy */}
        <button
          type="button"
          onClick={() => setIsSafeSpendModalOpen(true)}
          className={`w-full min-w-0 text-left rounded-2xl sm:rounded-3xl p-3 sm:p-4 bg-white dark:bg-[#190731] border transition-all shadow-2xs hover:shadow-sm cursor-pointer flex items-center gap-2.5 sm:gap-3.5 ${
            safeToSpend.isOvercommitted
              ? 'border-rose-200 dark:border-rose-500/40 hover:border-rose-300'
              : 'border-[#E5DCFA] dark:border-purple-900/50 hover:border-[#C9B6F5]'
          }`}
          title="Ver detalle de cuánto podés gastar hoy"
        >
          <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 shadow-xs ${
            safeToSpend.isOvercommitted
              ? 'bg-rose-500 text-white'
              : 'bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white'
          }`}>
            <Clock className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 stroke-[2.4]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-medium text-[#524572] dark:text-purple-200/80 truncate leading-tight">
              Podés gastar hoy
            </p>
            <div className="flex items-baseline gap-1 mt-0.5 flex-wrap">
              <span className={`text-sm xs:text-base sm:text-xl font-black tracking-tight tabular-nums leading-tight ${
                safeToSpend.isOvercommitted
                  ? 'text-rose-600 dark:text-rose-300'
                  : 'text-[#1E0B4B] dark:text-white'
              }`}>
                {isBalanceHidden
                  ? '$ •••••'
                  : `$ ${safeToSpend.dailySafeSpend.toLocaleString('es-AR')}`}
              </span>
              <span className="text-[10.5px] sm:text-xs font-semibold text-[#524572] dark:text-purple-200/70">
                / día
              </span>
            </div>
            {safeToSpend.isOvercommitted && !isBalanceHidden && (
              <p className="text-[10px] font-bold text-rose-600 dark:text-rose-300 truncate mt-0.5">
                Faltan $ {safeToSpend.shortfallAmount.toLocaleString('es-AR')}
              </p>
            )}
          </div>
        </button>

        {/* Card 2: Presupuesto mensual */}
        <div
          onClick={() => onOpenBudgetModal?.()}
          className={`w-full min-w-0 text-left rounded-2xl sm:rounded-3xl p-3 sm:p-4 bg-white dark:bg-[#190731] border border-[#E5DCFA] dark:border-purple-900/50 hover:border-[#C9B6F5] transition-all shadow-2xs hover:shadow-sm flex items-center gap-2.5 sm:gap-3.5 ${
            onOpenBudgetModal ? 'cursor-pointer' : ''
          }`}
          title="Configurar presupuesto mensual"
        >
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#F3EEFF] dark:bg-purple-950/70 text-[#6A35E1] dark:text-purple-300 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-medium text-[#524572] dark:text-purple-200/80 truncate leading-tight">
              Presupuesto mensual
            </p>
            <div className="flex items-center justify-between gap-1.5 mt-0.5 min-w-0">
              <span className="text-sm xs:text-base sm:text-xl font-black text-[#1E0B4B] dark:text-white tracking-tight tabular-nums leading-tight truncate">
                {isBalanceHidden
                  ? '$ ••••••'
                  : `$ ${generalBudget.toLocaleString('es-AR')}`}
              </span>
              {onOpenBudgetModal && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenBudgetModal();
                  }}
                  className="p-1 rounded-lg text-[#6A35E1] dark:text-purple-300 hover:bg-[#F3EEFF] dark:hover:bg-purple-900/50 transition-colors cursor-pointer shrink-0"
                  title="Editar presupuesto mensual"
                  aria-label="Editar presupuesto mensual"
                >
                  <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recordatorio automático para registrar un ingreso de dinero */}
      {!isDemoMode && !hasMoneySource && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-[13px] font-extrabold text-amber-950 leading-tight">
                {totalExpenses > 0
                  ? 'Falta registrar tu ingreso de dinero'
                  : 'Cargá tu ingreso o saldo inicial'}
              </p>
              <p className="text-[11px] text-amber-800/90 mt-0.5 leading-snug">
                {totalExpenses > 0
                  ? `Tenés gastos por $ ${totalExpenses.toLocaleString('es-AR', { maximumFractionDigits: 2 })} en ${monthName}, pero todavía no cargaste ingresos ni saldo inicial para cubrirlos.`
                  : `Todavía no registraste ingresos en ${monthName}. Sumá tu sueldo, cobro o saldo inicial para que tus gastos se descuenten de tu saldo disponible.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => onOpenIncomeModal ? onOpenIncomeModal() : onOpenTransactionModal('ingreso')}
              className="px-3 py-2 rounded-xl bg-[#F95420] hover:bg-[#E04412] text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
              <span>Registrar ingreso</span>
            </button>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('wallets')}
                className="px-3 py-2 rounded-xl bg-white hover:bg-amber-100/60 text-amber-900 border border-amber-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Cuentas
              </button>
            )}
          </div>
        </div>
      )}

      {!isDemoMode && hasMoneySource && availableBalance < 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <p className="text-[11px] sm:text-xs font-semibold text-rose-900 truncate">
              Tus gastos superaron tus ingresos por <strong className="font-black">$ {Math.abs(availableBalance).toLocaleString('es-AR', { maximumFractionDigits: 2 })}</strong>. ¿Te faltó registrar un ingreso?
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenIncomeModal ? onOpenIncomeModal() : onOpenTransactionModal('ingreso')}
            className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer transition-colors"
          >
            + Ingreso
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 4. ALERTAS CONDICIONALES (PROACTIVAS & PRESUPUESTO)                 */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {(() => {
        const topAlertCat = budgetAlertCategories[0];
        const hasBudgetAlerts = budgetAlertCategories.length > 0 && Boolean(topAlertCat);
        const hasExceeded = budgetAlertCategories.some(c => c.status === 'exceeded');
        const hasProactive = proactiveAlerts.length > 0;

        if (!hasBudgetAlerts && !hasProactive) {
          return (
            <div className="bg-white/80 rounded-2xl px-3.5 py-2 border border-[#E9E4F2] flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold min-w-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Presupuestos al día · Todo bajo control</span>
              </div>
              {onOpenBudgetModal && (
                <button
                  type="button"
                  onClick={onOpenBudgetModal}
                  className="text-[11px] font-bold text-[#6A35E1] hover:underline shrink-0 cursor-pointer"
                >
                  Ajustar
                </button>
              )}
            </div>
          );
        }

        return (
          <div className="space-y-2 min-w-0">
            {hasBudgetAlerts && topAlertCat && (
              <button
                type="button"
                onClick={() => setIsAlertsModalOpen(true)}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer shadow-2xs min-w-0 ${
                  hasExceeded
                    ? 'bg-rose-50 hover:bg-rose-100/80 border-rose-200 text-rose-900'
                    : 'bg-amber-50 hover:bg-amber-100/80 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${hasExceeded ? 'text-rose-600' : 'text-amber-600'}`}
                  />
                  <span className="font-extrabold truncate">
                    {hasExceeded ? 'Superó límite: ' : 'Cerca del límite: '}
                    {topAlertCat.name} ({topAlertCat.pct}%)
                    {budgetAlertCategories.length > 1 ? ` · +${budgetAlertCategories.length - 1} más` : ''}
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold shrink-0 opacity-85">
                  <span>Ver detalle</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
            )}

            {hasProactive && (
              <button
                type="button"
                onClick={() => (onOpenCashFlowTab ? onOpenCashFlowTab('alerts') : setIsCashFlowModalOpen(true))}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer shadow-2xs min-w-0 ${
                  proactiveAlerts[0].severity === 'critical'
                    ? 'bg-rose-50/90 hover:bg-rose-100/80 border-rose-200 text-rose-900'
                    : 'bg-amber-50/90 hover:bg-amber-100/80 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <BellRing className={`w-4 h-4 shrink-0 ${proactiveAlerts[0].severity === 'critical' ? 'text-rose-600' : 'text-amber-600'}`} />
                  <span className="font-bold truncate">{proactiveAlerts[0].title}</span>
                  <span className="hidden sm:inline text-[11px] opacity-80 truncate">· {proactiveAlerts[0].body}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
              </button>
            )}
          </div>
        );
      })()}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 5. ACCIONES RÁPIDAS (ALTURA REDUCIDA)                               */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="space-y-2 min-w-0">
        <div className="grid grid-cols-4 gap-2 sm:gap-3 min-w-0">
          {/* Card 1: Cuentas y tarjetas */}
          <button
            type="button"
            onClick={() => onNavigateTab?.('wallets')}
            className="bg-[#F6F3FF] hover:bg-[#EDE6FF] dark:bg-[#190731] dark:hover:bg-[#230b42] border border-[#EAE2FC] dark:border-purple-900/50 rounded-2xl sm:rounded-3xl px-1.5 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 min-w-0 w-full h-full transition-all cursor-pointer active:scale-[0.97] group"
          >
            <Wallet className="w-5 h-5 sm:w-6 sm:h-6 text-[#6D28D9] dark:text-purple-300 fill-[#6D28D9]/15 shrink-0 transition-transform group-hover:scale-105" />
            <span className="text-[10.5px] sm:text-xs font-semibold text-[#1E0B4B] dark:text-purple-100 leading-tight break-words">
              Cuentas y tarjetas
            </span>
          </button>

          {/* Card 2: Cuotas */}
          <button
            type="button"
            onClick={() => onNavigateTab?.('installments')}
            className="bg-[#F6F3FF] hover:bg-[#EDE6FF] dark:bg-[#190731] dark:hover:bg-[#230b42] border border-[#EAE2FC] dark:border-purple-900/50 rounded-2xl sm:rounded-3xl px-1.5 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 min-w-0 w-full h-full transition-all cursor-pointer active:scale-[0.97] group"
          >
            <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-[#6D28D9] dark:text-purple-300 stroke-[2.2] shrink-0 transition-transform group-hover:scale-105" />
            <span className="text-[10.5px] sm:text-xs font-semibold text-[#1E0B4B] dark:text-purple-100 leading-tight break-words">
              Cuotas
            </span>
          </button>

          {/* Card 3: Importar resumen */}
          <button
            type="button"
            onClick={() => {
              if (onOpenImportModal) {
                onOpenImportModal();
              } else {
                onNavigateTab?.('transactions');
              }
            }}
            className="bg-[#F6F3FF] hover:bg-[#EDE6FF] dark:bg-[#190731] dark:hover:bg-[#230b42] border border-[#EAE2FC] dark:border-purple-900/50 rounded-2xl sm:rounded-3xl px-1.5 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 min-w-0 w-full h-full transition-all cursor-pointer active:scale-[0.97] group"
          >
            <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-[#6D28D9] dark:text-purple-300 fill-[#6D28D9]/15 shrink-0 transition-transform group-hover:scale-105" />
            <span className="text-[10.5px] sm:text-xs font-semibold text-[#1E0B4B] dark:text-purple-100 leading-tight break-words">
              Importar resumen
            </span>
          </button>

          {/* Card 4: Metas */}
          <button
            type="button"
            onClick={() => onNavigateTab?.('goals')}
            className="bg-[#F6F3FF] hover:bg-[#EDE6FF] dark:bg-[#190731] dark:hover:bg-[#230b42] border border-[#EAE2FC] dark:border-purple-900/50 rounded-2xl sm:rounded-3xl px-1.5 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 min-w-0 w-full h-full transition-all cursor-pointer active:scale-[0.97] group"
          >
            <Star className="w-5 h-5 sm:w-6 sm:h-6 text-[#6D28D9] dark:text-purple-300 fill-[#6D28D9] shrink-0 transition-transform group-hover:scale-105" />
            <span className="text-[10.5px] sm:text-xs font-semibold text-[#1E0B4B] dark:text-purple-100 leading-tight break-words">
              Metas
            </span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 6. PRÓXIMOS VENCIMIENTOS (ALTURA REDUCIDA)                          */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="bg-[#FFFFFF] rounded-2xl sm:rounded-3xl px-3.5 py-2.5 sm:px-4.5 sm:py-3 border border-[#E9E4F2] shadow-xs transition-all">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-5.5 h-5.5 rounded-md bg-[#F7F3FC] text-[#6A35E1] flex items-center justify-center text-xs shrink-0">
              📅
            </div>
            <h3 className="text-[12.5px] sm:text-[13.5px] font-black text-[#29344D] tracking-tight truncate">
              Próximos vencimientos
            </h3>
            {upcomingBills.length > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-[#F7F3FC] border border-[#E9E4F2] text-[10.5px] font-black text-[#6A35E1] tabular-nums shrink-0">
                {isBalanceHidden ? '$ •••••' : `$ ${totalUpcomingBillsAmount.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
              </span>
            )}
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('card_alerts')}
              className="text-[11.5px] font-semibold text-[#F95420] hover:text-[#D84315] hover:underline cursor-pointer flex items-center gap-0.5 shrink-0"
            >
              <span>Ver todos</span>
              <span>→</span>
            </button>
          )}
        </div>

        {upcomingBills.length === 0 ? (
          <div className="py-3 text-center">
            <p className="text-[12.5px] text-[#7C8498] font-medium">No tenés vencimientos pendientes</p>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('card_alerts')}
                className="mt-1 text-[11.5px] font-semibold text-[#6A35E1] hover:underline cursor-pointer"
              >
                + Agregar vencimiento
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E9E4F2]">
            {upcomingBills.map(bill => (
              <div
                key={bill.id}
                onClick={() => onNavigateTab ? onNavigateTab('card_alerts') : {}}
                className="py-1.5 sm:py-2 flex items-center justify-between gap-2.5 hover:bg-[#F7F3FC]/50 rounded-xl px-1 transition-colors cursor-pointer"
              >
                {/* Left: Icon, Title & Category */}
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-6.5 h-6.5 sm:w-7 sm:h-7 rounded-lg ${bill.bg} flex items-center justify-center text-xs flex-shrink-0 shadow-2xs`}>
                    {bill.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12.5px] sm:text-[13.5px] font-bold text-[#29344D] truncate">
                      {bill.title}
                    </p>
                    <p className="text-[10px] sm:text-[10.5px] text-[#7C8498] font-medium truncate">
                      {bill.cat}
                    </p>
                  </div>
                </div>

                {/* Right: Amount & Date Pill */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[12.5px] sm:text-[13.5px] font-black text-[#29344D] tabular-nums">
                    {isBalanceHidden ? "$ •••••" : `$ ${bill.amount.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#F7F3FC] text-[#6A35E1] border border-[#E9E4F2] text-[10px] sm:text-[10.5px] font-bold tracking-tight">
                    {bill.duePill}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 7. HERRAMIENTAS PRO (ALTURA REDUCIDA)                               */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="bg-[#FFFFFF] rounded-2xl sm:rounded-3xl px-3.5 py-2.5 sm:px-4.5 sm:py-3 border border-[#E9E4F2] shadow-xs transition-all">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[12.5px] sm:text-[13.5px] font-black text-[#29344D] tracking-tight flex items-center gap-1.5">
            <span>Herramientas</span>
            <span className="text-[#6A35E1]">PRO</span>
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab ? onNavigateTab('subscriptions') : setIsScoreModalOpen(true)}
            className="text-[11.5px] font-semibold text-[#6A35E1] hover:underline cursor-pointer flex items-center gap-0.5"
          >
            <span>Ver más</span>
            <span>→</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-2.5">
          {/* Card 1: Score Financiero (Lila muy pálido #F7F3FC) */}
          <div
            onClick={() => setIsScoreModalOpen(true)}
            className="bg-[#F7F3FC] hover:bg-[#EFE8FA] border border-[#E9E4F2] rounded-xl sm:rounded-2xl p-2.5 sm:p-3 transition-all cursor-pointer group flex items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Ring icon */}
              <div className="relative w-8 h-8 sm:w-8.5 sm:h-8.5 flex-shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="15" fill="none" stroke="rgba(106, 53, 225, 0.15)" strokeWidth="3" />
                  <circle
                    cx="20"
                    cy="20"
                    r="15"
                    fill="none"
                    stroke="#6A35E1"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 15}
                    strokeDashoffset={2 * Math.PI * 15 * (1 - (dailyScore?.total ?? 82) / 100)}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-[10.5px] font-black text-[#6A35E1]">
                  {dailyScore?.total ?? 82}
                </div>
              </div>

              <div className="min-w-0">
                <h4 className="text-[12.5px] sm:text-[13.5px] font-black text-[#29344D] truncate">
                  Score financiero
                </h4>
                <p className="text-[10px] sm:text-[10.5px] text-[#7C8498] leading-snug line-clamp-1 mt-0.5">
                  Conocé tu salud financiera y recomendaciones.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              <span className="px-1.5 py-0.5 rounded-full bg-[#6A35E1] text-white text-[8.5px] font-black tracking-wider uppercase shadow-2xs">
                PRO
              </span>
              <ChevronRight className="w-2.5 h-2.5 text-[#6A35E1] group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>

          {/* Card 2: Flujo de caja (Crema muy suave #FFF8E8) */}
          <div
            onClick={() => setIsCashFlowModalOpen(true)}
            className="bg-[#FFF8E8] hover:bg-[#FFF2D4] border border-[#FBEEC9] rounded-xl sm:rounded-2xl p-2.5 sm:p-3 transition-all cursor-pointer group flex items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0 text-sm shadow-2xs">
                📊
              </div>

              <div className="min-w-0">
                <h4 className="text-[12.5px] sm:text-[13.5px] font-black text-[#29344D] truncate">
                  Flujo de caja
                </h4>
                <p className="text-[10px] sm:text-[10.5px] text-[#7C8498] leading-snug line-clamp-1 mt-0.5">
                  Proyectá tus ingresos y gastos a futuro.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              <span className="px-1.5 py-0.5 rounded-full bg-[#6A35E1] text-white text-[8.5px] font-black tracking-wider uppercase shadow-2xs">
                PRO
              </span>
              <ChevronRight className="w-2.5 h-2.5 text-[#6A35E1] group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 8. DISTRIBUCIÓN DE GASTOS & ÚLTIMOS MOVIMIENTOS                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
        {/* Left Card: Distribución de gastos (Blanco #FFFFFF con Borde #E9E4F2) */}
        <div className="bg-[#FFFFFF] rounded-2xl sm:rounded-3xl p-3.5 sm:p-4.5 border border-[#E9E4F2] shadow-xs transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs sm:text-[13px] font-bold text-[#29344D] flex items-center gap-1.5">
              <span>📊</span>
              <span>Distribución de gastos</span>
            </h3>
            {onOpenBudgetModal && (
              <button
                type="button"
                onClick={onOpenBudgetModal}
                className="text-[11px] font-semibold text-[#F95420] hover:text-[#D84315] hover:underline cursor-pointer flex items-center gap-0.5"
              >
                <span>Ver detalle</span>
                <span>→</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3.5 my-auto">
            {/* Donut chart */}
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex-shrink-0 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={32}
                    outerRadius={50}
                    dataKey="value"
                    strokeWidth={2}
                    stroke="#FFFFFF"
                  >
                    {categoryPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[11px] font-black text-[#29344D] leading-tight">
                  {isBalanceHidden ? '$ •••' : `$ ${totalExpenses.toLocaleString('es-AR')}`}
                </span>
                <span className="text-[8px] text-[#7C8498] uppercase tracking-wider font-semibold">Total</span>
              </div>
            </div>

            {/* Legend with percentages */}
            <div className="flex-1 space-y-1.5 text-[11px] w-full">
              {categoryPieData.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 truncate min-w-0">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-[#7C8498] truncate font-medium">{item.name}</span>
                  </div>
                  <span className="font-bold text-[#29344D] tabular-nums flex-shrink-0 text-[10px]">
                    {item.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Card: Últimos movimientos (Blanco #FFFFFF con Borde #E9E4F2) */}
        <div className="bg-[#FFFFFF] rounded-2xl sm:rounded-3xl p-3.5 sm:p-4.5 border border-[#E9E4F2] shadow-xs transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[12.5px] sm:text-[13.5px] font-bold text-[#29344D] flex items-center gap-1.5">
              <span>🕒</span>
              <span>Últimos movimientos</span>
            </h3>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('transactions')}
                className="text-[11.5px] font-semibold text-[#F95420] hover:text-[#D84315] hover:underline cursor-pointer flex items-center gap-0.5"
              >
                <span>Ver todos</span>
                <span>→</span>
              </button>
            )}
          </div>

          {recentMovements.length === 0 ? (
            <div className="py-4 text-center">
              <p className="text-[12.5px] text-[#7C8498] font-medium">No hay movimientos registrados</p>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('transactions')}
                  className="mt-1 text-[11.5px] font-semibold text-[#F95420] hover:underline cursor-pointer"
                >
                  + Cargar primer gasto
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#E9E4F2]">
              {recentMovements.slice(0, 3).map((tx) => (
                <div
                  key={tx.id}
                  onClick={() => onNavigateTab ? onNavigateTab('transactions') : {}}
                  className="py-1.5 sm:py-2 flex items-center justify-between gap-2.5 hover:bg-[#F7F3FC]/50 rounded-xl px-1 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-7.5 h-7.5 rounded-lg flex items-center justify-center text-xs flex-shrink-0 ${
                      tx.isIncome
                        ? 'bg-emerald-500/10 text-emerald-600'
                        : 'bg-orange-500/10 text-orange-600'
                    }`}>
                      {tx.emoji}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#29344D] truncate">{tx.title}</p>
                      <p className="text-[10px] text-[#7C8498] font-medium truncate">{tx.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <span className={`text-[12.5px] font-black tabular-nums ${
                      tx.isIncome ? 'text-emerald-600' : 'text-[#F95420]'
                    }`}>
                      {tx.isIncome ? '+' : '-'} ${tx.amount.toLocaleString('es-AR', { maximumFractionDigits: 2 })}
                    </span>
                    <ChevronRight className="w-3 h-3 text-[#7C8498]" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Score Diario */}
      <DailyScoreModal
        isOpen={isScoreModalOpen}
        onClose={() => setIsScoreModalOpen(false)}
        score={dailyScore}
        onFinalizeDay={handleFinalizeDay}
        isFinalized={isScoreUnlockedToday}
        currency={profile?.currency || 'ARS'}
      />

      {/* Modal de Cotizaciones Completo */}
      <CurrencyModal
        isOpen={isCurrencyModalOpen}
        onClose={() => setIsCurrencyModalOpen(false)}
        availableBalanceArs={availableBalance}
        totalExpensesArs={totalExpenses}
        isBalanceHidden={isBalanceHidden}
      />

      {/* Modal de Flujo de Caja Completo */}
      <CashFlowModal
        isOpen={isCashFlowModalOpen}
        onClose={() => setIsCashFlowModalOpen(false)}
        transactions={transactions}
        currentBalance={availableBalance}
        vencimientos={vencimientos}
        isPro={isPro}
        onUpgradeToPro={onUpgradeToPro}
        onNavigateToVencimientos={() => {
          setIsCashFlowModalOpen(false);
          if (onNavigateTab) onNavigateTab('card_alerts');
        }}
      />

      {/* Modal de Alertas Críticas de Presupuesto */}
      <BudgetCriticalAlertsModal
        isOpen={isAlertsModalOpen}
        onClose={() => setIsAlertsModalOpen(false)}
        budgets={budgets}
        monthExpensesList={monthExpensesList}
        categoryColors={categoryColors}
        categoryMap={categoryMap}
        isBalanceHidden={isBalanceHidden}
        onOpenBudgetModal={onOpenBudgetModal}
        onNavigateTab={onNavigateTab}
      />

      {/* Modal de Detalle "Podés gastar hoy" */}
      {isSafeSpendModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-[#E9E4F2] text-slate-800 my-auto">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-black text-base text-[#29344D]">Podés gastar hoy</h3>
                <p className="text-xs text-[#7C8498] mt-0.5">
                  Margen diario real descontando vencimientos y cuotas hasta tu próximo cobro
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSafeSpendModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Fórmula visual limpia */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] text-slate-500 block">Saldo disponible hoy</span>
                  <span className="text-sm font-black text-slate-900 tabular-nums">
                    {safeToSpend.currentBalance < 0 ? '- ' : ''}$ {Math.abs(safeToSpend.currentBalance).toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] text-slate-500 block">Compromisos hasta {safeToSpend.nextPaydayLabel}</span>
                  <span className="text-sm font-black text-rose-600 tabular-nums">
                    − $ {safeToSpend.committedTotal.toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[11px] text-slate-500 block">Libre antes de cobrar</span>
                  <span className={`text-sm font-black tabular-nums ${safeToSpend.freeAvailable < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {safeToSpend.freeAvailable < 0 ? '- ' : ''}$ {Math.abs(safeToSpend.freeAvailable).toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F3FC] border border-[#E9E4F2]">
                  <span className="text-[11px] text-[#6A35E1] font-semibold block">
                    Disponible por día ({safeToSpend.daysUntilPayday} días)
                  </span>
                  <span className="text-base font-black text-[#29344D] tabular-nums">
                    $ {safeToSpend.dailySafeSpend.toLocaleString('es-AR')} / día
                  </span>
                </div>
              </div>

              {/* Ajuste rápido del día habitual de cobro */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#29344D]">Día habitual de cobro</span>
                  <span className="text-[11px] text-[#7C8498]">
                    {safeToSpend.isCustomPayday
                      ? `Fijado en el día ${notifSettings.customPaydayDay}`
                      : `Detectado automático (días ${safeToSpend.detectedPaydays.join(', ')})`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Automático', value: null },
                    { label: 'Día 1', value: 1 },
                    { label: 'Día 5', value: 5 },
                    { label: 'Día 10', value: 10 },
                    { label: 'Día 15', value: 15 },
                  ].map(opt => {
                    const active = (notifSettings.customPaydayDay ?? null) === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => handleUpdatePayday(opt.value)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#6A35E1] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lista de compromisos incluidos hasta el próximo cobro */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#29344D]">
                    Vencimientos y cuotas incluidos ({safeToSpend.commitmentItems.length})
                  </span>
                  <span className="text-[11px] text-[#7C8498] tabular-nums">
                    Venc. $ {safeToSpend.committedVencimientos.toLocaleString('es-AR')} · Cuotas $ {safeToSpend.committedCuotas.toLocaleString('es-AR')}
                  </span>
                </div>

                {safeToSpend.commitmentItems.length === 0 ? (
                  <p className="text-xs text-[#7C8498] py-3 text-center border border-dashed border-slate-200 rounded-2xl">
                    No tenés vencimientos ni cuotas pendientes antes del {safeToSpend.nextPaydayLabel}.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                    {safeToSpend.commitmentItems.map(item => (
                      <div key={item.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">{item.label}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.dueDate} · {item.sourceType === 'cuota' ? 'Cuota tarjeta' : 'Vencimiento'}
                          </p>
                        </div>
                        <span className="font-black text-rose-600 tabular-nums shrink-0">
                          − $ {item.amount.toLocaleString('es-AR')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              {onOpenCashFlowTab && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSafeSpendModalOpen(false);
                    onOpenCashFlowTab('calendar');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#F7F3FC] hover:bg-[#EFE8FA] text-[#6A35E1] text-xs font-bold cursor-pointer"
                >
                  Abrir Calendario de tensión
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSafeSpendModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#29344D] hover:bg-[#1e2639] text-white text-xs font-bold cursor-pointer ml-auto"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DashboardOverview;
