import React, { useState, useEffect, useMemo } from 'react';
import { 
  Target, 
  X, 
  Check, 
  TrendingUp, 
  Sparkles, 
  AlertCircle, 
  Ban, 
  Plus, 
  Layers, 
  Calculator, 
  RotateCcw,
  Info,
  CheckCircle2,
  ChevronRight,
  Edit3,
  Trash2
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface BudgetCategoryEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryName: string;
  currentBudget: number;
  currentSpent: number;
  currency: string;
  categoryColor?: string;
  categoryAlias?: string;
  subcategories?: string[];
  subcategoriesBudgets?: Record<string, number>;
  subcategoriesSpent?: Record<string, number>;
  onSave: (
    categoryName: string, 
    calculatedCategoryBudget: number, 
    newSubcategoryBudgets: Record<string, number>
  ) => void;
  onAddSubcategory?: (categoryName: string, subcatName: string) => void;
  onRenameCategory?: (oldName: string, newName: string, alias?: string, color?: string) => void;
  onRenameSubcategory?: (categoryName: string, oldSubName: string, newSubName: string) => void;
  onDeleteSubcategory?: (categoryName: string, subcatName: string) => void;
}

export const BudgetCategoryEditModal: React.FC<BudgetCategoryEditModalProps> = ({
  isOpen,
  onClose,
  categoryName,
  currentBudget,
  currentSpent,
  currency,
  categoryColor = '#7928CA',
  categoryAlias = '',
  subcategories = [],
  subcategoriesBudgets = {},
  subcategoriesSpent = {},
  onSave,
  onAddSubcategory,
  onRenameCategory,
  onRenameSubcategory,
  onDeleteSubcategory,
}) => {
  // Local state for subcategory budgets
  const [localSubBudgets, setLocalSubBudgets] = useState<Record<string, number>>({});
  // Local state for direct budget input (fallback when no subcategories)
  const [directBudgetInput, setDirectBudgetInput] = useState<string>('');
  // Mode: 'subcategories' (auto-sum) or 'direct' (lump sum)
  const [activeMode, setActiveMode] = useState<'subcategories' | 'direct'>('subcategories');
  // New subcategory input
  const [newSubcatName, setNewSubcatName] = useState<string>('');
  const [showAddSubcat, setShowAddSubcat] = useState<boolean>(false);
  // Category & Subcategory rename states
  const [activeCategoryName, setActiveCategoryName] = useState<string>(categoryName);
  const [activeCategoryAlias, setActiveCategoryAlias] = useState<string>(categoryAlias);
  const [activeCategoryColor, setActiveCategoryColor] = useState<string>(categoryColor);
  const [isRenamingCategory, setIsRenamingCategory] = useState<boolean>(false);
  const [categoryNameDraft, setCategoryNameDraft] = useState<string>(categoryName);
  const [categoryAliasDraft, setCategoryAliasDraft] = useState<string>(categoryAlias);
  const [categoryColorDraft, setCategoryColorDraft] = useState<string>(categoryColor);
  const [renamingSubcat, setRenamingSubcat] = useState<string | null>(null);
  const [subcatNameDraft, setSubcatNameDraft] = useState<string>('');
  const prevOpenKeyRef = React.useRef<string>('');

  // Initialize only when opening modal or switching target category
  useEffect(() => {
    if (!isOpen) {
      prevOpenKeyRef.current = '';
      return;
    }
    const openKey = `${categoryName}`;
    if (prevOpenKeyRef.current !== openKey) {
      prevOpenKeyRef.current = openKey;
      const initialSubs: Record<string, number> = {};
      subcategories.forEach(sub => {
        initialSubs[sub] = subcategoriesBudgets[sub] !== undefined ? subcategoriesBudgets[sub] : 0;
      });
      setLocalSubBudgets(initialSubs);
      setDirectBudgetInput(currentBudget > 0 ? String(currentBudget) : '');
      setActiveCategoryName(categoryName);
      setActiveCategoryAlias(categoryAlias);
      setActiveCategoryColor(categoryColor);
      setCategoryNameDraft(categoryName);
      setCategoryAliasDraft(categoryAlias);
      setCategoryColorDraft(categoryColor);
      setIsRenamingCategory(false);
      setRenamingSubcat(null);
      setShowAddSubcat(false);
      setNewSubcatName('');

      const hasExistingSubBudgets = subcategories.some(s => (Number(subcategoriesBudgets[s]) || 0) > 0);
      if (hasExistingSubBudgets || (subcategories.length > 0 && currentBudget <= 0)) {
        setActiveMode('subcategories');
      } else if (currentBudget > 0 && !hasExistingSubBudgets) {
        setActiveMode('direct');
      } else if (subcategories.length > 0) {
        setActiveMode('subcategories');
      } else {
        setActiveMode('direct');
      }
    }
  }, [isOpen, categoryName, categoryAlias, categoryColor, subcategories, subcategoriesBudgets, currentBudget]);

  // Keep localSubBudgets keys synced if subcategories list changes while modal stays open
  useEffect(() => {
    if (!isOpen) return;
    setLocalSubBudgets(prev => {
      const next: Record<string, number> = {};
      subcategories.forEach(sub => {
        next[sub] = prev[sub] !== undefined ? prev[sub] : (subcategoriesBudgets[sub] || 0);
      });
      return next;
    });
  }, [isOpen, subcategories]);

  // Sum of all subcategories
  const totalSubcategoriesSum = useMemo(() => {
    return Object.values(localSubBudgets).reduce<number>((sum, val) => sum + (Number(val) || 0), 0);
  }, [localSubBudgets]);

  // Effective category budget
  const effectiveCategoryBudget = useMemo(() => {
    if (activeMode === 'subcategories') {
      return totalSubcategoriesSum;
    }
    return Math.max(0, Math.round(Number(directBudgetInput) || 0));
  }, [activeMode, totalSubcategoriesSum, directBudgetInput]);

  const differenceWithSpent = effectiveCategoryBudget > 0 ? effectiveCategoryBudget - currentSpent : 0;
  const isOverSpentWithNewLimit = effectiveCategoryBudget > 0 && currentSpent > effectiveCategoryBudget;

  if (!isOpen) return null;

  const handleSubBudgetChange = (sub: string, rawVal: string) => {
    const num = Math.max(0, parseFloat(rawVal) || 0);
    setLocalSubBudgets(prev => ({
      ...prev,
      [sub]: num,
    }));
  };

  // Quick Preset: Copy real expenses for all subcategories
  const handleCopyAllRealExpenses = () => {
    const next: Record<string, number> = {};
    subcategories.forEach(sub => {
      const spent = subcategoriesSpent[sub] || 0;
      next[sub] = Math.ceil(spent / 1000) * 1000 || spent;
    });
    setLocalSubBudgets(next);
  };

  // Quick Preset: Apply inflation percentage to all active subcategory budgets
  const handleApplyInflation = (pct: number) => {
    const factor = 1 + pct / 100;
    const next: Record<string, number> = {};
    Object.entries(localSubBudgets).forEach(([sub, val]) => {
      const numVal = Number(val) || 0;
      if (numVal > 0) {
        next[sub] = Math.ceil((numVal * factor) / 1000) * 1000;
      } else {
        const spent = subcategoriesSpent[sub] || 0;
        next[sub] = spent > 0 ? Math.ceil((spent * factor) / 1000) * 1000 : 0;
      }
    });
    setLocalSubBudgets(next);
  };

  // Clear all subcategory budgets
  const handleClearAll = () => {
    const next: Record<string, number> = {};
    subcategories.forEach(sub => {
      next[sub] = 0;
    });
    setLocalSubBudgets(next);
    setDirectBudgetInput('');
  };

  // Add new subcategory handler
  const handleAddNewSubcat = () => {
    const trimmed = newSubcatName.trim();
    if (!trimmed) return;
    if (onAddSubcategory) {
      onAddSubcategory(activeCategoryName, trimmed);
    }
    setLocalSubBudgets(prev => ({
      ...prev,
      [trimmed]: 0,
    }));
    setNewSubcatName('');
    setShowAddSubcat(false);
  };

  const handleConfirmRenameCategory = () => {
    const trimmed = categoryNameDraft.trim() || activeCategoryName;
    const trimmedAlias = categoryAliasDraft.trim();
    if (onRenameCategory) {
      onRenameCategory(activeCategoryName, trimmed, trimmedAlias, categoryColorDraft);
      setActiveCategoryName(trimmed);
      setActiveCategoryAlias(trimmedAlias);
      setActiveCategoryColor(categoryColorDraft);
      prevOpenKeyRef.current = trimmed;
    }
    setIsRenamingCategory(false);
  };

  const handleConfirmRenameSubcat = (oldSub: string) => {
    const trimmed = subcatNameDraft.trim();
    if (!trimmed || trimmed === oldSub) {
      setRenamingSubcat(null);
      return;
    }
    if (onRenameSubcategory) {
      onRenameSubcategory(activeCategoryName, oldSub, trimmed);
      setLocalSubBudgets(prev => {
        const next = { ...prev };
        next[trimmed] = next[oldSub] || 0;
        delete next[oldSub];
        return next;
      });
    }
    setRenamingSubcat(null);
  };

  const handleSave = () => {
    if (activeMode === 'subcategories') {
      onSave(activeCategoryName, totalSubcategoriesSum, localSubBudgets);
    } else {
      const clearedSubs: Record<string, number> = {};
      subcategories.forEach(s => {
        clearedSubs[s] = 0;
      });
      const parsedDirect = Math.max(0, Math.round(Number(directBudgetInput) || 0));
      onSave(activeCategoryName, parsedDirect, clearedSubs);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150" onClick={onClose}>
      <div 
        className="bg-white dark:bg-[#140728] w-full max-w-xl rounded-3xl p-5 sm:p-6 shadow-2xl border border-purple-100 dark:border-purple-900/50 space-y-5 animate-in zoom-in-95 duration-150 relative max-h-[90vh] flex flex-col text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-purple-900/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div 
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-xs shrink-0"
              style={{ backgroundColor: activeCategoryColor }}
            >
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-black text-slate-900 dark:text-white text-base sm:text-lg truncate">
                Editar Categoría y Subcategorías
              </h3>
              {isRenamingCategory ? (
                <div className="mt-2 space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#190731] border border-purple-200 dark:border-purple-800/60">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={categoryNameDraft}
                      onChange={(e) => setCategoryNameDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleConfirmRenameCategory()}
                      placeholder="Nombre de la categoría"
                      className="w-full px-2 py-1 text-xs font-bold bg-white dark:bg-[#140728] border border-slate-200 dark:border-purple-800 rounded-lg outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white"
                      autoFocus
                    />
                    <input
                      type="text"
                      value={categoryAliasDraft}
                      onChange={(e) => setCategoryAliasDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleConfirmRenameCategory()}
                      placeholder="Apodo / referencia (opcional)"
                      className="w-full px-2 py-1 text-xs font-medium bg-white dark:bg-[#140728] border border-slate-200 dark:border-purple-800 rounded-lg outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-purple-200/70 cursor-pointer">
                      <input
                        type="color"
                        value={categoryColorDraft}
                        onChange={(e) => setCategoryColorDraft(e.target.value)}
                        className="w-6 h-5 p-0 border border-slate-300 rounded cursor-pointer bg-white"
                      />
                      <span>Color</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsRenamingCategory(false);
                          setCategoryNameDraft(activeCategoryName);
                          setCategoryAliasDraft(activeCategoryAlias);
                          setCategoryColorDraft(activeCategoryColor);
                        }}
                        className="px-2 py-0.5 text-slate-500 hover:text-slate-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmRenameCategory}
                        className="px-2.5 py-0.5 bg-[#6936F5] text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium flex-wrap">
                  <span>Categoría:</span>
                  <strong className="text-slate-800 dark:text-slate-200 truncate">
                    {activeCategoryName}
                    {activeCategoryAlias ? (
                      <span className="font-semibold text-[#6936F5] dark:text-purple-300"> ({activeCategoryAlias})</span>
                    ) : null}
                  </strong>
                  {onRenameCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryNameDraft(activeCategoryName);
                        setCategoryAliasDraft(activeCategoryAlias);
                        setCategoryColorDraft(activeCategoryColor);
                        setIsRenamingCategory(true);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-[#6936F5] dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-[11px] font-bold transition-colors cursor-pointer"
                      title="Editar nombre, apodo y color de la categoría"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Editar</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#190731] hover:bg-slate-200 dark:hover:bg-purple-900/40 flex items-center justify-center text-slate-500 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PROMINENT AUTO-CALCULATED CATEGORY TOTAL DISPLAY */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 via-indigo-50/50 to-white dark:from-[#1f0a3c] dark:via-[#190731] dark:to-[#140728] border border-purple-200/90 dark:border-purple-800/60 shadow-xs space-y-2 shrink-0">
          <div className="flex items-center justify-between flex-wrap gap-1.5">
            <span className="text-xs font-extrabold text-purple-900 dark:text-purple-200 uppercase tracking-wide flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#7928CA] dark:text-purple-400" />
              Total Presupuesto de {activeCategoryName}
            </span>
            {activeMode === 'subcategories' && (
              <span className="px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/60 text-[#7928CA] dark:text-purple-300 text-[11px] font-extrabold flex items-center gap-1 border border-purple-200 dark:border-purple-700/60">
                <Sparkles className="w-3 h-3 text-[#7928CA] dark:text-purple-300" />
                Suma Automática de Subcategorías
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between flex-wrap gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-outfit tabular-nums">
                {formatCurrency(effectiveCategoryBudget, currency)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                límite total mensual
              </span>
            </div>

            {/* Spent comparison */}
            <div className="text-right text-xs tabular-nums">
              <span className="text-slate-500 dark:text-slate-400 font-medium block">
                Gasto real este mes: <strong className="text-slate-800 dark:text-slate-200">{formatCurrency(currentSpent, currency)}</strong>
              </span>
              {effectiveCategoryBudget > 0 && (
                isOverSpentWithNewLimit ? (
                  <span className="text-rose-600 dark:text-rose-400 font-bold">
                    Supera por {formatCurrency(Math.abs(differenceWithSpent), currency)}
                  </span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                    Saldo libre: {formatCurrency(differenceWithSpent, currency)}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Detailed sum explanation */}
          {activeMode === 'subcategories' && (
            <p className="text-[11px] text-purple-800/80 dark:text-purple-300/80 font-medium pt-1 border-t border-purple-100/80 dark:border-purple-900/40">
              Cálculo automático: el total de la categoría se actualiza sumando cada subcategoría. Podés cambiar a "Monto Global" si preferís un límite general único.
            </p>
          )}
        </div>

        {/* MODE TOGGLE TABS */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="bg-slate-100 dark:bg-[#190731] p-1 rounded-xl flex items-center gap-1 text-xs font-bold border border-slate-200 dark:border-purple-900/50 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveMode('subcategories')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeMode === 'subcategories'
                  ? 'bg-white dark:bg-[#2a0f4e] text-[#7928CA] dark:text-purple-200 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Por Subcategoría ({subcategories.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('direct')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeMode === 'direct'
                  ? 'bg-white dark:bg-[#2a0f4e] text-[#7928CA] dark:text-purple-200 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Monto Global</span>
            </button>
          </div>

          {activeMode === 'subcategories' && (
            <div className="flex items-center gap-1 text-xs overflow-x-auto pb-0.5 sm:pb-0 scrollbar-none w-full sm:w-auto justify-start sm:justify-end">
              <button
                type="button"
                onClick={handleCopyAllRealExpenses}
                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#190731] hover:bg-purple-50 dark:hover:bg-purple-900/40 hover:text-[#7928CA] dark:hover:text-purple-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Copiar el gasto real registrado de cada subcategoría como su presupuesto"
              >
                Copiar reales
              </button>
              <button
                type="button"
                onClick={() => handleApplyInflation(8)}
                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#190731] hover:bg-purple-50 dark:hover:bg-purple-900/40 hover:text-[#7928CA] dark:hover:text-purple-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Aumentar un 8% por inflación"
              >
                +8% inflac.
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-2 py-1 text-[11px] font-bold text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Restablecer a 0"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* CONTENT AREA (SCROLLABLE) */}
        <div className="overflow-y-auto pr-1 space-y-3 flex-1">
          {activeMode === 'subcategories' ? (
            <div className="space-y-3">
              {subcategories.length > 0 ? (
                <div className="space-y-2">
                  {subcategories.map(sub => {
                    const val = localSubBudgets[sub] !== undefined ? localSubBudgets[sub] : 0;
                    const spent = subcategoriesSpent[sub] || 0;
                    const subDiff = val > 0 ? val - spent : 0;
                    const subPct = val > 0 ? Math.round((spent / val) * 100) : 0;
                    const isEditingThisSub = renamingSubcat === sub;

                    return (
                      <div
                        key={sub}
                        className="p-3 rounded-2xl bg-slate-50/90 dark:bg-[#190731] border border-slate-200/90 dark:border-purple-900/50 hover:border-purple-200 dark:hover:border-purple-700 hover:bg-purple-50/20 dark:hover:bg-purple-950/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        {/* Subcategory Label & Spent info */}
                        <div className="space-y-0.5 min-w-0 flex-1">
                          {isEditingThisSub ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={subcatNameDraft}
                                onChange={(e) => setSubcatNameDraft(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleConfirmRenameSubcat(sub)}
                                className="flex-1 min-w-0 px-2 py-1 text-xs font-bold bg-white dark:bg-[#140728] border border-purple-300 dark:border-purple-700 rounded-lg outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleConfirmRenameSubcat(sub)}
                                className="px-2 py-1 bg-[#7928CA] text-white rounded-lg text-[10px] font-bold cursor-pointer shrink-0"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingSubcat(null)}
                                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-2 h-2 rounded-full bg-[#7928CA] shrink-0" />
                              <strong className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                                {sub}
                              </strong>
                              {onRenameSubcategory && (
                                <button
                                  type="button"
                                  onClick={() => { setRenamingSubcat(sub); setSubcatNameDraft(sub); }}
                                  className="p-0.5 text-slate-400 hover:text-[#7928CA] dark:hover:text-purple-300 rounded transition-colors cursor-pointer shrink-0"
                                  title="Renombrar subcategoría"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                              {onDeleteSubcategory && subcategories.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteSubcategory(activeCategoryName, sub)}
                                  className="p-0.5 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer shrink-0"
                                  title="Eliminar subcategoría"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                            Gasto real: <span className="font-outfit text-slate-700 dark:text-slate-200 font-bold">{formatCurrency(spent, currency)}</span>
                            {val > 0 && (
                              <span className={`ml-1.5 font-bold ${subDiff >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                ({subPct}%)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Input & Quick Fill */}
                        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
                          {spent > 0 && val === 0 && (
                            <button
                              type="button"
                              onClick={() => handleSubBudgetChange(sub, String(spent))}
                              className="px-2 py-1 bg-white dark:bg-[#140728] border border-purple-200 dark:border-purple-800 text-[#7928CA] dark:text-purple-300 rounded-lg text-[10px] font-bold hover:bg-purple-50 dark:hover:bg-purple-900/40 transition-colors cursor-pointer shrink-0"
                              title="Copiar gasto real"
                            >
                              Copiar ${Math.round(spent)}
                            </button>
                          )}

                          <div className="relative w-36 ml-auto sm:ml-0">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                              $
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="500"
                              value={val > 0 ? val : ''}
                              onChange={(e) => handleSubBudgetChange(sub, e.target.value)}
                              placeholder="0"
                              className="w-full pl-6 pr-2.5 py-1.5 bg-white dark:bg-[#140728] border border-slate-300 dark:border-purple-800 rounded-xl text-xs font-black text-slate-900 dark:text-white font-outfit focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-[#7928CA] text-right tabular-nums"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#190731] border border-slate-200 dark:border-purple-900/50 text-center space-y-2">
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    Esta categoría no tiene subcategorías registradas aún.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddSubcat(true)}
                    className="px-3 py-1.5 bg-purple-50 dark:bg-purple-950/60 text-[#7928CA] dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-xl text-xs font-bold hover:bg-purple-100 transition-colors inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Crear primera subcategoría
                  </button>
                </div>
              )}

              {/* Add new subcategory field */}
              {showAddSubcat ? (
                <div className="p-3 bg-purple-50/60 dark:bg-purple-950/40 rounded-2xl border border-purple-200 dark:border-purple-800 flex items-center gap-2">
                  <input
                    type="text"
                    value={newSubcatName}
                    onChange={(e) => setNewSubcatName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddNewSubcat())}
                    placeholder="Nombre de la nueva subcategoría..."
                    className="flex-1 px-3 py-1.5 bg-white dark:bg-[#140728] border border-slate-300 dark:border-purple-800 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-900 dark:text-white"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleAddNewSubcat}
                    disabled={!newSubcatName.trim()}
                    className="px-3 py-1.5 bg-[#7928CA] text-white rounded-xl text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    Agregar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddSubcat(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAddSubcat(true)}
                  className="text-xs text-[#7928CA] dark:text-purple-300 font-bold hover:underline flex items-center gap-1 pt-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar subcategoría a {activeCategoryName}
                </button>
              )}
            </div>
          ) : (
            /* DIRECT MODE */
            <div className="space-y-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#190731] border border-slate-200/90 dark:border-purple-900/50">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                  Límite mensual global para {activeCategoryName} ({currency}):
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={directBudgetInput}
                    onChange={(e) => setDirectBudgetInput(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-purple-800 text-slate-900 dark:text-white font-bold text-base font-outfit focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-[#140728] tabular-nums"
                    placeholder="Ej: 80000"
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Sugerencias:</span>
                {currentSpent > 0 && (
                  <button
                    type="button"
                    onClick={() => setDirectBudgetInput(String(Math.ceil((currentSpent * 1.15) / 1000) * 1000))}
                    className="px-2.5 py-1 bg-white dark:bg-[#140728] border border-purple-200 dark:border-purple-800 text-[#7928CA] dark:text-purple-300 rounded-lg text-xs font-bold hover:bg-purple-50 dark:hover:bg-purple-900/40 transition-colors cursor-pointer"
                  >
                    +15% sobre gasto real ({formatCurrency(Math.ceil(currentSpent * 1.15), currency)})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDirectBudgetInput('0')}
                  className="px-2.5 py-1 bg-white dark:bg-[#140728] border border-slate-200 dark:border-purple-900/60 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold hover:bg-slate-100 dark:hover:bg-purple-900/30 transition-colors cursor-pointer"
                >
                  Quitar límite (0)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        <div className="pt-3 border-t border-slate-100 dark:border-purple-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium tabular-nums">
            Total a guardar: <strong className="text-slate-900 dark:text-white font-outfit">{formatCurrency(effectiveCategoryBudget, currency)}</strong>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2 bg-slate-100 dark:bg-[#190731] hover:bg-slate-200 dark:hover:bg-purple-900/40 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer text-center"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 sm:flex-initial px-5 py-2 bg-gradient-to-r from-[#7928CA] to-[#9d4edd] hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Guardar Presupuesto</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
