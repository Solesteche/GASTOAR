import React, { useState, useRef, useEffect } from 'react';
import { 
  Home,
  LayoutDashboard, 
  Receipt, 
  BarChart3,
  MoreHorizontal,
  Menu,
  Scale, 
  Sparkles,
  CreditCard,
  Target,
  Layers,
  Sliders,
  Bell,
  CalendarClock,
  X,
  Mic,
  Settings,
  TrendingUp,
  Coins,
  Compass,
  Wallet,
  Camera,
  PenLine,
  Plus,
  ArrowDownLeft
} from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: string;
  onSelectTab: (tab: any) => void;
  onOpenVoiceExpense: () => void;
  onOpenImageExpense?: () => void;
  onOpenManualExpense?: () => void;
  onOpenIncomeExpense?: () => void;
  onToggleSidebar?: () => void;
  hasDebt: boolean;
  urgentVencimientosCount?: number;
  onRestartTour?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenVoiceExpense,
  onOpenImageExpense,
  onOpenManualExpense,
  onOpenIncomeExpense,
  onToggleSidebar,
  hasDebt,
  urgentVencimientosCount = 0,
  onRestartTour,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isQuickRegisterOpen, setIsQuickRegisterOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    if (isMoreOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMoreOpen]);

  const handleMoreItemClick = (tab: string) => {
    setIsMoreOpen(false);
    onSelectTab(tab);
  };

  const isMovimientosActive = ['transactions', 'installments', 'couple_balance', 'charts'].includes(activeTab);
  const isFlowActive = ['cashflow', 'card_alerts'].includes(activeTab);
  const isMoreTabActive = ['wallets', 'goals', 'budgets', 'categories', 'currency', 'settings', 'profile', 'subscriptions'].includes(activeTab);

  return (
    <>
      {/* "Más" Sheet Modal */}
      {isMoreOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end animate-in fade-in duration-150">
          <div 
            ref={moreRef}
            className="w-full bg-white rounded-t-[32px] p-5 pb-8 shadow-2xl border-t border-purple-100 space-y-4 animate-in slide-in-from-bottom duration-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-purple-50">
              <span className="font-extrabold text-sm text-[#2E0854]">Más Secciones & Herramientas</span>
              <button 
                onClick={() => setIsMoreOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <button
                onClick={() => handleMoreItemClick('wallets')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'wallets' ? 'bg-purple-50 border-purple-300 text-[#6936F5] font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#6936F5] flex items-center justify-center">
                  <Wallet className="w-4.5 h-4.5" />
                </div>
                <span>Cuentas</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('installments')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'installments' ? 'bg-purple-50 border-purple-300 text-[#7928CA] font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#7928CA] flex items-center justify-center">
                  <CreditCard className="w-4.5 h-4.5" />
                </div>
                <span>Cuotas</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('charts')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'charts' ? 'bg-purple-50 border-purple-300 text-[#7928CA] font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#7928CA] flex items-center justify-center">
                  <BarChart3 className="w-4.5 h-4.5" />
                </div>
                <span>Reportes</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('couple_balance')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all relative cursor-pointer ${
                  activeTab === 'couple_balance' ? 'bg-purple-50 border-purple-300 text-[#6F2EC5] font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#6F2EC5] flex items-center justify-center">
                  <Scale className="w-4.5 h-4.5" />
                </div>
                <span>Compartido</span>
                {hasDebt && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#6F2EC5]" />
                )}
              </button>

              <button
                onClick={() => handleMoreItemClick('goals')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'goals' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <Target className="w-4.5 h-4.5" />
                </div>
                <span>Metas</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('budgets')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'budgets' ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Sliders className="w-4.5 h-4.5" />
                </div>
                <span>Límites</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('cashflow')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'cashflow' ? 'bg-purple-50 border-purple-300 text-purple-700 font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <TrendingUp className="w-4.5 h-4.5" />
                </div>
                <span>Flujo Caja</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('currency')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'currency' ? 'bg-amber-50 border-amber-300 text-amber-700 font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Coins className="w-4.5 h-4.5" />
                </div>
                <span>Dólar Hoy</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('categories')}
                className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'categories' ? 'bg-pink-50 border-pink-300 text-pink-700 font-bold' : 'bg-slate-50/70 border-slate-100 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center">
                  <Layers className="w-4.5 h-4.5" />
                </div>
                <span>Categorías</span>
              </button>

              <button
                onClick={() => handleMoreItemClick('ai')}
                className="p-3 rounded-2xl border bg-purple-50/60 border-purple-200/80 text-purple-900 flex flex-col items-center gap-1.5 transition-all cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#6F2EC5] text-white flex items-center justify-center shadow-xs">
                  <Mic className="w-4.5 h-4.5" />
                </div>
                <span>Gasto por Voz</span>
              </button>

              {onOpenImageExpense && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenImageExpense();
                  }}
                  className="p-3 rounded-2xl border bg-indigo-50/70 border-indigo-200/80 text-indigo-950 flex flex-col items-center gap-1.5 transition-all cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                    <Camera className="w-4.5 h-4.5" />
                  </div>
                  <span>Por Imagen</span>
                </button>
              )}

              <button
                onClick={() => handleMoreItemClick('settings')}
                className="p-3 rounded-2xl border bg-slate-50 border-slate-200 text-slate-700 flex flex-col items-center gap-1.5 transition-all cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center">
                  <Settings className="w-4.5 h-4.5" />
                </div>
                <span>Ajustes</span>
              </button>

              {onRestartTour && (
                <button
                  onClick={() => {
                    setIsMoreOpen(false);
                    onRestartTour();
                  }}
                  className="p-3 rounded-2xl border bg-purple-50/70 border-purple-200/90 text-purple-900 flex flex-col items-center gap-1.5 transition-all cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#7928CA] flex items-center justify-center">
                    <Compass className="w-4.5 h-4.5" />
                  </div>
                  <span>Tour Guiado</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Register Mode Chooser (triggered by center mic button) */}
      {isQuickRegisterOpen && (
        <div
          onClick={() => setIsQuickRegisterOpen(false)}
          className="md:hidden fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-[2px] flex items-end justify-center pb-20 px-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-3.5 shadow-2xl border border-purple-100 space-y-2 animate-in slide-in-from-bottom-4 duration-200"
          >
            <div className="flex items-center justify-between px-1.5 pb-1 border-b border-slate-100">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#2E0854]">
                Elegí cómo registrar
              </span>
              <button
                type="button"
                onClick={() => setIsQuickRegisterOpen(false)}
                aria-label="Cerrar opciones de registro"
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {onOpenImageExpense && (
              <button
                type="button"
                onClick={() => {
                  setIsQuickRegisterOpen(false);
                  onOpenImageExpense();
                }}
                className="w-full min-h-[52px] px-3 py-2.5 rounded-2xl bg-purple-50/80 hover:bg-purple-100 border border-purple-200/90 flex items-center gap-3 text-left transition-all active:scale-[0.98] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#6936F5] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#2E0854] leading-tight">
                    Escanear foto / comprobante
                  </p>
                  <p className="text-[11px] text-purple-700/80 leading-tight mt-0.5 truncate">
                    Sacar foto o subir captura (MP, MODO, VEP, ticket)
                  </p>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsQuickRegisterOpen(false);
                onOpenVoiceExpense();
              }}
              className="w-full min-h-[52px] px-3 py-2.5 rounded-2xl bg-orange-50/80 hover:bg-orange-100 border border-orange-200/90 flex items-center gap-3 text-left transition-all active:scale-[0.98] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#E04412] to-[#F95420] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Mic className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-slate-900 leading-tight">
                  Registrar por voz / audio
                </p>
                <p className="text-[11px] text-orange-800/80 leading-tight mt-0.5 truncate">
                  Dictar gasto o subir nota de audio
                </p>
              </div>
            </button>

            {onOpenManualExpense && (
              <button
                type="button"
                onClick={() => {
                  setIsQuickRegisterOpen(false);
                  onOpenManualExpense();
                }}
                className="w-full min-h-[48px] px-3 py-2 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center gap-3 text-left transition-all active:scale-[0.98] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <PenLine className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-slate-900 leading-tight">
                    Gasto manual
                  </p>
                  <p className="text-[11px] text-slate-500 leading-tight mt-0.5 truncate">
                    Compra, cuotas o salida
                  </p>
                </div>
              </button>
            )}

            {onOpenIncomeExpense && (
              <button
                type="button"
                onClick={() => {
                  setIsQuickRegisterOpen(false);
                  onOpenIncomeExpense();
                }}
                className="w-full min-h-[48px] px-3 py-2 rounded-2xl bg-purple-50/70 hover:bg-purple-100 border border-purple-200/80 flex items-center gap-3 text-left transition-all active:scale-[0.98] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#7928CA] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ArrowDownLeft className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#2E0854] leading-tight">
                    Ingreso
                  </p>
                  <p className="text-[11px] text-purple-700/80 leading-tight mt-0.5 truncate">
                    Sueldo, freelance o cobro
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Bottom Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0d041a]/95 backdrop-blur-xl border-t border-purple-100 dark:border-purple-900/40 px-1.5 sm:px-3 py-1.5 shadow-[0_-4px_20px_rgba(46,8,84,0.08)] safe-area-inset-bottom">
        <div className="grid grid-cols-5 items-center w-full max-w-lg mx-auto">

          {/* 1. Inicio */}
          <button
            onClick={() => {
              setIsQuickRegisterOpen(false);
              onSelectTab('dashboard');
            }}
            className={`w-full min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all cursor-pointer ${
              activeTab === 'dashboard' ? 'text-[#7928CA] dark:text-purple-300 font-black' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Home className="w-5 h-5 shrink-0" />
            <span className="text-[10px] mt-0.5 font-bold truncate max-w-full">Inicio</span>
          </button>

          {/* 2. Movimientos */}
          <button
            onClick={() => {
              setIsQuickRegisterOpen(false);
              onSelectTab('transactions');
            }}
            className={`w-full min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all cursor-pointer ${
              isMovimientosActive ? 'text-[#7928CA] dark:text-purple-300 font-black' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Receipt className="w-5 h-5 shrink-0" />
            <span className="text-[10px] mt-0.5 font-bold truncate max-w-full">Movim.</span>
          </button>

          {/* 3. Center Floating Unified "+ Registrar" Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setIsQuickRegisterOpen((prev) => !prev)}
              className={`flex items-center justify-center -mt-5 text-white w-12 h-12 rounded-full shadow-lg active:scale-95 transition-all border-2 border-white dark:border-[#0d041a] cursor-pointer shrink-0 ${
                isQuickRegisterOpen
                  ? 'bg-slate-900 shadow-slate-900/35 rotate-45'
                  : 'bg-gradient-to-tr from-[#E04412] via-[#F95420] to-[#FF7A45] hover:from-[#D03808] hover:to-[#F95420] shadow-orange-500/35'
              }`}
              title="Registrar gasto, ingreso, voz o foto"
              aria-label="Registrar"
              aria-expanded={isQuickRegisterOpen}
            >
              <Plus className="w-6 h-6 stroke-[2.8]" />
            </button>
          </div>

          {/* 4. Flujo y Vencimientos */}
          <button
            onClick={() => {
              setIsQuickRegisterOpen(false);
              onSelectTab('cashflow');
            }}
            className={`w-full min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer relative ${
              isFlowActive ? 'bg-[#F4EEFF] dark:bg-purple-950/60 text-[#7C3AED] dark:text-purple-300 font-black' : 'text-slate-400 hover:text-slate-700'
            }`}
            title="Vencimientos y Flujo"
          >
            <div className="relative">
              <CalendarClock className="w-5 h-5 shrink-0" />
              {urgentVencimientosCount > 0 && (
                <span className="absolute -top-1.5 -right-2 px-1 min-w-[15px] h-[15px] rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center animate-pulse border border-white">
                  {urgentVencimientosCount > 9 ? '9+' : urgentVencimientosCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 font-bold truncate max-w-full">Flujo</span>
          </button>

          {/* 5. Menú (anteriormente "Más", ahora abre el menú de la app) */}
          <button
            onClick={() => {
              setIsQuickRegisterOpen(false);
              if (onToggleSidebar) {
                onToggleSidebar();
              } else {
                setIsMoreOpen(true);
              }
            }}
            className={`w-full min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all cursor-pointer ${
              isMoreTabActive ? 'text-[#7928CA] font-black' : 'text-slate-400 hover:text-slate-700'
            }`}
            title="Abrir Menú"
            aria-label="Menú"
          >
            <Menu className="w-5 h-5 shrink-0" />
            <span className="text-[10px] mt-0.5 font-bold truncate max-w-full">Menú</span>
          </button>

        </div>
      </div>
    </>
  );
};
