import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  CreditCard,
  Users,
  HelpCircle,
  LogOut,
  ChevronRight,
  Camera,
  Check,
  Sparkles,
  Crown,
  X,
  Copy,
  Calendar,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Coins,
  Pencil,
  ShieldCheck,
  Link,
  Loader2
} from 'lucide-react';
import {
  BillingCycle,
  CoupleProfile,
  SubscriptionPlan,
  SubscriptionPlanId,
  UserAccount,
  UserSubscription
} from '../../types';
import { SUBSCRIPTION_PLANS } from '../../data/subscriptionPlans';
import { MercadoPagoModal } from '../MercadoPagoModal';
import { formatCurrency } from '../../utils/formatters';
import { auth } from '../../lib/firebase';

interface ProfileScreenProps {
  onBack?: () => void;
  onClose?: () => void;
  userAccount: UserAccount | null;
  profile: CoupleProfile;
  subscription?: UserSubscription | null;
  partnerConnected?: boolean;
  onUpdateProfile?: (data: Partial<CoupleProfile>) => void;
  onUpdateAccount?: (updates: Partial<UserAccount>) => void;
  onUpdateSubscription?: (id: string, updates: Partial<UserSubscription>) => void;
  onSelectPlanPayment?: (plan: SubscriptionPlan, cycle: BillingCycle, paymentMethod?: string) => void;
  onJoinAccount?: (code: string) => Promise<{ success: boolean; error?: string }> | void;
  onLinkCoupleCode?: (code: string) => Promise<{ success: boolean; error?: string }> | void;
  onGenerateNewCode?: () => Promise<string | void> | void;
  onNavigateToTab?: (tab: string) => void;
  onOpenCloudSync?: () => void;
  onLogout: () => void;
  onShowToast?: (msg: string, type: 'success' | 'error' | 'info') => void;
  onRestartTour?: () => void;
}

const formatDateEs = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const clean = dateStr.split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const addDaysISO = (baseMs: number, days: number): string => {
  const d = new Date(baseMs);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onBack,
  onClose,
  userAccount,
  profile,
  subscription,
  partnerConnected = false,
  onUpdateProfile,
  onUpdateAccount,
  onUpdateSubscription,
  onSelectPlanPayment,
  onJoinAccount,
  onLinkCoupleCode,
  onGenerateNewCode,
  onLogout,
  onShowToast
}) => {
  const resolvedAuthName =
    auth.currentUser?.displayName ||
    (auth.currentUser?.email ? auth.currentUser.email.split('@')[0] : '');
  const resolvedProfileName =
    profile.user1Name && profile.user1Name !== 'Mi Usuario' ? profile.user1Name : '';

  // User editable state
  const [isEditing, setIsEditing] = useState(false);
  const [userName, setUserName] = useState(
    userAccount?.name || resolvedProfileName || resolvedAuthName || 'Usuario'
  );
  const [lastName, setLastName] = useState(userAccount?.lastName || '');
  const [phone, setPhone] = useState(userAccount?.phone || '');
  const [currency, setCurrency] = useState(userAccount?.currency || profile.currency || 'ARS');
  const profilePartnerFallback =
    profile.currentUser === 'user2' ? profile.user1Name : profile.user2Name;
  const [partnerName, setPartnerName] = useState(
    userAccount?.partnerName ||
      (profilePartnerFallback && profilePartnerFallback !== 'Fondo Ahorro' && profilePartnerFallback !== 'Cuenta Compartida'
        ? profilePartnerFallback
        : '') ||
      '',
  );

  // Password mini-panel
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Subscription & payment UI panels
  const [showPlanSelector, setShowPlanSelector] = useState(false);
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>(subscription?.billingCycle || 'monthly');
  const [showPaymentMethodEditor, setShowPaymentMethodEditor] = useState(false);
  const [mpModalPlan, setMpModalPlan] = useState<SubscriptionPlan | null>(null);
  const [mpModalCycle, setMpModalCycle] = useState<BillingCycle>('monthly');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showJoinPanel, setShowJoinPanel] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    setUserName(userAccount?.name || resolvedProfileName || resolvedAuthName || 'Usuario');
    setLastName(userAccount?.lastName || '');
    setPhone(userAccount?.phone || '');
    setCurrency(userAccount?.currency || profile.currency || 'ARS');
    const rolePartner = profile.currentUser === 'user2' ? profile.user1Name : profile.user2Name;
    const cleanRolePartner =
      rolePartner && rolePartner !== 'Fondo Ahorro' && rolePartner !== 'Cuenta Compartida'
        ? rolePartner
        : '';
    setPartnerName(userAccount?.partnerName || cleanRolePartner || '');
  }, [userAccount, profile, resolvedAuthName, resolvedProfileName]);

  useEffect(() => {
    if (subscription?.billingCycle) {
      setSelectedCycle(subscription.billingCycle);
    }
  }, [subscription?.billingCycle]);

  const userEmail = userAccount?.email || auth.currentUser?.email || 'usuario@gastoar.com';
  const fullName = [userName, lastName].filter(Boolean).join(' ').trim() || 'Usuario';

  // Resolve current plan
  const activePlanId: SubscriptionPlanId =
    subscription?.planId ||
    userAccount?.selectedPlanId ||
    (userAccount?.accountType === 'individual' ? 'individual' : 'pareja');

  const currentPlan = useMemo(() => {
    return (
      SUBSCRIPTION_PLANS.find((p) => p.id === activePlanId) ||
      SUBSCRIPTION_PLANS.find((p) => p.id === 'pareja') ||
      SUBSCRIPTION_PLANS[0]
    );
  }, [activePlanId]);

  // Compute subscription validity dates & remaining days
  const validityInfo = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const startStr =
      subscription?.startDate ||
      (userAccount?.createdAt
        ? new Date(userAccount.createdAt).toISOString().split('T')[0]
        : todayStr);

    const endStr =
      subscription?.nextRenewalDate ||
      subscription?.trialEndsDate ||
      addDaysISO(userAccount?.createdAt || Date.now(), subscription?.trialDaysGranted || 15);

    const startMs = new Date(`${startStr.split('T')[0]}T00:00:00`).getTime();
    const endMs = new Date(`${endStr.split('T')[0]}T00:00:00`).getTime();
    const todayMs = new Date(`${todayStr}T00:00:00`).getTime();

    const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000));
    const daysRemaining = Math.ceil((endMs - todayMs) / 86400000);
    const elapsedDays = Math.max(0, totalDays - Math.max(0, daysRemaining));
    const progressPct = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));

    const status = subscription?.status || 'trial';
    const isExpired = daysRemaining < 0 || status === 'canceled' || status === 'past_due';
    const isTrial = status === 'trial';
    const isExpiringSoon = !isExpired && daysRemaining <= 5;

    return {
      startStr,
      endStr,
      daysRemaining,
      progressPct,
      status,
      isExpired,
      isTrial,
      isExpiringSoon
    };
  }, [subscription, userAccount?.createdAt]);

  const statusBadge = useMemo(() => {
    if (validityInfo.isExpired) {
      return {
        label: 'Suscripción vencida',
        pillClass: 'bg-rose-500/20 text-rose-100 border border-rose-300/40',
        cardBadgeClass: 'bg-rose-50 text-rose-700 border-rose-200'
      };
    }
    if (validityInfo.isTrial) {
      const daysLabel =
        validityInfo.daysRemaining === 0
          ? 'Vence hoy'
          : `${validityInfo.daysRemaining} día${validityInfo.daysRemaining === 1 ? '' : 's'} gratis`;
      return {
        label: `Prueba gratis · ${daysLabel}`,
        pillClass: 'bg-amber-400/25 text-amber-100 border border-amber-300/40',
        cardBadgeClass: 'bg-amber-50 text-amber-800 border-amber-200'
      };
    }
    if (validityInfo.isExpiringSoon) {
      return {
        label: `Por vencer (${validityInfo.daysRemaining}d)`,
        pillClass: 'bg-orange-400/25 text-orange-100 border border-orange-300/40',
        cardBadgeClass: 'bg-orange-50 text-orange-700 border-orange-200'
      };
    }
    return {
      label: 'Plan Activo',
      pillClass: 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/40',
      cardBadgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
    };
  }, [validityInfo]);

  const paymentMethodLabel = subscription?.paymentMethod || (validityInfo.isTrial ? 'Sin medio de pago cargado' : 'Mercado Pago');

  const handleSaveEdit = () => {
    const cleanName = userName.trim();
    if (!cleanName) {
      onShowToast?.('Ingresá tu nombre para guardar los cambios.', 'error');
      return;
    }

    if (onUpdateAccount) {
      onUpdateAccount({
        name: cleanName,
        lastName: lastName.trim() || undefined,
        phone: phone.trim() || undefined,
        currency,
        partnerName: partnerName.trim() || undefined
      });
    } else if (onUpdateProfile) {
      if (profile.currentUser === 'user2') {
        onUpdateProfile({
          user1Name: partnerName.trim() || profile.user1Name,
          user2Name: cleanName,
          currency
        });
      } else {
        onUpdateProfile({
          user1Name: cleanName,
          user2Name: partnerName.trim() || profile.user2Name,
          currency
        });
      }
    }

    setIsEditing(false);
    if (!onUpdateAccount && onShowToast) {
      onShowToast('Datos personales actualizados correctamente', 'success');
    }
  };

  const handleSavePassword = () => {
    if (newPassword.trim().length < 6) {
      onShowToast?.('La contraseña debe tener al menos 6 caracteres.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      onShowToast?.('Las contraseñas no coinciden.', 'error');
      return;
    }
    if (onUpdateAccount) {
      onUpdateAccount({ password: newPassword.trim() });
    }
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswordForm(false);
    onShowToast?.('Contraseña actualizada con éxito', 'success');
  };

  const handleToggleAutoRenew = () => {
    if (!subscription) {
      // Launch checkout so user can activate auto-renew subscription
      setMpModalPlan(currentPlan);
      setMpModalCycle(selectedCycle);
      return;
    }
    const nextValue = !subscription.autoRenew;
    if (onUpdateSubscription) {
      onUpdateSubscription(subscription.id, { autoRenew: nextValue });
    }
    onShowToast?.(
      nextValue ? 'Renovación automática activada' : 'Renovación automática desactivada',
      'info'
    );
  };

  const handleSelectQuickPaymentMethod = (method: string) => {
    if (subscription && onUpdateSubscription) {
      onUpdateSubscription(subscription.id, { paymentMethod: method });
      setShowPaymentMethodEditor(false);
    } else {
      setShowPaymentMethodEditor(false);
      setMpModalPlan(currentPlan);
      setMpModalCycle(selectedCycle);
    }
  };

  const activeAccountCode = profile.accountCode || userAccount?.accountCode || '';

  const handleCopyCode = () => {
    if (!activeAccountCode) {
      onShowToast?.('Todavía no tenés un código asignado. Tocá "Nuevo código".', 'info');
      return;
    }
    navigator.clipboard.writeText(activeAccountCode);
    setCopiedCode(true);
    onShowToast?.('¡Código de cuenta copiado!', 'success');
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInviteLink = () => {
    if (!activeAccountCode) {
      onShowToast?.('Generá primero tu código de cuenta compartida.', 'info');
      return;
    }
    const inviteUrl = `${window.location.origin}/?invite=${encodeURIComponent(activeAccountCode)}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    onShowToast?.('¡Link de invitación copiado! Compartilo con tu pareja.', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleGenerateNewCodeClick = async () => {
    if (!onGenerateNewCode || isGeneratingCode) return;
    setIsGeneratingCode(true);
    try {
      await onGenerateNewCode();
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleJoinSubmit = async () => {
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean || clean.length < 6) {
      setJoinError('Ingresá el código que te compartió tu pareja.');
      return;
    }
    const handler = onJoinAccount || onLinkCoupleCode;
    if (!handler) {
      setJoinError('No está disponible la vinculación en este modo.');
      return;
    }
    setJoinError('');
    setIsJoining(true);
    try {
      const res = await handler(clean);
      if (res && typeof res === 'object' && !res.success) {
        setJoinError(res.error || 'No encontramos una cuenta con ese código.');
        return;
      }
      setJoinCodeInput('');
      setJoinError('');
      setShowJoinPanel(false);
    } finally {
      setIsJoining(false);
    }
  };

  const handleSwitchDeviceRole = () => {
    const nextRole: 'user1' | 'user2' = profile.currentUser === 'user1' ? 'user2' : 'user1';
    onUpdateProfile?.({ currentUser: nextRole });
    const nextLabel = nextRole === 'user1' ? (profile.user1Name || 'Titular 1') : (profile.user2Name || 'Co-titular');
    onShowToast?.(`Dispositivo configurado como ${nextLabel}`, 'info');
  };

  return (
    <div className="relative w-full flex-1 bg-slate-50 text-slate-800 flex flex-col overflow-y-auto select-none">
      {/* Top Banner & Avatar Header (Fixed layout so avatar never clips) */}
      <div className="relative bg-gradient-to-b from-[#4C107A] via-[#7928CA] to-[#9333EA] pt-4 pb-6 px-5 text-white text-center rounded-b-[32px] shadow-lg shadow-purple-600/20 shrink-0">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
              title="Volver"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-8 h-8" />
          )}

          <span className="text-[11px] font-bold text-white/95 bg-white/15 px-3.5 py-1 rounded-full backdrop-blur-md">
            Mi Perfil
          </span>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-8 h-8" />
          )}
        </div>

        {/* Avatar cleanly centered with zero top clipping */}
        <div className="relative inline-block mb-2.5">
          <div className="w-20 h-20 rounded-full bg-white p-1 shadow-xl mx-auto">
            <div className="w-full h-full rounded-full bg-gradient-to-tr from-[#7928CA] to-[#F95420] text-white flex items-center justify-center font-black text-2xl">
              {userName.charAt(0).toUpperCase()}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white text-purple-700 shadow-md flex items-center justify-center border border-purple-100 hover:scale-110 transition-transform cursor-pointer"
            title="Editar datos de perfil"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Name, Email & Real Plan Status */}
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-black tracking-tight text-white leading-tight">
            {fullName}
          </h2>
          <p className="text-xs text-purple-100/90 font-medium">{userEmail}</p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white/20 text-white uppercase tracking-wide">
              <Crown className="w-3 h-3 text-amber-300" />
              {currentPlan.name}
            </span>
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${statusBadge.pillClass}`}>
              {statusBadge.label}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="p-4 space-y-3.5 flex-1">
        {/* BLOQUE 1: Datos del Usuario y Cuenta */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#7928CA] flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-900">Datos del Usuario</h3>
                <p className="text-[10px] text-slate-400 font-medium">Información personal y cuenta</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7928CA] text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span>{isEditing ? 'Cancelar' : 'Editar'}</span>
            </button>
          </div>

          {isEditing ? (
            <div className="space-y-2.5 pt-1 border-t border-slate-100 animate-in fade-in duration-150">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                    Apellido
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Tu apellido"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+54 9 11..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                    Moneda
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  >
                    <option value="ARS">ARS ($)</option>
                    <option value="USD">USD (US$)</option>
                  </select>
                </div>
              </div>

              {(currentPlan.hasCoupleSync || userAccount?.accountType === 'pareja') && (
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">
                    Nombre de Pareja / Co-titular
                  </label>
                  <input
                    type="text"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="Ej: Martín"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveEdit}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#7928CA] to-[#9333EA] hover:opacity-95 text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar cambios</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  Email
                </span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-slate-800 truncate max-w-[175px]">{userEmail}</span>
                  {userAccount?.emailVerified !== false && (
                    <span title="Email verificado" className="shrink-0 inline-flex">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    </span>
                  )}
                </div>
              </div>

              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  Teléfono
                </span>
                <span className={`font-bold ${phone ? 'text-slate-800' : 'text-slate-400 italic'}`}>
                  {phone || 'Sin registrar'}
                </span>
              </div>

              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-slate-400" />
                  Moneda principal
                </span>
                <span className="font-bold text-slate-800">
                  {currency === 'USD' ? 'Dólares (USD)' : 'Pesos Argentinos (ARS)'}
                </span>
              </div>

              {(currentPlan.hasCoupleSync || userAccount?.accountType === 'pareja' || activeAccountCode) && (
                <div className="py-2.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>Cuenta Compartida</span>
                      <span
                        className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border ${
                          partnerConnected
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {partnerConnected ? 'Vinculada' : 'Pendiente'}
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-mono font-bold text-purple-800 bg-purple-50 border border-purple-100 px-2 py-0.5 rounded-md truncate">
                        {activeAccountCode || 'Sin código'}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="p-1 rounded-md text-slate-400 hover:text-[#7928CA] hover:bg-purple-50 transition-colors cursor-pointer shrink-0"
                        title="Copiar código"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Role & Partner quick summary */}
                  <div className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 rounded-xl px-2.5 py-1.5 border border-slate-100">
                    <span className="text-slate-500 truncate">
                      En este celular:{' '}
                      <strong className="text-slate-800">
                        {profile.currentUser === 'user2'
                          ? profile.user2Name || 'Co-titular'
                          : profile.user1Name || userName}
                      </strong>
                      {partnerName && partnerName !== 'Cuenta Compartida' ? ` · con ${partnerName}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleSwitchDeviceRole}
                      className="text-[10px] font-bold text-[#7928CA] hover:underline shrink-0 cursor-pointer"
                    >
                      Cambiar rol
                    </button>
                  </div>

                  {/* Actions strip: Copy link, New code, Link partner code */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyInviteLink}
                      className="flex-1 min-w-[100px] py-1.5 px-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#7928CA] text-[10px] font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Link className="w-3 h-3" />}
                      <span>{copiedLink ? 'Link copiado' : 'Copiar link'}</span>
                    </button>

                    {onGenerateNewCode && (
                      <button
                        type="button"
                        disabled={isGeneratingCode}
                        onClick={handleGenerateNewCodeClick}
                        className="py-1.5 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-700 text-[10px] font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className={`w-3 h-3 ${isGeneratingCode ? 'animate-spin' : ''}`} />
                        <span>Nuevo código</span>
                      </button>
                    )}

                    {(onJoinAccount || onLinkCoupleCode) && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowJoinPanel((prev) => !prev);
                          setJoinError('');
                        }}
                        className={`py-1.5 px-2.5 rounded-xl text-[10px] font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                          showJoinPanel
                            ? 'bg-indigo-600 text-white'
                            : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        <Users className="w-3 h-3" />
                        <span>{showJoinPanel ? 'Cerrar' : 'Vincular pareja'}</span>
                      </button>
                    )}
                  </div>

                  {/* Inline partner code linking box */}
                  {showJoinPanel && (
                    <div className="p-2.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 space-y-2 animate-in fade-in duration-150">
                      <p className="text-[10px] font-bold text-indigo-900 leading-snug">
                        Ingresá el código único de tu pareja para compartir gastos sin mezclar tus movimientos personales:
                      </p>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={joinCodeInput}
                          onChange={(e) => {
                            setJoinCodeInput(e.target.value.toUpperCase());
                            if (joinError) setJoinError('');
                          }}
                          placeholder="Ej: COMPARTIDA-AB12CD"
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white border border-indigo-200 font-mono text-[11px] uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                        <button
                          type="button"
                          disabled={isJoining}
                          onClick={handleJoinSubmit}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {isJoining && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>{isJoining ? 'Uniendo...' : 'Vincular'}</span>
                        </button>
                      </div>
                      {joinError && (
                        <p className="text-[10px] font-semibold text-rose-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>{joinError}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Seguridad / Contraseña */}
              <div className="pt-2.5">
                <button
                  type="button"
                  onClick={() => setShowPasswordForm((prev) => !prev)}
                  className="w-full flex items-center justify-between text-left py-1 text-xs font-bold text-slate-700 hover:text-[#7928CA] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-purple-600" />
                    Cambiar contraseña
                  </span>
                  <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${showPasswordForm ? 'rotate-90' : ''}`} />
                </button>

                {showPasswordForm && (
                  <div className="mt-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 animate-in fade-in duration-150">
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Nueva contraseña (mín. 6 caracteres)"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900"
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirmar contraseña"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPasswordForm(false)}
                        className="flex-1 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-600 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleSavePassword}
                        className="flex-1 py-1.5 rounded-xl bg-[#7928CA] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Actualizar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* BLOQUE 2: Mi Suscripción, Vigencia y Forma de Pago */}
        <div className="bg-white rounded-3xl p-4 border border-purple-200/80 shadow-xs space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#7928CA] to-[#F95420] text-white flex items-center justify-center shadow-xs">
                <Crown className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-900">Suscripción y Vigencia</h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {currentPlan.name} ·{' '}
                  {subscription?.billingCycle === 'annual' ? 'Ciclo Anual' : 'Ciclo Mensual'}
                </p>
              </div>
            </div>

            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${statusBadge.cardBadgeClass}`}>
              {validityInfo.isExpired
                ? 'Vencida'
                : validityInfo.isTrial
                ? 'Prueba gratis'
                : 'Activa'}
            </span>
          </div>

          {/* Vigencia details + progress bar */}
          <div className="p-3 rounded-2xl bg-purple-50/70 border border-purple-100 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#7928CA]" />
                {validityInfo.isExpired ? 'Venció el:' : 'Vigente hasta:'}
              </span>
              <span className="font-black text-slate-900">
                {formatDateEs(validityInfo.endStr)}
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-purple-200/70 overflow-hidden w-full">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  validityInfo.isExpired
                    ? 'bg-rose-500'
                    : validityInfo.isExpiringSoon
                    ? 'bg-[#F95420]'
                    : 'bg-gradient-to-r from-[#7928CA] to-[#F95420]'
                }`}
                style={{ width: `${validityInfo.isExpired ? 100 : validityInfo.progressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-500">Inicio: {formatDateEs(validityInfo.startStr)}</span>
              <span
                className={`font-extrabold ${
                  validityInfo.isExpired
                    ? 'text-rose-600'
                    : validityInfo.isExpiringSoon
                    ? 'text-[#F95420]'
                    : 'text-[#7928CA]'
                }`}
              >
                {validityInfo.isExpired
                  ? `Venció hace ${Math.abs(validityInfo.daysRemaining)} días`
                  : validityInfo.daysRemaining === 0
                  ? 'Vence hoy'
                  : `Quedan ${validityInfo.daysRemaining} día${validityInfo.daysRemaining === 1 ? '' : 's'}`}
              </span>
            </div>

            {/* Auto-renew toggle */}
            <div className="pt-2 mt-1 border-t border-purple-200/50 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 text-purple-600" />
                Renovación automática
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(subscription?.autoRenew)}
                onClick={handleToggleAutoRenew}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                  subscription?.autoRenew ? 'bg-[#7928CA]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200 ${
                    subscription?.autoRenew ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Forma de pago del plan */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-sky-100 text-[#009EE3] flex items-center justify-center shrink-0">
                  <CreditCard className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                    Forma de pago del plan
                  </p>
                  <p className="text-xs font-extrabold text-slate-800 truncate">
                    {paymentMethodLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPaymentMethodEditor((prev) => !prev)}
                className="px-2.5 py-1 rounded-xl bg-white hover:bg-sky-50 text-[#009EE3] border border-sky-200 text-[11px] font-bold transition-colors cursor-pointer shrink-0"
              >
                {showPaymentMethodEditor ? 'Cerrar' : 'Cambiar'}
              </button>
            </div>

            {subscription?.lastPaymentDate && (
              <p className="text-[10px] text-slate-500">
                Último pago: <strong className="text-slate-700">{formatDateEs(subscription.lastPaymentDate)}</strong> ·{' '}
                {formatCurrency(subscription.pricePaid || currentPlan.priceMonthly, subscription.currency || 'ARS')}
              </p>
            )}

            {showPaymentMethodEditor && (
              <div className="pt-2 border-t border-slate-200 space-y-1.5 animate-in fade-in duration-150">
                <p className="text-[10px] font-bold text-slate-500">Elegí el medio de pago preferido:</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    'Mercado Pago · Dinero en cuenta',
                    'Tarjeta de Crédito / Débito',
                    'Transferencia Bancaria'
                  ].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => handleSelectQuickPaymentMethod(method)}
                      className={`w-full px-3 py-2 rounded-xl text-left text-[11px] font-bold border transition-all flex items-center justify-between cursor-pointer ${
                        paymentMethodLabel === method
                          ? 'bg-sky-50 border-[#009EE3] text-[#0077B6]'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300'
                      }`}
                    >
                      <span>{method}</span>
                      {paymentMethodLabel === method && <CheckCircle2 className="w-3.5 h-3.5 text-[#009EE3]" />}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowPaymentMethodEditor(false);
                    setMpModalPlan(currentPlan);
                    setMpModalCycle(selectedCycle);
                  }}
                  className="w-full mt-1 py-2 rounded-xl bg-[#009EE3] hover:bg-[#0089C7] text-white text-[11px] font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Abonar / Actualizar en Mercado Pago</span>
                </button>
              </div>
            )}
          </div>

          {/* Botón Cambiar de Plan + Selector inline */}
          <button
            type="button"
            onClick={() => setShowPlanSelector((prev) => !prev)}
            className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#7928CA] via-[#8B2FC9] to-[#F95420] hover:opacity-95 text-white text-xs font-extrabold shadow-md shadow-purple-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-99"
          >
            <Sparkles className="w-4 h-4" />
            <span>{showPlanSelector ? 'Ocultar planes disponibles' : 'Cambiar de plan'}</span>
          </button>

          {showPlanSelector && (
            <div className="pt-2 space-y-2.5 border-t border-slate-100 animate-in fade-in duration-150">
              {/* Billing Cycle Toggle */}
              <div className="flex items-center justify-between bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedCycle('monthly')}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                    selectedCycle === 'monthly'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Mensual
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCycle('annual')}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    selectedCycle === 'annual'
                      ? 'bg-white text-[#7928CA] shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Anual</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black">
                    -34%
                  </span>
                </button>
              </div>

              {/* Plan Cards */}
              <div className="space-y-2">
                {SUBSCRIPTION_PLANS.map((plan) => {
                  const isCurrent = plan.id === activePlanId && subscription?.status === 'active' && subscription?.billingCycle === selectedCycle;
                  const price = selectedCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
                  return (
                    <div
                      key={plan.id}
                      className={`p-3 rounded-2xl border transition-all ${
                        plan.id === activePlanId
                          ? 'bg-purple-50/70 border-purple-300'
                          : 'bg-white border-slate-200 hover:border-purple-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-slate-900">{plan.name}</span>
                            {plan.id === activePlanId && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-purple-600 text-white">
                                Actual
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                            {plan.maxUsers > 1 ? '2 usuarios · Cuenta compartida' : '1 usuario personal'}
                            {plan.hasAiAssistant ? ' · Voz con IA + Cash Flow' : ''}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-xs font-black text-slate-900">
                            {formatCurrency(price, 'ARS')}
                          </p>
                          <p className="text-[9px] text-slate-400">
                            /{selectedCycle === 'annual' ? 'año' : 'mes'}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => {
                          setMpModalPlan(plan);
                          setMpModalCycle(selectedCycle);
                        }}
                        className={`w-full mt-2 py-2 rounded-xl text-[11px] font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                          isCurrent
                            ? 'bg-emerald-100 text-emerald-700 cursor-default'
                            : 'bg-[#009EE3] hover:bg-[#0089C7] text-white cursor-pointer shadow-xs'
                        }`}
                      >
                        {isCurrent ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Plan activo actual</span>
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {plan.id === activePlanId ? 'Renovar / Pagar con Mercado Pago' : 'Seleccionar y pagar'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer: Cerrar Sesión + Soporte compacto */}
        <div className="pt-1 pb-2 space-y-2">
          <button
            type="button"
            onClick={onLogout}
            className="w-full p-3 rounded-2xl bg-white border border-rose-100 hover:bg-rose-50/70 text-rose-600 flex items-center justify-center gap-2 font-bold text-xs transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>

          <a
            href="https://wa.me/5491100000000?text=Hola%20tengo%20una%20consulta%20sobre%20mi%20cuenta%20GastoAR"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-emerald-600 transition-colors py-1"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>¿Necesitás ayuda? Soporte por WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Mercado Pago Checkout Modal */}
      <MercadoPagoModal
        isOpen={Boolean(mpModalPlan)}
        onClose={() => setMpModalPlan(null)}
        plan={mpModalPlan}
        billingCycle={mpModalCycle}
        userEmail={userEmail}
        userName={fullName}
        accountCode={profile.accountCode || userAccount?.accountCode || ''}
        onPaymentSuccess={() => {
          if (mpModalPlan && onSelectPlanPayment) {
            onSelectPlanPayment(mpModalPlan, mpModalCycle, 'Mercado Pago');
          }
          setMpModalPlan(null);
          setShowPlanSelector(false);
        }}
      />
    </div>
  );
};
