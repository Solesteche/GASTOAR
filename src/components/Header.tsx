import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, 
  Sparkles, 
  ArrowDownLeft, 
  ArrowUpRight, 
  LogOut,
  HelpCircle,
  Mic,
  Download,
  Camera
} from 'lucide-react';
import { CoupleProfile, ExpenseMode, UserAccount } from '../types';
import { GastoArBrand } from './GastoArLogo';
import { auth } from '../lib/firebase';

interface HeaderProps {
  profile?: CoupleProfile;
  userAccount?: UserAccount | null;
  activeMode?: ExpenseMode;
  onModeChange?: (mode: ExpenseMode) => void;
  onOpenTransactionModal?: (initialType?: 'gasto' | 'ingreso') => void;
  onOpenIncomeModal?: () => void;
  onOpenProfileModal?: () => void;
  onOpenAiModal?: () => void;
  onOpenImageModal?: () => void;
  onNavigateHome?: () => void;
  onToggleSidebar?: () => void;
  isSidebarPinned?: boolean;
  isDemoMode?: boolean;
  onExitDemo?: () => void;
  cloudSyncStatus?: 'synced' | 'syncing' | 'offline' | 'error';
  onOpenCloudSync?: () => void;
  isDarkMode?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  userAccount,
  activeMode = 'all',
  onModeChange,
  onOpenTransactionModal,
  onOpenIncomeModal,
  onOpenProfileModal,
  onOpenAiModal,
  onOpenImageModal,
  onNavigateHome,
  onToggleSidebar,
  isDemoMode = false,
  onExitDemo,
  cloudSyncStatus = 'synced',
  onOpenCloudSync,
  isDarkMode = false,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as any)?.standalone === true;
    if (isStandalone) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const installedHandler = () => setDeferredInstallPrompt(null);

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    try {
      await deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
    } catch {}
    setDeferredInstallPrompt(null);
  };

  const isUser1 = profile?.currentUser === 'user1';
  const profileName = profile ? (isUser1 ? profile.user1Name : profile.user2Name) : '';

  const currentUserName = React.useMemo(() => {
    if (isDemoMode) {
      return (profileName && profileName !== 'Mi Usuario') ? profileName : 'Sol Esteche';
    }
    if (userAccount?.name && userAccount.name.trim() && userAccount.name !== 'Mi Usuario') {
      return userAccount.name.trim();
    }
    if (auth.currentUser?.displayName && auth.currentUser.displayName.trim() && auth.currentUser.displayName !== 'Mi Usuario') {
      return auth.currentUser.displayName.trim();
    }
    if (profileName && profileName.trim() && profileName !== 'Mi Usuario' && profileName !== 'Sol') {
      return profileName.trim();
    }
    const email = userAccount?.email || auth.currentUser?.email;
    if (email) {
      const prefix = email.split('@')[0].replace(/[._-]/g, ' ').trim();
      if (prefix) {
        return prefix.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      }
    }
    return profileName || 'Usuario';
  }, [isDemoMode, userAccount, profileName]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
        setShowAddMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenGasto = () => {
    setShowAddMenu(false);
    if (onOpenTransactionModal) {
      onOpenTransactionModal('gasto');
    }
  };

  const handleOpenIngreso = () => {
    setShowAddMenu(false);
    if (onOpenTransactionModal) {
      onOpenTransactionModal('ingreso');
    } else if (onOpenIncomeModal) {
      onOpenIncomeModal();
    }
  };

  const handleBrandClick = () => {
    // In mobile view, clicking the brand name and logo opens the menu
    if (typeof window !== 'undefined' && window.innerWidth < 768 && onToggleSidebar) {
      onToggleSidebar();
    } else if (onNavigateHome) {
      onNavigateHome();
    }
  };

  return (
    <header className="bg-white/95 dark:bg-[#0d041a]/95 backdrop-blur-xl text-slate-800 dark:text-white sticky top-0 z-30 border-b border-purple-100 dark:border-purple-900/40 shadow-xs">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        
        {/* Left Side: Clickable Brand Logo (Opens menu on mobile, navigates home on desktop) */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={handleBrandClick}
            className="flex items-center gap-2 p-1 rounded-xl hover:bg-purple-50/60 active:scale-95 transition-all cursor-pointer group text-left focus:outline-none"
            title="GastoAr - Menú en móvil / Inicio en escritorio"
            aria-label="GastoAr Menú o Inicio"
          >
            <GastoArBrand 
              size="sm" 
              variant={isDarkMode ? 'dark' : 'light'} 
              showTagline={false} 
              showAccentBar={false} 
            />
          </button>
        </div>

        {/* Demo Mode Badge with quick Exit button (Req 3) */}
        {isDemoMode && (
          <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span className="font-extrabold text-[10px] sm:text-[11px] uppercase tracking-wider">Demo</span>
            {onExitDemo && (
              <button
                type="button"
                onClick={onExitDemo}
                className="px-2 py-0.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 font-black text-[10px] sm:text-[11px] transition-colors cursor-pointer ml-0.5"
                title="Salir del modo demostración y crear tu cuenta"
              >
                Registrarme
              </button>
            )}
          </div>
        )}

        {/* Center: Vista Activa Selector (Personal / Compartido) */}
        {onModeChange && (
          <div className="flex items-center bg-purple-50/90 p-0.5 sm:p-1 rounded-xl border border-purple-100/90 text-[11px] sm:text-xs font-bold shadow-2xs relative">
            <button
              type="button"
              onClick={() => onModeChange('individual')}
              className={`relative px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg transition-colors cursor-pointer select-none ${
                activeMode === 'individual'
                  ? 'text-[#7928CA]'
                  : 'text-slate-500 hover:text-[#2E0854]'
              }`}
              title={`Ver gastos y movimientos personales (${currentUserName})`}
            >
              {activeMode === 'individual' && (
                <motion.div
                  layoutId="headerActiveModePill"
                  className="absolute inset-0 bg-white rounded-lg shadow-xs border border-purple-100"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 font-bold">Personal</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('pareja')}
              className={`relative px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg transition-colors cursor-pointer select-none ${
                activeMode === 'pareja'
                  ? 'text-[#F95420]'
                  : 'text-slate-500 hover:text-[#2E0854]'
              }`}
              title="Ver gastos y movimientos compartidos"
            >
              {activeMode === 'pareja' && (
                <motion.div
                  layoutId="headerActiveModePill"
                  className="absolute inset-0 bg-white rounded-lg shadow-xs border border-purple-100"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 font-bold">Compartido</span>
            </button>
          </div>
        )}

        {/* Right Side: Quick Action Buttons & Profile Initial */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* PWA Install Button when browser fires beforeinstallprompt */}
          {deferredInstallPrompt && (
            <button
              type="button"
              onClick={handleInstallPwa}
              title="Instalar GastoAR en tu dispositivo"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200 text-xs font-semibold transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#6936F5]" />
              <span>Instalar</span>
            </button>
          )}

          {/* Image Receipt Scanner Button (Desktop/Tablet) */}
          {onOpenImageModal && (
            <button
              type="button"
              onClick={onOpenImageModal}
              title="Escanear comprobante / ticket con IA"
              aria-label="Escanear comprobante con IA"
              className="hidden md:flex w-10 h-10 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7928CA] transition-all items-center justify-center border border-purple-200/80 cursor-pointer shadow-2xs active:scale-95 group"
            >
              <Camera className="w-4.5 h-4.5 text-[#7928CA] group-hover:scale-110 transition-transform" />
            </button>
          )}

          {/* Voice Expense Button with Smart AI Categorization (Desktop/Tablet only; mobile has bottom bar mic) */}
          {onOpenAiModal && (
            <button
              type="button"
              onClick={onOpenAiModal}
              title="Gasto por voz con IA"
              aria-label="Gasto por voz con IA"
              className="hidden md:flex w-10 h-10 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7928CA] transition-all items-center justify-center border border-purple-200/80 cursor-pointer shadow-2xs active:scale-95 group"
            >
              <Mic className="w-4.5 h-4.5 text-[#7928CA] group-hover:scale-110 transition-transform" />
            </button>
          )}

          {/* Quick Action Buttons for Gasto & Ingreso */}
          <div id="tour-add-expense-desktop" data-tour="tour-add-expense" className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenGasto}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#F95420] via-[#FF6B3D] to-[#FA541C] hover:from-[#E04412] hover:to-[#F95420] text-white font-bold text-xs shadow-md shadow-orange-500/25 transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
              title="Registrar nuevo gasto"
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
              <span>Gasto</span>
            </button>
            <button
              type="button"
              onClick={handleOpenIngreso}
              className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#6F2EC5] border border-purple-200/90 font-bold text-xs transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
              title="Registrar nuevo ingreso"
            >
              <ArrowDownLeft className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Ingreso</span>
            </button>
          </div>

          {/* Quick Add Button with Dropdown (Mobile / Compact) */}
          {onOpenTransactionModal && (
            <div className="relative md:hidden" ref={addMenuRef}>
              <div className="flex items-center">
                <button
                  id="tour-add-expense"
                  data-tour="tour-add-expense"
                  type="button"
                  onClick={() => setShowAddMenu(prev => !prev)}
                  title="Registrar Gasto o Ingreso"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-r from-[#F95420] via-[#FF6B3D] to-[#FA541C] hover:from-[#E04412] hover:to-[#F95420] active:scale-95 text-white font-bold transition-all flex items-center justify-center shadow-md shadow-orange-500/25 cursor-pointer"
                  aria-expanded={showAddMenu}
                  aria-haspopup="true"
                >
                  <Plus className="w-5 h-5 stroke-[2.8]" />
                </button>
              </div>

              {/* Floating Menu for Gasto / Ingreso selection */}
              {showAddMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-purple-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-1.5 border-b border-purple-50 text-[10px] font-bold uppercase tracking-wider text-purple-900/50">
                    Nueva Transacción
                  </div>

                  {/* Option 1: Registrar Gasto */}
                  <button
                    type="button"
                    onClick={handleOpenGasto}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:text-[#F95420] hover:bg-orange-50/70 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-orange-100 text-[#F95420] flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="leading-tight">Registrar Gasto</div>
                      <div className="text-[10px] font-normal text-slate-400">Compra, cuotas o salida</div>
                    </div>
                  </button>

                  {/* Option 2: Registrar Ingreso */}
                  <button
                    type="button"
                    onClick={handleOpenIngreso}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:text-[#7928CA] hover:bg-purple-50/70 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-purple-100 text-[#7928CA] flex items-center justify-center shrink-0">
                      <ArrowDownLeft className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="leading-tight">Registrar Ingreso</div>
                      <div className="text-[10px] font-normal text-slate-400">Sueldo, freelance o cobro</div>
                    </div>
                  </button>

                  {/* Option 3: Escanear Imagen / Ticket */}
                  {onOpenImageModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddMenu(false);
                        onOpenImageModal();
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:text-[#6936F5] hover:bg-purple-50/70 flex items-center gap-2.5 transition-colors cursor-pointer border-t border-purple-50"
                    >
                      <div className="w-7 h-7 rounded-lg bg-indigo-100 text-[#6936F5] flex items-center justify-center shrink-0">
                        <Camera className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="leading-tight">Escanear Imagen</div>
                        <div className="text-[10px] font-normal text-slate-400">Ticket, MP, MODO o VEP</div>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* User Account Avatar (Initial) - Desktop/Tablet only (mobile accesses profile via Menú) */}
          {profile && (
            <button
              type="button"
              onClick={onOpenProfileModal}
              title={`Mi Cuenta & Perfil: ${currentUserName} (Tocar para ver cuenta, contraseña, plan y ajustes)`}
              className="hidden md:flex relative p-0.5 rounded-full hover:ring-2 hover:ring-purple-400 transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#7928CA] to-[#F95420] text-white font-black text-xs flex items-center justify-center shadow-xs border border-white group-hover:scale-105 transition-transform">
                {currentUserName.charAt(0).toUpperCase()}
              </div>
            </button>
          )}

        </div>

      </div>
    </header>
  );
};
