import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Calendar, 
  Receipt, 
  RotateCcw, 
  Download, 
  History,
  Search, 
  ChevronDown, 
  ChevronRight, 
  ChevronLeft, 
  SlidersHorizontal, 
  ShoppingCart, 
  Bus, 
  Zap, 
  Ticket, 
  HeartPulse, 
  Home, 
  DollarSign, 
  Music, 
  BookOpen, 
  Shirt, 
  Laptop, 
  Package, 
  Plus, 
  X, 
  Check, 
  Edit3, 
  Trash2, 
  Copy, 
  Filter, 
  CreditCard, 
  Sparkles, 
  MoreHorizontal,
  ArrowUpDown,
  CalendarRange,
  Users,
  LayoutGrid,
  Mic,
  Upload,
  FileText,
  Paperclip,
  Camera,
  Tag
} from 'lucide-react';
import { 
  CategoryColors, 
  CategoryMap, 
  CoupleProfile, 
  DateRangePreset, 
  ExpenseMode,
  FilterState, 
  Transaction 
} from '../types';
import { formatCurrency, formatDateEs } from '../utils/formatters';
import { resolveCanonicalCategory, resolveCanonicalSubcategory, sortCategoryNames } from '../data/initialData';

interface TransactionsTableProps {
  transactions?: Transaction[];
  filteredTransactions?: Transaction[];
  filters?: FilterState;
  onFilterChange?: (newFilters: Partial<FilterState>) => void;
  onResetFilters?: () => void;
  categoryMap?: CategoryMap;
  categoryColors?: CategoryColors;
  profile: CoupleProfile;
  onEditTransaction?: (tx: Transaction) => void;
  onEdit?: (tx: Transaction) => void;
  onDeleteTransaction?: (id: string) => void;
  onDelete?: (id: string) => void;
  onDuplicateTransaction?: (tx: Transaction) => void;
  onExportCSV?: () => void;
  onOpenImportModal?: () => void;
  onOpenMonthlyReport?: () => void;
  onResetData?: () => void;
  onNavigateTab?: (tab: any) => void;
  onOpenCloudSync?: () => void;
  onOpenNewTransaction?: () => void;
  onOpenImageModal?: () => void;
}

const DEFAULT_FILTERS: FilterState = {
  search: '',
  mode: 'all',
  categoria: 'ALL',
  subcategoria: 'ALL',
  dateRange: 'all',
  pagadoPor: 'ALL',
  metodoPago: 'ALL',
  soloCuotas: 'ALL',
};

// Helper to determine category icon and soft pastel background
const getCategoryVisuals = (catName?: string, tipo?: string) => {
  if (tipo === 'ingreso') {
    return {
      icon: DollarSign,
      bg: 'bg-emerald-50',
      text: 'text-emerald-600',
      border: 'border-emerald-100',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-100'
    };
  }
  const lower = (catName || '').toLowerCase();
  if (lower.includes('alimento') || lower.includes('supermercado') || lower.includes('comida') || lower.includes('coto') || lower.includes('carrefour') || lower.includes('dia')) {
    return {
      icon: ShoppingCart,
      bg: 'bg-purple-50',
      text: 'text-purple-600',
      border: 'border-purple-100',
      badgeBg: 'bg-purple-50 text-purple-700 border-purple-100'
    };
  }
  if (lower.includes('transporte') || lower.includes('colectivo') || lower.includes('sube') || lower.includes('viaje') || lower.includes('auto') || lower.includes('nafta') || lower.includes('uber')) {
    return {
      icon: Bus,
      bg: 'bg-orange-50',
      text: 'text-[#F95420]',
      border: 'border-orange-100',
      badgeBg: 'bg-orange-50 text-orange-700 border-orange-100'
    };
  }
  if (lower.includes('servicio') || lower.includes('luz') || lower.includes('agua') || lower.includes('gas') || lower.includes('edenor') || lower.includes('aysa') || lower.includes('metrogas')) {
    return {
      icon: Zap,
      bg: 'bg-sky-50',
      text: 'text-sky-600',
      border: 'border-sky-100',
      badgeBg: 'bg-sky-50 text-sky-700 border-sky-100'
    };
  }
  if (lower.includes('entretenimiento') || lower.includes('cine') || lower.includes('salida') || lower.includes('ocio') || lower.includes('hoyts') || lower.includes('teatro')) {
    return {
      icon: Ticket,
      bg: 'bg-pink-50',
      text: 'text-pink-600',
      border: 'border-pink-100',
      badgeBg: 'bg-pink-50 text-pink-700 border-pink-100'
    };
  }
  if (lower.includes('salud') || lower.includes('farmacia') || lower.includes('farmacity') || lower.includes('médico') || lower.includes('medico') || lower.includes('remedio')) {
    return {
      icon: HeartPulse,
      bg: 'bg-emerald-50',
      text: 'text-emerald-600',
      border: 'border-emerald-100',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-100'
    };
  }
  if (lower.includes('hogar') || lower.includes('alquiler') || lower.includes('expensas') || lower.includes('mueble') || lower.includes('casa')) {
    return {
      icon: Home,
      bg: 'bg-amber-50',
      text: 'text-amber-600',
      border: 'border-amber-100',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-100'
    };
  }
  if (lower.includes('streaming') || lower.includes('música') || lower.includes('musica') || lower.includes('spotify') || lower.includes('netflix') || lower.includes('youtube')) {
    return {
      icon: Music,
      bg: 'bg-purple-50',
      text: 'text-[#6F2EC5]',
      border: 'border-purple-100',
      badgeBg: 'bg-purple-50 text-purple-700 border-purple-100'
    };
  }
  if (lower.includes('educación') || lower.includes('educacion') || lower.includes('curso') || lower.includes('libro')) {
    return {
      icon: BookOpen,
      bg: 'bg-blue-50',
      text: 'text-blue-600',
      border: 'border-blue-100',
      badgeBg: 'bg-blue-50 text-blue-700 border-blue-100'
    };
  }
  if (lower.includes('ropa') || lower.includes('indumentaria') || lower.includes('calzado') || lower.includes('zapatillas')) {
    return {
      icon: Shirt,
      bg: 'bg-rose-50',
      text: 'text-rose-600',
      border: 'border-rose-100',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-100'
    };
  }
  if (lower.includes('tecnología') || lower.includes('tecnologia') || lower.includes('computación')) {
    return {
      icon: Laptop,
      bg: 'bg-indigo-50',
      text: 'text-indigo-600',
      border: 'border-indigo-100',
      badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-100'
    };
  }
  return {
    icon: Package,
    bg: 'bg-slate-50',
    text: 'text-slate-600',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-50 text-slate-700 border-slate-200'
  };
};

// Friendly date formatting e.g. "Hoy, 10:30", "Ayer, 18:40", "20/05/2026"
const formatFriendlyDate = (dateStr?: string, timeStr?: string) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);

  const today = new Date();
  const isToday = today.getFullYear() === y && today.getMonth() + 1 === m && today.getDate() === d;

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYesterday = yesterday.getFullYear() === y && yesterday.getMonth() + 1 === m && yesterday.getDate() === d;

  const timeSuffix = timeStr ? `, ${timeStr}` : '';

  if (isToday) return `Hoy${timeSuffix}`;
  if (isYesterday) return `Ayer${timeSuffix}`;

  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d)}/${pad(m)}/${y}${timeSuffix}`;
};

// Friendly date group header formatting (e.g. "Hoy", "Ayer", "Lunes, 28 Sep")
const formatDateGroupHeader = (dateStr?: string) => {
  if (!dateStr || dateStr === 'Sin fecha') return { title: 'Sin fecha asignada', isToday: false, isYesterday: false };
  const today = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(yesterday.getDate())}`;

  if (dateStr === todayStr) {
    return { title: 'Hoy', isToday: true, isYesterday: false };
  }
  if (dateStr === yesterdayStr) {
    return { title: 'Ayer', isToday: false, isYesterday: true };
  }

  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const d = parseInt(parts[2], 10);
      const dateObj = new Date(y, m - 1, d);
      const daysOfWeek = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const dayName = daysOfWeek[dateObj.getDay()];
      const monthName = months[m - 1];
      const yearSuffix = y !== today.getFullYear() ? ` ${y}` : '';
      return { title: `${dayName}, ${d} ${monthName}${yearSuffix}`, isToday: false, isYesterday: false };
    }
  } catch {}
  return { title: dateStr, isToday: false, isYesterday: false };
};

export const TransactionsTable: React.FC<TransactionsTableProps> = ({
  transactions = [],
  filteredTransactions,
  filters = DEFAULT_FILTERS,
  onFilterChange = (_: Partial<FilterState>) => {},
  onResetFilters = () => {},
  categoryMap = {},
  categoryColors = {},
  profile,
  onEditTransaction,
  onEdit,
  onDeleteTransaction,
  onDelete,
  onDuplicateTransaction = () => {},
  onExportCSV = () => {},
  onOpenImportModal,
  onOpenMonthlyReport,
  onResetData = () => {},
  onNavigateTab,
  onOpenCloudSync,
  onOpenNewTransaction,
  onOpenImageModal,
}) => {
  const effectiveFiltered = filteredTransactions || transactions || [];
  const effectiveTransactions = transactions || filteredTransactions || [];
  const handleEdit = onEditTransaction || onEdit || (() => {});
  const handleDelete = onDeleteTransaction || onDelete || (() => {});

  const activeFilters: FilterState = {
    ...DEFAULT_FILTERS,
    ...filters,
  };

  // Date Dropdown state
  const [isDateMenuOpen, setIsDateMenuOpen] = useState(false);
  const [showCustomDates, setShowCustomDates] = useState(
    activeFilters.dateRange === 'custom' || Boolean(activeFilters.startDate || activeFilters.endDate)
  );
  const dateMenuRef = useRef<HTMLDivElement>(null);

  // Pin state
  const [isPinned, setIsPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gastoar_is_filterbar_pinned') === 'true';
    } catch {
      return false;
    }
  });

  const togglePin = () => {
    const next = !isPinned;
    setIsPinned(next);
    try {
      localStorage.setItem('gastoar_is_filterbar_pinned', String(next));
    } catch {}
  };

  // Sorting state
  const [sortBy, setSortBy] = useState<'recent' | 'oldest' | 'highest' | 'lowest'>('recent');

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Close date menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dateMenuRef.current && !dateMenuRef.current.contains(e.target as Node)) {
        setIsDateMenuOpen(false);
      }
    };
    if (isDateMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDateMenuOpen]);


  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters, sortBy]);

  // User identity
  const isUser1 = profile.currentUser === 'user1';
  const user1Name = profile.user1Name || 'Usuario 1';
  const user2Name = profile.user2Name || 'Usuario 2';

  // Total filtered amount
  const totalFilteredAmount = useMemo(() => {
    return effectiveFiltered.reduce((acc, t) => acc + (t?.monto || 0), 0);
  }, [effectiveFiltered]);

  // Split expenses vs income for hero card metrics
  const totalExpenses = useMemo(() => {
    return effectiveFiltered
      .filter(t => t?.tipoTransaccion !== 'ingreso')
      .reduce((acc, t) => acc + Math.abs(t?.monto || 0), 0);
  }, [effectiveFiltered]);

  const totalIncome = useMemo(() => {
    return effectiveFiltered
      .filter(t => t?.tipoTransaccion === 'ingreso')
      .reduce((acc, t) => acc + Math.abs(t?.monto || 0), 0);
  }, [effectiveFiltered]);

  // Overall percent metric (ratio of expenses to income, or proportion of total)
  const percentSpent = useMemo(() => {
    if (totalIncome > 0) {
      return Math.min(100, Math.max(0, Math.round((totalExpenses / totalIncome) * 100)));
    }
    const allIncome = (effectiveTransactions || [])
      .filter(t => t?.tipoTransaccion === 'ingreso')
      .reduce((acc, t) => acc + Math.abs(t?.monto || 0), 0);
    if (allIncome > 0) {
      return Math.min(100, Math.max(0, Math.round((totalExpenses / allIncome) * 100)));
    }
    if (effectiveTransactions.length > 0 && totalExpenses > 0) {
      return Math.min(100, Math.max(0, Math.round((effectiveFiltered.length / effectiveTransactions.length) * 100)));
    }
    return 0;
  }, [totalExpenses, totalIncome, effectiveFiltered.length, effectiveTransactions]);

  // Circular gauge math matching user attachment
  const r = 38, cx = 50, cy = 50;
  const circ = 2 * Math.PI * r;
  const dash = (percentSpent / 100) * circ;

  // Get active date range human title
  const getDateRangeTitle = () => {
    if (activeFilters.selectedMonth) {
      const [y, m] = activeFilters.selectedMonth.split('-');
      const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
      return `${months[parseInt(m, 10) - 1] || m} ${y}`;
    }
    if (activeFilters.startDate && activeFilters.endDate) {
      return `${formatDateEs(activeFilters.startDate)} - ${formatDateEs(activeFilters.endDate)}`;
    }
    switch (activeFilters.dateRange) {
      case 'today': return 'Hoy';
      case 'this_week': return 'Esta semana';
      case 'this_month': return 'Este mes';
      case 'last_month': return 'Mes anterior';
      case 'last_30_days': return 'Últimos 30 días';
      case 'last_90_days': return 'Últimos 90 días';
      case 'this_year': return 'Este año';
      case 'custom': return 'Rango personalizado';
      case 'all':
      default:
        return 'Todo el historial';
    }
  };

  const handleSelectPreset = (preset: DateRangePreset) => {
    if (preset === 'custom') {
      setShowCustomDates(true);
      onFilterChange({ dateRange: 'custom', selectedMonth: undefined });
    } else {
      setShowCustomDates(false);
      onFilterChange({
        dateRange: preset,
        startDate: undefined,
        endDate: undefined,
        selectedMonth: undefined
      });
    }
    setIsDateMenuOpen(false);
  };

  // Active filter indicators
  const isDateFiltered = Boolean(
    (activeFilters.dateRange && activeFilters.dateRange !== 'all') ||
    activeFilters.startDate ||
    activeFilters.endDate ||
    activeFilters.selectedMonth
  );
  const isModeFiltered = Boolean(activeFilters.mode && activeFilters.mode !== 'all');
  const isCategoryFiltered = Boolean(activeFilters.categoria && activeFilters.categoria !== 'ALL');
  const isSubcategoryFiltered = Boolean(activeFilters.subcategoria && activeFilters.subcategoria !== 'ALL');
  const isSearchFiltered = Boolean(activeFilters.search && activeFilters.search.trim() !== '');

  const activeFiltersCount =
    (isDateFiltered ? 1 : 0) +
    (isModeFiltered ? 1 : 0) +
    (isCategoryFiltered ? 1 : 0) +
    (isSubcategoryFiltered ? 1 : 0) +
    (isSearchFiltered ? 1 : 0);

  // Category totals for filter dropdown (canonicalized so legacy names unify)
  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    (effectiveTransactions || []).forEach(t => {
      if (!t || t.tipoTransaccion === 'ingreso') return;
      const cat = resolveCanonicalCategory(t.categoria || 'Otros', categoryMap);
      totals[cat] = (totals[cat] || 0) + Math.abs(t.monto || 0);
    });
    return totals;
  }, [effectiveTransactions, categoryMap]);

  // Only show categories that have actual expenses (> 0), or the currently selected category
  const categoriesWithSpending = useMemo(() => {
    const activeWithSpending = Object.entries(categoryTotals)
      .filter(([catName, amount]) => Number(amount) > 0 || activeFilters.categoria === catName)
      .sort((a, b) => Number(b[1]) - Number(a[1])) // highest expense first
      .map(([catName]) => catName);

    if (activeWithSpending.length === 0) {
      return sortCategoryNames(Object.keys(categoryMap)).slice(0, 6);
    }
    return activeWithSpending;
  }, [categoryTotals, activeFilters.categoria, categoryMap]);

  // Subcategory totals & options (scoped to selected category when one is active)
  const subcategoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    const targetCat = isCategoryFiltered
      ? resolveCanonicalCategory(activeFilters.categoria, categoryMap)
      : null;
    (effectiveTransactions || []).forEach(t => {
      if (!t || t.tipoTransaccion === 'ingreso') return;
      const txCat = resolveCanonicalCategory(t.categoria || 'Otros', categoryMap);
      if (targetCat && txCat !== targetCat) {
        return;
      }
      const sub = resolveCanonicalSubcategory(
        t.subcategoria || '',
        txCat,
        categoryMap,
        `${t.concepto || ''} ${t.descripcion || ''}`
      );
      if (!sub) return;
      totals[sub] = (totals[sub] || 0) + Math.abs(t.monto || 0);
    });
    return totals;
  }, [effectiveTransactions, isCategoryFiltered, activeFilters.categoria, categoryMap]);

  const subcategoryOptions = useMemo(() => {
    const activeCanonicalSub = isSubcategoryFiltered
      ? resolveCanonicalSubcategory(activeFilters.subcategoria, activeFilters.categoria !== 'ALL' ? activeFilters.categoria : undefined, categoryMap)
      : 'ALL';

    const withSpending = Object.entries(subcategoryTotals)
      .filter(([subName, amount]) => Number(amount) > 0 || activeCanonicalSub === subName)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .map(([subName]) => subName);

    const catalogSubs = new Set<string>();
    if (isCategoryFiltered) {
      const targetCat = resolveCanonicalCategory(activeFilters.categoria, categoryMap);
      (categoryMap[targetCat] || []).forEach(s => {
        if (typeof s === 'string' && s.trim()) {
          catalogSubs.add(resolveCanonicalSubcategory(s, targetCat, categoryMap));
        }
      });
    } else {
      Object.entries(categoryMap).forEach(([catKey, list]) => {
        if (!Array.isArray(list)) return;
        const canonCat = resolveCanonicalCategory(catKey, categoryMap);
        list.forEach(s => {
          if (typeof s === 'string' && s.trim()) {
            catalogSubs.add(resolveCanonicalSubcategory(s, canonCat, categoryMap));
          }
        });
      });
    }

    const withoutSpending = Array.from(catalogSubs)
      .filter(s => !withSpending.includes(s))
      .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));

    return { withSpending, withoutSpending };
  }, [subcategoryTotals, isCategoryFiltered, isSubcategoryFiltered, activeFilters.categoria, activeFilters.subcategoria, categoryMap]);

  // Sort transactions
  const sortedTransactions = useMemo(() => {
    return [...effectiveFiltered].sort((a, b) => {
      if (sortBy === 'recent') {
        const diff = (b.fecha || '').localeCompare(a.fecha || '');
        if (diff !== 0) return diff;
        return (b.id || '').localeCompare(a.id || '');
      }
      if (sortBy === 'oldest') {
        const diff = (a.fecha || '').localeCompare(b.fecha || '');
        if (diff !== 0) return diff;
        return (a.id || '').localeCompare(b.id || '');
      }
      if (sortBy === 'highest') {
        return (b.monto || 0) - (a.monto || 0);
      }
      if (sortBy === 'lowest') {
        return (a.monto || 0) - (b.monto || 0);
      }
      return 0;
    });
  }, [effectiveFiltered, sortBy]);

  // Pagination state (12 items per page for balanced date grouping)
  const itemsPerPage = 12;
  const totalPages = Math.max(1, Math.ceil(sortedTransactions.length / itemsPerPage));
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedTransactions.slice(start, start + itemsPerPage);
  }, [sortedTransactions, currentPage, itemsPerPage]);

  // Group paginated transactions by date
  interface DateGroup {
    dateKey: string;
    displayDate: string;
    isToday: boolean;
    isYesterday: boolean;
    totalExpense: number;
    totalIncome: number;
    transactions: Transaction[];
  }

  const groupedTransactions = useMemo<DateGroup[]>(() => {
    const groupsMap = new Map<string, Transaction[]>();

    paginatedTransactions.forEach(tx => {
      const key = tx.fecha || 'Sin fecha';
      const existing = groupsMap.get(key) || [];
      existing.push(tx);
      groupsMap.set(key, existing);
    });

    const groups: DateGroup[] = [];
    groupsMap.forEach((txList, dateKey) => {
      const headerInfo = formatDateGroupHeader(dateKey);
      const totalExpense = txList
        .filter(t => t.tipoTransaccion !== 'ingreso')
        .reduce((sum, t) => sum + Math.abs(t.monto || 0), 0);
      const totalIncome = txList
        .filter(t => t.tipoTransaccion === 'ingreso')
        .reduce((sum, t) => sum + Math.abs(t.monto || 0), 0);

      groups.push({
        dateKey,
        displayDate: headerInfo.title,
        isToday: headerInfo.isToday,
        isYesterday: headerInfo.isYesterday,
        totalExpense,
        totalIncome,
        transactions: txList,
      });
    });

    return groups;
  }, [paginatedTransactions, profile.currency]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto font-sans pb-16">

      {/* 1. Header: Section title + Actions (Estilo idéntico a Gastos en Cuotas / Resumen) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <p className="text-sm text-gray-400">Historial & Finanzas</p>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Movimientos</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onOpenImageModal && (
            <button
              type="button"
              onClick={onOpenImageModal}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-purple-200 bg-purple-50 hover:bg-purple-100 text-[#6F2EC5] transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
              title="Registrar gasto escaneando foto o captura de comprobante"
            >
              <Camera className="w-3.5 h-3.5 text-[#6936F5]" />
              <span>Escanear foto</span>
            </button>
          )}

          {onOpenImportModal && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-purple-50/50 text-slate-700 hover:text-[#6F2EC5] transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
              title="Importar resumen CSV, PDF o foto de comprobante"
            >
              <Upload className="w-3.5 h-3.5 text-[#6936F5]" />
              <span>Importar</span>
            </button>
          )}

          {onOpenMonthlyReport && (
            <button
              type="button"
              onClick={onOpenMonthlyReport}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-purple-50/50 text-slate-700 hover:text-[#6F2EC5] transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
              title="Ver cierre mensual, liquidación WhatsApp y reporte PDF/HTML"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Cierre Mensual</span>
            </button>
          )}

          {onExportCSV && !onOpenMonthlyReport && (
            <button
              type="button"
              onClick={onExportCSV}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-purple-50/50 text-slate-700 hover:text-[#6F2EC5] transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
              title="Descargar movimientos filtrados en formato CSV"
            >
              <History className="w-3.5 h-3.5 text-slate-500" />
              <span>Exportar CSV</span>
            </button>
          )}

          {onOpenNewTransaction && (
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 bg-[#6936F5] hover:bg-[#5b2bd9]"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Movimiento</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Hero Balance Card (Unified GastoAR style — Zero Circular Gauge) */}
      <div
        style={{ background: 'linear-gradient(135deg, #4C1D95 0%, #6D3FEA 55%, #7C3AED 100%)' }}
        className="text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-purple-300/30 relative overflow-hidden"
      >
        <div className="w-full">
          <p className="text-xs sm:text-sm font-medium text-white/80 mb-1.5 tracking-wide">
            Saldo total gastado
          </p>
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <h2 className="text-[32px] sm:text-4xl font-black font-outfit text-white tracking-tight leading-none truncate">
              {formatCurrency(
                totalExpenses > 0 ? totalExpenses : totalFilteredAmount,
                profile.currency
              )}
            </h2>
            {totalIncome > 0 && (
              <span className="text-xs text-white/80 font-medium">
                {percentSpent}% de ingresos
              </span>
            )}
          </div>
          <div className="h-1.5 rounded-full overflow-hidden mb-3 bg-white/20">
            <div
              className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-[#FFA234] via-[#F97316] to-[#F95420]"
              style={{ 
                width: `${Math.min(100, Math.max(totalExpenses > 0 || totalIncome > 0 ? 5 : 0, percentSpent))}%`, 
              }}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-white/85 flex-wrap">
            <span>Total gastos:{" "}
              <span className="font-semibold text-white">{formatCurrency(totalExpenses, profile.currency)}</span>
            </span>
            <span>•</span>
            <span>Ingresos:{" "}
              <span className="font-semibold text-emerald-300">{formatCurrency(totalIncome, profile.currency)}</span>
            </span>
            <span>•</span>
            <span>Movimientos:{" "}
              <span className="font-semibold text-white">{filteredTransactions?.length ?? transactions?.length ?? 0}</span>
            </span>
          </div>
        </div>
      </div>

      {/* ROW 2: SEARCH INPUT & 3 FILTER PILLS */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs space-y-3 relative">
        
        {/* Top Header of Filter Container: Label, Count Badge & Reset */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
              Filtros
            </span>
            {activeFiltersCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-[#6F2EC5] text-white shadow-2xs">
                <span>{activeFiltersCount} activo{activeFiltersCount > 1 ? 's' : ''}</span>
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-slate-400">
                Ninguno activo
              </span>
            )}
          </div>

          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>

        {/* Search input with live counter & clear button */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={activeFilters.search ?? ''}
              onChange={(e) => onFilterChange({ search: e.target.value })}
              placeholder="Buscar por concepto..."
              className="w-full pl-10 pr-24 py-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 focus:bg-white transition-all font-medium"
            />
            {/* Live counter and clear button inside search */}
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {isSearchFiltered && (
                <>
                  <span className={`text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full ${
                    effectiveFiltered.length > 0 
                      ? 'bg-purple-100 text-[#6F2EC5]' 
                      : 'bg-rose-100 text-rose-700'
                  }`}>
                    {effectiveFiltered.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ search: '' })}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                    title="Borrar búsqueda"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className={`p-2.5 border rounded-2xl transition-all cursor-pointer shadow-2xs shrink-0 flex items-center gap-1.5 ${
              activeFiltersCount > 0 
                ? 'bg-purple-50 border-purple-300 text-[#6F2EC5]' 
                : 'bg-slate-50 hover:bg-purple-50 border-slate-200/80 hover:border-purple-200 text-slate-600 hover:text-[#6F2EC5]'
            }`}
            title="Restablecer filtros"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFiltersCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#6F2EC5] text-white text-[9px] font-black flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        {/* Active search / filters feedback strip */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {isSearchFiltered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[#6F2EC5] border border-purple-200 text-[11px] font-bold shadow-2xs">
                <span>Buscar: «{activeFilters.search}» ({effectiveFiltered.length})</span>
                <button type="button" onClick={() => onFilterChange({ search: '' })} className="hover:text-purple-900 cursor-pointer ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {isDateFiltered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[#6F2EC5] border border-purple-200 text-[11px] font-bold shadow-2xs">
                <span>Fecha: {getDateRangeTitle()}</span>
                <button type="button" onClick={() => handleSelectPreset('all')} className="hover:text-purple-900 cursor-pointer ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {isModeFiltered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[#6F2EC5] border border-purple-200 text-[11px] font-bold shadow-2xs">
                <span>Modo: {activeFilters.mode === 'pareja' ? 'Compartido' : 'Personal'}</span>
                <button type="button" onClick={() => onFilterChange({ mode: 'all' })} className="hover:text-purple-900 cursor-pointer ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {isCategoryFiltered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[#6F2EC5] border border-purple-200 text-[11px] font-bold shadow-2xs">
                <span>Categoría: {activeFilters.categoria}</span>
                <button type="button" onClick={() => onFilterChange({ categoria: 'ALL', subcategoria: 'ALL' })} className="hover:text-purple-900 cursor-pointer ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {isSubcategoryFiltered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[#6F2EC5] border border-purple-200 text-[11px] font-bold shadow-2xs">
                <span>Subcategoría: {activeFilters.subcategoria}</span>
                <button type="button" onClick={() => onFilterChange({ subcategoria: 'ALL' })} className="hover:text-purple-900 cursor-pointer ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}

        {/* 4 Dropdown Filter Pills (Responsive on mobile, Active visual indicators) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          
          {/* Pill 1: Fecha */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDateMenuOpen(prev => !prev)}
              className={`w-full border rounded-2xl p-2.5 flex items-center justify-between gap-2.5 transition-all text-left cursor-pointer group shadow-2xs ${
                isDateFiltered 
                  ? 'bg-purple-50/70 border-[#6F2EC5] ring-1 ring-purple-400/30' 
                  : 'bg-slate-50 hover:bg-purple-50/50 border-slate-200/80 hover:border-purple-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isDateFiltered ? 'bg-[#6F2EC5] text-white shadow-2xs' : 'bg-purple-100/70 text-[#6F2EC5]'
                }`}>
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="block text-[10px] font-medium text-slate-400 leading-tight">
                      Fecha
                    </span>
                    {isDateFiltered && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6F2EC5]" />
                    )}
                  </div>
                  <span className={`block text-xs font-bold leading-tight truncate transition-colors ${
                    isDateFiltered ? 'text-[#6F2EC5]' : 'text-slate-800 group-hover:text-[#6F2EC5]'
                  }`}>
                    {getDateRangeTitle()}
                  </span>
                </div>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isDateMenuOpen ? 'rotate-180 text-[#6F2EC5]' : ''}`} />
            </button>

            {/* Date Preset Dropdown Modal/Popup */}
            {isDateMenuOpen && (
              <div 
                ref={dateMenuRef}
                className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-purple-100 p-2 z-40 animate-in fade-in zoom-in-95 duration-150 space-y-1"
              >
                <div className="p-2 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Seleccionar período
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-56 overflow-y-auto p-1 text-xs">
                  {[
                    { id: 'all', label: 'Todo el historial' },
                    { id: 'today', label: 'Hoy' },
                    { id: 'this_week', label: 'Esta semana' },
                    { id: 'this_month', label: 'Este mes' },
                    { id: 'last_month', label: 'Mes anterior' },
                    { id: 'last_30_days', label: 'Últimos 30 días' },
                    { id: 'last_90_days', label: 'Últimos 90 días' },
                    { id: 'this_year', label: 'Este año' },
                    { id: 'custom', label: 'Personalizado...' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPreset(item.id as DateRangePreset)}
                      className={`px-3 py-2 text-left rounded-xl font-bold transition-all cursor-pointer flex items-center justify-between ${
                        activeFilters.dateRange === item.id 
                          ? 'bg-purple-50 text-[#6F2EC5]' 
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{item.label}</span>
                      {activeFilters.dateRange === item.id && <Check className="w-3.5 h-3.5 text-[#6F2EC5]" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pill 2: Modo */}
          <div className="relative">
            <div className={`w-full border rounded-2xl p-2.5 flex items-center justify-between gap-2.5 transition-all text-left cursor-pointer group shadow-2xs relative ${
              isModeFiltered 
                ? 'bg-purple-50/70 border-[#6F2EC5] ring-1 ring-purple-400/30' 
                : 'bg-slate-50 hover:bg-purple-50/50 border-slate-200/80 hover:border-purple-300'
            }`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isModeFiltered ? 'bg-[#6F2EC5] text-white shadow-2xs' : 'bg-purple-100/70 text-[#6F2EC5]'
                }`}>
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="block text-[10px] font-medium text-slate-400 leading-tight">
                      Modo
                    </span>
                    {isModeFiltered && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6F2EC5]" />
                    )}
                  </div>
                  <span className={`block text-xs font-bold leading-tight truncate transition-colors ${
                    isModeFiltered ? 'text-[#6F2EC5]' : 'text-slate-800 group-hover:text-[#6F2EC5]'
                  }`}>
                    {activeFilters.mode === 'pareja' ? 'Compartido' : activeFilters.mode === 'individual' ? 'Personal' : 'Todos'}
                  </span>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              
              {/* Invisible native select over pill */}
              <select
                value={activeFilters.mode || 'all'}
                onChange={(e) => onFilterChange({ mode: e.target.value as ExpenseMode })}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                title="Filtrar por modo de gasto"
              >
                <option value="all">Modo: Todos</option>
                <option value="individual">Modo: Personal</option>
                <option value="pareja">Modo: Compartido</option>
              </select>
            </div>
          </div>

          {/* Pill 3: Categorías */}
          <div className="relative">
            <div className={`w-full border rounded-2xl p-2.5 flex items-center justify-between gap-2.5 transition-all text-left cursor-pointer group shadow-2xs relative ${
              isCategoryFiltered 
                ? 'bg-purple-50/70 border-[#6F2EC5] ring-1 ring-purple-400/30' 
                : 'bg-slate-50 hover:bg-purple-50/50 border-slate-200/80 hover:border-purple-300'
            }`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isCategoryFiltered ? 'bg-[#6F2EC5] text-white shadow-2xs' : 'bg-purple-100/70 text-[#6F2EC5]'
                }`}>
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="block text-[10px] font-medium text-slate-400 leading-tight">
                      Categoría
                    </span>
                    {isCategoryFiltered && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6F2EC5]" />
                    )}
                  </div>
                  <span className={`block text-xs font-bold leading-tight truncate transition-colors ${
                    isCategoryFiltered ? 'text-[#6F2EC5]' : 'text-slate-800 group-hover:text-[#6F2EC5]'
                  }`}>
                    {activeFilters.categoria === 'ALL' ? 'Todas' : activeFilters.categoria}
                  </span>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />

              {/* Invisible native select over pill */}
              <select
                value={activeFilters.categoria || 'ALL'}
                onChange={(e) => onFilterChange({ categoria: e.target.value, subcategoria: 'ALL' })}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                title="Filtrar por categoría"
              >
                <option value="ALL">Todas las Categorías</option>
                {categoriesWithSpending.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} {categoryTotals[cat] ? `(${formatCurrency(categoryTotals[cat], profile.currency)})` : ''}
                  </option>
                ))}
                {sortCategoryNames(Object.keys(categoryMap))
                  .filter(c => !categoriesWithSpending.includes(c))
                  .map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
              </select>
            </div>
          </div>

          {/* Pill 4: Subcategoría */}
          <div className="relative">
            <div className={`w-full border rounded-2xl p-2.5 flex items-center justify-between gap-2.5 transition-all text-left cursor-pointer group shadow-2xs relative overflow-hidden ${
              isSubcategoryFiltered
                ? 'bg-purple-50/70 border-[#6F2EC5] ring-1 ring-purple-400/30'
                : 'bg-slate-50 hover:bg-purple-50/50 border-slate-200/80 hover:border-purple-300'
            }`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isSubcategoryFiltered ? 'bg-[#6F2EC5] text-white shadow-2xs' : 'bg-purple-100/70 text-[#6F2EC5]'
                }`}>
                  <Tag className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="block text-[10px] font-medium text-slate-400 leading-tight">
                      Subcategoría
                    </span>
                    {isSubcategoryFiltered && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6F2EC5]" />
                    )}
                  </div>
                  <span className={`block text-xs font-bold leading-tight truncate transition-colors ${
                    isSubcategoryFiltered ? 'text-[#6F2EC5]' : 'text-slate-800 group-hover:text-[#6F2EC5]'
                  }`}>
                    {activeFilters.subcategoria === 'ALL' ? 'Todas' : activeFilters.subcategoria}
                  </span>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />

              <select
                value={activeFilters.subcategoria || 'ALL'}
                onChange={(e) => onFilterChange({ subcategoria: e.target.value })}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                title="Filtrar por subcategoría"
              >
                <option value="ALL">
                  {isCategoryFiltered ? `Todas de ${activeFilters.categoria}` : 'Todas las Subcategorías'}
                </option>
                {subcategoryOptions.withSpending.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub} {subcategoryTotals[sub] ? `(${formatCurrency(subcategoryTotals[sub], profile.currency)})` : ''}
                  </option>
                ))}
                {subcategoryOptions.withoutSpending.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          </div>

        </div>

        {/* Custom Date Range Inputs (when custom is selected) */}
        {(showCustomDates || activeFilters.dateRange === 'custom') && (
          <div className="p-3 bg-purple-50/70 rounded-2xl border border-purple-100 flex flex-wrap items-center gap-2 text-xs animate-in fade-in duration-150">
            <span className="font-bold text-[#6F2EC5] text-[11px]">Rango de fechas:</span>
            <input
              type="date"
              value={activeFilters.startDate ?? ''}
              onChange={(e) => onFilterChange({ dateRange: 'custom', startDate: e.target.value, selectedMonth: undefined })}
              className="bg-white border border-purple-200 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-800"
            />
            <span className="text-slate-400 font-bold">-</span>
            <input
              type="date"
              value={activeFilters.endDate ?? ''}
              onChange={(e) => onFilterChange({ dateRange: 'custom', endDate: e.target.value, selectedMonth: undefined })}
              className="bg-white border border-purple-200 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-800"
            />
          </div>
        )}

      </div>


      {/* ROW 4: MOVIMIENTOS HEADER (Count badge + Ordenar por) */}
      <div className="flex items-center justify-between gap-3 pt-3 px-1">
        <div className="flex items-center gap-2">
          <h3 className="font-black text-slate-900 text-xs sm:text-sm tracking-wider uppercase">
            Movimientos
          </h3>
          <span className="bg-purple-100 text-[#6F2EC5] text-xs font-black px-2 py-0.5 rounded-full">
            {effectiveFiltered.length}
          </span>
        </div>

        {/* Sort Selector */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 font-bold">Ordenar</span>
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="pl-2.5 pr-7 py-1 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 shadow-2xs cursor-pointer"
            >
              <option value="recent">Más recientes</option>
              <option value="oldest">Más antiguos</option>
              <option value="highest">Mayor monto</option>
              <option value="lowest">Menor monto</option>
            </select>
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* ROW 5: TRANSACTIONS LIST CARDS GROUPED BY DATE */}
      <div className="space-y-4">
        {groupedTransactions.length > 0 ? (
          groupedTransactions.map((group) => (
            <div key={group.dateKey} className="space-y-2">
              
              {/* Group Date Header with subtotal */}
              <div className="flex items-center justify-between px-2 pt-2 pb-1 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${
                    group.isToday 
                      ? 'bg-[#6F2EC5] ring-4 ring-purple-100' 
                      : group.isYesterday 
                      ? 'bg-amber-500 ring-4 ring-amber-100' 
                      : 'bg-slate-300'
                  }`} />
                  <span className="text-xs sm:text-sm font-black text-slate-800 tracking-tight">
                    {group.displayDate}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                    {group.transactions.length} {group.transactions.length === 1 ? 'movimiento' : 'movimientos'}
                  </span>
                </div>

                {/* Day subtotals */}
                <div className="text-right text-xs font-bold flex items-center gap-1.5 sm:gap-2">
                  {group.totalExpense > 0 && (
                    <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 shadow-2xs">
                      - {formatCurrency(group.totalExpense, profile.currency)}
                    </span>
                  )}
                  {group.totalIncome > 0 && (
                    <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 shadow-2xs">
                      + {formatCurrency(group.totalIncome, profile.currency)}
                    </span>
                  )}
                </div>
              </div>

              {/* Transactions in this group */}
              <div className="space-y-2">
                {group.transactions.map((tx) => {
                  const visuals = getCategoryVisuals(tx.categoria, tx.tipoTransaccion);
                  const Icon = visuals.icon;
                  const isExpense = tx.tipoTransaccion !== 'ingreso';
                  const payerName = tx.pagadoPor === 'user1' ? user1Name : user2Name;
                  const payerInitial = (payerName || 'U').charAt(0).toUpperCase();
                  const isPayerUser1 = tx.pagadoPor === 'user1';
                  const friendlyDate = formatFriendlyDate(tx.fecha, tx.hora);
                  const isInstallment = Boolean(tx.esCuotas || (tx.cuotasTotal && tx.cuotasTotal > 1));

                  return (
                    <div
                      key={tx.id}
                      onClick={() => handleEdit(tx)}
                      className="bg-white rounded-2xl border border-slate-200/80 hover:border-purple-300 p-3.5 sm:p-4 transition-all shadow-2xs hover:shadow-xs flex items-center justify-between gap-3 group cursor-pointer"
                    >
                      {/* LEFT: Category Icon + (Concept + Category Badge + Time • Payer) */}
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${visuals.bg} ${visuals.text} ${visuals.border} shadow-2xs`}>
                          <Icon className="w-6 h-6" />
                        </div>

                        <div className="min-w-0 space-y-0.5">
                          {/* Concept */}
                          <h4 className="font-bold text-slate-900 text-sm sm:text-base leading-snug truncate group-hover:text-[#6F2EC5] transition-colors">
                            {tx.concepto || 'Sin concepto'}
                          </h4>

                          {/* Category Pill Badge */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold border ${visuals.badgeBg}`}>
                              {tx.categoria || 'General'}
                            </span>

                            {isInstallment && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                <CreditCard className="w-2.5 h-2.5" />
                                <span>Cuota {tx.cuotaActual || 1}/{tx.cuotasTotal || 1}</span>
                              </span>
                            )}

                            {tx.inputMethod === 'audio' && (
                              <span 
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200"
                                title={tx.audioTranscription ? `Audio: "${tx.audioTranscription}"` : 'Cargado por voz'}
                              >
                                <Mic className="w-2.5 h-2.5 text-purple-600" />
                                <span>Voz</span>
                              </span>
                            )}

                            {tx.inputMethod === 'image' && (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                                title="Registrado por lectura de imagen"
                              >
                                <Camera className="w-2.5 h-2.5 text-indigo-600" />
                                <span>Imagen</span>
                              </span>
                            )}

                            {tx.comprobanteUrl && (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                                title="Contiene ticket adjunto"
                              >
                                <Paperclip className="w-2.5 h-2.5" />
                                <span>Ticket</span>
                              </span>
                            )}
                          </div>

                          {/* Time and Payer */}
                          <p className="text-xs text-slate-400 font-medium pt-0.5 flex items-center gap-1.5">
                            <span>{(tx as any).hora ? `${(tx as any).hora}` : friendlyDate}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-500 font-semibold">{payerName}</span>
                          </p>
                        </div>
                      </div>

                      {/* RIGHT: Amount/Method + Payer Avatar Circle + Chevron */}
                      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
                        {/* Amount & Payment Method */}
                        <div className="text-right">
                          <p className={`font-black text-sm sm:text-base tracking-tight ${
                            isExpense ? 'text-rose-600' : 'text-emerald-600'
                          }`}>
                            {isExpense 
                              ? `- $ ${Math.abs(tx.monto).toLocaleString('es-AR', { minimumFractionDigits: 2 })}` 
                              : `+$ ${Math.abs(tx.monto).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`}
                          </p>
                          <p className="text-[11px] font-medium text-slate-400 truncate max-w-[95px] sm:max-w-[130px]">
                            {tx.metodoPago || 'Tarjeta'}
                          </p>
                        </div>

                        {/* Payer Avatar Circle ("S" purple, "L" orange) */}
                        <div
                          className={`w-7 h-7 rounded-full text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs ${
                            isPayerUser1 ? 'bg-[#6F2EC5]' : 'bg-[#F95420]'
                          }`}
                          title={`Pagado por: ${payerName}`}
                        >
                          {payerInitial}
                        </div>

                        {/* Direct Action buttons: Edit & Delete */}
                        <div className="flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(tx);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#6F2EC5] hover:bg-purple-50 transition-colors cursor-pointer"
                            title="Editar movimiento"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(tx.id);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Borrar movimiento"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Chevron Right */}
                        <div className="text-slate-300 group-hover:text-[#6F2EC5] transition-colors hidden sm:block">
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          ))
        ) : isSearchFiltered ? (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#6F2EC5] flex items-center justify-center mx-auto shadow-2xs">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">
              No encontramos movimientos para "{activeFilters.search}"
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              Probá con otra palabra clave o limpiá la búsqueda para ver todas las transacciones.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => onFilterChange({ search: '' })}
                className="px-4 py-2 bg-[#6F2EC5] hover:bg-[#5B21B6] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
              >
                Borrar búsqueda
              </button>
              {activeFiltersCount > 1 && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Restablecer todos los filtros
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#6F2EC5] flex items-center justify-center mx-auto shadow-2xs">
              <Receipt className="w-7 h-7 text-[#6F2EC5]" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">
              No se encontraron transacciones con los filtros seleccionados
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              Ajustá el período de fechas o cambiá la categoría para ver movimientos registrados.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 bg-[#6F2EC5] hover:bg-[#5B21B6] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
              >
                Restablecer Filtros
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ROW 6: PAGINATION & 'VER MÁS MOVIMIENTOS >' FOOTER */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 px-1">
          
          {/* Pagination Controls */}
          <div className="flex items-center gap-1.5 justify-center">
            {/* Previous button */}
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Page buttons */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  currentPage === page
                    ? 'bg-[#6F2EC5] text-white shadow-xs'
                    : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {page}
              </button>
            ))}

            {totalPages > 5 && (
              <>
                <span className="text-slate-400 text-xs px-1">...</span>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    currentPage === totalPages
                      ? 'bg-[#6F2EC5] text-white shadow-xs'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {totalPages}
                </button>
              </>
            )}

            {/* Next button */}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Right Link: Ver más movimientos > */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (currentPage < totalPages) {
                  setCurrentPage(p => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 250, behavior: 'smooth' });
                } else if (onFilterChange) {
                  onFilterChange({ dateRange: 'all', search: '', categoria: 'ALL' });
                  setCurrentPage(1);
                }
              }}
              className="text-xs sm:text-sm font-bold text-[#6F2EC5] hover:text-[#5B21B6] hover:underline flex items-center gap-1 cursor-pointer transition-colors"
              title={currentPage < totalPages ? `Ver página ${currentPage + 1} de ${totalPages}` : "Ver todos los movimientos sin filtros"}
            >
              <span>{currentPage < totalPages ? 'Ver más movimientos' : 'Ver todos los movimientos'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      )}

    </div>
  );
};
