import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  AlertTriangle, BarChart3, BellRing, Calendar, Check, CheckCircle2, ChevronDown, ChevronRight,
  Edit3, Lightbulb, Plus, Settings2, ShieldCheck, Target, TrendingDown, TrendingUp,
  WalletCards, X, Sparkles, HelpCircle, Flame, Crown, RotateCcw, CheckSquare, Square,
  Info, ArrowUpRight, Zap, Search, Filter, LayoutGrid, List, ArrowUpDown, SlidersHorizontal,
  FileText, Eye, Layers, FolderCog, Star
} from 'lucide-react';
import { Budgets, CategoryColors, CategoryMap, Transaction } from '../types';
import { formatCurrency } from '../utils/formatters';
import { isLegacyCategoryAlias, makeSubFavKey, resolveCanonicalCategory, resolveCanonicalSubcategory, sanitizeBudgetCategories, sortCategoryNames } from '../data/initialData';
import { BudgetComparisonView } from './BudgetComparisonView';
import { InflationModeSection } from './InflationModeSection';
import { BudgetInsightsSection } from './budget/BudgetInsightsSection';
import { BudgetCategoryEditModal } from './budget/BudgetCategoryEditModal';
import {
  InflationModeEngine,
  InflationSettings,
  IPC_CATEGORY_RATES,
  IPC_GENERAL_RATE,
  InflationReport,
  BudgetProjection
} from '../InflationModeEngine';

interface BudgetSectionProps {
  budgets: Budgets;
  categoryMap: CategoryMap;
  categoryColors: CategoryColors;
  categoryAliases?: Record<string, string>;
  transactions: Transaction[];
  currency: string;
  isPro?: boolean;
  onOpenBudgetModal: () => void;
  onCreateBudget?: (mode?: 'empty' | 'copy' | 'real') => void;
  onUpdateBudgets?: (newBudgets: Budgets) => void;
  onSelectCategory?: (category: string) => void;
  onUpgradeToPro?: () => void;
  onAddSubcategory?: (categoryName: string, subcatName: string) => void;
  onRenameCategory?: (oldName: string, newName: string, alias?: string, color?: string) => void;
  onRenameSubcategory?: (categoryName: string, oldSubName: string, newSubName: string) => void;
  onDeleteSubcategory?: (categoryName: string, subcatName: string) => void;
  onOpenCategoryManager?: () => void;
  favoriteCategories?: string[];
  favoriteSubcategories?: string[];
  onToggleFavoriteCategory?: (catName: string) => void;
  onToggleFavoriteSubcategory?: (catName: string, subcatName: string) => void;
}

const DEFAULT_BUDGETS: Budgets = { categories: {}, subcategories: {} };
type BudgetView = 'budget' | 'insights' | 'alerts' | 'projection' | 'comparison';
type DisplayMode = 'list' | 'grid';
type SortOption = 'default' | 'risk' | 'spent' | 'percentage' | 'limit' | 'name';

export const BudgetSection: React.FC<BudgetSectionProps> = ({
  budgets = DEFAULT_BUDGETS,
  categoryMap = {},
  categoryColors = {},
  categoryAliases = {},
  transactions = [],
  currency = 'ARS',
  isPro = false,
  onOpenBudgetModal,
  onCreateBudget,
  onUpdateBudgets,
  onSelectCategory,
  onUpgradeToPro,
  onAddSubcategory,
  onRenameCategory,
  onRenameSubcategory,
  onDeleteSubcategory,
  onOpenCategoryManager,
  favoriteCategories = [],
  favoriteSubcategories = [],
  onToggleFavoriteCategory,
  onToggleFavoriteSubcategory,
}) => {
  const [view, setView] = useState<BudgetView>('budget');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('list');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [projectionPercent, setProjectionPercent] = useState(budgets?.projectionGrowthPercent || 15);
  const [projectionSource, setProjectionSource] = useState<'current_budget' | 'real_expenses'>('current_budget');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'favorites' | 'with_limit' | 'risk' | 'no_limit'>('all');

  const favCatSet = useMemo(() => new Set(favoriteCategories), [favoriteCategories]);
  const favSubSet = useMemo(() => new Set(favoriteSubcategories), [favoriteSubcategories]);

  // ─── Estado Modo Inflación IPC (Plan Pro) ──────────────────────────────────
  const [projectionSubTab, setProjectionSubTab] = useState<'ipc_pro' | 'standard'>('ipc_pro');
  const [ipcSettings, setIpcSettings] = useState<InflationSettings>(() => InflationModeEngine.defaultSettings());
  const [ipcMonthsAhead, setIpcMonthsAhead] = useState<number>(1);
  const [selectedIpcCategories, setSelectedIpcCategories] = useState<string[]>([]);
  const [previousBudgetsBackup, setPreviousBudgetsBackup] = useState<Budgets | null>(null);
  const [ipcNotice, setIpcNotice] = useState<string | null>(null);
  const [selectedStartMode, setSelectedStartMode] = useState<'empty' | 'copy' | 'real'>('empty');
  const [previewMode, setPreviewMode] = useState<'auto' | 'empty' | 'active'>('auto');

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const day = now.getDate();
  const daysRemaining = Math.max(1, daysInMonth - day);
  const monthLabel = now.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase());
  const monthIso = `${year}-${String(month + 1).padStart(2, '0')}`;
  const prevMonthDate = new Date(year, month - 1, 1);
  const previousMonthLabel = prevMonthDate.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });

  const expenses = useMemo(
    () =>
      transactions.filter(
        tx =>
          tx &&
          tx.tipoTransaccion !== 'ingreso' &&
          tx.categoria !== 'Ingresos' &&
          tx.fecha?.startsWith(monthIso)
      ),
    [transactions, monthIso]
  );

  const cleanBudgetCategories = useMemo(
    () => sanitizeBudgetCategories(budgets.categories, budgets.subcategories, categoryMap).categories,
    [budgets.categories, budgets.subcategories, categoryMap]
  );

  const spending = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach(tx => {
      const cat = resolveCanonicalCategory(tx.categoria, categoryMap);
      map[cat] = (map[cat] || 0) + (Number(tx.monto) || 0);
    });
    return map;
  }, [expenses, categoryMap]);

  const subSpendingByCategory = useMemo(() => {
    const map: Record<string, Record<string, number>> = {};
    expenses.forEach(tx => {
      if (!tx.categoria || !tx.subcategoria) return;
      const cat = resolveCanonicalCategory(tx.categoria, categoryMap);
      const sub = resolveCanonicalSubcategory(
        tx.subcategoria,
        cat,
        categoryMap,
        `${tx.concepto || ''} ${tx.descripcion || ''}`
      );
      if (!sub) return;
      if (!map[cat]) map[cat] = {};
      map[cat][sub] = (map[cat][sub] || 0) + (Number(tx.monto) || 0);
    });
    return map;
  }, [expenses, categoryMap]);

  const catalogOrderMap = useMemo(() => {
    const map: Record<string, number> = {};
    sortCategoryNames(Object.keys(categoryMap || {})).forEach((cat, idx) => {
      map[cat] = idx;
    });
    return map;
  }, [categoryMap]);

  const categories = useMemo(() => {
    const mapKeys = sortCategoryNames(Object.keys(categoryMap || {})).filter(
      c => c !== 'Ingresos' && !isLegacyCategoryAlias(c, categoryMap, Object.keys(cleanBudgetCategories))
    );
    const extras = sortCategoryNames(
      Array.from(
        new Set([...Object.keys(cleanBudgetCategories), ...Object.keys(spending)])
      ).filter(
        c =>
          !(c in catalogOrderMap) &&
          c !== 'Ingresos' &&
          !isLegacyCategoryAlias(c, categoryMap, Object.keys(cleanBudgetCategories))
      )
    );
    return [...mapKeys, ...extras];
  }, [categoryMap, catalogOrderMap, cleanBudgetCategories, spending]);

  const threshold = budgets.alertThresholdPercent || 80;

  const rows = useMemo(() => categories.map((category, idx) => {
    const subs = categoryMap[category] || [];
    const subSum = subs.reduce((acc, s) => acc + (Number(budgets.subcategories?.[s]) || 0), 0);
    const rawCatLimit = Number(cleanBudgetCategories[category] || 0);
    const limit = Math.max(rawCatLimit, subSum);
    const spent = Number(spending[category] || 0);
    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const status = limit <= 0 ? 'none' : pct >= 100 ? 'exceeded' : pct >= threshold ? 'warning' : 'ok';
    const configuredSubCount = subs.filter(s => (Number(budgets.subcategories?.[s]) || 0) > 0).length;
    const isFav = favCatSet.has(category);
    const hasFavSub = subs.some(s => favSubSet.has(makeSubFavKey(category, s)));
    return {
      category,
      orderIndex: catalogOrderMap[category] ?? (10000 + idx),
      limit,
      rawCatLimit,
      subSum,
      spent,
      pct,
      status,
      remaining: limit - spent,
      color: categoryColors[category] || '#7928CA',
      alias: categoryAliases[category] || '',
      subs,
      subsCount: subs.length,
      configuredSubCount,
      isFav,
      hasFavSub,
    };
  }), [categories, catalogOrderMap, cleanBudgetCategories, budgets.subcategories, spending, threshold, categoryColors, categoryAliases, categoryMap, favCatSet, favSubSet]);

  const summary = useMemo(() => {
    const totalBudget = rows.reduce((s, r) => s + r.limit, 0);
    const totalSpent = rows.reduce((s, r) => s + r.spent, 0);
    const assigned = rows.filter(r => r.limit > 0).length;
    const risk = rows.filter(r => r.status === 'warning' || r.status === 'exceeded').length;
    const safe = rows.filter(r => r.status === 'ok').length;
    const remaining = totalBudget - totalSpent;
    return {
      totalBudget,
      totalSpent,
      assigned,
      risk,
      safe,
      remaining,
      pct: totalBudget ? Math.round((totalSpent / totalBudget) * 100) : 0
    };
  }, [rows]);

  const hasActiveBudget = useMemo(() => {
    return rows.some(r => r.limit > 0);
  }, [rows]);

  // If user loads or saves a budget while previewing empty state, return automatically to active view
  useEffect(() => {
    if (hasActiveBudget && previewMode === 'empty') {
      setPreviewMode('auto');
    }
  }, [budgets?.updatedAt]);

  const isBudgetEmpty = previewMode === 'empty' ? true : previewMode === 'active' ? false : !hasActiveBudget;

  const sortedAndFilteredRows = useMemo(() => {
    const list = rows.filter(r => {
      if (search.trim()) {
        const query = search.toLowerCase();
        const catMatch = r.category.toLowerCase().includes(query);
        const aliasMatch = (r.alias || '').toLowerCase().includes(query);
        const subMatch = r.subs.some(s => s.toLowerCase().includes(query));
        if (!catMatch && !aliasMatch && !subMatch) return false;
      }
      if (categoryFilter === 'favorites') return r.isFav || r.hasFavSub;
      if (categoryFilter === 'with_limit') return r.limit > 0;
      if (categoryFilter === 'risk') return r.status === 'warning' || r.status === 'exceeded';
      if (categoryFilter === 'no_limit') return r.limit <= 0;
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'default') {
        // Keep categories in fixed deterministic catalog order so rows never jump around
        return a.orderIndex - b.orderIndex;
      }
      if (sortBy === 'risk') {
        const score = (r: typeof a) => (r.status === 'exceeded' ? 3 : r.status === 'warning' ? 2 : r.limit > 0 ? 1 : 0);
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        const pctDiff = b.pct - a.pct;
        if (pctDiff !== 0) return pctDiff;
        return a.orderIndex - b.orderIndex;
      }
      if (sortBy === 'spent') {
        const diff = b.spent - a.spent;
        return diff !== 0 ? diff : a.orderIndex - b.orderIndex;
      }
      if (sortBy === 'percentage') {
        const diff = b.pct - a.pct;
        return diff !== 0 ? diff : a.orderIndex - b.orderIndex;
      }
      if (sortBy === 'limit') {
        const diff = b.limit - a.limit;
        return diff !== 0 ? diff : a.orderIndex - b.orderIndex;
      }
      return a.category.localeCompare(b.category);
    });
  }, [rows, search, categoryFilter, sortBy]);

  const realByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.filter(tx => tx && tx.tipoTransaccion !== 'ingreso' && tx.categoria !== 'Ingresos').forEach(tx => {
      const cat = resolveCanonicalCategory(tx.categoria, categoryMap);
      map[cat] = (map[cat] || 0) + Number(tx.monto || 0);
    });
    return map;
  }, [transactions, categoryMap]);

  const projection = useMemo(() => {
    const factor = 1 + projectionPercent / 100;
    return rows.filter(r => (projectionSource === 'current_budget' ? r.limit > 0 : (realByCategory[r.category] || r.limit) > 0)).map(r => {
      const base = projectionSource === 'current_budget' ? r.limit : (realByCategory[r.category] || r.limit);
      return { ...r, base, projected: Math.round(base * factor / 1000) * 1000 };
    });
  }, [rows, projectionPercent, projectionSource, realByCategory]);
  const projectedTotal = projection.reduce((s, r) => s + r.projected, 0);

  const handleSaveCategoryAndSubcategories = (
    categoryName: string,
    calculatedCategoryBudget: number,
    newSubcategoryBudgets: Record<string, number>
  ) => {
    if (!onUpdateBudgets) return;
    const nextCategories = { ...(budgets.categories || {}) };
    if (calculatedCategoryBudget > 0) {
      nextCategories[categoryName] = calculatedCategoryBudget;
    } else {
      delete nextCategories[categoryName];
    }

    const nextSubcategories = { ...(budgets.subcategories || {}) };
    Object.entries(newSubcategoryBudgets).forEach(([sub, val]) => {
      const num = Number(val) || 0;
      if (num > 0) {
        nextSubcategories[sub] = num;
      } else {
        delete nextSubcategories[sub];
      }
    });

    onUpdateBudgets({
      ...budgets,
      categories: nextCategories,
      subcategories: nextSubcategories,
    });
  };

  const applyProjection = () => {
    if (!onUpdateBudgets) return;
    const cats: Record<string, number> = { ...(budgets.categories || {}) };
    projection.forEach(r => { cats[r.category] = r.projected; });
    onUpdateBudgets({ ...budgets, categories: cats, projectionGrowthPercent: projectionPercent, lastProjectedDate: new Date().toISOString() });
  };

  const openQuick = (category: string, _value?: number) => { setEditingCategory(category); };
  const toggleCategoryExpand = (category: string) => {
    setExpandedCategories(prev => ({ ...prev, [category]: !prev[category] }));
  };

  // ─── Proyecciones IPC Pro con InflationModeEngine ─────────────────────────
  const ipcReport: InflationReport = useMemo(() => {
    return InflationModeEngine.calculateProjections(budgets, ipcSettings, ipcMonthsAhead);
  }, [budgets, ipcSettings, ipcMonthsAhead]);

  useEffect(() => {
    if (ipcReport.projections.length > 0 && selectedIpcCategories.length === 0) {
      setSelectedIpcCategories(ipcReport.projections.map(p => p.category));
    }
  }, [ipcReport.projections]);

  const handleApplyIpcAdjustment = () => {
    if (!onUpdateBudgets) return;
    setPreviousBudgetsBackup(JSON.parse(JSON.stringify(budgets)));
    const updated = InflationModeEngine.applyAdjustment(
      budgets,
      ipcReport,
      selectedIpcCategories.length > 0 ? selectedIpcCategories : undefined
    );
    onUpdateBudgets(updated);
    const affectedCount = selectedIpcCategories.length || ipcReport.projections.length;
    setIpcNotice(`¡Ajuste por inflación IPC aplicado con éxito a ${affectedCount} categoría${affectedCount === 1 ? '' : 's'}!`);
    setTimeout(() => setIpcNotice(null), 6000);
  };

  const handleUndoIpcAdjustment = () => {
    if (previousBudgetsBackup && onUpdateBudgets) {
      onUpdateBudgets(previousBudgetsBackup);
      setPreviousBudgetsBackup(null);
      setIpcNotice('Se restablecieron los presupuestos anteriores.');
      setTimeout(() => setIpcNotice(null), 4000);
    }
  };

  const tabs: Array<[BudgetView, string, React.ElementType]> = [
    ['budget', 'Presupuesto', WalletCards],
    ['insights', 'Insights', Sparkles],
    ['alerts', 'Alertas y Límites', BellRing],
    ['projection', 'Proyección & IPC', TrendingUp],
    ['comparison', 'Comparativa', BarChart3],
  ];

  return (
    <div className="budget-responsive max-w-4xl mx-auto space-y-4 font-sans pb-16">
      {/* 1. Unified Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <p className="text-sm text-gray-400">Planificación · {monthLabel}</p>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Presupuesto</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {hasActiveBudget && (
            <button
              type="button"
              onClick={() => setPreviewMode(p => p === 'empty' ? 'active' : 'empty')}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#190731] hover:bg-purple-50/50 dark:hover:bg-purple-900/40 border border-slate-200 dark:border-purple-800 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title={isBudgetEmpty ? "Volver a la vista con presupuesto" : "Previsualizar versión sin presupuesto"}
            >
              <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{isBudgetEmpty ? 'Ver con presupuesto' : 'Vista inicial'}</span>
            </button>
          )}

          {typeof onOpenBudgetModal === 'function' && (
            <button
              type="button"
              onClick={onOpenBudgetModal}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#190731] hover:bg-purple-50 dark:hover:bg-purple-900/40 border border-purple-200 dark:border-purple-800 text-[#6936F5] dark:text-purple-300 font-bold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Editar límites de todas las categorías y subcategorías"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Editar Categorías y Subcategorías</span>
            </button>
          )}

          {typeof onOpenCategoryManager === 'function' && (
            <button
              type="button"
              onClick={onOpenCategoryManager}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#190731] hover:bg-purple-50 dark:hover:bg-purple-900/40 border border-slate-200 dark:border-purple-800 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Crear o eliminar categorías y subcategorías"
            >
              <FolderCog className="w-3.5 h-3.5 text-[#7928CA] dark:text-purple-300" />
              <span>Gestionar rubros</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (typeof onCreateBudget === 'function') {
                onCreateBudget(isBudgetEmpty ? selectedStartMode : 'empty');
              } else if (typeof onOpenBudgetModal === 'function') {
                onOpenBudgetModal();
              }
            }}
            className="px-4 py-2 rounded-xl bg-[#6936F5] hover:bg-[#5b2bd9] text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-xs active:scale-95 cursor-pointer"
            title="Crear o iniciar presupuesto mensual"
          >
            <Plus className="w-4 h-4" />
            <span>Crear Presupuesto</span>
          </button>
        </div>
      </div>

      {/* 2. Unified Full-Width Purple Hero Balance Card (Zero Circular Gauges) */}
      <div
        style={{ background: 'linear-gradient(135deg, #4C1D95 0%, #6D3FEA 55%, #7C3AED 100%)' }}
        className="text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-purple-300/30 relative overflow-hidden"
      >
        <div className="w-full">
          <p className="text-xs sm:text-sm font-medium text-white/80 mb-1.5 tracking-wide">
            {summary.totalBudget > 0 ? 'Disponible restante del presupuesto' : 'Gasto registrado este mes'}
          </p>
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <h2 className="text-[32px] sm:text-4xl font-black font-outfit text-white tracking-tight leading-none truncate">
              {formatCurrency(summary.totalBudget > 0 ? summary.remaining : summary.totalSpent, currency)}
            </h2>
            {summary.totalBudget > 0 && (
              <span className="text-xs text-white/80 font-medium">
                {summary.pct}% utilizado
              </span>
            )}
          </div>
          <div className="h-1.5 rounded-full overflow-hidden mb-3 bg-white/20">
            <div
              className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-[#FFA234] via-[#F97316] to-[#F95420]"
              style={{ width: `${Math.min(100, Math.max(summary.totalSpent > 0 ? 5 : 0, summary.pct))}%` }}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-white/85 flex-wrap">
            <span>Asignado:{" "}
              <span className="font-semibold text-white">{formatCurrency(summary.totalBudget, currency)}</span>
            </span>
            <span>•</span>
            <span>Gastado:{" "}
              <span className="font-semibold text-amber-300">{formatCurrency(summary.totalSpent, currency)}</span>
            </span>
            <span>•</span>
            <span>Restan {daysRemaining} días del mes</span>
          </div>
        </div>
      </div>

      <section className="rounded-3xl border border-slate-200/80 bg-white shadow-xs overflow-hidden dark:bg-[#140728] dark:border-purple-900/40">
        {/* ─── BARRA DE PESTAÑAS ─── */}
        <div className="px-3 sm:px-5 border-b border-slate-100 dark:border-purple-900/40 flex items-center justify-between gap-2.5 bg-slate-50/50 dark:bg-[#16072b]/50">
          <div className="flex min-w-0 overflow-x-auto gap-1 pt-2 sm:pt-2.5 pb-1 no-scrollbar">
            {tabs.map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`px-3 sm:px-3.5 py-2 rounded-t-xl text-xs font-black flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  view === id
                    ? 'bg-white dark:bg-[#140728] text-[#7928CA] dark:text-purple-300 shadow-xs border-t-2 border-[#7928CA]'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-[#190731]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ─── VISTA 1: PRESUPUESTO PRINCIPAL ─────────────────────────────── */}
        {view === 'budget' && (
          <div className="p-4 sm:p-6 space-y-6">
            {isBudgetEmpty ? (
              /* ─── VERSIÓN 1: SIN PRESUPUESTO CREADO (DISEÑO EXACTO SOLICITADO) ─── */
              <div className="space-y-6 animate-in fade-in duration-200">
                {hasActiveBudget && previewMode === 'empty' && (
                  <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-[#7928CA] dark:text-purple-300 flex items-center justify-between gap-3">
                    <span>Estás previsualizando la <strong>Versión 1 (Sin presupuesto creado)</strong>. Tus datos de presupuesto siguen guardados.</span>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('active')}
                      className="px-3 py-1 bg-white dark:bg-[#1A0B2E] border border-purple-200 rounded-xl text-xs font-black cursor-pointer hover:bg-purple-100"
                    >
                      Volver
                    </button>
                  </div>
                )}

                {/* 1. Hero Card: Creá tu primer presupuesto */}
                <div className="rounded-[28px] border border-purple-100/90 dark:border-purple-900/40 bg-[#F8F7FF] dark:bg-[#1A0B2E] p-6 sm:p-10 text-center shadow-xs">
                  <h2 className="text-2xl sm:text-3xl font-black text-[#1E0836] dark:text-white tracking-tight">
                    Creá tu primer presupuesto
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-purple-200/70 mt-2 max-w-lg mx-auto leading-relaxed">
                    Definí cuánto querés gastar en cada categoría este mes y GastoAR te avisará cuando estés cerca del límite.
                  </p>

                  {/* Botones de acción principales */}
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
                    {/* Botón Naranja: Crear presupuesto */}
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof onCreateBudget === 'function') {
                          onCreateBudget(selectedStartMode);
                        } else if (typeof onOpenBudgetModal === 'function') {
                          onOpenBudgetModal();
                        }
                      }}
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#F95420] hover:bg-[#EA4A18] text-white font-black text-xs sm:text-sm shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>Crear presupuesto</span>
                    </button>

                    {/* Botón Blanco con borde violeta: Usar gastos reales como base */}
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof onCreateBudget === 'function') {
                          onCreateBudget('real');
                        } else if (typeof onOpenBudgetModal === 'function') {
                          onOpenBudgetModal();
                        }
                      }}
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-white dark:bg-[#140728] border-2 border-[#7928CA]/70 hover:border-[#7928CA] text-[#4C1D95] dark:text-purple-300 hover:bg-purple-50/60 dark:hover:bg-purple-950/40 font-black text-xs sm:text-sm shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                    >
                      <FileText className="w-4 h-4 text-[#7928CA]" />
                      <span>Usar gastos reales como base</span>
                    </button>
                  </div>
                </div>

                {/* 2. Sección: ¿Cómo querés empezar? */}
                <div className="space-y-3">
                  <h3 className="font-black text-base sm:text-lg text-[#1E0836] dark:text-white">
                    ¿Cómo querés empezar?
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {/* Opción 1: Desde cero */}
                    <button
                      type="button"
                      onClick={() => setSelectedStartMode('empty')}
                      className={`text-left p-5 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                        selectedStartMode === 'empty'
                          ? 'border-2 border-[#7928CA] bg-white dark:bg-[#1A0B2E] ring-4 ring-purple-500/10 shadow-xs'
                          : 'border border-slate-200/90 dark:border-purple-900/50 bg-white dark:bg-[#140728] hover:border-purple-300 dark:hover:border-purple-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-black text-sm text-[#1E0836] dark:text-white">
                          Desde cero
                        </h4>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selectedStartMode === 'empty'
                            ? 'border-[#7928CA]'
                            : 'border-slate-300 dark:border-purple-800'
                        }`}>
                          {selectedStartMode === 'empty' && (
                            <div className="w-2.5 h-2.5 rounded-full bg-[#7928CA]" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                        Definí el límite de cada categoría manualmente.
                      </p>
                    </button>

                    {/* Opción 2: Usar mes anterior */}
                    <button
                      type="button"
                      onClick={() => setSelectedStartMode('copy')}
                      className={`text-left p-5 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                        selectedStartMode === 'copy'
                          ? 'border-2 border-[#7928CA] bg-white dark:bg-[#1A0B2E] ring-4 ring-purple-500/10 shadow-xs'
                          : 'border border-slate-200/90 dark:border-purple-900/50 bg-white dark:bg-[#140728] hover:border-purple-300 dark:hover:border-purple-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-black text-sm text-[#1E0836] dark:text-white">
                          Usar mes anterior
                        </h4>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selectedStartMode === 'copy'
                            ? 'border-[#7928CA]'
                            : 'border-slate-300 dark:border-purple-800'
                        }`}>
                          {selectedStartMode === 'copy' && (
                            <div className="w-2.5 h-2.5 rounded-full bg-[#7928CA]" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                        Copiá los límites que usaste en {previousMonthLabel}.
                      </p>
                    </button>

                    {/* Opción 3: Usar mis gastos reales */}
                    <button
                      type="button"
                      onClick={() => setSelectedStartMode('real')}
                      className={`text-left p-5 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                        selectedStartMode === 'real'
                          ? 'border-2 border-[#7928CA] bg-white dark:bg-[#1A0B2E] ring-4 ring-purple-500/10 shadow-xs'
                          : 'border border-slate-200/90 dark:border-purple-900/50 bg-white dark:bg-[#140728] hover:border-purple-300 dark:hover:border-purple-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-black text-sm text-[#1E0836] dark:text-white">
                          Usar mis gastos reales
                        </h4>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selectedStartMode === 'real'
                            ? 'border-[#7928CA]'
                            : 'border-slate-300 dark:border-purple-800'
                        }`}>
                          {selectedStartMode === 'real' && (
                            <div className="w-2.5 h-2.5 rounded-full bg-[#7928CA]" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                        La IA sugiere límites según tu historial de los últimos 3 meses.
                      </p>
                    </button>
                  </div>
                </div>

                {/* 3. Sección: Así se verá cuando lo configures */}
                <div className="space-y-3">
                  <h3 className="font-black text-base sm:text-lg text-[#1E0836] dark:text-white">
                    Así se verá cuando lo configures
                  </h3>

                  <div className="rounded-2xl border border-slate-200/90 dark:border-purple-900/50 bg-white dark:bg-[#16072b] p-5 sm:p-6 shadow-xs space-y-4">
                    {/* Fila 1: Alimentación */}
                    <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
                      <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200 w-24 sm:w-32 shrink-0">
                        Alimentación
                      </span>
                      <div className="flex-1 min-w-[120px]">
                        <div className="h-[3px] rounded-full bg-slate-100 dark:bg-purple-950/60 overflow-hidden">
                          <div className="h-full rounded-full bg-[#7928CA] w-[60%]" />
                        </div>
                      </div>
                      <span className="text-xs font-black text-[#7928CA] w-12 text-right shrink-0">
                        60%
                      </span>
                      <div className="px-3 py-1.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/40 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                        $ 180.000 / $ 300.000
                      </div>
                    </div>

                    {/* Fila 2: Alquiler */}
                    <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
                      <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200 w-24 sm:w-32 shrink-0">
                        Alquiler
                      </span>
                      <div className="flex-1 min-w-[120px]">
                        <div className="h-[3px] rounded-full bg-slate-100 dark:bg-purple-950/60 overflow-hidden">
                          <div className="h-full rounded-full bg-rose-500 w-[100%]" />
                        </div>
                      </div>
                      <span className="text-xs font-black text-rose-500 w-12 text-right shrink-0">
                        125%
                      </span>
                      <div className="px-3 py-1.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/40 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                        $ 812.000 / $ 650.000
                      </div>
                    </div>

                    {/* Fila 3: Transporte */}
                    <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
                      <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200 w-24 sm:w-32 shrink-0">
                        Transporte
                      </span>
                      <div className="flex-1 min-w-[120px]">
                        <div className="h-[3px] rounded-full bg-slate-100 dark:bg-purple-950/60 overflow-hidden">
                          <div className="h-full rounded-full bg-[#7928CA] w-[45%]" />
                        </div>
                      </div>
                      <span className="text-xs font-black text-[#7928CA] w-12 text-right shrink-0">
                        45%
                      </span>
                      <div className="px-3 py-1.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/40 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                        $ 54.000 / $ 120.000
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Sección: Tu presupuesto, más simple */}
                <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/40 bg-[#FFFDF7] dark:bg-[#1C1427] p-4 sm:p-5">
                  <h4 className="font-black text-sm text-[#1E0836] dark:text-white mb-3">
                    Tu presupuesto, más simple
                  </h4>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                      <span>Controlá tus gastos por categoría</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                      <span>Recibí alertas cuando te acerques al límite</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                      <span>Visualizá tu evolución mes a mes</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ─── VERSIÓN 2: CON PRESUPUESTO ACTIVO ─── */
              <div className="space-y-6">
            {/* 1. HERO BALANCE Y RESUMEN EJECUTIVO LIGERO */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-purple-900/50 bg-gradient-to-b from-white to-purple-50/20 dark:from-[#17082e] dark:to-[#120524] p-5 sm:p-6 shadow-xs space-y-5">
              
              {/* Saldo disponible y estado claro */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-purple-300/70">
                    Disponible para gastar
                  </p>
                  <div className="flex items-baseline gap-3 mt-1 flex-wrap">
                    <span className={`text-3xl sm:text-4xl font-black tracking-tight ${
                      summary.remaining < 0 
                        ? 'text-rose-600 dark:text-rose-400' 
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {formatCurrency(Math.max(0, summary.remaining), currency)}
                    </span>
                    {summary.remaining < 0 && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        Excedido por {formatCurrency(Math.abs(summary.remaining), currency)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Gastado {formatCurrency(summary.totalSpent, currency)} de {formatCurrency(summary.totalBudget, currency)} presupuestado
                  </p>
                </div>

                {/* Badge de estado del mes */}
                <div className="self-start sm:self-auto shrink-0">
                  <div className={`px-3.5 py-2 rounded-2xl text-xs font-black inline-flex items-center gap-2 border shadow-2xs ${
                    summary.pct >= 100
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-900/50'
                      : summary.pct >= threshold
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-900/50'
                        : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50'
                  }`}>
                    {summary.pct >= 100 ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>Presupuesto superado ({summary.pct}%)</span>
                      </>
                    ) : summary.pct >= threshold ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>Zona preventiva ({summary.pct}% consumido)</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Bajo control ({summary.pct}% consumido)</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Barra de progreso fina (acorde al grosor de líneas del panel principal) */}
              <div className="space-y-1.5">
                <div className="h-[3px] rounded-full bg-slate-100 dark:bg-purple-950/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      summary.pct >= 100
                        ? 'bg-rose-500'
                        : summary.pct >= threshold
                          ? 'bg-amber-500'
                          : 'bg-gradient-to-r from-[#7928CA] to-[#A855F7]'
                    }`}
                    style={{ width: `${Math.min(100, summary.pct)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <span>{summary.pct}% consumido</span>
                  <span>{100 - Math.min(100, summary.pct)}% disponible</span>
                </div>
              </div>

              {/* 3 Tarjetas métricas limpias y directas */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-purple-900/40">
                <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#1a0833] border border-slate-100 dark:border-purple-900/30">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Límite Total Mensual</span>
                  <p className="text-base font-black text-slate-800 dark:text-slate-100 mt-0.5">
                    {formatCurrency(summary.totalBudget, currency)}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {summary.assigned} categorías con presupuesto
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#1a0833] border border-slate-100 dark:border-purple-900/30">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ritmo Diario Sugerido</span>
                  <p className="text-base font-black text-slate-800 dark:text-slate-100 mt-0.5">
                    {formatCurrency(Math.max(0, Math.round(summary.remaining / daysRemaining)), currency)}
                    <span className="text-[11px] font-normal text-slate-400 ml-1">/ día</span>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Para los próximos {daysRemaining} días
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#1a0833] border border-slate-100 dark:border-purple-900/30">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Salud de Rubros</span>
                  <p className={`text-base font-black mt-0.5 ${
                    summary.risk > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {summary.risk > 0 ? `${summary.risk} en riesgo` : 'Todo dentro del límite'}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Alerta preventiva al {threshold}%
                  </p>
                </div>
              </div>
            </div>

            {/* 2. BARRA DE CONTROL POR CATEGORÍAS (Buscador, Filtros, Orden y Toggle Lista/Tarjetas) */}
            <div className="space-y-3.5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <div>
                    <h3 className="font-black text-base text-[#2E0854] dark:text-white flex items-center gap-2">
                      <span>Control por categorías</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 dark:bg-purple-950/60 text-[#7928CA] dark:text-purple-300">
                        {sortedAndFilteredRows.length}
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Mostrando primero las categorías con presupuesto. Tocá un rubro para ver o editar sus subcategorías.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof onCreateBudget === 'function') {
                          onCreateBudget();
                        } else if (typeof onOpenBudgetModal === 'function') {
                          onOpenBudgetModal();
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-[#7928CA] dark:text-purple-300 font-bold text-xs border border-purple-200/80 dark:border-purple-800 transition-all cursor-pointer active:scale-95 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Nuevo presupuesto</span>
                    </button>

                    {typeof onOpenBudgetModal === 'function' && (
                      <button
                        type="button"
                        onClick={onOpenBudgetModal}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-[#190731] dark:hover:bg-purple-900/40 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-purple-800 transition-all cursor-pointer active:scale-95 shadow-2xs"
                        title="Editar todos los límites por categoría y subcategoría"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#7928CA] dark:text-purple-300" />
                        <span>Editar todo</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap md:flex-nowrap w-full md:w-auto">
                  {/* Buscador de categorías */}
                  <div className="relative flex-1 min-w-[160px] md:w-52">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Buscar categoría o subcategoría..."
                      className="w-full rounded-xl border border-slate-200 dark:border-purple-900 bg-white dark:bg-[#190731] pl-8 pr-7 py-2 text-xs outline-none focus:ring-2 focus:ring-purple-500/20 text-slate-800 dark:text-slate-100"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Selector de orden */}
                  <div className="relative shrink-0 min-w-0">
                    <select
                      value={sortBy}
                      onChange={e => setSortBy(e.target.value as SortOption)}
                      className="w-full sm:w-auto rounded-xl border border-slate-200 dark:border-purple-900 bg-white dark:bg-[#190731] px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                    >
                      <option value="default">Orden: Con presupuesto primero</option>
                      <option value="name">Ordenar: Nombre A-Z</option>
                      <option value="risk">Ordenar: En riesgo primero</option>
                      <option value="spent">Ordenar: Mayor gasto</option>
                      <option value="percentage">Ordenar: % Consumido</option>
                      <option value="limit">Ordenar: Mayor límite</option>
                    </select>
                  </div>

                  {/* Toggle Vista Lista / Tarjetas (Reduce drásticamente la fatiga visual) */}
                  <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#190731] border border-slate-200/80 dark:border-purple-900/50 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDisplayMode('list')}
                      title="Vista compacta de lista (menos carga visual)"
                      className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                        displayMode === 'list'
                          ? 'bg-white dark:bg-[#20083c] text-[#7928CA] dark:text-purple-300 shadow-xs'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisplayMode('grid')}
                      title="Vista de tarjetas"
                      className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                        displayMode === 'grid'
                          ? 'bg-white dark:bg-[#20083c] text-[#7928CA] dark:text-purple-300 shadow-xs'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Filtros rápidos (Chips limpios) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                    categoryFilter === 'all'
                      ? 'bg-[#7928CA] text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-purple-950/40 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Todas ({rows.length})
                </button>

                <button
                  type="button"
                  onClick={() => setCategoryFilter('favorites')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                    categoryFilter === 'favorites'
                      ? 'bg-amber-500 text-white shadow-2xs'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/30'
                  }`}
                >
                  <Star className={`w-3 h-3 ${categoryFilter === 'favorites' ? 'fill-white text-white' : 'fill-amber-400 text-amber-500'}`} />
                  <span>Favoritas ({rows.filter(r => r.isFav || r.hasFavSub).length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCategoryFilter('risk')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                    categoryFilter === 'risk'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : rows.filter(r => r.status === 'warning' || r.status === 'exceeded').length > 0
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40'
                        : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-purple-950/40 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  <span>En riesgo ({rows.filter(r => r.status === 'warning' || r.status === 'exceeded').length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCategoryFilter('with_limit')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                    categoryFilter === 'with_limit'
                      ? 'bg-[#7928CA] text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-purple-950/40 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span>Con presupuesto ({rows.filter(r => r.limit > 0).length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCategoryFilter('no_limit')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                    categoryFilter === 'no_limit'
                      ? 'bg-slate-700 text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-purple-950/40 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sin asignar ({rows.filter(r => r.limit <= 0).length})
                </button>
              </div>

              {/* ─── VISTA 1: LISTA COMPACTA (Ultra limpia, reduce el scroll y la carga visual) ─ */}
              {displayMode === 'list' && sortedAndFilteredRows.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 dark:border-purple-900/40 bg-white dark:bg-[#16072b] overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-purple-900/30">
                  {sortedAndFilteredRows.map(r => {
                    const statusPill = r.status === 'exceeded'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : r.status === 'warning'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : r.status === 'none'
                          ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
                    const isExpanded = Boolean(expandedCategories[r.category]);
                    const catSubSpent = subSpendingByCategory[r.category] || {};

                    return (
                      <div key={r.category} className="transition-colors">
                        <div className="p-3.5 sm:px-4 sm:py-3.5 grid grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1.35fr)_minmax(0,1fr)] md:items-center gap-2.5 md:gap-4 hover:bg-slate-50/70 dark:hover:bg-purple-950/20 transition-colors">
                          {/* Nombre y color */}
                          <div className="flex items-center gap-2.5 min-w-0">
                            {onToggleFavoriteCategory && (
                              <button
                                type="button"
                                onClick={() => onToggleFavoriteCategory(r.category)}
                                className={`p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                                  r.isFav
                                    ? 'text-amber-500 bg-amber-100/80 dark:bg-amber-500/20'
                                    : 'text-slate-300 dark:text-purple-300/40 hover:text-amber-500'
                                }`}
                                title={r.isFav ? `Quitar ${r.category} de favoritas` : `Marcar ${r.category} como favorita`}
                              >
                                <Star className={`w-3.5 h-3.5 ${r.isFav ? 'fill-amber-400 text-amber-500' : ''}`} />
                              </button>
                            )}
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs"
                              style={{ backgroundColor: r.color }}
                            />
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100 truncate">
                                {r.category}
                                {r.alias ? (
                                  <span className="font-semibold text-[#6936F5] dark:text-purple-300"> ({r.alias})</span>
                                ) : null}
                              </h4>
                              {r.subsCount > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => toggleCategoryExpand(r.category)}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-[#7928CA] dark:text-slate-400 dark:hover:text-purple-300 transition-colors cursor-pointer"
                                  title="Ver o editar subcategorías"
                                >
                                  {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                  <span>
                                    {r.subsCount} subcategorías
                                    {r.configuredSubCount > 0 ? ` · ${r.configuredSubCount} con límite` : ''}
                                  </span>
                                </button>
                              ) : (
                                <p className="text-[10px] text-slate-400 truncate">General</p>
                              )}
                            </div>
                          </div>

                          {/* Barra de progreso y % de consumo */}
                          <div className="min-w-0 w-full">
                            {r.limit > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
                                  <span className="text-slate-600 dark:text-slate-300 truncate">
                                    {formatCurrency(r.spent, currency)} <span className="text-slate-400 font-normal">/ {formatCurrency(r.limit, currency)}</span>
                                  </span>
                                  <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-md shrink-0 ${statusPill}`}>
                                    {r.pct}%
                                  </span>
                                </div>
                                <div className="h-[3px] rounded-full bg-slate-100 dark:bg-purple-950/60 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      r.status === 'exceeded'
                                        ? 'bg-rose-500'
                                        : r.status === 'warning'
                                          ? 'bg-amber-500'
                                          : 'bg-[#7928CA]'
                                    }`}
                                    style={{ width: `${Math.min(100, r.pct)}%` }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic tabular-nums block truncate">
                                Gastado: {formatCurrency(r.spent, currency)} (Sin límite)
                              </span>
                            )}
                          </div>

                          {/* Disponible y Acciones rápidas */}
                          <div className="flex items-center justify-between md:justify-end gap-2.5 min-w-0">
                            <div className="text-left md:text-right min-w-0">
                              {r.limit > 0 ? (
                                <span className={`text-xs font-bold tabular-nums block truncate ${
                                  r.remaining < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                                }`}>
                                  {r.remaining >= 0 ? `Quedan ${formatCurrency(r.remaining, currency)}` : `Exceso: ${formatCurrency(Math.abs(r.remaining), currency)}`}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400 font-medium">Sin límite</span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onSelectCategory?.(r.category)}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:text-[#7928CA] dark:text-slate-400 dark:hover:text-purple-300 hover:bg-slate-100 dark:hover:bg-purple-900/30 transition-colors cursor-pointer"
                                title="Ver transacciones de esta categoría"
                              >
                                Ver
                              </button>
                              <button
                                type="button"
                                onClick={() => openQuick(r.category, r.limit)}
                                className="px-2.5 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-[#7928CA] dark:text-purple-300 text-xs font-bold hover:bg-purple-100 dark:hover:bg-purple-900/60 transition-colors flex items-center gap-1 cursor-pointer active:scale-95"
                                title="Editar categoría, límites y subcategorías"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>{r.limit > 0 ? 'Editar' : 'Asignar'}</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Subcategorías expandibles */}
                        {isExpanded && r.subsCount > 0 && (
                          <div className="px-4 pb-3.5 pt-2 bg-slate-50/70 dark:bg-[#120524] border-t border-slate-100 dark:border-purple-900/30 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-purple-300/80 flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5 text-[#7928CA] dark:text-purple-400" />
                                Subcategorías de {r.category}
                              </span>
                              <button
                                type="button"
                                onClick={() => openQuick(r.category, r.limit)}
                                className="text-[11px] font-bold text-[#7928CA] dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                Editar subcategorías
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {[...r.subs].sort((a, b) => {
                                const af = favSubSet.has(makeSubFavKey(r.category, a)) ? 0 : 1;
                                const bf = favSubSet.has(makeSubFavKey(r.category, b)) ? 0 : 1;
                                if (af !== bf) return af - bf;
                                return r.subs.indexOf(a) - r.subs.indexOf(b);
                              }).map(sub => {
                                const subLimit = Number(budgets.subcategories?.[sub] || 0);
                                const subSpent = Number(catSubSpent[sub] || 0);
                                const subPct = subLimit > 0 ? Math.round((subSpent / subLimit) * 100) : 0;
                                const isSubFav = favSubSet.has(makeSubFavKey(r.category, sub));
                                return (
                                  <div
                                    key={sub}
                                    onClick={() => openQuick(r.category, r.limit)}
                                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                      isSubFav
                                        ? 'bg-amber-50/60 dark:bg-amber-500/10 border-amber-300/70 dark:border-amber-500/40'
                                        : 'bg-white dark:bg-[#190731] border-slate-200/80 dark:border-purple-900/40 hover:border-purple-300 dark:hover:border-purple-700'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {onToggleFavoriteSubcategory && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onToggleFavoriteSubcategory(r.category, sub);
                                          }}
                                          className={`shrink-0 transition-colors cursor-pointer ${
                                            isSubFav
                                              ? 'text-amber-500'
                                              : 'text-slate-300 dark:text-purple-300/40 hover:text-amber-500'
                                          }`}
                                          title={isSubFav ? `Quitar ${sub} de favoritas` : `Marcar ${sub} como favorita`}
                                        >
                                          <Star className={`w-3.5 h-3.5 ${isSubFav ? 'fill-amber-400 text-amber-500' : ''}`} />
                                        </button>
                                      )}
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{sub}</p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                                          {subLimit > 0
                                            ? `${formatCurrency(subSpent, currency)} / ${formatCurrency(subLimit, currency)}`
                                            : subSpent > 0
                                              ? `Gastado ${formatCurrency(subSpent, currency)}`
                                              : 'Sin límite'}
                                        </p>
                                      </div>
                                    </div>
                                    {subLimit > 0 ? (
                                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular-nums shrink-0 ${
                                        subPct >= 100
                                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                          : subPct >= threshold
                                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                            : 'bg-purple-50 text-[#7928CA] dark:bg-purple-950/60 dark:text-purple-300'
                                      }`}>
                                        {subPct}%
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold text-slate-400 shrink-0">Editar</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ─── VISTA 2: GRID DE TARJETAS (Mejorada y sin saturación) ──────── */}
              {displayMode === 'grid' && sortedAndFilteredRows.length > 0 && (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {sortedAndFilteredRows.map(r => (
                    <CategoryCard
                      key={r.category}
                      row={r}
                      currency={currency}
                      threshold={threshold}
                      onEdit={() => openQuick(r.category, r.limit)}
                      onView={() => onSelectCategory?.(r.category)}
                      onToggleFavorite={onToggleFavoriteCategory ? () => onToggleFavoriteCategory(r.category) : undefined}
                    />
                  ))}
                </div>
              )}

              {/* Estado vacío cuando no hay resultados de búsqueda o filtros */}
              {sortedAndFilteredRows.length === 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-purple-900/40 bg-white dark:bg-[#16072b] p-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/40 text-[#7928CA] dark:text-purple-300 flex items-center justify-center mx-auto">
                    {categoryFilter === 'risk' ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                    ) : (
                      <Filter className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-800 dark:text-slate-100">
                      {categoryFilter === 'risk'
                        ? '¡Excelente! Ninguna categoría en riesgo'
                        : search
                          ? `No encontramos resultados para "${search}"`
                          : 'No hay categorías con este filtro'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                      {categoryFilter === 'risk'
                        ? 'Tus gastos se encuentran por debajo del umbral de alerta configurado.'
                        : 'Probá seleccionando "Todas" o limpiando el texto de búsqueda.'}
                    </p>
                  </div>
                  {(search || categoryFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setCategoryFilter('all');
                      }}
                      className="px-4 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-[#7928CA] dark:text-purple-300 text-xs font-bold hover:bg-purple-100 cursor-pointer"
                    >
                      Restablecer filtros
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    )}

        {/* ─── VISTA 2: INSIGHTS INTELIGENTES ─────────────────────────────── */}
        {view === 'insights' && (
          <div className="p-4 sm:p-6">
            <BudgetInsightsSection
              budgets={budgets}
              categoryMap={categoryMap}
              categoryColors={categoryColors}
              transactions={transactions}
              currency={currency}
              onEditCategory={(category, currentLimit) => openQuick(category, currentLimit)}
              onSelectCategory={onSelectCategory}
              onOpenBudgetModal={onOpenBudgetModal}
            />
          </div>
        )}

        {/* ─── VISTA 3: ALERTAS Y LÍMITES ─────────────────────────────────── */}
        {view === 'alerts' && (
          <div className="p-4 sm:p-6 space-y-5">
            <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-purple-50/50 dark:from-amber-950/20 dark:to-purple-950/20 dark:border-amber-900/50 p-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-[#2E0854] dark:text-white">Alertas y umbrales de presupuesto</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Configurá el porcentaje a partir del cual GastoAR te avisa que una categoría está entrando en zona preventiva.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between">
                <span className="text-xs font-bold">Alerta activa al</span>
                <span className="px-3 py-1 rounded-full bg-amber-500 text-white text-xs font-black shadow-2xs">{threshold}%</span>
              </div>
              <div className="grid grid-cols-5 gap-2 mt-3">
                {[70, 75, 80, 85, 90].map(p => (
                  <button
                    key={p}
                    onClick={() => onUpdateBudgets?.({ ...budgets, alertThresholdPercent: p })}
                    className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      threshold === p
                        ? 'bg-[#7928CA] border-[#7928CA] text-white shadow-2xs'
                        : 'bg-white dark:bg-[#190731] border-slate-200 dark:border-purple-900/50 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {p}%
                  </button>
                ))}
              </div>
              <input
                type="range"
                min="50"
                max="95"
                step="5"
                value={threshold}
                onChange={e => onUpdateBudgets?.({ ...budgets, alertThresholdPercent: Number(e.target.value) })}
                className="w-full mt-5 accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                <span>Temprana (50%)</span>
                <span>Moderada (80%)</span>
                <span>Tardía (95%)</span>
              </div>

              <div className="mt-4 text-[10px] sm:text-[11px] leading-tight sm:leading-normal text-slate-600 bg-white/85 py-2 px-3 rounded-xl border border-slate-200/70 flex items-start gap-2 shadow-2xs">
                <HelpCircle className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span className="leading-snug sm:leading-normal">
                  <strong className="text-slate-800 font-bold">Semáforo de control:</strong> 🟢 <strong>Verde</strong> si llevás gastado menos del {threshold}%, 🟡 <strong>Amarillo</strong> entre el {threshold}% y 99%, y 🔴 <strong>Rojo</strong> si superás el 100%.
                </span>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <StatusBox title="Bajo control" count={summary.safe} tone="green" icon={CheckCircle2} />
              <StatusBox title="En riesgo" count={summary.risk} tone="orange" icon={AlertTriangle} />
              <StatusBox title="Sin límite" count={rows.filter(r => r.limit <= 0).length} tone="slate" icon={ShieldCheck} />
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-purple-900/50 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 dark:bg-[#190731] text-xs font-black">Categorías que requieren atención</div>
              {rows.filter(r => r.status === 'warning' || r.status === 'exceeded').length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No hay categorías en riesgo. ¡Excelente trabajo!</div>
              ) : (
                rows.filter(r => r.status === 'warning' || r.status === 'exceeded').map(r => (
                  <div key={r.category} className="px-4 py-3 border-t border-slate-100 dark:border-purple-900/30 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-black">{r.category}</p>
                      <p className="text-[10px] text-slate-500">{formatCurrency(r.spent, currency)} de {formatCurrency(r.limit, currency)}</p>
                    </div>
                    <span className={`text-xs font-black ${r.status === 'exceeded' ? 'text-rose-600' : 'text-amber-600'}`}>{r.pct}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ─── VISTA 4: PROYECCIÓN & IPC ──────────────────────────────────── */}
        {view === 'projection' && (
          <div className="p-4 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-purple-900/40">
              <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-[#16072b] rounded-2xl">
                <button
                  type="button"
                  onClick={() => setProjectionSubTab('ipc_pro')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                    projectionSubTab === 'ipc_pro'
                      ? 'bg-gradient-to-r from-[#2E0854] to-[#7928CA] text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Flame className="w-4 h-4 text-amber-300" />
                  <span>Modo Inflación IPC</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-400 text-purple-950 uppercase tracking-wider">
                    PRO
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setProjectionSubTab('standard')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                    projectionSubTab === 'standard'
                      ? 'bg-white dark:bg-[#20083c] text-purple-700 dark:text-purple-300 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Simulador Estándar</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {isPro ? (
                  <span className="px-3 py-1.5 rounded-xl bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300 text-[11px] font-black flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-500" />
                    <span>Plan Pro Activo · Motor IPC Habilitado</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onUpgradeToPro}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-[11px] font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>Desbloquear Plan Pro</span>
                  </button>
                )}
              </div>
            </div>

            {ipcNotice && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 animate-in fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{ipcNotice}</span>
                </div>
                {previousBudgetsBackup && (
                  <button
                    type="button"
                    onClick={handleUndoIpcAdjustment}
                    className="px-3 py-1 bg-white dark:bg-[#1a0833] border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 rounded-xl text-xs font-black hover:bg-emerald-100 dark:hover:bg-purple-900/40 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Deshacer</span>
                  </button>
                )}
              </div>
            )}

            {projectionSubTab === 'ipc_pro' && (
              <InflationModeSection
                budgets={budgets}
                onApplyAdjustment={(newBudgets, selectedCategories) => {
                  setPreviousBudgetsBackup(budgets);
                  onUpdateBudgets?.(newBudgets);
                  setIpcNotice(`Ajuste de inflación aplicado con éxito a ${selectedCategories.length} categorías.`);
                }}
                onUpdateSettings={(newSettings) => {
                  setIpcSettings(newSettings);
                }}
                inflationSettings={ipcSettings}
                isPro={isPro}
                onUpgradePro={onUpgradeToPro}
              />
            )}

            {projectionSubTab === 'standard' && (
              <div className="space-y-5">
                <div className="rounded-3xl border border-purple-100 bg-gradient-to-br from-purple-50 to-indigo-50/50 dark:from-purple-950/20 dark:to-indigo-950/20 dark:border-purple-900/50 p-5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#7928CA] text-white flex items-center justify-center">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-black text-[#2E0854] dark:text-white">
                        Simulador Estándar de Ajuste Porcentual
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        Aplica un porcentaje plano a todas las categorías tomando como base tus límites actuales o tus gastos reales.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setProjectionSource('current_budget')}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        projectionSource === 'current_budget'
                          ? 'bg-white dark:bg-[#190731] border-purple-500 ring-2 ring-purple-500/10'
                          : 'bg-white/50 dark:bg-[#16072b] border-slate-200 dark:border-purple-900/50'
                      }`}
                    >
                      <p className="text-xs font-black">Opción A · Límites actuales</p>
                      <p className="text-[10px] text-slate-500 mt-1">Aplica el porcentaje sobre los presupuestos definidos hoy.</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProjectionSource('real_expenses')}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        projectionSource === 'real_expenses'
                          ? 'bg-white dark:bg-[#190731] border-purple-500 ring-2 ring-purple-500/10'
                          : 'bg-white/50 dark:bg-[#16072b] border-slate-200 dark:border-purple-900/50'
                      }`}
                    >
                      <p className="text-xs font-black">Opción B · Gastos reales</p>
                      <p className="text-[10px] text-slate-500 mt-1">Usa tu consumo registrado histórico como punto de partida.</p>
                    </button>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">Inflación / ajuste esperado</span>
                      <span className="text-lg font-black text-[#7928CA]">+{projectionPercent}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="50"
                      step="1"
                      value={projectionPercent}
                      onChange={e => setProjectionPercent(Number(e.target.value))}
                      className="w-full mt-3 accent-purple-600 cursor-pointer"
                    />
                    <div className="flex gap-2 flex-wrap mt-3">
                      {[5, 10, 15, 20, 25, 30].map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setProjectionPercent(p)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                            projectionPercent === p
                              ? 'bg-[#2E0854] text-white border-[#2E0854]'
                              : 'bg-white dark:bg-[#190731] border-slate-200 dark:border-purple-900/50 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          +{p}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <Metric label="Base actual" value={formatCurrency(projection.reduce((s, r) => s + r.base, 0), currency)} icon={Target} tone="purple" helper="Base seleccionada" />
                  <Metric label="Proyectado" value={formatCurrency(projectedTotal, currency)} icon={TrendingUp} tone="green" helper={`+${projectionPercent}%`} />
                  <Metric label="Diferencia" value={formatCurrency(projectedTotal - projection.reduce((s, r) => s + r.base, 0), currency)} icon={TrendingUp} tone="orange" helper="Ajuste estimado" />
                  <Metric label="Categorías" value={String(projection.length)} icon={WalletCards} tone="blue" helper="Con base disponible" />
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-purple-900/50 overflow-hidden">
                  <div className="grid grid-cols-[1.5fr_1fr_1fr_0.7fr] gap-2 px-4 py-3 bg-slate-50 dark:bg-[#190731] text-[10px] uppercase font-black text-slate-400">
                    <span>Categoría</span>
                    <span>Base</span>
                    <span>Proyección</span>
                    <span>Δ</span>
                  </div>
                  {projection.map(r => (
                    <div key={r.category} className="grid grid-cols-[1.5fr_1fr_1fr_0.7fr] gap-2 px-4 py-3 border-t border-slate-100 dark:border-purple-900/30 text-xs">
                      <span className="font-bold truncate">{r.category}</span>
                      <span>{formatCurrency(r.base, currency)}</span>
                      <strong className="text-[#7928CA]">{formatCurrency(r.projected, currency)}</strong>
                      <span className="text-emerald-600 font-bold">+{Math.round(r.projected - r.base).toLocaleString('es-AR')}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 p-4">
                  <div>
                    <p className="text-xs font-black text-emerald-900 dark:text-emerald-200">La proyección no cambia nada hasta que la confirmes.</p>
                    <p className="text-[10px] text-emerald-800/70 dark:text-emerald-300/70 mt-1">Podés revisar los valores y aplicar el ajuste cuando estés conforme.</p>
                  </div>
                  <button
                    type="button"
                    onClick={applyProjection}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#2E0854] to-[#7928CA] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Check className="w-4 h-4" />
                    <span>Aplicar proyección</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── VISTA 5: COMPARATIVA ───────────────────────────────────────── */}
        {view === 'comparison' && (
          <div className="p-3 sm:p-5">
            <BudgetComparisonView
              budgets={budgets}
              categoryMap={categoryMap}
              categoryColors={categoryColors}
              transactions={transactions}
              currency={currency}
            />
          </div>
        )}
      </section>

      {/* ─── MODAL DE EDICIÓN COMPLETA DE CATEGORÍA Y SUBCATEGORÍAS ──── */}
      <BudgetCategoryEditModal
        isOpen={Boolean(editingCategory)}
        onClose={() => setEditingCategory(null)}
        categoryName={editingCategory || ''}
        currentBudget={editingCategory ? Math.max(Number(budgets.categories?.[editingCategory] || 0), (categoryMap[editingCategory] || []).reduce((s, sub) => s + (Number(budgets.subcategories?.[sub]) || 0), 0)) : 0}
        currentSpent={editingCategory ? (spending[editingCategory] || 0) : 0}
        currency={currency}
        categoryColor={editingCategory ? (categoryColors[editingCategory] || '#7928CA') : '#7928CA'}
        categoryAlias={editingCategory ? (categoryAliases[editingCategory] || '') : ''}
        subcategories={editingCategory ? (categoryMap[editingCategory] || []) : []}
        subcategoriesBudgets={budgets.subcategories || {}}
        subcategoriesSpent={editingCategory ? (subSpendingByCategory[editingCategory] || {}) : {}}
        onSave={handleSaveCategoryAndSubcategories}
        onAddSubcategory={onAddSubcategory}
        onRenameCategory={onRenameCategory ? (oldName, newName, alias, color) => {
          onRenameCategory(oldName, newName, alias, color);
          setEditingCategory(newName);
        } : undefined}
        onRenameSubcategory={onRenameSubcategory}
        onDeleteSubcategory={onDeleteSubcategory}
      />
    </div>
  );
};

const Metric: React.FC<{ label: string; value: string; helper: string; icon: React.ElementType; tone: 'purple' | 'orange' | 'green' | 'blue' }> = ({ label, value, helper, icon: Icon, tone }) => {
  const tones = {
    purple: 'bg-purple-50 text-[#7928CA] dark:bg-purple-950/30',
    orange: 'bg-orange-50 text-orange-600 dark:bg-orange-950/20',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20',
    blue: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20'
  };
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-purple-900/40 p-4 bg-white dark:bg-[#16072b]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wider font-black text-slate-400">{label}</span>
        <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${tones[tone]}`}><Icon className="w-4 h-4" /></span>
      </div>
      <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-3 truncate">{value}</p>
      <p className="text-[10px] text-slate-500 mt-1">{helper}</p>
    </div>
  );
};

const StatusBox: React.FC<{ title: string; count: number; tone: 'green' | 'orange' | 'slate'; icon: React.ElementType }> = ({ title, count, tone, icon: Icon }) => {
  const cls = tone === 'green' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : tone === 'orange' ? 'bg-orange-50 border-orange-100 text-orange-700' : 'bg-slate-50 border-slate-200 text-slate-700';
  return (
    <div className={`rounded-2xl border p-4 ${cls}`}>
      <div className="flex items-center justify-between"><Icon className="w-5 h-5" /><span className="text-2xl font-black">{count}</span></div>
      <p className="text-xs font-black mt-3">{title}</p>
    </div>
  );
};

const CategoryCard: React.FC<{ row: any; currency: string; threshold: number; onEdit: () => void; onView: () => void; onToggleFavorite?: () => void }> = ({ row, currency, threshold, onEdit, onView, onToggleFavorite }) => {
  const statusClass = row.status === 'exceeded'
    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60'
    : row.status === 'warning'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60'
      : row.status === 'none'
        ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60';

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-purple-900/40 p-4 bg-white dark:bg-[#16072b] hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between">
      <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: row.status === 'exceeded' ? '#f43f5e' : row.status === 'warning' ? '#f59e0b' : row.color }} />
      
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={onToggleFavorite}
                  className={`p-0.5 rounded-md transition-colors cursor-pointer shrink-0 ${
                    row.isFav ? 'text-amber-500' : 'text-slate-300 dark:text-purple-300/40 hover:text-amber-500'
                  }`}
                  title={row.isFav ? `Quitar ${row.category} de favoritas` : `Marcar ${row.category} como favorita`}
                >
                  <Star className={`w-3.5 h-3.5 ${row.isFav ? 'fill-amber-400 text-amber-500' : ''}`} />
                </button>
              )}
              <span className="w-3 h-3 rounded-full shrink-0 shadow-2xs" style={{ backgroundColor: row.color }} />
              <h4 className="text-sm font-black truncate text-slate-800 dark:text-slate-100">
                {row.category}
                {row.alias ? (
                  <span className="font-semibold text-[#6936F5] dark:text-purple-300"> ({row.alias})</span>
                ) : null}
              </h4>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {row.limit > 0 ? (
                <>
                  Gastado <strong className="text-slate-700 dark:text-slate-200">{formatCurrency(row.spent, currency)}</strong> de {formatCurrency(row.limit, currency)}
                </>
              ) : (
                'Sin límite asignado'
              )}
            </p>
            {row.subsCount > 0 && (
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                {row.subsCount} subcategorías{row.configuredSubCount > 0 ? ` · ${row.configuredSubCount} con límite` : ''}
              </p>
            )}
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 tabular-nums ${statusClass}`}>
            {row.limit <= 0 ? 'Sin límite' : `${row.pct}%`}
          </span>
        </div>

        {row.limit > 0 && (
          <div className="mt-3">
            <div className="h-[3px] rounded-full bg-slate-100 dark:bg-purple-950/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  row.status === 'exceeded'
                    ? 'bg-rose-500'
                    : row.status === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-[#7928CA]'
                }`}
                style={{ width: `${Math.min(100, row.pct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] mt-1.5 font-bold tabular-nums">
              <span className={row.remaining < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                {row.remaining >= 0 ? `Quedan ${formatCurrency(row.remaining, currency)}` : `Exceso: ${formatCurrency(Math.abs(row.remaining), currency)}`}
              </span>
              <span className="text-slate-400">
                {row.spent > 0 ? `${formatCurrency(row.spent, currency)} gastado` : 'Sin consumo'}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-purple-900/30">
        <button
          type="button"
          onClick={onView}
          className="text-xs font-bold text-slate-500 hover:text-[#7928CA] dark:text-slate-400 dark:hover:text-purple-300 transition-colors cursor-pointer"
        >
          Ver movimientos
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="px-2.5 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-[#7928CA] dark:text-purple-300 text-xs font-bold hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors flex items-center gap-1 cursor-pointer active:scale-95"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{row.limit > 0 ? 'Editar' : 'Asignar'}</span>
        </button>
      </div>
    </div>
  );
};
