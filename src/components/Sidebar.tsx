import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Sliders,
  Pin,
  Settings,
  Receipt,
  LogOut,
  ShieldCheck,
  Download,
  AlertCircle,
  CalendarClock,
  Mic,
  Wallet,
  Camera,
  Plus,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import { CoupleProfile, ExpenseMode } from '../types';
import { GastoArBrand, GastoArIcon } from './GastoArLogo';

interface SidebarProps {
  isOpenMobile: boolean;
  isPinned: boolean;
  onTogglePin: () => void;
  onCloseMobile: () => void;
  activeTab: string;
  onSelectTab: (tab: any) => void;
  activeMode: ExpenseMode;
  onModeChange: (mode: ExpenseMode) => void;
  profile: CoupleProfile;
  onOpenTransactionModal: () => void;
  onOpenIncomeModal: () => void;
  onOpenProfileModal: () => void;
  onOpenCategoryModal: () => void;
  onOpenBudgetModal: () => void;
  onOpenAiModal: () => void;
  onOpenImageModal?: () => void;
  onOpenCardAlerts?: () => void;
  onOpenSettlementModal: () => void;
  onOpenLogoDownload?: () => void;
  debtInfo: { debtAmount: number; whoOwesWhom: string };
  onLogout?: () => void;
  isAdmin?: boolean;
  isDemoMode?: boolean;
  onExitDemo?: () => void;
  isDarkMode?: boolean;
  urgentVencimientosCount?: number;
  onOpenAdminAuth?: () => void;
}

type NavGroupItem = {
  id: string;
  label: string;
  icon: React.ElementType;
  matchTabs: string[];
  badge?: string | null;
};

export const Sidebar: React.FC<SidebarProps> = ({
  isOpenMobile,
  isPinned,
  onTogglePin,
  onCloseMobile,
  activeTab,
  onSelectTab,
  profile,
  onOpenTransactionModal,
  onOpenIncomeModal,
  onOpenProfileModal,
  onOpenAiModal,
  onOpenImageModal,
  onOpenLogoDownload,
  onLogout,
  isAdmin = false,
  isDemoMode = false,
  onExitDemo,
  isDarkMode = false,
  urgentVencimientosCount = 0,
  onOpenAdminAuth,
}) => {
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const registerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (registerRef.current && !registerRef.current.contains(event.target as Node)) {
        setIsRegisterOpen(false);
      }
    };
    if (isRegisterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isRegisterOpen]);

  const isUser1 = profile.currentUser === 'user1';
  const currentUserName = isUser1 ? profile.user1Name : profile.user2Name;

  const baseNavItems: NavGroupItem[] = [
    {
      id: 'dashboard',
      label: 'Inicio',
      icon: LayoutDashboard,
      matchTabs: ['dashboard'],
      badge: null,
    },
    {
      id: 'transactions',
      label: 'Movimientos',
      icon: Receipt,
      matchTabs: ['transactions', 'installments', 'couple_balance', 'charts'],
      badge: null,
    },
    {
      id: 'budgets',
      label: 'Planificación',
      icon: Sliders,
      matchTabs: ['budgets', 'goals', 'categories'],
      badge: null,
    },
    {
      id: 'cashflow',
      label: 'Vencimientos y Flujo',
      icon: CalendarClock,
      matchTabs: ['cashflow', 'card_alerts'],
      badge: urgentVencimientosCount > 0 ? `${urgentVencimientosCount} próx` : null,
    },
    {
      id: 'wallets',
      label: 'Cuentas y Dólar',
      icon: Wallet,
      matchTabs: ['wallets', 'currency'],
      badge: null,
    },
    {
      id: 'settings',
      label: 'Configuración',
      icon: Settings,
      matchTabs: ['settings', 'profile', 'subscriptions'],
      badge: null,
    },
  ];

  const navItems: NavGroupItem[] = isAdmin
    ? [
        ...baseNavItems,
        {
          id: 'admin_subscriptions',
          label: 'Panel Admin',
          icon: ShieldCheck,
          matchTabs: ['admin_subscriptions'],
          badge: 'Admin',
        },
      ]
    : baseNavItems;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-[#1c0533]/70 backdrop-blur-xs z-40 md:hidden transition-opacity"
        />
      )}

      <aside
        id="main-sidebar"
        className={`fixed md:sticky top-0 bottom-0 left-0 inset-y-0 z-50 md:z-30 h-screen max-h-screen min-h-screen bg-white/95 dark:bg-[#130924]/95 backdrop-blur-xl text-slate-800 dark:text-slate-100 flex flex-col justify-between transition-all duration-300 ease-in-out border-r border-purple-100 dark:border-purple-900/40 shadow-xl shrink-0 self-start ${
          isOpenMobile ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0'
        } ${isPinned ? 'md:w-64' : 'md:w-16'}`}
      >
        {/* Full Height Column */}
        <div className="flex flex-col h-full min-h-full max-h-full overflow-hidden justify-between w-full">

          {/* Header with Clickable Logo to Home/Dashboard */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-purple-50 dark:border-purple-900/30 shrink-0 bg-white dark:bg-[#130924]">
            <button
              type="button"
              onClick={() => {
                onSelectTab('dashboard');
                onCloseMobile();
              }}
              className={`flex items-center space-x-3 overflow-hidden text-left cursor-pointer focus:outline-none ${!isPinned ? 'md:hidden' : ''}`}
              title="Ir a Inicio"
            >
              <GastoArBrand
                size="sm"
                variant={isDarkMode ? 'dark' : 'light'}
                showTagline={true}
                showAccentBar={true}
              />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className={`hidden cursor-pointer focus:outline-none ${!isPinned ? 'md:flex md:items-center md:justify-center md:w-full' : ''}`}
              title="Ir a Inicio"
            >
              <GastoArIcon size={30} variant={isDarkMode ? 'dark' : 'light'} />
            </button>

            <button
              type="button"
              onClick={onTogglePin}
              title={isPinned ? 'Contraer panel lateral' : 'Fijar panel lateral'}
              className={`p-1.5 text-slate-400 hover:text-[#7928CA] hover:bg-purple-50 dark:hover:bg-purple-900/40 rounded-lg transition-colors hidden md:block shrink-0 cursor-pointer ${!isPinned ? 'hidden' : ''}`}
            >
              <Pin className={`w-4 h-4 transition-transform ${isPinned ? 'text-[#7928CA] rotate-45' : 'text-slate-400'}`} />
            </button>
          </div>

          {/* Single Unified "+ Registrar" CTA */}
          <div className="p-3 border-b border-purple-50 dark:border-purple-900/30 shrink-0 relative" ref={registerRef}>
            <button
              type="button"
              onClick={() => setIsRegisterOpen(prev => !prev)}
              className="w-full py-2.5 px-3 bg-gradient-to-r from-[#F95420] via-[#FF6B3D] to-[#FA541C] hover:from-[#E04412] hover:to-[#F95420] text-white text-xs font-bold rounded-xl shadow-md shadow-orange-500/25 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              title="Registrar gasto, ingreso, voz o foto"
              aria-expanded={isRegisterOpen}
              aria-haspopup="true"
            >
              <Plus className={`w-4 h-4 shrink-0 stroke-[2.8] transition-transform ${isRegisterOpen ? 'rotate-45' : ''}`} />
              <span className={`truncate tracking-wide ${!isPinned ? 'md:hidden' : ''}`}>Registrar</span>
            </button>

            {isRegisterOpen && (
              <div
                className={`mt-2 bg-white dark:bg-[#190731] rounded-2xl shadow-xl border border-purple-100 dark:border-purple-800/70 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 ${
                  !isPinned ? 'md:fixed md:left-[72px] md:top-[76px] md:w-56 md:mt-0' : 'w-full'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterOpen(false);
                    onOpenTransactionModal();
                    onCloseMobile();
                  }}
                  className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 dark:text-slate-100 hover:text-[#F95420] hover:bg-orange-50/70 dark:hover:bg-orange-950/30 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-900/50 text-[#F95420] flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="leading-tight">Gasto manual</div>
                    <div className="text-[10px] font-normal text-slate-400">Compra, cuotas o salida</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterOpen(false);
                    onOpenIncomeModal();
                    onCloseMobile();
                  }}
                  className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 dark:text-slate-100 hover:text-[#7928CA] hover:bg-purple-50/70 dark:hover:bg-purple-900/30 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#7928CA] dark:text-purple-300 flex items-center justify-center shrink-0">
                    <ArrowDownLeft className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="leading-tight">Ingreso</div>
                    <div className="text-[10px] font-normal text-slate-400">Sueldo, freelance o cobro</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterOpen(false);
                    onOpenAiModal();
                    onCloseMobile();
                  }}
                  className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 dark:text-slate-100 hover:text-[#F95420] hover:bg-orange-50/60 dark:hover:bg-purple-900/30 flex items-center gap-2.5 transition-colors cursor-pointer border-t border-purple-50 dark:border-purple-900/40"
                >
                  <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="leading-tight">Por voz / audio</div>
                    <div className="text-[10px] font-normal text-slate-400">Dictar o subir nota</div>
                  </div>
                </button>

                {onOpenImageModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegisterOpen(false);
                      onOpenImageModal();
                      onCloseMobile();
                    }}
                    className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 dark:text-slate-100 hover:text-[#6936F5] hover:bg-purple-50/70 dark:hover:bg-purple-900/30 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-[#6936F5] dark:text-indigo-300 flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="leading-tight">Por foto / ticket</div>
                      <div className="text-[10px] font-normal text-slate-400">MP, MODO, VEP o ticket</div>
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Demo Mode Alert Banner in Sidebar */}
          {isDemoMode && isPinned && (
            <div className="mx-3 mt-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs space-y-1.5 shrink-0">
              <div className="flex items-center justify-between font-bold text-[11px]">
                <span className="flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Modo Demostración</span>
                </span>
              </div>
              <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-tight">
                Estás navegando con datos de prueba.
              </p>
              {onExitDemo && (
                <button
                  type="button"
                  onClick={onExitDemo}
                  className="w-full py-1 px-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition-colors cursor-pointer"
                >
                  Salir de la Demo
                </button>
              )}
            </div>
          )}

          {/* Simplified Core Navigation (6 items) */}
          <nav className="p-3 space-y-1.5 overflow-y-auto flex-1 min-h-0 text-xs">
            <p className={`px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-purple-900/50 dark:text-purple-300/50 ${!isPinned ? 'md:hidden' : ''}`}>
              Menú
            </p>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchTabs.includes(activeTab);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center justify-between group cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#2E0854] via-[#4A0E78] to-[#7928CA] text-white font-bold shadow-md shadow-purple-900/25'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:text-[#2E0854] dark:hover:text-white font-medium'
                  }`}
                  title={item.label}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white stroke-[2.5]' : 'text-slate-400 group-hover:text-[#7928CA] dark:group-hover:text-purple-300'}`} />
                    <span className={`truncate ${!isPinned ? 'md:hidden' : ''}`}>{item.label}</span>
                  </div>
                  {item.badge && isPinned && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badge.includes('próx')
                          ? 'bg-rose-500 text-white shadow-xs shadow-rose-500/40 animate-pulse'
                          : 'bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Profile Card at bottom of sidebar */}
          <div className="p-3 border-t border-purple-50 dark:border-purple-900/30 bg-purple-50/40 dark:bg-[#190731]/60 shrink-0">
            <div className={`flex items-center justify-between ${!isPinned ? 'md:justify-center' : ''}`}>
              <button
                type="button"
                onClick={() => {
                  onOpenProfileModal();
                  onCloseMobile();
                }}
                className={`flex items-center space-x-2 min-w-0 text-left cursor-pointer group ${!isPinned ? 'md:justify-center' : ''}`}
                title={`Mi Perfil: ${currentUserName}`}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#7928CA] to-[#F95420] text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs border border-white group-hover:scale-110 transition-transform">
                  {currentUserName.charAt(0).toUpperCase()}
                </div>
                {isPinned && (
                  <div className="truncate hidden md:block">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-purple-900 dark:group-hover:text-purple-200">{currentUserName}</p>
                    <p className="text-[10px] text-purple-600 dark:text-purple-300 font-medium">Mi Perfil</p>
                  </div>
                )}
                <div className="truncate md:hidden">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{currentUserName}</p>
                  <p className="text-[10px] text-purple-600 dark:text-purple-300 font-medium">Mi Perfil</p>
                </div>
              </button>

              <div className="flex items-center gap-1">
                {onOpenAdminAuth && !isAdmin && isPinned && (
                  <button
                    type="button"
                    onClick={onOpenAdminAuth}
                    className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition-colors cursor-pointer"
                    title="Acceso al Panel de Administración"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                )}
                {onOpenLogoDownload && isPinned && (
                  <button
                    type="button"
                    onClick={onOpenLogoDownload}
                    className="p-1.5 text-slate-400 hover:text-purple-700 hover:bg-purple-100/60 dark:hover:bg-purple-900/40 rounded-lg transition-colors cursor-pointer"
                    title="Descargar Logo de la Aplicación"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                    title="Cerrar Sesión"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
