import React, { useState, useMemo } from 'react';
import { 
  FolderPlus, 
  Plus, 
  Trash2, 
  Sparkles, 
  Search, 
  Layers, 
  Tag, 
  Check, 
  X, 
  Edit3, 
  Lock, 
  ShieldCheck, 
  Tv, 
  ChevronRight,
  HelpCircle,
  Star,
  RotateCcw
} from 'lucide-react';
import { CategoryColors, CategoryMap } from '../types';
import { makeSubFavKey } from '../data/initialData';

interface CategoriesSectionProps {
  categoryMap: CategoryMap;
  categoryColors: CategoryColors;
  categoryAliases?: Record<string, string>;
  favoriteCategories?: string[];
  favoriteSubcategories?: string[];
  canManageCategories?: boolean;
  onUpgradePlan?: () => void;
  onAddCategory?: (name: string, color: string, alias?: string) => void;
  onRenameCategory?: (oldName: string, newName: string, alias?: string, color?: string) => void;
  onAddSubcategory: (catName: string, subcatName: string) => void;
  onDeleteCategory: (catName: string) => void;
  onDeleteSubcategory: (catName: string, subcatName: string) => void;
  onToggleFavoriteCategory?: (catName: string) => void;
  onToggleFavoriteSubcategory?: (catName: string, subcatName: string) => void;
  onResetDefaultCategories?: () => void;
  onShowToast?: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const P = "#6D3FEA";

const COLOR_PALETTE = [
  '#2563eb', // Blue
  '#7c3aed', // Purple
  '#6F2EC5', // Brand Purple
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#ec4899', // Pink
  '#6366f1', // Indigo
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#14b8a6', // Teal
  '#e11d48', // Rose
  '#475569', // Slate
];

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({
  categoryMap = {},
  categoryColors = {},
  categoryAliases = {},
  favoriteCategories = [],
  favoriteSubcategories = [],
  canManageCategories = true,
  onUpgradePlan,
  onAddCategory,
  onRenameCategory,
  onAddSubcategory,
  onDeleteCategory,
  onDeleteSubcategory,
  onToggleFavoriteCategory,
  onToggleFavoriteSubcategory,
  onResetDefaultCategories,
  onShowToast,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // Modals
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [isSubcatModalOpen, setIsSubcatModalOpen] = useState(false);
  const [selectedParentCategory, setSelectedParentCategory] = useState<string>('');

  // Form states
  const [newCatName, setNewCatName] = useState('');
  const [newCatAlias, setNewCatAlias] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0]);
  const [initialSubcat, setInitialSubcat] = useState('');
  const [newSubcatName, setNewSubcatName] = useState('');

  // Inline edit state for category name, apodo/referencia & color
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatAlias, setEditCatAlias] = useState('');
  const [editCatColor, setEditCatColor] = useState(COLOR_PALETTE[0]);

  const favCatSet = useMemo(() => new Set(favoriteCategories), [favoriteCategories]);
  const favSubSet = useMemo(() => new Set(favoriteSubcategories), [favoriteSubcategories]);

  const categories = useMemo(() => Object.keys(categoryMap), [categoryMap]);

  const totalSubcategories = useMemo(() => {
    return (Object.values(categoryMap) as string[][]).reduce((acc, subs) => acc + (Array.isArray(subs) ? subs.length : 0), 0);
  }, [categoryMap]);

  const totalFavoritesCount = useMemo(() => {
    const validCats = favoriteCategories.filter(c => c in categoryMap).length;
    const validSubs = favoriteSubcategories.filter(key => {
      const idx = key.indexOf('::');
      if (idx <= 0) return false;
      const cat = key.slice(0, idx);
      const sub = key.slice(idx + 2);
      return Boolean(categoryMap[cat]?.includes(sub));
    }).length;
    return validCats + validSubs;
  }, [favoriteCategories, favoriteSubcategories, categoryMap]);

  // Filter categories and subcategories, keeping favorites at the top
  const filteredCategories = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const filtered = categories.filter(cat => {
      const subs = categoryMap[cat] || [];
      const hasFavSub = subs.some(s => favSubSet.has(makeSubFavKey(cat, s)));
      const isFavCat = favCatSet.has(cat);

      if (showFavoritesOnly && !isFavCat && !hasFavSub) return false;
      if (!q) return true;

      const nameMatch = cat.toLowerCase().includes(q);
      const aliasMatch = (categoryAliases[cat] || '').toLowerCase().includes(q);
      const subMatch = subs.some(s => s.toLowerCase().includes(q));
      return nameMatch || aliasMatch || subMatch;
    });

    return filtered.sort((a, b) => {
      const aFavCat = favCatSet.has(a) ? 0 : 1;
      const bFavCat = favCatSet.has(b) ? 0 : 1;
      if (aFavCat !== bFavCat) return aFavCat - bFavCat;

      const aHasFavSub = (categoryMap[a] || []).some(s => favSubSet.has(makeSubFavKey(a, s))) ? 0 : 1;
      const bHasFavSub = (categoryMap[b] || []).some(s => favSubSet.has(makeSubFavKey(b, s))) ? 0 : 1;
      if (aHasFavSub !== bHasFavSub) return aHasFavSub - bHasFavSub;

      return categories.indexOf(a) - categories.indexOf(b);
    });
  }, [categories, categoryMap, categoryAliases, searchTerm, showFavoritesOnly, favCatSet, favSubSet]);

  const handleOpenAddCategory = () => {
    if (!canManageCategories) {
      onShowToast?.('Tu plan actual no permite crear categorías. Pasate al Plan Dúo o Plan Pro.', 'info');
      return;
    }
    setNewCatName('');
    setNewCatAlias('');
    setNewCatColor(COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]);
    setInitialSubcat('');
    setIsCatModalOpen(true);
  };

  const handleSaveEditCategory = (originalCat: string) => {
    if (!onRenameCategory) return;
    const trimmedName = editCatName.trim() || originalCat;
    onRenameCategory(originalCat, trimmedName, editCatAlias.trim(), editCatColor);
    setEditingCat(null);
  };

  const handleOpenAddSubcat = (catName?: string) => {
    if (!canManageCategories) {
      onShowToast?.('Tu plan actual no permite crear subcategorías. Pasate al Plan Dúo o Plan Pro.', 'info');
      return;
    }
    setSelectedParentCategory(catName || categories[0] || '');
    setNewSubcatName('');
    setIsSubcatModalOpen(true);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageCategories) {
      onShowToast?.('Tu plan actual no permite crear nuevas categorías.', 'info');
      return;
    }
    if (!newCatName.trim()) {
      onShowToast?.('Ingresá el nombre de la categoría', 'error');
      return;
    }
    if (onAddCategory) {
      onAddCategory(newCatName.trim(), newCatColor, newCatAlias.trim());
      if (initialSubcat.trim()) {
        onAddSubcategory(newCatName.trim(), initialSubcat.trim());
      }
      setIsCatModalOpen(false);
    }
  };

  const handleCreateSubcategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageCategories) {
      onShowToast?.('Tu plan actual no permite crear nuevas subcategorías.', 'info');
      return;
    }
    if (!selectedParentCategory || !newSubcatName.trim()) {
      onShowToast?.('Completá el nombre de la subcategoría', 'error');
      return;
    }
    onAddSubcategory(selectedParentCategory, newSubcatName.trim());
    onShowToast?.(`Subcategoría "${newSubcatName.trim()}" añadida a ${selectedParentCategory}`, 'success');
    setIsSubcatModalOpen(false);
  };

  const handleDeleteCat = (catName: string) => {
    if (!canManageCategories) return;
    onDeleteCategory(catName);
    onShowToast?.(`Categoría "${catName}" eliminada`, 'info');
  };

  const handleDeleteSub = (catName: string, subName: string) => {
    if (!canManageCategories) return;
    onDeleteSubcategory(catName, subName);
    onShowToast?.(`Subcategoría "${subName}" eliminada`, 'info');
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto font-sans pb-16">
      {/* 1. UNIFIED TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <p className="text-sm text-gray-400 dark:text-purple-300/60">Estructura contable</p>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Categorías y Subcategorías</h1>
        </div>

        {canManageCategories ? (
          <div className="flex items-center gap-2 flex-wrap">
            {onResetDefaultCategories && (
              <button
                type="button"
                onClick={onResetDefaultCategories}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#190731] hover:bg-slate-50 dark:hover:bg-purple-950/50 text-slate-600 dark:text-purple-200 border border-slate-200 dark:border-purple-900/50 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Restaurar las 8 categorías simplificadas por defecto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Base (8)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleOpenAddSubcat()}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#190731] hover:bg-purple-50/50 dark:hover:bg-purple-950/50 text-slate-700 dark:text-purple-100 border border-slate-200 dark:border-purple-900/50 font-bold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500 dark:text-purple-300" />
              <span>Nueva Subcategoría</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddCategory}
              className="px-4 py-2 rounded-xl bg-[#6936F5] hover:bg-[#5b2bd9] text-white font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Categoría</span>
            </button>
          </div>
        ) : onUpgradePlan ? (
          <button
            type="button"
            onClick={onUpgradePlan}
            className="px-4 py-2 rounded-xl bg-[#6936F5] hover:bg-[#5b2bd9] text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Personalizar Categorías</span>
          </button>
        ) : null}
      </div>

      {/* 2. UNIFIED FULL-WIDTH PURPLE HERO CARD (Zero Circular Gauges) */}
      <div
        style={{ background: 'linear-gradient(135deg, #4C1D95 0%, #6D3FEA 55%, #7C3AED 100%)' }}
        className="text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-purple-300/30 relative overflow-hidden"
      >
        <div className="w-full">
          <p className="text-xs sm:text-sm font-medium text-white/80 mb-1.5 tracking-wide">
            Catálogo contable activo
          </p>
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <h2 className="text-[32px] sm:text-4xl font-black font-outfit text-white tracking-tight leading-none">
              {categories.length} categorías
            </h2>
            <span className="text-xs text-white/80 font-medium">
              {totalSubcategories} subcategorías en uso
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden mb-3 bg-white/20">
            <div
              className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-[#FFA234] via-[#F97316] to-[#F95420]"
              style={{ width: `${Math.min(100, Math.max(15, Math.round((filteredCategories.length / Math.max(1, categories.length)) * 100)))}%` }}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-white/85 flex-wrap">
            <span>{categories.length} rubros principales</span>
            <span>•</span>
            <span>{totalSubcategories} subrubros</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
              <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
              {totalFavoritesCount} favorita{totalFavoritesCount === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      {!canManageCategories && (
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900">
              Tenés activo el catálogo oficial completo. Para crear tus propias categorías y subcategorías personalizadas, pasate al Plan Dúo o Plan Pro.
            </p>
          </div>
          {onUpgradePlan && (
            <button
              type="button"
              onClick={onUpgradePlan}
              className="px-3.5 py-1.5 rounded-xl bg-[#6936F5] text-white font-bold text-xs shrink-0 cursor-pointer"
            >
              Mejorar Plan
            </button>
          )}
        </div>
      )}

      {/* 3. REDUCED COMPACT FILTER BAR */}
      <section className="bg-white dark:bg-[#16072b] rounded-3xl p-3.5 sm:p-4 shadow-xs border border-slate-200/80 dark:border-purple-900/40 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar categorías o subcategorías..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#120524] border border-slate-200 dark:border-purple-900/50 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6936F5]/25"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowFavoritesOnly(prev => !prev)}
            className={`flex-1 sm:flex-none shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              showFavoritesOnly
                ? 'bg-amber-400/20 text-amber-800 dark:text-amber-300 border-amber-400/60 shadow-2xs'
                : 'bg-slate-50 dark:bg-[#120524] text-slate-600 dark:text-purple-200 border-slate-200 dark:border-purple-900/50 hover:border-amber-300'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-amber-400 text-amber-500' : 'text-amber-400'}`} />
            <span>Solo favoritas ({totalFavoritesCount})</span>
          </button>
          {canManageCategories && (
            <button
              type="button"
              onClick={handleOpenAddCategory}
              className="w-9 h-9 rounded-xl bg-[#6936F5] hover:bg-[#5b2bd9] text-white flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer"
              title="Agregar nueva categoría"
              aria-label="Agregar nueva categoría"
            >
              <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
            </button>
          )}
        </div>
      </section>

      {/* 3.5 EMPTY FAVORITES HINT */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#16072b] border border-slate-200/80 dark:border-purple-900/40 p-8 text-center space-y-2">
          <Star className="w-7 h-7 text-amber-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {showFavoritesOnly ? 'Todavía no marcaste favoritas' : 'No hay categorías que coincidan'}
          </p>
          <p className="text-xs text-slate-500 dark:text-purple-200/60">
            {showFavoritesOnly
              ? 'Tocá la estrella en tus categorías o subcategorías más usadas para tenerlas a un toque al registrar gastos.'
              : 'Probá con otra palabra o limpiá los filtros.'}
          </p>
          {showFavoritesOnly && (
            <button
              type="button"
              onClick={() => setShowFavoritesOnly(false)}
              className="mt-2 px-4 py-1.5 rounded-xl bg-[#6936F5] text-white text-xs font-bold cursor-pointer"
            >
              Ver todas
            </button>
          )}
        </div>
      ) : (
        /* 4. CATEGORIES GRID */
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCategories.map(cat => {
            const rawSubs = categoryMap[cat] || [];
            const isFavCat = favCatSet.has(cat);
            const sortedSubs = [...rawSubs].sort((a, b) => {
              const aFav = favSubSet.has(makeSubFavKey(cat, a)) ? 0 : 1;
              const bFav = favSubSet.has(makeSubFavKey(cat, b)) ? 0 : 1;
              if (aFav !== bFav) return aFav - bFav;
              return rawSubs.indexOf(a) - rawSubs.indexOf(b);
            });
            const visibleSubs = showFavoritesOnly && !isFavCat
              ? sortedSubs.filter(s => favSubSet.has(makeSubFavKey(cat, s)))
              : sortedSubs;
            const color = categoryColors[cat] || '#6F2EC5';

            return (
              <div
                key={cat}
                className={`p-5 rounded-3xl border transition-all space-y-4 ${
                  isFavCat
                    ? 'bg-amber-50/30 dark:bg-[#1e0d2e] border-amber-300/80 dark:border-amber-500/40 shadow-xs'
                    : 'bg-white dark:bg-[#16072b] border-slate-200/80 dark:border-purple-900/40 hover:border-purple-200 dark:hover:border-purple-700 hover:shadow-xs'
                }`}
              >
                {/* Category Header */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs"
                      style={{ backgroundColor: color }}
                    />
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                        {cat}
                        {categoryAliases[cat] ? (
                          <span className="font-semibold text-[#6936F5] dark:text-purple-300">
                            {' '}({categoryAliases[cat]})
                          </span>
                        ) : null}
                      </h3>
                      <span className="text-[11px] text-slate-400 dark:text-purple-200/60 font-medium">
                        {rawSubs.length} subcategoría{rawSubs.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {onToggleFavoriteCategory && (
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteCategory(cat)}
                        className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                          isFavCat
                            ? 'text-amber-500 bg-amber-100/80 dark:bg-amber-500/20'
                            : 'text-slate-300 dark:text-purple-300/40 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                        }`}
                        title={isFavCat ? `Quitar ${cat} de favoritas` : `Marcar ${cat} como favorita`}
                      >
                        <Star className={`w-4 h-4 ${isFavCat ? 'fill-amber-400 text-amber-500' : ''}`} />
                      </button>
                    )}

                    {canManageCategories && (
                      <>
                        {onRenameCategory && (
                          <button
                            type="button"
                            onClick={() => {
                              if (editingCat === cat) {
                                setEditingCat(null);
                              } else {
                                setEditingCat(cat);
                                setEditCatName(cat);
                                setEditCatAlias(categoryAliases[cat] || '');
                                setEditCatColor(color);
                              }
                            }}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-[#6936F5] hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors cursor-pointer"
                            title={`Editar nombre, apodo y color de ${cat}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenAddSubcat(cat)}
                          className="p-1.5 rounded-xl text-slate-500 dark:text-purple-200/70 hover:text-[#6F2EC5] hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors cursor-pointer"
                          title={`Agregar subcategoría a ${cat}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCat(cat)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title={`Eliminar categoría ${cat}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Inline Edit Panel (Name, Apodo / Referencia & Color) */}
                {editingCat === cat && (
                  <div className="pt-3 border-t border-slate-200/80 dark:border-purple-900/40 space-y-2.5 min-w-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
                      <div className="min-w-0">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-purple-200/70 mb-0.5">
                          Nombre de la categoría
                        </label>
                        <input
                          type="text"
                          value={editCatName}
                          onChange={(e) => setEditCatName(e.target.value)}
                          placeholder="Ej: Alimentación"
                          className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#190731] border border-slate-200 dark:border-purple-900/50 text-xs font-bold text-slate-800 dark:text-white"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-purple-200/70 mb-0.5">
                          Apodo / referencia (opcional)
                        </label>
                        <input
                          type="text"
                          value={editCatAlias}
                          onChange={(e) => setEditCatAlias(e.target.value)}
                          placeholder="Ej: Super y salidas, Casa"
                          className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#190731] border border-slate-200 dark:border-purple-900/50 text-xs font-medium text-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {COLOR_PALETTE.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditCatColor(c)}
                          className={`w-6 h-6 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                            editCatColor === c ? 'scale-110 ring-2 ring-purple-600 ring-offset-1' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: c }}
                        >
                          {editCatColor === c && <Check className="w-3 h-3 text-white stroke-[3]" />}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setEditingCat(null)}
                        className="px-3 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-purple-950/50 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEditCategory(cat)}
                        className="px-3 py-1 rounded-lg text-xs font-bold bg-[#6936F5] text-white cursor-pointer"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                )}

                {/* Subcategories Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {visibleSubs.map(sub => {
                    const isFavSub = favSubSet.has(makeSubFavKey(cat, sub));
                    return (
                      <span
                        key={sub}
                        className={`group inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold border transition-all ${
                          isFavSub
                            ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-300/80 dark:border-amber-500/40'
                            : 'bg-slate-50 dark:bg-[#120524] hover:bg-slate-100 dark:hover:bg-purple-950/50 text-slate-700 dark:text-purple-100 border-slate-200/80 dark:border-purple-900/50'
                        }`}
                      >
                        {onToggleFavoriteSubcategory && (
                          <button
                            type="button"
                            onClick={() => onToggleFavoriteSubcategory(cat, sub)}
                            className={`transition-colors cursor-pointer -ml-0.5 ${
                              isFavSub
                                ? 'text-amber-500'
                                : 'text-slate-300 dark:text-purple-300/40 hover:text-amber-500'
                            }`}
                            title={isFavSub ? `Quitar ${sub} de favoritas` : `Marcar ${sub} como favorita`}
                          >
                            <Star className={`w-3 h-3 ${isFavSub ? 'fill-amber-400 text-amber-500' : ''}`} />
                          </button>
                        )}
                        <span>{sub}</span>
                        {canManageCategories && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSub(cat, sub)}
                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 transition-opacity cursor-pointer"
                            title={`Eliminar subcategoría ${sub}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}

                  {canManageCategories && !showFavoritesOnly && (
                    <button
                      type="button"
                      onClick={() => handleOpenAddSubcat(cat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50/70 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-[#6F2EC5] dark:text-purple-300 text-xs font-bold border border-purple-200/80 dark:border-purple-800/50 transition-all cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Subcategoría</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* 4. ADD CATEGORY MODAL */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2E0854]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-200 border border-purple-100">
            <div className="bg-gradient-to-r from-[#2E0854] to-[#45108A] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-200 shadow-xs border border-purple-400/20">
                  <FolderPlus className="w-4 h-4 text-purple-200" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base leading-tight">
                    Nueva Categoría
                  </h3>
                  <p className="text-[10px] text-purple-200">
                    Definí el nombre y color identificador
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCatModalOpen(false)}
                className="text-purple-200 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Nombre de la Categoría *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Suscripciones, Gimnasio, Mascotas..."
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Apodo o referencia (opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. Gastos fijos, Super y salidas, Perro..."
                  value={newCatAlias}
                  onChange={e => setNewCatAlias(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Color Distintivo</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_PALETTE.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewCatColor(c)}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                        newCatColor === c ? 'scale-110 ring-2 ring-purple-600 ring-offset-2' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {newCatColor === c && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Primera Subcategoría (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. General, Mensual..."
                  value={initialSubcat}
                  onChange={e => setInitialSubcat(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white shadow-xs cursor-pointer"
                  style={{ backgroundColor: P }}
                >
                  Crear Categoría
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. ADD SUBCATEGORY MODAL */}
      {isSubcatModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2E0854]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-200 border border-purple-100">
            <div className="bg-gradient-to-r from-[#2E0854] to-[#45108A] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-200 shadow-xs border border-purple-400/20">
                  <Tag className="w-4 h-4 text-purple-200" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base leading-tight">
                    Nueva Subcategoría
                  </h3>
                  <p className="text-[10px] text-purple-200">
                    Añadí un nuevo concepto detallado a tu categoría
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsSubcatModalOpen(false)}
                className="text-purple-200 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubcategory} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Categoría Contenedora</label>
                <select
                  value={selectedParentCategory}
                  onChange={e => setSelectedParentCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Nombre de la Subcategoría *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Netflix, Spotify, Carnicería, Alquiler Mensual..."
                  value={newSubcatName}
                  onChange={e => setNewSubcatName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSubcatModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white shadow-xs cursor-pointer"
                  style={{ backgroundColor: P }}
                >
                  Añadir Subcategoría
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
