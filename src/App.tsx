import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { ProtectedRoute } from './components/ProtectedRoute';
import { 
  Header 
} from './components/Header';
import { 
  Sidebar 
} from './components/Sidebar';
import { 
  MobileBottomNav 
} from './components/MobileBottomNav';
import { 
  KpiCards 
} from './components/KpiCards';
import { 
  CoupleBalanceBanner 
} from './components/CoupleBalanceBanner';
import { 
  ChartsSection 
} from './components/ChartsSection';
import { 
  BudgetSection 
} from './components/BudgetSection';
import { 
  TransactionsTable 
} from './components/TransactionsTable';
import { 
  InstallmentsSection 
} from './components/InstallmentsSection';
import { 
  TransactionModal 
} from './components/TransactionModal';
import { 
  AiAssistantModal 
} from './components/AiAssistantModal';
import {
  ReceiptImageModal
} from './components/ReceiptImageModal';
import { 
  CategoryManagerModal 
} from './components/CategoryManagerModal';
import { 
  BudgetModal 
} from './components/BudgetModal';
import { 
  BudgetCreateModal 
} from './components/BudgetCreateModal';
import { 
  CoupleSettingsModal 
} from './components/CoupleSettingsModal';
import { 
  SettlementModal 
} from './components/SettlementModal';
import { 
  ToastContainer, 
  ToastMessage 
} from './components/Toast';
import { 
  AuthLandingPage 
} from './components/AuthLandingPage';
import { 
  AdminAuthModal 
} from './components/AdminAuthModal';
import { 
  DashboardOverview 
} from './components/DashboardOverview';
import { 
  IncomeModal 
} from './components/IncomeModal';
import { 
  PriorInstallmentsModal 
} from './components/PriorInstallmentsModal';
import { 
  GoalsSection 
} from './components/GoalsSection';
import { 
  AlertsSection 
} from './components/AlertsSection';
import { 
  CoupleBalanceSection 
} from './components/CoupleBalanceSection';
import { 
  CategoriesSection 
} from './components/CategoriesSection';
import { 
  SubscriptionsView 
} from './components/SubscriptionsView';
import { 
  SubscriptionAdminPanel 
} from './components/SubscriptionAdminPanel';
import { 
  UserProfileModal 
} from './components/UserProfileModal';
import { 
  LogoDownloadModal 
} from './components/LogoDownloadModal';
import { 
  ProCardAlertsModal 
} from './components/ProCardAlertsModal';
import { 
  FinancialDiagnosisModal 
} from './components/FinancialDiagnosisModal';
import { 
  TrialExpiredBlockedScreen 
} from './components/TrialExpiredBlockedScreen';
import { 
  CashFlowSection 
} from './components/CashFlowSection';
import { 
  MultiCurrencyWidget 
} from './components/MultiCurrencyWidget';
import {
  WalletsSection,
  DEFAULT_WALLETS
} from './components/WalletsSection';
import {
  StatementImportModal
} from './components/StatementImportModal';
import {
  MonthlyReportModal
} from './components/MonthlyReportModal';
import { 
  ScheduledPayment 
} from './CashFlowEngine';
import { useVencimientoNotifications } from './hooks/useVencimientoNotifications';
import { 
  SplashScreen 
} from './components/mobileScreens/SplashScreen';
import { 
  OnboardingScreen 
} from './components/mobileScreens/OnboardingScreen';
import { 
  ProfileScreen 
} from './components/mobileScreens/ProfileScreen';
import { 
  SettingsScreen 
} from './components/mobileScreens/SettingsScreen';
import {
  BiometricLockScreen
} from './components/BiometricLockScreen';
import {
  BiometricSecurityConfig,
  getBiometricConfig,
  isSessionUnlocked,
  lockCurrentSession,
  markSessionUnlocked,
  recordAppHiddenTimestamp,
  shouldAutoLockAfterBackground,
} from './utils/biometricAuth';
import {
  dueAlertItemsToVencimientos,
  loadSavedDueAlertItems,
} from './utils/vencimientosSync';
import { 
  OnboardingWelcomeModal, 
  OnboardingSpotlightTour 
} from './components/onboarding';
import { 
  MobileSubscriptionScreen 
} from './components/mobileScreens/MobileSubscriptionScreen';
import { 
  FirebaseCloudSyncModal 
} from './components/FirebaseCloudSyncModal';
import { 
  auth,
  onAuthStateChanged,
  logOutFirebase,
  getMesKeyFromDate,
  getMonthMovementsFromFirestore,
  getUserProfileFromFirestore,
  getBudgetsFromFirestore,
  saveMovementToFirestore,
  deleteMovementFromFirestore,
  syncBudgetsToFirestore,
  syncUserProfileToFirestore,
  signInWithGoogle,
  registerWithEmailFirebase,
  loginWithEmailFirebase,
  getAppStateFromFirestore,
  syncAppStateToFirestore,
  listenToAppState,
  listenToMonthMovements,
  ensureOrSyncCoupleRoomInFirestore,
  joinCoupleRoomInFirestore,
  listenToCoupleRoomInFirestore,
  CoupleRoomData,
  CoupleRoomMember,
  hasMeaningfulBudgets,
  mergeBudgetsForRoom,
  mergeGoalsForRoom,
  mergeVencimientosForRoom,
  mergeSharedTransactionsForRoom,
  testConnection
} from './lib/firebase';
import { 
  BillingCycle,
  Budgets, 
  CategoryColors, 
  CategoryMap, 
  CoupleProfile, 
  CreditCardConfig,
  ExpenseMode, 
  FilterState, 
  Goal, 
  GoalContribution, 
  PaymentMethod,
  SettlementRecord, 
  SubscriptionPlan,
  SubscriptionPlanId,
  Transaction,
  UserAccount,
  UserSubscription,
  Vencimiento,
  WalletAccount,
  WalletTransfer
} from './types';
import { 
  CATEGORY_CATALOG_VERSION,
  DEFAULT_BUDGETS, 
  DEFAULT_CATEGORY_COLORS, 
  DEFAULT_CATEGORY_MAP, 
  DEFAULT_COUPLE_PROFILE, 
  DEFAULT_GOALS, 
  DEFAULT_TRANSACTIONS,
  makeSubFavKey,
  migrateLegacyCategoryData,
  migrateTransactionsCategories,
  computeEffectiveCategoryBudgets,
  resolveCanonicalCategory,
  sanitizeBudgetCategories,
} from './data/initialData';
import { 
  INITIAL_USER_SUBSCRIPTIONS, 
  SUBSCRIPTION_PLANS 
} from './data/subscriptionPlans';
import { 
  calculateCoupleBalances, 
  exportTransactionsToCSV,
  isDateInRange 
} from './utils/formatters';
import { recordLearnedPreference } from './utils/learnedPreferences';
import {
  generateUniqueLocalCode,
  isPlaceholderAccountCode,
  normalizeAccountCode,
  requestUniqueAccountCode,
} from './utils/accountCode';


const GENERIC_PARTNER_NAMES = new Set([
  '',
  'cuenta compartida',
  'fondo ahorro',
  'mi pareja',
  'mi usuario',
  'titular 1',
  'titular 2',
  'usuario 1',
  'usuario 2',
  'pareja',
  'integrante',
]);

const isGenericPartnerName = (name?: string | null): boolean =>
  GENERIC_PARTNER_NAMES.has(String(name || '').trim().toLowerCase());

const pickRealName = (
  candidates: Array<string | undefined | null>,
  avoidName?: string,
): string => {
  const avoidLower = String(avoidName || '').trim().toLowerCase();
  for (const raw of candidates) {
    const trimmed = String(raw || '').trim();
    if (!trimmed || isGenericPartnerName(trimmed)) continue;
    if (avoidLower && trimmed.toLowerCase() === avoidLower) continue;
    return trimmed;
  }
  return '';
};

/**
 * Local data ownership
 * --------------------
 * Demo data is intentionally global because it is disposable.
 * Real user data is scoped to the authenticated account so a new account
 * can never inherit the previous user's local state.
 */
const getStoredAccount = (): UserAccount | null => {
  try {
    const raw = localStorage.getItem('control_gastos_account_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed as UserAccount : null;
  } catch {
    return null;
  }
};

const getStoredOwnerId = (): string | null => {
  if (localStorage.getItem('control_gastos_is_demo') === 'true') return 'demo';

  const account = getStoredAccount();
  if (account?.id) return account.id;
  if (account?.email) return account.email.toLowerCase();

  return null;
};

const scopedStorageKey = (baseKey: string, ownerId: string | null): string => {
  if (!ownerId || ownerId === 'demo') return baseKey;
  return `${baseKey}__user_${ownerId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
};

const readScopedStorage = <T,>(
  baseKey: string,
  ownerId: string | null,
  fallback: T,
): T => {
  try {
    if (!ownerId) return fallback;

    const scopedKey = scopedStorageKey(baseKey, ownerId);
    const scoped = localStorage.getItem(scopedKey);

    if (scoped !== null) {
      return JSON.parse(scoped) as T;
    }

    // Never fall back to an unscoped key for a real account.
    // Unscoped storage may belong to the Demo mode or to a previous account.
    return fallback;
  } catch {
    return fallback;
  }
};

const writeScopedStorage = (
  baseKey: string,
  ownerId: string | null,
  value: unknown,
): void => {
  try {
    localStorage.setItem(
      scopedStorageKey(baseKey, ownerId),
      JSON.stringify(value),
    );
  } catch {
    // Ignore storage quota/private-mode errors.
  }
};

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('control_gastos_is_authenticated') === 'true';
  });
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() => {
    return !localStorage.getItem('control_gastos_is_authenticated');
  });

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem('control_gastos_is_admin') === 'true';
  });

  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return localStorage.getItem('control_gastos_is_demo') === 'true';
  });

  const [biometricConfig, setBiometricConfig] = useState<BiometricSecurityConfig | null>(() =>
    getBiometricConfig(),
  );
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => {
    const cfg = getBiometricConfig();
    return Boolean(cfg?.enabled && !isSessionUnlocked());
  });

  // Auto-lock when app stays in background for 3+ minutes if local security lock is enabled
  useEffect(() => {
    const handleVisibilityChange = () => {
      const cfg = getBiometricConfig();
      if (!cfg?.enabled || !isAuthenticated || isDemoMode || isAdmin) return;
      if (document.hidden) {
        recordAppHiddenTimestamp();
      } else if (shouldAutoLockAfterBackground(3 * 60 * 1000)) {
        lockCurrentSession();
        setBiometricConfig(cfg);
        setIsAppLocked(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isAuthenticated, isDemoMode, isAdmin]);

  const [currentUserAccount, setCurrentUserAccount] = useState<UserAccount | null>(() => {
    const saved = localStorage.getItem('control_gastos_account_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.accountCode && (parsed.accountCode.startsWith('PAREJA-') || parsed.accountCode.startsWith('PAIR-'))) {
          parsed.accountCode = parsed.accountCode.replace(/^(PAREJA|PAIR)-/, 'COMPARTIDA-');
        }
        return parsed;
      } catch {}
    }
    return null;
  });

  // Validate Firestore connectivity once on boot
  useEffect(() => {
    testConnection().catch(() => {});
  }, []);

  // Global Session Persistence via Firebase onAuthStateChanged
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Hold transition if AuthLandingPage is in the middle of email verification for this new registration
        try {
          const pendingEmail = sessionStorage.getItem('gastoar_pending_reg_email');
          if (pendingEmail && user.email && pendingEmail === user.email.toLowerCase()) {
            setIsAuthLoading(false);
            return;
          }
        } catch {}

        setIsAuthenticated(true);
        localStorage.setItem('control_gastos_is_authenticated', 'true');

        // Garantizar que cuentas reales de usuario no mantengan datos de demo en memoria
        setTransactions(prev => {
          const demoTxIds = new Set(DEFAULT_TRANSACTIONS.map(t => t.id));
          return prev.filter(t => t && !demoTxIds.has(t.id) && !String(t.id).startsWith('tx-'));
        });
        setVencimientos(prev => {
          const demoVencimientoIds = new Set(['v1', 'v2', 'v3', 'v4', 'v5']);
          return prev.filter(v => v && !demoVencimientoIds.has(v.id));
        });

        try {
          let profileFromDb: UserAccount | null = null;
          try {
            profileFromDb = await getUserProfileFromFirestore(user.uid);
          } catch (fsErr) {
            console.warn('Firestore getUserProfile failed, checking server/draft fallback:', fsErr);
          }

          const userEmail = (user.email || '').trim().toLowerCase();

          let pendingDraft: Partial<UserAccount> | null = null;
          try {
            const draftRaw = localStorage.getItem('gastoar_pending_reg_draft_v1');
            if (draftRaw) {
              const parsedDraft = JSON.parse(draftRaw);
              if (parsedDraft?.email && String(parsedDraft.email).trim().toLowerCase() === userEmail) {
                pendingDraft = parsedDraft;
              }
            }
          } catch {}

          // Always check Express server DB for authoritative account plan & subscription
          let serverAcc: UserAccount | null = null;
          let serverSub: UserSubscription | null = null;
          try {
            if (userEmail) {
              const srvRes = await fetch(`/api/sync/load?email=${encodeURIComponent(userEmail)}`);
              if (srvRes.ok) {
                const ct = srvRes.headers.get('content-type') || '';
                if (ct.includes('application/json')) {
                  const srvJson = await srvRes.json();
                  if (srvJson?.account) serverAcc = srvJson.account as UserAccount;
                  if (srvJson?.subscription) serverSub = srvJson.subscription as UserSubscription;
                }
              }
            }
          } catch {}

          const stored = getStoredAccount();
          const storedMatch: Partial<UserAccount> | null =
            stored &&
            (stored.id === user.uid ||
              (stored.email && userEmail && stored.email.toLowerCase() === userEmail))
              ? stored
              : null;

          let stateProfileFallback: Partial<UserAccount> | null = null;
          if (!profileFromDb) {
            try {
              const cloudState = await getAppStateFromFirestore(user.uid);
              const cloudProf = cloudState?.profile as CoupleProfile | undefined;
              if (cloudProf?.accountCode && !isPlaceholderAccountCode(cloudProf.accountCode, userEmail)) {
                stateProfileFallback = {
                  accountCode: normalizeAccountCode(cloudProf.accountCode),
                  name: cloudProf.user1Name || undefined,
                  partnerName:
                    cloudProf.user2Name && !isGenericPartnerName(cloudProf.user2Name)
                      ? cloudProf.user2Name
                      : undefined,
                  currency: cloudProf.currency || undefined,
                  accountType: cloudProf.defaultSplit === '100_user1' ? 'individual' : 'pareja',
                };
              }
            } catch {}
          }

          if (profileFromDb || serverAcc || pendingDraft || storedMatch || stateProfileFallback) {
            const mergedBase: Partial<UserAccount> = {
              ...(storedMatch || {}),
              ...(stateProfileFallback || {}),
              ...(serverAcc || {}),
              ...(profileFromDb || {}),
              ...(pendingDraft || {}),
            };
            let resolvedCode = normalizeAccountCode(mergedBase.accountCode);
            let needsRepair = !profileFromDb || Boolean(pendingDraft);
            if (isPlaceholderAccountCode(resolvedCode, mergedBase.email || userEmail)) {
              resolvedCode = await requestUniqueAccountCode();
              needsRepair = true;
            }
            const resolvedName =
              (pendingDraft?.name || profileFromDb?.name || serverAcc?.name || storedMatch?.name || stateProfileFallback?.name || user.displayName || '').trim() ||
              (userEmail ? userEmail.split('@')[0] : 'Usuario');
            const hydrated: UserAccount = {
              ...(mergedBase as UserAccount),
              id: user.uid,
              email: (mergedBase.email || user.email || '').trim().toLowerCase(),
              name: resolvedName,
              lastName: pendingDraft?.lastName || profileFromDb?.lastName || serverAcc?.lastName || storedMatch?.lastName || undefined,
              phone: pendingDraft?.phone || profileFromDb?.phone || serverAcc?.phone || storedMatch?.phone || undefined,
              partnerName: pendingDraft?.partnerName || profileFromDb?.partnerName || serverAcc?.partnerName || storedMatch?.partnerName || stateProfileFallback?.partnerName || undefined,
              accountCode: resolvedCode,
              accountType:
                pendingDraft?.accountType ||
                profileFromDb?.accountType ||
                serverAcc?.accountType ||
                storedMatch?.accountType ||
                stateProfileFallback?.accountType ||
                'individual',
              selectedPlanId:
                pendingDraft?.selectedPlanId ||
                serverSub?.planId ||
                (((serverAcc?.updatedAt || 0) >= (profileFromDb?.updatedAt || 0) && serverAcc?.selectedPlanId) ? serverAcc.selectedPlanId : undefined) ||
                profileFromDb?.selectedPlanId ||
                serverAcc?.selectedPlanId ||
                storedMatch?.selectedPlanId ||
                ((pendingDraft?.accountType || profileFromDb?.accountType || serverAcc?.accountType || storedMatch?.accountType) === 'pareja'
                  ? 'pareja'
                  : 'individual'),
              currency: mergedBase.currency || 'ARS',
              createdAt: mergedBase.createdAt || Date.now(),
              updatedAt: Date.now(),
            };
            if (serverSub?.planId && serverSub.planId !== profileFromDb?.selectedPlanId) {
              needsRepair = true;
            }
            if (serverSub) {
              setSubscriptions(prev => {
                const lower = userEmail;
                const filtered = prev.filter(s => (s?.userEmail || '').trim().toLowerCase() !== lower && s?.id !== serverSub!.id);
                return [serverSub!, ...filtered];
              });
            }
            if (needsRepair) {
              syncUserProfileToFirestore(user.uid, hydrated).catch(() => {});
              fetch('/api/auth/update-account', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  email: hydrated.email,
                  updates: {
                    name: hydrated.name,
                    lastName: hydrated.lastName,
                    phone: hydrated.phone,
                    partnerName: hydrated.partnerName,
                    accountCode: resolvedCode,
                    accountType: hydrated.accountType,
                    selectedPlanId: hydrated.selectedPlanId,
                    currency: hydrated.currency,
                  },
                }),
              }).catch(() => {});
            }
            if (pendingDraft) {
              try { localStorage.removeItem('gastoar_pending_reg_draft_v1'); } catch {}
            }
            setCurrentUserAccount(hydrated);
            localStorage.setItem('control_gastos_account_v1', JSON.stringify(hydrated));
            setProfile(prev => {
              const role = prev.currentUser || 'user1';
              const selfName = (hydrated.name || (role === 'user1' ? prev.user1Name : prev.user2Name) || '').trim();
              const room = latestCoupleRoomRef.current;
              const roomHasPartner = Boolean(room?.members && room.members.length >= 2);
              const hasCoupleContext =
                roomHasPartner ||
                hydrated.accountType === 'pareja' ||
                prev.defaultSplit !== '100_user1';

              if (role === 'user2') {
                const realOwner = pickRealName(
                  [room?.user1Name, hydrated.partnerName, prev.user1Name],
                  selfName,
                );
                const safeUser1 =
                  realOwner ||
                  (!isGenericPartnerName(prev.user1Name) &&
                  prev.user1Name.trim().toLowerCase() !== selfName.toLowerCase()
                    ? prev.user1Name
                    : '') ||
                  (hydrated.accountType === 'individual' && !hasCoupleContext
                    ? 'Fondo Ahorro'
                    : 'Titular 1');
                return {
                  ...prev,
                  user1Name: safeUser1,
                  user2Name: selfName || prev.user2Name,
                  accountCode: hydrated.accountCode || prev.accountCode,
                  currency: hydrated.currency || prev.currency,
                  defaultSplit:
                    hydrated.accountType === 'individual' && !hasCoupleContext && !realOwner
                      ? '100_user1'
                      : prev.defaultSplit,
                };
              }

              const realPartner = pickRealName(
                [room?.user2Name, hydrated.partnerName, prev.user2Name],
                selfName,
              );
              const safeUser2 =
                realPartner ||
                (hydrated.accountType === 'individual' && !hasCoupleContext
                  ? 'Fondo Ahorro'
                  : (!isGenericPartnerName(prev.user2Name) &&
                    prev.user2Name.trim().toLowerCase() !== selfName.toLowerCase()
                      ? prev.user2Name
                      : 'Cuenta Compartida'));
              return {
                ...prev,
                user1Name: selfName || prev.user1Name,
                user2Name: safeUser2,
                accountCode: hydrated.accountCode || prev.accountCode,
                currency: hydrated.currency || prev.currency,
                defaultSplit:
                  hydrated.accountType === 'individual' && !hasCoupleContext && !realPartner
                    ? '100_user1'
                    : (prev.defaultSplit === '100_user1' && (hasCoupleContext || realPartner)
                        ? '50_50'
                        : prev.defaultSplit),
              };
            });
          } else {
            const email = user.email || 'usuario@gastoar.com';
            const name = user.displayName || email.split('@')[0];
            const uniqueCode = await requestUniqueAccountCode();
            const updated: UserAccount = {
              id: user.uid,
              email,
              name,
              accountType: 'individual',
              selectedPlanId: 'individual',
              accountCode: uniqueCode,
              currency: 'ARS',
              createdAt: Date.now(),
            };
            syncUserProfileToFirestore(user.uid, updated).catch(() => {});
            setCurrentUserAccount(updated);
            localStorage.setItem('control_gastos_account_v1', JSON.stringify(updated));
            setProfile(prev => ({
              ...prev,
              user1Name: name,
              accountCode: updated.accountCode,
            }));
          }
        } catch (e) {
          console.warn('Error synchronizing Firebase user profile:', e);
          const stored = getStoredAccount();
          const email = user.email || stored?.email || 'usuario@gastoar.com';
          const matchesUser =
            stored &&
            (stored.id === user.uid ||
              (stored.email && stored.email.toLowerCase() === email.toLowerCase()));
          const fallbackAcc: UserAccount = matchesUser
            ? stored!
            : {
                id: user.uid,
                email,
                name: user.displayName || email.split('@')[0],
                accountType: 'individual',
                selectedPlanId: 'individual',
                accountCode: generateUniqueLocalCode('COMPARTIDA'),
                currency: 'ARS',
                createdAt: Date.now(),
              };
          setCurrentUserAccount(fallbackAcc);
          localStorage.setItem('control_gastos_account_v1', JSON.stringify(fallbackAcc));
          setProfile(prev => {
            const role = prev.currentUser || 'user1';
            const selfName = (fallbackAcc.name || (role === 'user1' ? prev.user1Name : prev.user2Name) || '').trim();
            const partnerCand = pickRealName(
              [fallbackAcc.partnerName, role === 'user2' ? prev.user1Name : prev.user2Name],
              selfName,
            );
            return {
              ...prev,
              user1Name: role === 'user2' ? (partnerCand || prev.user1Name) : selfName,
              user2Name: role === 'user2' ? selfName : (partnerCand || prev.user2Name),
              accountCode: fallbackAcc.accountCode || prev.accountCode,
            };
          });
        }
      } else {
        const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
        const isAdminStorage = localStorage.getItem('control_gastos_is_admin') === 'true';
        if (!isDemo && !isAdminStorage) {
          setIsAuthenticated(false);
          setCurrentUserAccount(null);
          localStorage.removeItem('control_gastos_is_authenticated');
          localStorage.removeItem('control_gastos_account_v1');
        }
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Dark Mode State - Light mode is the default and canonical design of GastoAR
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    // If mobile or client had legacy dark mode flag set, reset so mobile displays identical to web
    const saved = localStorage.getItem('gastoar_dark_mode_v2');
    return saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('gastoar_dark_mode_v2', String(isDarkMode));
    localStorage.removeItem('gastoar_dark_mode');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // User Subscriptions State (Admin and active client subscription)
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>(() => {
    const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
    const ownerId = getStoredOwnerId();
    return readScopedStorage<UserSubscription[]>(
      'control_gastos_subscriptions_v1',
      ownerId,
      isDemo ? INITIAL_USER_SUBSCRIPTIONS : [],
    );
  });

  // Application State
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<Transaction[]>(
      'control_gastos_tx_v5',
      ownerId,
      isDemo ? DEFAULT_TRANSACTIONS : [],
    );

    // En cuentas reales de usuario, los movimientos jamás deben venir precargados
    if (!isDemo) {
      if (!saved || saved.length === 0) return [];
      const demoTxIds = new Set(DEFAULT_TRANSACTIONS.map(t => t.id));
      const cleanSaved = saved.filter(tx => tx && !demoTxIds.has(tx.id) && !String(tx.id).startsWith('tx-'));
      return migrateTransactionsCategories(cleanSaved).transactions;
    }

    if (saved.length > 0) {
      try {
        const parsed: Transaction[] = saved;
        return parsed.map(tx => {
          if (tx.categoria === 'Salud & Cuidado Personal') {
            const sub = ((tx.subcategoria || '') + ' ' + (tx.descripcion || '') + ' ' + (tx.concepto || '')).toLowerCase();
            if (
              sub.includes('peluquer') ||
              sub.includes('barber') ||
              sub.includes('estétic') ||
              sub.includes('estetic') ||
              sub.includes('gimnasio') ||
              sub.includes('club') ||
              sub.includes('pádel') ||
              sub.includes('padel') ||
              sub.includes('deport') ||
              sub.includes('cosmétic') ||
              sub.includes('facial') ||
              sub.includes('spa') ||
              sub.includes('uñas')
            ) {
              return { ...tx, categoria: 'Cuidado Personal' };
            }
            return { ...tx, categoria: 'Salud' };
          }
          if (tx.subcategoria === 'Gimnasio, Club, Pádel & Deportes' && tx.categoria.toLowerCase().includes('entretenimiento')) {
            return { ...tx, categoria: 'Cuidado Personal' };
          }
          if (
            tx.categoria === 'Entretenimiento, Ocio & Suscripciones' ||
            tx.categoria === 'Entretenimiento & Ocio' ||
            tx.categoria === 'Entretenimiento, Ocio & Salidas'
          ) {
            return { ...tx, categoria: 'Entretenimiento' };
          }
          if (
            tx.categoria === 'Suscripciones y Plataformas' ||
            tx.categoria === 'Suscripciones'
          ) {
            return { ...tx, categoria: 'Suscripciones & Plataformas' };
          }
          if (tx.categoria === 'Tecnología, Electro & Bazar') {
            return { ...tx, categoria: 'Tecnología, Electrónica & Bazar' };
          }
          return tx;
        });
      } catch {}
    }
    return saved;
  });

  const [categoryMap, setCategoryMap] = useState<CategoryMap>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<CategoryMap>(
      'control_gastos_catmap_v7',
      ownerId,
      DEFAULT_CATEGORY_MAP,
    );
    if (!saved || Object.keys(saved).length === 0) return DEFAULT_CATEGORY_MAP;
    const { categoryMap: migrated } = migrateLegacyCategoryData(saved);
    return migrated;
  });

  const [favoriteCategories, setFavoriteCategories] = useState<string[]>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<string[]>('control_gastos_fav_cats_v1', ownerId, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [favoriteSubcategories, setFavoriteSubcategories] = useState<string[]>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<string[]>('control_gastos_fav_subs_v1', ownerId, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [favoritePaymentMethods, setFavoritePaymentMethods] = useState<PaymentMethod[]>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<PaymentMethod[]>('control_gastos_fav_methods_v1', ownerId, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [favoriteCards, setFavoriteCards] = useState<string[]>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<string[]>('control_gastos_fav_cards_v1', ownerId, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [categoryAliases, setCategoryAliases] = useState<Record<string, string>>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<Record<string, string>>('control_gastos_cat_aliases_v1', ownerId, {});
    return saved && typeof saved === 'object' ? saved : {};
  });

  const [categoryColors, setCategoryColors] = useState<CategoryColors>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<CategoryColors>(
      'control_gastos_colors_v6',
      ownerId,
      DEFAULT_CATEGORY_COLORS,
    );
    return {
      ...saved,
      ...DEFAULT_CATEGORY_COLORS,
    };
  });

  const [budgets, setBudgets] = useState<Budgets>(() => {
    const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<Budgets>(
      'control_gastos_budgets_v5',
      ownerId,
      isDemo ? DEFAULT_BUDGETS : { categories: {}, subcategories: {} },
    );
    try {
        const parsed = saved;
        if (parsed.categories) {
          // Deduplicate Suscripciones
          if (parsed.categories['Suscripciones y Plataformas'] || parsed.categories['Suscripciones']) {
            if (!parsed.categories['Suscripciones & Plataformas']) {
              parsed.categories['Suscripciones & Plataformas'] = parsed.categories['Suscripciones y Plataformas'] || parsed.categories['Suscripciones'] || 60000;
            }
            delete parsed.categories['Suscripciones y Plataformas'];
            delete parsed.categories['Suscripciones'];
          }
          // Enforce Entretenimiento
          if (parsed.categories['Entretenimiento, Ocio & Suscripciones'] || parsed.categories['Entretenimiento & Ocio'] || parsed.categories['Entretenimiento, Ocio & Salidas']) {
            if (!parsed.categories['Entretenimiento']) {
              parsed.categories['Entretenimiento'] = parsed.categories['Entretenimiento, Ocio & Suscripciones'] || parsed.categories['Entretenimiento & Ocio'] || parsed.categories['Entretenimiento, Ocio & Salidas'] || 55000;
            }
            delete parsed.categories['Entretenimiento, Ocio & Suscripciones'];
            delete parsed.categories['Entretenimiento & Ocio'];
            delete parsed.categories['Entretenimiento, Ocio & Salidas'];
          }
          // Enforce Tecnología
          if (parsed.categories['Tecnología, Electro & Bazar']) {
            if (!parsed.categories['Tecnología, Electrónica & Bazar']) {
              parsed.categories['Tecnología, Electrónica & Bazar'] = parsed.categories['Tecnología, Electro & Bazar'];
            }
            delete parsed.categories['Tecnología, Electro & Bazar'];
          }
          // Remove obsolete Salud & Cuidado Personal
          if (parsed.categories['Salud & Cuidado Personal']) {
            delete parsed.categories['Salud & Cuidado Personal'];
          }
        }
        return parsed;
    } catch {}
    return saved;
  });

  const [profile, setProfile] = useState<CoupleProfile>(() => {
    const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
    const ownerId = getStoredOwnerId();
    const storedAcc = getStoredAccount();
    const cleanFallback: CoupleProfile = isDemo
      ? DEFAULT_COUPLE_PROFILE
      : {
          accountCode: normalizeAccountCode(storedAcc?.accountCode) || generateUniqueLocalCode('COMPARTIDA'),
          user1Name: storedAcc?.name || 'Mi Usuario',
          user2Name: storedAcc?.partnerName || 'Cuenta Compartida',
          currentUser: 'user1',
          currency: storedAcc?.currency || 'ARS',
          defaultSplit: storedAcc?.accountType === 'individual' ? '100_user1' : '50_50',
        };
    const saved = readScopedStorage<CoupleProfile>(
      'control_gastos_profile_v3',
      ownerId,
      cleanFallback,
    );
    try {
      const parsed = { ...saved };
      const normalized = normalizeAccountCode(parsed?.accountCode);
      if (!isDemo && isPlaceholderAccountCode(normalized, storedAcc?.email)) {
        parsed.accountCode = cleanFallback.accountCode;
      } else if (normalized) {
        parsed.accountCode = normalized;
      }
      if (!isDemo && parsed?.user1Name === 'Sol' && parsed?.user2Name === 'Martín' && storedAcc?.email !== 'sol.martinez@gastoar.com') {
        return {
          ...cleanFallback,
          accountCode: parsed.accountCode || cleanFallback.accountCode,
        };
      }
      return parsed;
    } catch {}
    return cleanFallback;
  });

  const [settlementHistory, setSettlementHistory] = useState<SettlementRecord[]>(() => {
    const ownerId = getStoredOwnerId();
    return readScopedStorage<SettlementRecord[]>(
      'control_gastos_settlements_v3',
      ownerId,
      [],
    );
  });

  const [goals, setGoals] = useState<Goal[]>(() => {
    const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
    const ownerId = getStoredOwnerId();
    return readScopedStorage<Goal[]>(
      'control_gastos_goals_v1',
      ownerId,
      isDemo ? DEFAULT_GOALS : [],
    );
  });

  // ─── Vencimientos ─────────────────────────────────────────────────────────────
  const [vencimientos, setVencimientos] = useState<Vencimiento[]>(() => {
    const today = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const addDays = (d: Date, days: number) => {
      const r = new Date(d);
      r.setDate(r.getDate() + days);
      return `${r.getFullYear()}-${pad(r.getMonth() + 1)}-${pad(r.getDate())}`;
    };

    const defaultItems: Vencimiento[] = [
      {
        id: 'v1',
        icon: '💳',
        title: 'Tarjeta Visa',
        cat: 'Tarjeta de crédito',
        amount: 85000,
        dueDate: addDays(today, 2), // Rojo semántico (2 días)
        isRecurring: true,
      },
      {
        id: 'v2',
        icon: '🏢',
        title: 'Expensas',
        cat: 'Hogar',
        amount: 135000,
        dueDate: addDays(today, 7), // Naranja semántico (7 días)
        isRecurring: true,
      },
      {
        id: 'v4',
        icon: '🌐',
        title: 'Internet',
        cat: 'Servicios',
        amount: 12000,
        dueDate: addDays(today, 15), // Verde semántico (15 días)
        isRecurring: true,
      },
      {
        id: 'v3',
        icon: '💧',
        title: 'AySA',
        cat: 'Servicios',
        amount: 28500,
        dueDate: addDays(today, 18),
        isRecurring: true,
      },
      {
        id: 'v5',
        icon: '🏠',
        title: 'Alquiler',
        cat: 'Vivienda',
        amount: 650000,
        dueDate: addDays(today, 22),
        isRecurring: true,
      },
    ];

    const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<Vencimiento[]>(
      'gastoar_vencimientos_v1',
      ownerId,
      isDemo ? defaultItems : [],
    );

    // En cuentas reales de usuario, los vencimientos jamás deben venir precargados
    const demoVencimientoIds = new Set(['v1', 'v2', 'v3', 'v4', 'v5']);
    if (!isDemo) {
      const savedAlerts = loadSavedDueAlertItems(false);
      if (savedAlerts.length > 0) {
        return dueAlertItemsToVencimientos(savedAlerts);
      }
      if (Array.isArray(saved)) {
        return saved.filter(v => v && !demoVencimientoIds.has(v.id));
      }
      return [];
    }

    if (Array.isArray(saved) && saved.length > 0) {
      try {
        const parsed = saved;
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Asegurar que los 3 vencimientos clave mantengan la semántica requerida por el usuario
          return parsed.map((item: Vencimiento) => {
            const t = (item.title || '').toLowerCase();
            if (t.includes('visa') || t.includes('tarjeta')) {
              return { ...item, title: 'Tarjeta Visa', dueDate: addDays(today, 2) };
            }
            if (t.includes('expen')) {
              return { ...item, title: 'Expensas', dueDate: addDays(today, 7) };
            }
            if (t.includes('internet')) {
              return { ...item, title: 'Internet', dueDate: addDays(today, 15) };
            }
            return item;
          });
        }
      } catch {}
    }
    return saved;
  });

  // ─── Cuentas / Billeteras, Transferencias & Configuración de Tarjetas ─────────
  const [wallets, setWallets] = useState<WalletAccount[]>(() => {
    const ownerId = getStoredOwnerId();
    const saved = readScopedStorage<WalletAccount[]>(
      'gastoar_wallets_v1',
      ownerId,
      DEFAULT_WALLETS,
    );
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_WALLETS;
  });

  const [walletTransfers, setWalletTransfers] = useState<WalletTransfer[]>(() => {
    const ownerId = getStoredOwnerId();
    return readScopedStorage<WalletTransfer[]>(
      'gastoar_wallet_transfers_v1',
      ownerId,
      [],
    );
  });

  const [cardConfigs, setCardConfigs] = useState<CreditCardConfig[]>(() => {
    const ownerId = getStoredOwnerId();
    return readScopedStorage<CreditCardConfig[]>(
      'gastoar_card_configs_v1',
      ownerId,
      [],
    );
  });

  const [partnerConnected, setPartnerConnected] = useState<boolean>(false);

  // UI States
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'wallets' | 'installments' | 'card_alerts' | 'couple_balance' | 'budgets' | 'categories' | 'ai' | 'settlement' | 'goals' | 'subscriptions' | 'admin_subscriptions' | 'charts' | 'profile' | 'settings' | 'cashflow' | 'currency'>('dashboard');
  const [cashFlowSubView, setCashFlowSubView] = useState<'overview' | 'calendar' | 'alerts'>('overview');
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState<boolean>(false);

  // Sync route path with activeTab if user accesses specific route
  useEffect(() => {
    const raw = location.pathname.replace(/^\/+/, '').toLowerCase();
    if (!raw || raw === 'login') return;
    if (raw === 'wallets' || raw === 'cuentas' || raw === 'billeteras') setActiveTab('wallets');
    else if (raw === 'installments' || raw === 'cuotas') setActiveTab('installments');
    else if (raw === 'card_alerts' || raw === 'vencimientos' || raw === 'alertas') setActiveTab('card_alerts');
    else if (raw === 'couple_balance' || raw === 'balance' || raw === 'compartido') setActiveTab('couple_balance');
    else if (raw === 'budgets' || raw === 'presupuestos') setActiveTab('budgets');
    else if (raw === 'categories' || raw === 'categorias') setActiveTab('categories');
    else if (raw === 'goals' || raw === 'metas') setActiveTab('goals');
    else if (raw === 'subscriptions' || raw === 'suscripciones') setActiveTab('subscriptions');
    else if (raw === 'admin_subscriptions' || raw === 'admin') {
      if (!isAdmin) {
        setIsAdminAuthModalOpen(true);
      }
      setActiveTab('admin_subscriptions');
    }
    else if (raw === 'transactions' || raw === 'gastos') setActiveTab('transactions');
    else if (raw === 'cashflow' || raw === 'flujocaja' || raw === 'flujo' || raw === 'flujo-caja') setActiveTab('cashflow');
    else if (raw === 'currency' || raw === 'dolar' || raw === 'divisas') setActiveTab('currency');
    else if (raw === 'profile' || raw === 'perfil') setActiveTab('profile');
    else if (raw === 'settings' || raw === 'configuracion' || raw === 'ajustes') setActiveTab('settings');
    else if (raw === 'dashboard') setActiveTab('dashboard');
  }, [location.pathname, isAdmin]);
  const [activeMode, setActiveMode] = useState<ExpenseMode>(() => {
    const saved = localStorage.getItem('gastoar_active_mode');
    if (saved === 'individual' || saved === 'pareja') return saved;
    return 'individual';
  });
  const [isSidebarPinned, setIsSidebarPinned] = useState<boolean>(() => {
    return localStorage.getItem('control_gastos_sidebar_pinned') !== 'false';
  });
  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState<boolean>(false);

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txModalInitialType, setTxModalInitialType] = useState<'gasto' | 'ingreso'>('gasto');
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [isPriorInstallmentsModalOpen, setIsPriorInstallmentsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [initialIsCuotas, setInitialIsCuotas] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isBudgetCreateModalOpen, setIsBudgetCreateModalOpen] = useState(false);
  const [budgetCreateStartMode, setBudgetCreateStartMode] = useState<'empty' | 'copy' | 'real'>('copy');
  const [isCoupleModalOpen, setIsCoupleModalOpen] = useState(false);
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [isCardAlertsModalOpen, setIsCardAlertsModalOpen] = useState(false);
  const [isDiagnosisModalOpen, setIsDiagnosisModalOpen] = useState(false);
  const [isCloudSyncModalOpen, setIsCloudSyncModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importDefaultMethod, setImportDefaultMethod] = useState<PaymentMethod>('Crédito');
  const [isMonthlyReportModalOpen, setIsMonthlyReportModalOpen] = useState(false);

  // Screen 1 & 4: Mobile startup splash and tutorial modal
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    return !sessionStorage.getItem('gastoar_splash_seen');
  });
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState<boolean>(false);

  // Guided Onboarding Tour State (Spotlight + Tooltips + Welcome Modal)
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState<boolean>(() => {
    try {
      const isCompleted = localStorage.getItem('gastoar_has_completed_onboarding_v1') === 'true';
      const isDemo = localStorage.getItem('control_gastos_is_demo') === 'true';
      const isAuth = localStorage.getItem('control_gastos_is_authenticated') === 'true';
      return isAuth && !isCompleted && !isDemo;
    } catch {
      return false;
    }
  });
  const [isTourActive, setIsTourActive] = useState<boolean>(false);

  const handleStartOnboardingTour = () => {
    setIsWelcomeModalOpen(false);
    setActiveTab('dashboard');
    setIsTourActive(true);
  };

  const handleSkipOnboardingTour = () => {
    setIsWelcomeModalOpen(false);
    setIsTourActive(false);
    localStorage.setItem('gastoar_has_completed_onboarding_v1', 'true');
  };

  const handleCompleteOnboardingTour = () => {
    setIsTourActive(false);
    setIsWelcomeModalOpen(false);
    localStorage.setItem('gastoar_has_completed_onboarding_v1', 'true');
    showToast('¡Felicitaciones! Ya sabés cómo usar GastoAR 🚀', 'success');
  };

  const handleRestartOnboardingTour = () => {
    setActiveTab('dashboard');
    setIsWelcomeModalOpen(true);
  };

  const handleSaveInitialBalance = (amount: number) => {
    const initialTx: Transaction = {
      id: 'tx-saldo-inicial-' + Date.now(),
      concepto: 'Saldo Inicial',
      monto: Math.abs(amount),
      moneda: profile.currency || 'ARS',
      tipo: 'individual',
      tipoTransaccion: 'ingreso',
      categoria: 'Ingresos',
      subcategoria: 'Saldo inicial',
      fecha: new Date().toISOString().split('T')[0],
      metodoPago: 'Efectivo',
      pagadoPor: profile.currentUser || 'user1',
      createdAt: Date.now(),
    };
    handleSaveTransaction(initialTx);
    showToast('¡Saldo inicial cargado con éxito! 💰', 'success');
  };

  const handleUpdateUserName = (newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setProfile(prev => ({
      ...prev,
      user1Name: trimmed,
    }));
    if (currentUserAccount) {
      handleUpdateAccount({ name: trimmed });
    }
  };

  // Filters State
  const [filters, setFilters] = useState<FilterState>(() => {
    const savedMode = localStorage.getItem('gastoar_active_mode');
    const initialMode: ExpenseMode = (savedMode === 'individual' || savedMode === 'pareja') ? savedMode : 'individual';
    return {
      search: '',
      mode: initialMode,
      categoria: 'ALL',
      subcategoria: 'ALL',
      dateRange: 'all',
      pagadoPor: 'ALL',
      metodoPago: 'ALL',
      soloCuotas: 'ALL',
    };
  });

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Active (non-deleted) entities for UI views & totals
  const activeTransactions = useMemo(
    () => transactions.filter(t => !t.deletedAt),
    [transactions]
  );

  const activeGoals = useMemo(
    () => goals.filter(g => !g.deletedAt),
    [goals]
  );

  const activeVencimientos = useMemo(
    () => vencimientos.filter(v => !v.deletedAt),
    [vencimientos]
  );

  const appScheduledPayments = useMemo<ScheduledPayment[]>(() => {
    return (activeVencimientos || []).filter(v => !v.isPaid).map(v => ({
      id: v.id,
      label: v.title || (v as any).servicio || 'Vencimiento',
      amount: Number(v.amount || 0),
      dueDate: v.dueDate || new Date().toISOString().split('T')[0],
      type: 'expense' as const,
      category: v.cat || 'Servicios',
      emoji: v.icon || '📅',
    }));
  }, [activeVencimientos]);

  const appWalletsInitialBalance = useMemo(() => {
    return (wallets || [])
      .filter(w => w.moneda !== 'USD')
      .reduce((acc, w) => acc + (Number(w.saldoInicial) || 0), 0);
  }, [wallets]);

  const appTotalIncome = useMemo(() => {
    return activeTransactions.filter(t => t.tipoTransaccion === 'ingreso').reduce((s, t) => s + Number(t.monto || 0), 0);
  }, [activeTransactions]);

  const appTotalExpenses = useMemo(() => {
    return activeTransactions.filter(t => t.tipoTransaccion !== 'ingreso').reduce((s, t) => s + Number(t.monto || 0), 0);
  }, [activeTransactions]);

  const appAvailableBalance = useMemo(() => {
    return Number((appWalletsInitialBalance + appTotalIncome - appTotalExpenses).toFixed(2));
  }, [appWalletsInitialBalance, appTotalIncome, appTotalExpenses]);

  // Sync state to LocalStorage.
  // Real accounts are namespaced by user ID; demo data stays disposable/global.
  const localStorageOwnerId = useMemo(() => {
    if (isDemoMode) return 'demo';
    if (!isAuthenticated || !currentUserAccount) return null;
    return currentUserAccount.id || currentUserAccount.email || null;
  }, [isDemoMode, isAuthenticated, currentUserAccount]);

  // ─── Servicio de Notificaciones Locales y Push Proactivas ───────────────────
  const {
    permission: notifPermission,
    settings: notifSettings,
    isWebPushActive,
    urgentAlerts,
    urgentCount,
    proactiveAlerts,
    checkNotifications: checkVencimientoNotifications,
    requestPermission: enableProactivePush,
    disableProactivePush,
    triggerTest: triggerPushTest,
    updateSettings: updateNotifSettings,
  } = useVencimientoNotifications({
    vencimientos: activeVencimientos,
    transactions: activeTransactions,
    currentBalance: appAvailableBalance,
    ownerKey: localStorageOwnerId || 'usuario',
    onShowToast: showToast,
  });

  // Persistir vencimientos por usuario; nunca compartir vencimientos entre cuentas.
  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('gastoar_vencimientos_v1', localStorageOwnerId, vencimientos);
  }, [vencimientos, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('gastoar_wallets_v1', localStorageOwnerId, wallets);
  }, [wallets, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('gastoar_wallet_transfers_v1', localStorageOwnerId, walletTransfers);
  }, [walletTransfers, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('gastoar_card_configs_v1', localStorageOwnerId, cardConfigs);
  }, [cardConfigs, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_tx_v5', localStorageOwnerId, transactions);
  }, [transactions, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_catmap_v7', localStorageOwnerId, categoryMap);
  }, [categoryMap, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_fav_cats_v1', localStorageOwnerId, favoriteCategories);
  }, [favoriteCategories, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_fav_subs_v1', localStorageOwnerId, favoriteSubcategories);
  }, [favoriteSubcategories, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_fav_methods_v1', localStorageOwnerId, favoritePaymentMethods);
  }, [favoritePaymentMethods, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_fav_cards_v1', localStorageOwnerId, favoriteCards);
  }, [favoriteCards, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_cat_aliases_v1', localStorageOwnerId, categoryAliases);
  }, [categoryAliases, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_colors_v6', localStorageOwnerId, categoryColors);
  }, [categoryColors, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_budgets_v5', localStorageOwnerId, budgets);
  }, [budgets, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_profile_v3', localStorageOwnerId, profile);
  }, [profile, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_settlements_v3', localStorageOwnerId, settlementHistory);
  }, [settlementHistory, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_goals_v1', localStorageOwnerId, goals);
  }, [goals, localStorageOwnerId]);

  useEffect(() => {
    if (!localStorageOwnerId) return;
    writeScopedStorage('control_gastos_subscriptions_v1', localStorageOwnerId, subscriptions);
  }, [subscriptions, localStorageOwnerId]);

  useEffect(() => {
    localStorage.setItem('control_gastos_is_demo', String(isDemoMode));
  }, [isDemoMode]);

  // Listen to Service Worker notification clicks (NAVIGATE_TO)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NAVIGATE_TO' && typeof event.data.url === 'string') {
        const target = event.data.url.replace(/^\/+/, '').toLowerCase();
        if (target.includes('vencimiento') || target.includes('card_alerts')) {
          setActiveTab('card_alerts');
        } else if (target.includes('flujo-caja') || target.includes('cashflow')) {
          setCashFlowSubView('calendar');
          setActiveTab('cashflow');
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, []);

  // Auto-join Couple Room when opening an ?invite=COMPARTIDA-... link
  useEffect(() => {
    if (!isAuthenticated || isDemoMode) return;
    const params = new URLSearchParams(location.search);
    const inviteCode = params.get('invite');
    if (inviteCode && inviteCode.trim()) {
      const cleanInvite = normalizeAccountCode(inviteCode);
      if (cleanInvite && cleanInvite !== normalizeAccountCode(profile.accountCode)) {
        handleJoinAccount(cleanInvite);
      }
      setActiveTab('couple_balance');
      navigate('/compartido', { replace: true });
    }
  }, [isAuthenticated, isDemoMode, location.search]);

  // Active user ID for Firebase Firestore partitioning
  const activeUserId = useMemo(() => {
    if (auth.currentUser?.uid) return auth.currentUser.uid;
    if (currentUserAccount?.id) return currentUserAccount.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (currentUserAccount?.email) return currentUserAccount.email.replace(/[^a-zA-Z0-9_-]/g, '_');
    return 'usuario_principal';
  }, [currentUserAccount, auth.currentUser?.uid]);

  const handleMergeTransactions = (newTxs: Transaction[]) => {
    setTransactions(prev => {
      const map = new Map<string, Transaction>();
      prev.forEach(t => map.set(t.id, t));
      newTxs.forEach(t => map.set(t.id, t));
      return Array.from(map.values());
    });
  };

  // Cloud Sync State (for multi-device real-time consistency)
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'synced' | 'syncing' | 'offline' | 'error'>('synced');
  const isRemoteUpdate = useRef<boolean>(false);
  const isInitialCloudLoadDone = useRef<boolean>(isDemoMode);
  const latestCoupleRoomRef = useRef<CoupleRoomData | null>(null);
  const [cloudHydrationTick, setCloudHydrationTick] = useState<number>(0);

  // Sincronización en tiempo real con Firebase Firestore (onSnapshot)
  // Cross-device: PC <-> Celular
  // Elimina la secuencia bloqueante (mes actual + presupuesto + estado completo) del arranque.
  useEffect(() => {
    if (!isAuthenticated || !currentUserAccount?.email || isDemoMode || !activeUserId) return;

    setCloudSyncStatus('syncing');

    // 1. Listener en tiempo real de Movimientos del mes actual (PC <-> Celular)
    const currentMonthKey = getMesKeyFromDate('');
    const unsubscribeMovements = listenToMonthMovements(
      activeUserId,
      currentMonthKey,
      (remoteMonthTxs) => {
        // Never merge month-level data into a session until the complete
        // Firestore app-state snapshot for this UID has been accepted.
        // Otherwise a demo/previous-account state can briefly reappear.
        if (!isInitialCloudLoadDone.current) return;
        isRemoteUpdate.current = true;
        setTransactions(prev => {
          const map = new Map<string, Transaction>();
          // Conservar movimientos de otros meses ya cargados en memoria
          prev.forEach(t => map.set(t.id, t));
          // Sincronizar reactivamente los movimientos del mes actual
          remoteMonthTxs.forEach(t => map.set(t.id, t));
          const merged = Array.from(map.values());
          merged.sort((a, b) => {
            const dateDiff = (b.fecha || '').localeCompare(a.fecha || '');
            if (dateDiff !== 0) return dateDiff;
            return (b.createdAt || 0) - (a.createdAt || 0);
          });
          return merged;
        });
        setCloudSyncStatus('synced');
      },
      () => setCloudSyncStatus('offline')
    );

    // 2. Listener en tiempo real del Estado General de la aplicación (PC <-> Celular)
    const unsubscribeAppState = listenToAppState(
      activeUserId,
      (data) => {
        // If data is empty or document does not exist, do not wipe in-memory state
        if (!data || Object.keys(data).length === 0) {
          isInitialCloudLoadDone.current = true;
          setCloudHydrationTick((t) => t + 1);
          setCloudSyncStatus('synced');
          return;
        }
        isRemoteUpdate.current = true;

        let effectiveCategoryMap: CategoryMap = DEFAULT_CATEGORY_MAP;
        let didMigrateCategoryMap = false;
        let migratedBudgetsFromMap: Budgets | undefined;

        if (data.categoryMap && Object.keys(data.categoryMap as object).length > 0) {
          const migrated = migrateLegacyCategoryData(
            data.categoryMap as CategoryMap,
            data.budgets && typeof data.budgets === 'object' ? (data.budgets as Budgets) : undefined
          );
          effectiveCategoryMap = migrated.categoryMap;
          didMigrateCategoryMap = migrated.didMigrate;
          migratedBudgetsFromMap = migrated.budgets;
          setCategoryMap(effectiveCategoryMap);
        } else {
          setCategoryMap(DEFAULT_CATEGORY_MAP);
        }

        let didMigrateTransactions = false;
        let migratedRemoteTxs: Transaction[] | undefined;
        if (Array.isArray(data.transactions)) {
          const rawRemoteTxs = data.transactions as Transaction[];
          const txMigrated = migrateTransactionsCategories(rawRemoteTxs, effectiveCategoryMap);
          didMigrateTransactions = txMigrated.didMigrate;
          migratedRemoteTxs = txMigrated.transactions;
          const remoteStateTxs = txMigrated.transactions;
          setTransactions((prev) => {
            const roomShared = latestCoupleRoomRef.current?.sharedTransactions || [];
            const prevShared = prev.filter((t) => t && t.tipo === 'pareja');
            const remoteShared = remoteStateTxs.filter((t) => t && t.tipo === 'pareja');
            const { merged: withRoom } = mergeSharedTransactionsForRoom(prevShared, roomShared);
            const { merged: finalShared } = mergeSharedTransactionsForRoom(withRoom, remoteShared);
            const privateTxs = remoteStateTxs.filter((t) => t && t.tipo !== 'pareja');
            const combined = [...privateTxs, ...finalShared];
            combined.sort((a, b) => {
              const dateDiff = (b.fecha || '').localeCompare(a.fecha || '');
              if (dateDiff !== 0) return dateDiff;
              return (b.createdAt || 0) - (a.createdAt || 0);
            });
            return migrateTransactionsCategories(combined, effectiveCategoryMap).transactions;
          });
        }

        if (Array.isArray(data.favoriteCategories)) {
          setFavoriteCategories(data.favoriteCategories.filter((x): x is string => typeof x === 'string'));
        }
        if (Array.isArray(data.favoriteSubcategories)) {
          setFavoriteSubcategories(data.favoriteSubcategories.filter((x): x is string => typeof x === 'string'));
        }
        if (Array.isArray(data.favoritePaymentMethods)) {
          setFavoritePaymentMethods(data.favoritePaymentMethods.filter((x): x is PaymentMethod => typeof x === 'string'));
        }
        if (Array.isArray(data.favoriteCards)) {
          setFavoriteCards(data.favoriteCards.filter((x): x is string => typeof x === 'string'));
        }
        if (data.categoryAliases && typeof data.categoryAliases === 'object') {
          setCategoryAliases(data.categoryAliases as Record<string, string>);
        }

        if (data.categoryColors && Object.keys(data.categoryColors as object).length > 0) {
          setCategoryColors({
            ...(data.categoryColors as Record<string, string>),
            ...DEFAULT_CATEGORY_COLORS,
          });
        } else {
          setCategoryColors(DEFAULT_CATEGORY_COLORS);
        }

        const remoteAppBudgets =
          migratedBudgetsFromMap ||
          (data.budgets && typeof data.budgets === 'object'
            ? (data.budgets as Budgets)
            : { categories: {}, subcategories: {} });
        const sanitizedRemote = sanitizeBudgetCategories(
          remoteAppBudgets.categories,
          remoteAppBudgets.subcategories,
          effectiveCategoryMap
        );
        const cleanRemoteBudgets: Budgets = {
          ...remoteAppBudgets,
          categories: sanitizedRemote.categories,
        };
        if ((didMigrateCategoryMap || sanitizedRemote.didClean || didMigrateTransactions) && activeUserId) {
          syncAppStateToFirestore(activeUserId, {
            ...(didMigrateTransactions && migratedRemoteTxs ? { transactions: migratedRemoteTxs } : {}),
            categoryMap: effectiveCategoryMap,
            budgets: cleanRemoteBudgets,
            categoryCatalogVersion: CATEGORY_CATALOG_VERSION,
          }).catch(() => {});
          if (didMigrateCategoryMap || sanitizedRemote.didClean) {
            syncBudgetsToFirestore(activeUserId, cleanRemoteBudgets).catch(() => {});
          }
        }
        setBudgets((prev) => {
          const roomBudgets = latestCoupleRoomRef.current?.sharedBudgets;
          const withRoom =
            roomBudgets && hasMeaningfulBudgets(roomBudgets)
              ? mergeBudgetsForRoom(prev, roomBudgets).merged
              : prev;
          const merged = mergeBudgetsForRoom(withRoom, cleanRemoteBudgets).merged;
          return {
            ...merged,
            categories: sanitizeBudgetCategories(
              merged.categories,
              merged.subcategories,
              effectiveCategoryMap
            ).categories,
          };
        });

        if (data.profile) {
          const remoteProf = data.profile as CoupleProfile;
          const remoteCode = normalizeAccountCode(remoteProf.accountCode);
          const safeCode =
            isPlaceholderAccountCode(remoteCode, currentUserAccount?.email) &&
            !isPlaceholderAccountCode(currentUserAccount?.accountCode, currentUserAccount?.email)
              ? normalizeAccountCode(currentUserAccount?.accountCode)
              : (remoteCode || normalizeAccountCode(currentUserAccount?.accountCode) || profile.accountCode);
          setProfile((prev) => {
            const room = latestCoupleRoomRef.current;
            const role = remoteProf.currentUser || prev.currentUser || 'user1';
            const myUid = auth.currentUser?.uid || '';
            const myEmail = (currentUserAccount?.email || auth.currentUser?.email || '').trim().toLowerCase();
            const roomMembers = Array.isArray(room?.members) ? room!.members : [];
            const otherMember = roomMembers.find((m) =>
              myUid && m.uid ? m.uid !== myUid : Boolean(m.email && m.email.toLowerCase() !== myEmail),
            );
            const myMember = roomMembers.find((m) =>
              myUid && m.uid ? m.uid === myUid : Boolean(m.email && m.email.toLowerCase() === myEmail),
            );

            let nextU1 = '';
            let nextU2 = '';
            if (role === 'user1') {
              nextU1 =
                pickRealName([myMember?.name, currentUserAccount?.name, room?.user1Name, remoteProf.user1Name, prev.user1Name]) ||
                room?.user1Name ||
                remoteProf.user1Name ||
                prev.user1Name ||
                'Titular 1';
              nextU2 =
                pickRealName(
                  [otherMember?.name, room?.user2Name, currentUserAccount?.partnerName, remoteProf.user2Name, prev.user2Name],
                  nextU1,
                ) ||
                (!isGenericPartnerName(remoteProf.user2Name) && remoteProf.user2Name?.trim().toLowerCase() !== nextU1.trim().toLowerCase()
                  ? remoteProf.user2Name
                  : '') ||
                (!isGenericPartnerName(prev.user2Name) && prev.user2Name?.trim().toLowerCase() !== nextU1.trim().toLowerCase()
                  ? prev.user2Name
                  : '') ||
                (prev.user2Name?.toLowerCase() === 'fondo ahorro' && (roomMembers.length >= 2 || partnerConnected)
                  ? 'Cuenta Compartida'
                  : (remoteProf.user2Name || prev.user2Name || 'Cuenta Compartida'));
            } else {
              nextU2 =
                pickRealName([myMember?.name, currentUserAccount?.name, room?.user2Name, remoteProf.user2Name, prev.user2Name]) ||
                room?.user2Name ||
                remoteProf.user2Name ||
                prev.user2Name ||
                'Titular 2';
              nextU1 =
                pickRealName(
                  [otherMember?.name, room?.user1Name, currentUserAccount?.partnerName, remoteProf.user1Name, prev.user1Name],
                  nextU2,
                ) ||
                (!isGenericPartnerName(remoteProf.user1Name) && remoteProf.user1Name?.trim().toLowerCase() !== nextU2.trim().toLowerCase()
                  ? remoteProf.user1Name
                  : '') ||
                (!isGenericPartnerName(prev.user1Name) && prev.user1Name?.trim().toLowerCase() !== nextU2.trim().toLowerCase()
                  ? prev.user1Name
                  : '') ||
                room?.user1Name ||
                remoteProf.user1Name ||
                prev.user1Name ||
                'Titular 1';
            }

            if (nextU1.trim().toLowerCase() === nextU2.trim().toLowerCase()) {
              if (role === 'user1') nextU2 = 'Cuenta Compartida';
              else nextU1 = 'Titular 1';
            }
            return {
              ...remoteProf,
              currentUser: role,
              user1Name: nextU1,
              user2Name: nextU2,
              accountCode: safeCode,
            };
          });
        }

        const remoteSettlements = Array.isArray(data.settlementHistory)
          ? (data.settlementHistory as SettlementRecord[])
          : [];
        setSettlementHistory((prev) => {
          const map = new Map<string, SettlementRecord>();
          prev.forEach((s) => { if (s?.id) map.set(s.id, s); });
          (latestCoupleRoomRef.current?.settlementHistory || []).forEach((s) => {
            if (s?.id) map.set(s.id, s);
          });
          remoteSettlements.forEach((s) => {
            if (s?.id && !map.has(s.id)) map.set(s.id, s);
          });
          return Array.from(map.values());
        });

        const remoteAppGoals = Array.isArray(data.goals)
          ? (data.goals as Goal[])
          : [];
        setGoals((prev) => {
          const roomGoals = latestCoupleRoomRef.current?.sharedGoals || [];
          const withRoom = mergeGoalsForRoom(prev, roomGoals).merged;
          return mergeGoalsForRoom(withRoom, remoteAppGoals).merged;
        });

        if (Array.isArray(data.subscriptions) && data.subscriptions.length > 0) {
          const remoteSubs = data.subscriptions as UserSubscription[];
          setSubscriptions(prev => {
            if (prev.length === 0) return remoteSubs;
            const byKey = new Map<string, UserSubscription>();
            remoteSubs.forEach(s => {
              if (!s) return;
              const k = (s.userEmail || s.id || '').trim().toLowerCase();
              if (k) byKey.set(k, s);
            });
            prev.forEach(s => {
              if (!s) return;
              const k = (s.userEmail || s.id || '').trim().toLowerCase();
              if (!k) return;
              const remote = byKey.get(k);
              // Keep existing authoritative pro_ai / newer subscription if remote is older or lacks it
              if (!remote || (s.planId === 'pro_ai' && remote.planId !== 'pro_ai')) {
                byKey.set(k, s);
              }
            });
            return Array.from(byKey.values());
          });
        }

        if ('vencimientos' in data || latestCoupleRoomRef.current?.sharedVencimientos) {
          const remoteVencs = Array.isArray(data.vencimientos)
            ? (data.vencimientos as Vencimiento[])
            : [];
          const localAlerts = loadSavedDueAlertItems(false);
          const fallbackVencs =
            remoteVencs.length > 0
              ? remoteVencs
              : (localAlerts.length > 0 ? dueAlertItemsToVencimientos(localAlerts) : []);
          setVencimientos((prev) => {
            const roomVencs = latestCoupleRoomRef.current?.sharedVencimientos || [];
            const withRoom = mergeVencimientosForRoom(prev, roomVencs).merged;
            return mergeVencimientosForRoom(withRoom, fallbackVencs).merged;
          });
        }

        if (Array.isArray((data as any).wallets) && (data as any).wallets.length > 0) {
          setWallets((data as any).wallets as WalletAccount[]);
        }
        if (Array.isArray((data as any).walletTransfers)) {
          setWalletTransfers((data as any).walletTransfers as WalletTransfer[]);
        }
        if (Array.isArray((data as any).cardConfigs)) {
          setCardConfigs((data as any).cardConfigs as CreditCardConfig[]);
        }

        isInitialCloudLoadDone.current = true;
        setCloudHydrationTick((t) => t + 1);
        setCloudSyncStatus('synced');
      },
      () => setCloudSyncStatus('offline')
    );

    return () => {
      unsubscribeMovements();
      unsubscribeAppState();
    };
  }, [isAuthenticated, currentUserAccount?.email, activeUserId, isDemoMode]);

  // Auto-sincronización con Firestore cuando el usuario modifica datos localmente (evita loops por updates remotos)
  useEffect(() => {
    if (!isAuthenticated || !currentUserAccount?.email || isDemoMode || !activeUserId) return;

    // Do not upload local state until the first authoritative Firestore
    // snapshot has been loaded for this account.
    if (!isInitialCloudLoadDone.current) return;

    if (isRemoteUpdate.current) {
      isRemoteUpdate.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setCloudSyncStatus('syncing');
        await syncAppStateToFirestore(activeUserId, {
          transactions, categoryMap, categoryColors, categoryAliases, budgets, profile,
          settlementHistory, goals, subscriptions, vencimientos,
          wallets, walletTransfers, cardConfigs,
          favoriteCategories, favoriteSubcategories,
          favoritePaymentMethods, favoriteCards,
          categoryCatalogVersion: CATEGORY_CATALOG_VERSION,
        } as any);
        setCloudSyncStatus('synced');
      } catch {
        setCloudSyncStatus('offline');
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [
    transactions,
    categoryMap,
    categoryColors,
    categoryAliases,
    budgets,
    profile,
    settlementHistory,
    goals,
    subscriptions,
    vencimientos,
    wallets,
    walletTransfers,
    cardConfigs,
    favoriteCategories,
    favoriteSubcategories,
    favoritePaymentMethods,
    favoriteCards,
    isAuthenticated,
    currentUserAccount?.email,
    activeUserId,
    isDemoMode,
  ]);

  // Keep user's authoritative plan/subscription synced from server on session load & tab focus
  useEffect(() => {
    if (!isAuthenticated || isDemoMode || isAdmin) return;
    const email = (currentUserAccount?.email || auth.currentUser?.email || '').trim().toLowerCase();
    if (!email) return;

    let cancelled = false;
    const refreshPlanFromServer = async () => {
      try {
        const res = await fetch(`/api/sync/load?email=${encodeURIComponent(email)}`);
        if (!res.ok || cancelled) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const json = await res.json();
        const srvSub: UserSubscription | null = json?.subscription || null;
        const srvPlanId: SubscriptionPlanId | undefined = srvSub?.planId || json?.account?.selectedPlanId;
        if (cancelled) return;

        if (srvSub) {
          setSubscriptions(prev => {
            const idx = prev.findIndex(s => (s?.userEmail || '').trim().toLowerCase() === email || s?.id === srvSub.id);
            if (idx >= 0) {
              const curr = prev[idx];
              if (
                curr.planId === srvSub.planId &&
                curr.status === srvSub.status &&
                curr.nextRenewalDate === srvSub.nextRenewalDate
              ) {
                return prev;
              }
              const next = [...prev];
              next[idx] = { ...curr, ...srvSub };
              return next;
            }
            return [srvSub, ...prev];
          });
        }

        if (srvPlanId && currentUserAccount && currentUserAccount.selectedPlanId !== srvPlanId) {
          const syncedAcc: UserAccount = { ...currentUserAccount, selectedPlanId: srvPlanId };
          setCurrentUserAccount(syncedAcc);
          localStorage.setItem('control_gastos_account_v1', JSON.stringify(syncedAcc));
          if (auth.currentUser?.uid) {
            syncUserProfileToFirestore(auth.currentUser.uid, syncedAcc).catch(() => {});
          }
        }
      } catch {}
    };

    refreshPlanFromServer();
    const onFocus = () => {
      if (document.visibilityState === 'visible') refreshPlanFromServer();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [isAuthenticated, isDemoMode, isAdmin, currentUserAccount?.email]);

  // Real-time Shared Couple Room Sync (Firestore /parejas/{accountCode} + /api/couple/sync mirror)
  const sharedSyncRef = useRef<{
    txs: Transaction[];
    settlements: SettlementRecord[];
    budgets: Budgets;
    goals: Goal[];
    vencimientos: Vencimiento[];
  }>({
    txs: [],
    settlements: [],
    budgets: { categories: {}, subcategories: {} },
    goals: [],
    vencimientos: [],
  });
  useEffect(() => {
    sharedSyncRef.current = {
      txs: transactions.filter(t => t.tipo === 'pareja'),
      settlements: settlementHistory,
      budgets,
      goals,
      vencimientos,
    };
  }, [transactions, settlementHistory, budgets, goals, vencimientos]);

  const sharedRoomSignature = useMemo(() => {
    const shared = transactions.filter(t => t.tipo === 'pareja');
    const latestTxTs = shared.reduce(
      (max, t) => Math.max(max, Number(t.deletedAt || 0), Number(t.updatedAt || t.createdAt || 0)),
      0,
    );
    const latestGoalTs = goals.reduce(
      (max, g) => Math.max(max, Number(g.deletedAt || 0), Number(g.updatedAt || g.createdAt || 0)),
      0,
    );
    const latestVencTs = vencimientos.reduce(
      (max, v) => Math.max(max, Number(v.deletedAt || 0), Number(v.updatedAt || 0)),
      0,
    );
    const budgetCatsCount = Object.keys(budgets?.categories || {}).length;
    const budgetTs = Number(budgets?.updatedAt || 0);
    return `${shared.length}:${latestTxTs}:${settlementHistory.length}:${budgetCatsCount}:${budgetTs}:${goals.length}:${latestGoalTs}:${vencimientos.length}:${latestVencTs}`;
  }, [transactions, settlementHistory, budgets, goals, vencimientos]);

  const applyCoupleRoomSnapshot = (payload: {
    members?: CoupleRoomMember[];
    user1Name?: string;
    user2Name?: string;
    sharedTransactions?: Transaction[];
    settlementHistory?: SettlementRecord[];
    sharedBudgets?: Budgets;
    sharedGoals?: Goal[];
    sharedVencimientos?: Vencimiento[];
  }) => {
    const prevRoom = latestCoupleRoomRef.current || ({} as CoupleRoomData);
    latestCoupleRoomRef.current = {
      ...prevRoom,
      ...(payload.members !== undefined ? { members: payload.members } : {}),
      ...(payload.user1Name !== undefined ? { user1Name: payload.user1Name } : {}),
      ...(payload.user2Name !== undefined ? { user2Name: payload.user2Name } : {}),
      ...(Array.isArray(payload.sharedTransactions)
        ? {
            sharedTransactions: mergeSharedTransactionsForRoom(
              prevRoom.sharedTransactions || [],
              payload.sharedTransactions,
            ).merged,
          }
        : {}),
      ...(Array.isArray(payload.settlementHistory) ? { settlementHistory: payload.settlementHistory } : {}),
      ...(payload.sharedBudgets && hasMeaningfulBudgets(payload.sharedBudgets)
        ? { sharedBudgets: mergeBudgetsForRoom(prevRoom.sharedBudgets, payload.sharedBudgets).merged }
        : {}),
      ...(Array.isArray(payload.sharedGoals)
        ? { sharedGoals: mergeGoalsForRoom(prevRoom.sharedGoals || [], payload.sharedGoals).merged }
        : {}),
      ...(Array.isArray(payload.sharedVencimientos)
        ? { sharedVencimientos: mergeVencimientosForRoom(prevRoom.sharedVencimientos || [], payload.sharedVencimientos).merged }
        : {}),
    };
    const members = Array.isArray(payload.members) ? payload.members : [];
    const myUid = auth.currentUser?.uid || '';
    const myEmail = (currentUserAccount?.email || auth.currentUser?.email || '').trim().toLowerCase();
    const otherMember = members.find((m) =>
      myUid && m.uid ? m.uid !== myUid : Boolean(m.email && m.email.toLowerCase() !== myEmail),
    );
    const hasPartnerInRoom = Boolean(otherMember || members.length >= 2);
    setPartnerConnected(hasPartnerInRoom);

    const myMember = members.find((m) =>
      myUid && m.uid ? m.uid === myUid : Boolean(m.email && m.email.toLowerCase() === myEmail),
    );
    const myResolvedName = (myMember?.name || currentUserAccount?.name || '').trim();
    const otherRealName = pickRealName([otherMember?.name], myResolvedName);

    setProfile(prev => {
      const role = prev.currentUser || 'user1';
      const selfName = myResolvedName || (role === 'user1' ? prev.user1Name : prev.user2Name);
      if (role === 'user1') {
        const nextU1 = selfName || prev.user1Name;
        const nextPartner =
          pickRealName(
            [otherMember?.name, payload.user2Name, currentUserAccount?.partnerName, prev.user2Name],
            nextU1,
          ) ||
          (hasPartnerInRoom && prev.user2Name.trim().toLowerCase() === 'fondo ahorro'
            ? 'Cuenta Compartida'
            : prev.user2Name);
        const safeU2 =
          nextPartner.trim().toLowerCase() === nextU1.trim().toLowerCase()
            ? 'Cuenta Compartida'
            : nextPartner;
        const nextSplit =
          prev.defaultSplit === '100_user1' && (hasPartnerInRoom || !isGenericPartnerName(safeU2))
            ? '50_50'
            : prev.defaultSplit;
        if (
          nextU1 === prev.user1Name &&
          safeU2 === prev.user2Name &&
          nextSplit === prev.defaultSplit
        ) {
          return prev;
        }
        return {
          ...prev,
          user1Name: nextU1,
          user2Name: safeU2,
          defaultSplit: nextSplit,
        };
      }

      const nextU2 = selfName || prev.user2Name;
      const nextOwner =
        pickRealName(
          [otherMember?.name, payload.user1Name, currentUserAccount?.partnerName, prev.user1Name],
          nextU2,
        ) ||
        (hasPartnerInRoom && prev.user1Name.trim().toLowerCase() === 'fondo ahorro'
          ? 'Titular 1'
          : prev.user1Name);
      const safeU1 =
        nextOwner.trim().toLowerCase() === nextU2.trim().toLowerCase()
          ? 'Titular 1'
          : nextOwner;
      if (safeU1 === prev.user1Name && nextU2 === prev.user2Name) {
        return prev;
      }
      return {
        ...prev,
        user1Name: safeU1,
        user2Name: nextU2,
      };
    });

    if (
      currentUserAccount &&
      hasPartnerInRoom &&
      (currentUserAccount.accountType === 'individual' ||
        (otherRealName &&
          (isGenericPartnerName(currentUserAccount.partnerName) ||
            currentUserAccount.partnerName !== otherRealName)))
    ) {
      const healedAccount: UserAccount = {
        ...currentUserAccount,
        accountType: 'pareja',
        ...(otherRealName ? { partnerName: otherRealName } : {}),
        updatedAt: Date.now(),
      };
      setCurrentUserAccount(healedAccount);
      try {
        localStorage.setItem('control_gastos_account_v1', JSON.stringify(healedAccount));
      } catch {}
      if (auth.currentUser?.uid && !isDemoMode) {
        syncUserProfileToFirestore(auth.currentUser.uid, healedAccount).catch(() => {});
      }
    }

    if (Array.isArray(payload.sharedTransactions)) {
      setTransactions(prev => {
        const privateTxs = prev.filter(t => t.tipo !== 'pareja');
        const sharedMap = new Map<string, Transaction>();
        prev.filter(t => t.tipo === 'pareja').forEach(t => sharedMap.set(t.id, t));

        let changed = false;
        for (const remoteTx of payload.sharedTransactions as Transaction[]) {
          if (!remoteTx?.id || remoteTx.tipo !== 'pareja') continue;
          const localTx = sharedMap.get(remoteTx.id);
          if (!localTx) {
            sharedMap.set(remoteTx.id, remoteTx);
            changed = true;
          } else if (remoteTx.deletedAt && !localTx.deletedAt) {
            sharedMap.set(remoteTx.id, { ...localTx, deletedAt: remoteTx.deletedAt });
            changed = true;
          } else {
            const localTs = Number(localTx.updatedAt || localTx.createdAt || 0);
            const remoteTs = Number(remoteTx.updatedAt || remoteTx.createdAt || 0);
            if (remoteTs > localTs) {
              sharedMap.set(remoteTx.id, { ...localTx, ...remoteTx });
              changed = true;
            }
          }
        }
        if (!changed) return prev;
        const merged = [...privateTxs, ...Array.from(sharedMap.values())];
        merged.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
        return merged;
      });
    }

    if (Array.isArray(payload.settlementHistory)) {
      setSettlementHistory(prev => {
        const map = new Map<string, SettlementRecord>();
        prev.forEach(s => map.set(s.id, s));
        let changed = false;
        for (const st of payload.settlementHistory as SettlementRecord[]) {
          if (st?.id && !map.has(st.id)) {
            map.set(st.id, st);
            changed = true;
          }
        }
        return changed ? Array.from(map.values()) : prev;
      });
    }

    if (payload.sharedBudgets && hasMeaningfulBudgets(payload.sharedBudgets)) {
      const remoteBudgets = payload.sharedBudgets;
      setBudgets(prev => {
        const { merged: nextBudgets } = mergeBudgetsForRoom(prev, remoteBudgets);
        if (JSON.stringify(prev) === JSON.stringify(nextBudgets)) return prev;
        return nextBudgets;
      });
    }

    if (Array.isArray(payload.sharedGoals)) {
      setGoals(prev => {
        const map = new Map<string, Goal>();
        prev.forEach(g => { if (g?.id) map.set(g.id, g); });
        let changed = false;
        for (const remoteGoal of payload.sharedGoals as Goal[]) {
          if (!remoteGoal?.id) continue;
          const localGoal = map.get(remoteGoal.id);
          if (!localGoal) {
            map.set(remoteGoal.id, remoteGoal);
            changed = true;
          } else if (remoteGoal.deletedAt && !localGoal.deletedAt) {
            map.set(remoteGoal.id, {
              ...localGoal,
              deletedAt: remoteGoal.deletedAt,
              updatedAt: remoteGoal.updatedAt || remoteGoal.deletedAt,
            });
            changed = true;
          } else {
            const localTs = Number(localGoal.updatedAt || localGoal.createdAt || 0);
            const remoteTs = Number(remoteGoal.updatedAt || remoteGoal.createdAt || 0);
            if (remoteTs > localTs) {
              map.set(remoteGoal.id, { ...localGoal, ...remoteGoal });
              changed = true;
            }
          }
        }
        if (!changed) return prev;
        return Array.from(map.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
      });
    }

    if (Array.isArray(payload.sharedVencimientos)) {
      setVencimientos(prev => {
        const map = new Map<string, Vencimiento>();
        prev.forEach(v => { if (v?.id) map.set(v.id, v); });
        let changed = false;
        for (const remoteV of payload.sharedVencimientos as Vencimiento[]) {
          if (!remoteV?.id) continue;
          const localV = map.get(remoteV.id);
          if (!localV) {
            map.set(remoteV.id, remoteV);
            changed = true;
          } else if (remoteV.deletedAt && !localV.deletedAt) {
            map.set(remoteV.id, {
              ...localV,
              deletedAt: remoteV.deletedAt,
              updatedAt: remoteV.updatedAt || remoteV.deletedAt,
            });
            changed = true;
          } else {
            const localTs = Number(localV.updatedAt || 0);
            const remoteTs = Number(remoteV.updatedAt || 0);
            if (remoteTs > localTs) {
              map.set(remoteV.id, { ...localV, ...remoteV });
              changed = true;
            }
          }
        }
        if (!changed) return prev;
        return Array.from(map.values()).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
      });
    }
  };

  useEffect(() => {
    const cleanCode = normalizeAccountCode(profile?.accountCode);
    if (!isAuthenticated || isDemoMode || !cleanCode || isPlaceholderAccountCode(cleanCode, currentUserAccount?.email)) {
      return;
    }

    let isCancelled = false;
    const myEmail = currentUserAccount?.email || auth.currentUser?.email || '';
    const myName =
      (profile.currentUser === 'user2' ? profile.user2Name : profile.user1Name) ||
      currentUserAccount?.name ||
      'Integrante';
    const myPartnerName =
      profile.currentUser === 'user2' ? profile.user1Name : profile.user2Name;

    const syncCoupleRoom = async (forceWrite = false) => {
      try {
        // 1. Firestore primary cloud sync (/parejas/{accountCode}) — works across all devices/containers
        if (auth.currentUser?.uid) {
          const fsRoom = await ensureOrSyncCoupleRoomInFirestore({
            accountCode: cleanCode,
            userUid: auth.currentUser.uid,
            userEmail: myEmail,
            userName: myName,
            currentUserRole: profile.currentUser,
            partnerName: myPartnerName,
            sharedTransactions: sharedSyncRef.current.txs,
            settlementHistory: sharedSyncRef.current.settlements,
            sharedBudgets: sharedSyncRef.current.budgets,
            sharedGoals: sharedSyncRef.current.goals,
            sharedVencimientos: sharedSyncRef.current.vencimientos,
            forceWrite,
          }).catch((err) => {
            console.warn('Couple room sync notice:', err);
            return null;
          });

          if (fsRoom && !isCancelled) {
            applyCoupleRoomSnapshot(fsRoom);
          }
        }

        // 2. Express API mirror (/api/couple/sync) for local/server fallback
        const res = await fetch('/api/couple/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountCode: cleanCode,
            email: myEmail,
            userName: myName,
            currentUserRole: profile.currentUser,
            partnerName: myPartnerName,
            sharedTransactions: sharedSyncRef.current.txs,
            settlementHistory: sharedSyncRef.current.settlements,
            sharedBudgets: sharedSyncRef.current.budgets,
            sharedGoals: sharedSyncRef.current.goals,
            sharedVencimientos: sharedSyncRef.current.vencimientos,
          }),
        });
        if (!res.ok || isCancelled) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const json = await res.json();
        if (!json?.success || isCancelled) return;
        applyCoupleRoomSnapshot(json);
      } catch {
        // Silent background sync resilience
      }
    };

    syncCoupleRoom();

    // Real-time Firestore listener so linked partner movements arrive instantaneously
    const unsubscribeRoom = auth.currentUser?.uid
      ? listenToCoupleRoomInFirestore(cleanCode, (room) => {
          if (!room || isCancelled) return;
          applyCoupleRoomSnapshot(room);
        })
      : () => {};

    const intervalId = window.setInterval(() => syncCoupleRoom(false), 15000);
    return () => {
      isCancelled = true;
      unsubscribeRoom();
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, isDemoMode, profile.accountCode, profile.currentUser, profile.user1Name, profile.user2Name, currentUserAccount?.email, auth.currentUser?.uid, cloudHydrationTick]);

  // Debounced push to shared room immediately after adding/editing/deleting shared items
  useEffect(() => {
    const cleanCode = normalizeAccountCode(profile?.accountCode);
    if (!isAuthenticated || isDemoMode || !cleanCode || isPlaceholderAccountCode(cleanCode, currentUserAccount?.email)) {
      return;
    }
    let cancelled = false;
    const myEmail = currentUserAccount?.email || auth.currentUser?.email || '';
    const myName =
      (profile.currentUser === 'user2' ? profile.user2Name : profile.user1Name) ||
      currentUserAccount?.name ||
      'Integrante';
    const myPartnerName = profile.currentUser === 'user2' ? profile.user1Name : profile.user2Name;

    const timer = window.setTimeout(async () => {
      if (auth.currentUser?.uid) {
        const fsRoom = await ensureOrSyncCoupleRoomInFirestore({
          accountCode: cleanCode,
          userUid: auth.currentUser.uid,
          userEmail: myEmail,
          userName: myName,
          currentUserRole: profile.currentUser,
          partnerName: myPartnerName,
          sharedTransactions: sharedSyncRef.current.txs,
          settlementHistory: sharedSyncRef.current.settlements,
          sharedBudgets: sharedSyncRef.current.budgets,
          sharedGoals: sharedSyncRef.current.goals,
          sharedVencimientos: sharedSyncRef.current.vencimientos,
        }).catch((err) => {
          console.warn('Debounced couple sync notice:', err);
          return null;
        });
        if (fsRoom && !cancelled) {
          applyCoupleRoomSnapshot(fsRoom);
        }
      }

      fetch('/api/couple/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountCode: cleanCode,
          email: myEmail,
          userName: myName,
          currentUserRole: profile.currentUser,
          partnerName: myPartnerName,
          sharedTransactions: sharedSyncRef.current.txs,
          settlementHistory: sharedSyncRef.current.settlements,
          sharedBudgets: sharedSyncRef.current.budgets,
          sharedGoals: sharedSyncRef.current.goals,
          sharedVencimientos: sharedSyncRef.current.vencimientos,
        }),
      }).catch(() => {});
    }, 1000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sharedRoomSignature, isAuthenticated, isDemoMode, profile.accountCode, auth.currentUser?.uid, cloudHydrationTick]);

  // Subscription Handlers
  const handleUpdateSubscription = (id: string, updates: Partial<UserSubscription>) => {
    setSubscriptions(prev => prev.map(s => (s.id === id ? { ...s, ...updates } : s)));
    showToast('Suscripción actualizada correctamente', 'success');
  };

  const handleAddSubscription = (newSub: Omit<UserSubscription, 'id' | 'createdAt'>) => {
    const created: UserSubscription = {
      ...newSub,
      id: 'sub-' + Date.now(),
      createdAt: Date.now(),
    };
    setSubscriptions(prev => [created, ...prev]);
    showToast(`Suscripción de ${created.userName} registrada con éxito`, 'success');
  };

  const handleDeleteSubscription = (id: string) => {
    setSubscriptions(prev => prev.filter(s => s.id !== id));
    showToast('Registro de suscripción eliminado', 'info');
  };

  const handleSelectPlanPayment = (plan: SubscriptionPlan, cycle: BillingCycle, paymentMethod = 'Mercado Pago') => {
    const todayStr = new Date().toISOString().split('T')[0];
    const nextDate = new Date();
    if (cycle === 'annual') {
      nextDate.setFullYear(nextDate.getFullYear() + 1);
    } else {
      nextDate.setMonth(nextDate.getMonth() + 1);
    }
    const newPaymentId = `MP-${Math.floor(800000000 + Math.random() * 199999999)}`;
    const price = cycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;

    const email = currentUserAccount?.email || 'ejemplo@ejemplo.com';
    const existing = subscriptions.find(s => s.userEmail.toLowerCase() === email.toLowerCase());

    if (existing) {
      handleUpdateSubscription(existing.id, {
        planId: plan.id,
        planName: plan.name,
        billingCycle: cycle,
        pricePaid: price,
        paymentMethod,
        status: 'active',
        lastPaymentDate: todayStr,
        nextRenewalDate: nextDate.toISOString().split('T')[0],
        mercadopagoPaymentId: newPaymentId,
      });
    } else {
      handleAddSubscription({
        userId: currentUserAccount?.id || 'usr-current',
        userEmail: email,
        userName: currentUserAccount?.name || profile.user1Name,
        partnerName: currentUserAccount?.partnerName || profile.user2Name,
        accountCode: profile.accountCode,
        planId: plan.id,
        planName: plan.name,
        status: 'active',
        billingCycle: cycle,
        pricePaid: price,
        currency: 'ARS',
        paymentMethod,
        mercadopagoPaymentId: newPaymentId,
        startDate: todayStr,
        lastPaymentDate: todayStr,
        nextRenewalDate: nextDate.toISOString().split('T')[0],
        autoRenew: true,
        notes: 'Abonado vía Mercado Pago Checkout.',
      });
    }

    if (currentUserAccount) {
      handleUpdateAccount({ selectedPlanId: plan.id });
    }

    showToast(`¡Plan ${plan.name} activado con éxito vía ${paymentMethod}!`, 'success');
  };

  const toggleSidebarPin = () => {
    setIsSidebarPinned(prev => {
      const next = !prev;
      localStorage.setItem('control_gastos_sidebar_pinned', String(next));
      return next;
    });
  };

  // Keep filters.mode in sync with activeMode
  const handleModeChange = (mode: ExpenseMode) => {
    setActiveMode(mode);
    setFilters(prev => ({ ...prev, mode }));
    try {
      localStorage.setItem('gastoar_active_mode', mode);
    } catch {}
  };

  // Calculate Couple Debt and Balances
  const debtInfo = useMemo(() => {
    return calculateCoupleBalances(activeTransactions, profile);
  }, [activeTransactions, profile]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return activeTransactions.filter(tx => {
      // 0. Date Range Filter
      if (!isDateInRange(tx.fecha, filters.dateRange, filters.startDate, filters.endDate, filters.selectedMonth)) {
        return false;
      }

      // 1. Search
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchConcept = tx.concepto.toLowerCase().includes(query);
        const matchDesc = tx.descripcion ? tx.descripcion.toLowerCase().includes(query) : false;
        if (!matchConcept && !matchDesc) return false;
      }

      // 2. Mode (all / individual / pareja)
      if (filters.mode === 'individual' && tx.tipo !== 'individual' && tx.tipoTransaccion !== 'ingreso') return false;
      if (filters.mode === 'pareja' && tx.tipo !== 'pareja' && tx.tipoTransaccion !== 'ingreso') return false;

      // 3. Category (canonical so legacy aliases match unified category)
      if (
        filters.categoria !== 'ALL' &&
        resolveCanonicalCategory(tx.categoria, categoryMap) !== resolveCanonicalCategory(filters.categoria, categoryMap)
      ) return false;

      // 4. Subcategory
      if (filters.subcategoria !== 'ALL' && tx.subcategoria !== filters.subcategoria) return false;

      // 5. Solo Cuotas filter
      if (filters.soloCuotas === 'solo_cuotas') {
        const isInst = Boolean(tx.esCuotas || (tx.cuotasTotal && tx.cuotasTotal > 1));
        if (!isInst) return false;
      }
      if (filters.soloCuotas === 'sin_cuotas') {
        const isInst = Boolean(tx.esCuotas || (tx.cuotasTotal && tx.cuotasTotal > 1));
        if (isInst) return false;
      }

      return true;
    });
  }, [activeTransactions, filters]);

  // Global Budget calculations
  const globalBudget = useMemo(() => {
    const effective = computeEffectiveCategoryBudgets(budgets, categoryMap);
    const totalBudget = Object.values(effective).reduce<number>((acc, b) => acc + (Number(b) || 0), 0);
    const totalSpent = (filteredTransactions || [])
      .filter(t => t && t.tipoTransaccion !== 'ingreso' && t.categoria !== 'Ingresos')
      .reduce<number>((acc, t) => acc + (Number(t.monto) || 0), 0);
    const percentage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
    return { totalBudget, totalSpent, percentage };
  }, [budgets, categoryMap, filteredTransactions]);

  // Handlers
  const handleSaveTransaction = (txData: Partial<Transaction>) => {
    let savedTx: Transaction;

    if (txData.id) {
      // Edit existing transaction
      const existing = transactions.find(t => t.id === txData.id);
      const nextTipoTransaccion = txData.tipoTransaccion || existing?.tipoTransaccion || 'gasto';
      const isExpenseNow = nextTipoTransaccion !== 'ingreso';
      const nextTipo = txData.tipo || existing?.tipo || 'individual';
      const isParejaNow = nextTipo === 'pareja';
      const validExpenseCat = Object.keys(categoryMap).find(c => c !== 'Ingresos') || 'Alimentación';
      const nextCategoria = isExpenseNow
        ? (txData.categoria && txData.categoria !== 'Ingresos' ? txData.categoria : validExpenseCat)
        : 'Ingresos';

      savedTx = {
        ...existing,
        ...txData,
        tipoTransaccion: nextTipoTransaccion,
        tipo: nextTipo,
        categoria: nextCategoria,
        splitType: isExpenseNow && isParejaNow
          ? (txData.splitType || existing?.splitType || profile.defaultSplit || '50_50')
          : undefined,
        user1Percent: isExpenseNow && isParejaNow && (txData.splitType || existing?.splitType) === 'custom_percent'
          ? txData.user1Percent
          : undefined,
        user2Percent: isExpenseNow && isParejaNow && (txData.splitType || existing?.splitType) === 'custom_percent'
          ? txData.user2Percent
          : undefined,
        esCuotas: isExpenseNow ? Boolean(txData.esCuotas) : false,
        cuotasTotal: isExpenseNow && txData.esCuotas ? txData.cuotasTotal : undefined,
        cuotaActual: isExpenseNow && txData.esCuotas ? txData.cuotaActual : undefined,
        montoCuota: isExpenseNow && txData.esCuotas ? txData.montoCuota : undefined,
        tarjetaNombre: isExpenseNow && txData.esCuotas ? txData.tarjetaNombre : undefined,
        updatedAt: Date.now(),
      } as Transaction;
      setTransactions(prev => prev.map(t => (t.id === txData.id ? savedTx : t)));
      showToast(nextTipoTransaccion === 'ingreso' ? 'Ingreso actualizado correctamente' : 'Gasto actualizado correctamente', 'success');
    } else {
      // Create new transaction
      const isIncome = txData.tipoTransaccion === 'ingreso';
      const nowMs = Date.now();
      const newTx: Transaction = {
        id: nowMs.toString() + '-' + Math.random().toString(36).slice(2, 6),
        concepto: txData.concepto || (isIncome ? 'Nuevo Ingreso' : 'Nuevo Gasto'),
        descripcion: txData.descripcion || '',
        monto: txData.monto || 0,
        moneda: txData.moneda || profile.currency || 'ARS',
        categoria: txData.categoria || (isIncome ? 'Ingresos' : (Object.keys(categoryMap)[0] || 'Alimentación')),
        subcategoria: txData.subcategoria || (isIncome ? 'Sueldo' : 'General'),
        fecha: txData.fecha || new Date().toISOString().split('T')[0],
        tipo: txData.tipo || (activeMode === 'pareja' ? 'pareja' : 'individual'),
        pagadoPor: txData.pagadoPor || profile.currentUser,
        splitType: txData.splitType || (txData.tipo === 'pareja' ? profile.defaultSplit || '50_50' : undefined),
        user1Percent: txData.user1Percent,
        user2Percent: txData.user2Percent,
        user1Amount: txData.user1Amount,
        user2Amount: txData.user2Amount,
        metodoPago: txData.metodoPago || 'Débito',
        inputMethod: txData.inputMethod,
        audioTranscription: txData.audioTranscription,
        confidence: txData.confidence,
        learnedPreferenceApplied: txData.learnedPreferenceApplied,
        learnedMerchantId: txData.learnedMerchantId,
        hora: txData.hora,
        walletId: txData.walletId,
        comprobanteUrl: txData.comprobanteUrl,
        tarjetaNombre: txData.tarjetaNombre,
        esCuotas: txData.esCuotas || false,
        cuotasTotal: txData.cuotasTotal,
        cuotaActual: txData.cuotaActual,
        montoCuota: txData.montoCuota,
        primerMesCuota: txData.primerMesCuota,
        fechaPrimerPago: txData.fechaPrimerPago,
        tipoTransaccion: isIncome ? 'ingreso' : 'gasto',
        createdAt: nowMs,
        updatedAt: nowMs,
      };
      savedTx = newTx;
      setTransactions(prev => [newTx, ...prev]);
      showToast(isIncome ? '¡Ingreso registrado con éxito!' : '¡Gasto registrado con éxito!', 'success');
    }

    // Automatically update learned preferences whenever an expense is created or edited
    if (savedTx.tipoTransaccion === 'gasto' && savedTx.concepto && savedTx.categoria && savedTx.concepto !== 'Gasto por voz') {
      try {
        recordLearnedPreference(
          savedTx.concepto,
          savedTx.categoria,
          savedTx.subcategoria || 'General',
          savedTx.metodoPago,
          'auto_learned'
        );
      } catch (err) {
        console.warn('Could not record learned preference:', err);
      }
    }

    const updatedTxs = [savedTx, ...transactions.filter(t => t.id !== savedTx.id)];

    // Inmediata persistencia en almacenamiento local seguro por usuario
    if (localStorageOwnerId) {
      writeScopedStorage('control_gastos_tx_v5', localStorageOwnerId, updatedTxs);
    }

    // Persistencia y respaldo en el servidor backend (/api/sync/save)
    const targetEmail = currentUserAccount?.email || null;
    const targetCode = currentUserAccount?.accountCode || profile?.accountCode || null;
    if (targetEmail || targetCode) {
      fetch('/api/sync/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          accountCode: targetCode,
          data: {
            transactions: updatedTxs,
            categoryMap,
            categoryColors,
            budgets,
            profile,
            settlementHistory,
            goals,
            subscriptions,
            wallets,
            walletTransfers,
            cardConfigs,
          }
        })
      }).catch(err => {
        console.warn('Could not sync app state to backend:', err);
      });
    }

    // Persist to Firebase Firestore under users/{userId}/movimientos/{mesKey}/items/{txId}
    if (activeUserId && !isDemoMode) {
      saveMovementToFirestore(activeUserId, savedTx).catch(err => {
        console.warn('Could not sync movement to Firebase Firestore:', err);
      });
      syncAppStateToFirestore(activeUserId, {
        transactions: updatedTxs,
        categoryMap,
        categoryColors,
        budgets,
        profile,
        settlementHistory,
        goals,
        subscriptions,
        wallets,
        walletTransfers,
        cardConfigs,
      } as any).catch(err => {
        console.warn('Could not sync app state on save:', err);
      });
    }

    // Si había un filtro de categoría específico que ocultaría el movimiento recién guardado, resetear a 'ALL'
    if (
      filters.categoria !== 'ALL' &&
      resolveCanonicalCategory(filters.categoria, categoryMap) !== resolveCanonicalCategory(savedTx.categoria, categoryMap)
    ) {
      setFilters(prev => ({ ...prev, categoria: 'ALL', subcategoria: 'ALL' }));
    }

    setIsTxModalOpen(false);
    setIsIncomeModalOpen(false);
    setEditingTransaction(null);
  };

  const handleBulkImportTransactions = (items: Partial<Transaction>[]) => {
    if (!items || items.length === 0) return;
    const now = Date.now();
    const createdList: Transaction[] = items.map((item, idx) => {
      const isIncome = item.tipoTransaccion === 'ingreso';
      const defaultCat = isIncome ? 'Ingresos' : (Object.keys(categoryMap)[0] || 'Alimentación');
      const cat = item.categoria && categoryMap[item.categoria] ? item.categoria : defaultCat;
      const sub = item.subcategoria || categoryMap[cat]?.[0] || 'General';
      return {
        id: `imp-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        concepto: item.concepto || 'Consumo importado',
        descripcion: item.descripcion || 'Importado desde resumen/comprobante',
        monto: Number(item.monto || 0),
        moneda: item.moneda || profile.currency || 'ARS',
        categoria: cat,
        subcategoria: sub,
        fecha: item.fecha || new Date().toISOString().split('T')[0],
        tipo: item.tipo || (activeMode === 'pareja' ? 'pareja' : 'individual'),
        pagadoPor: item.pagadoPor || profile.currentUser,
        splitType: item.tipo === 'pareja' ? (profile.defaultSplit || '50_50') : undefined,
        metodoPago: item.metodoPago || 'Crédito',
        tarjetaNombre: item.tarjetaNombre,
        esCuotas: Boolean(item.esCuotas),
        cuotaActual: item.cuotaActual,
        cuotasTotal: item.cuotasTotal,
        montoCuota: item.esCuotas ? Number(item.monto || 0) : undefined,
        tipoTransaccion: isIncome ? 'ingreso' : 'gasto',
        createdAt: now + idx,
      };
    });

    setTransactions(prev => [...createdList, ...prev]);
    showToast(`¡${createdList.length} movimientos importados con éxito!`, 'success');
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setInitialIsCuotas(Boolean(tx.esCuotas || (tx.cuotasTotal && tx.cuotasTotal > 1)));
    setTxModalInitialType(tx.tipoTransaccion === 'ingreso' ? 'ingreso' : 'gasto');
    setIsTxModalOpen(true);
  };

  const handleDeleteTransaction = (id: string) => {
    const toDelete = transactions.find(t => t.id === id);
    const remainingTxs =
      toDelete?.tipo === 'pareja'
        ? transactions.map(t => (t.id === id ? { ...t, deletedAt: Date.now() } : t))
        : transactions.filter(t => t.id !== id);
    setTransactions(remainingTxs);

    if (localStorageOwnerId) {
      writeScopedStorage('control_gastos_tx_v5', localStorageOwnerId, remainingTxs);
    }

    const targetEmail = currentUserAccount?.email || null;
    const targetCode = currentUserAccount?.accountCode || profile?.accountCode || null;
    if (targetEmail || targetCode) {
      fetch('/api/sync/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          accountCode: targetCode,
          data: {
            transactions: remainingTxs,
            categoryMap,
            categoryColors,
            budgets,
            profile,
            settlementHistory,
            goals,
            subscriptions,
            wallets,
            walletTransfers,
            cardConfigs,
          }
        })
      }).catch(err => {
        console.warn('Could not sync remaining transactions to backend:', err);
      });
    }

    if (toDelete && activeUserId && !isDemoMode) {
      deleteMovementFromFirestore(activeUserId, id, toDelete.fecha).catch(err => {
        console.warn('Could not delete movement from Firebase Firestore:', err);
      });
      syncAppStateToFirestore(activeUserId, {
        transactions: remainingTxs,
        categoryMap,
        categoryColors,
        budgets,
        profile,
        settlementHistory,
        goals,
        subscriptions,
        wallets,
        walletTransfers,
        cardConfigs,
      } as any).catch(err => {
        console.warn('Could not sync app state on delete:', err);
      });
    }
    showToast('Movimiento eliminado', 'info');
  };

  const handleUpdateInstallmentProgress = (txId: string, delta: number) => {
    setTransactions(prev => prev.map(t => {
      if (t.id !== txId) return t;
      const total = t.cuotasTotal || 1;
      const current = t.cuotaActual || 1;
      const next = Math.max(1, Math.min(total, current + delta));
      return { ...t, cuotaActual: next };
    }));
    showToast(delta > 0 ? 'Cuota pagada registrada (+1)' : 'Cuota actualizada (-1)', 'success');
  };

  const handleCompleteInstallment = (txId: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id !== txId) return t;
      const total = t.cuotasTotal || 1;
      return { ...t, cuotaActual: total };
    }));
    showToast('Plan de cuotas liquidado por completo', 'success');
  };

  const handleAddCategory = (name: string, color: string, alias?: string) => {
    const trimmed = name.trim();
    if (!trimmed || categoryMap[trimmed]) return;
    setCategoryMap(prev => ({ ...prev, [trimmed]: ['General'] }));
    setCategoryColors(prev => ({ ...prev, [trimmed]: color }));
    const trimmedAlias = (alias || '').trim();
    if (trimmedAlias) {
      setCategoryAliases(prev => ({ ...prev, [trimmed]: trimmedAlias }));
    }
    showToast(`Categoría "${trimmed}" creada`, 'success');
  };

  const handleAddSubcategory = (catName: string, subcatName: string) => {
    if (!subcatName.trim() || !categoryMap[catName]) return;
    if (categoryMap[catName].includes(subcatName.trim())) return;
    setCategoryMap(prev => ({
      ...prev,
      [catName]: [...prev[catName], subcatName.trim()],
    }));
    showToast(`Subcategoría "${subcatName}" añadida a ${catName}`, 'success');
  };

  const handleDeleteCategory = (catName: string) => {
    setCategoryMap(prev => {
      const next = { ...prev };
      delete next[catName];
      return next;
    });
    setCategoryAliases(prev => {
      if (!(catName in prev)) return prev;
      const next = { ...prev };
      delete next[catName];
      return next;
    });
    setFavoriteCategories(prev => prev.filter(c => c !== catName));
    setFavoriteSubcategories(prev => prev.filter(k => !k.startsWith(`${catName}::`)));
    showToast(`Categoría "${catName}" eliminada`, 'info');
  };

  const handleDeleteSubcategory = (catName: string, subcatName: string) => {
    setCategoryMap(prev => ({
      ...prev,
      [catName]: (prev[catName] || []).filter(s => s !== subcatName),
    }));
    const favKey = makeSubFavKey(catName, subcatName);
    setFavoriteSubcategories(prev => prev.filter(k => k !== favKey));
    showToast(`Subcategoría eliminada`, 'info');
  };

  const handleToggleFavoriteCategory = (catName: string) => {
    setFavoriteCategories(prev => {
      const exists = prev.includes(catName);
      showToast(
        exists ? `"${catName}" quitada de favoritas` : `"${catName}" marcada como favorita`,
        'info'
      );
      return exists ? prev.filter(c => c !== catName) : [...prev, catName];
    });
  };

  const handleToggleFavoriteSubcategory = (catName: string, subcatName: string) => {
    const key = makeSubFavKey(catName, subcatName);
    setFavoriteSubcategories(prev => {
      const exists = prev.includes(key);
      showToast(
        exists ? `"${subcatName}" quitada de favoritas` : `"${subcatName}" marcada como favorita`,
        'info'
      );
      return exists ? prev.filter(k => k !== key) : [...prev, key];
    });
  };

  const handleToggleFavoritePaymentMethod = (method: PaymentMethod) => {
    setFavoritePaymentMethods(prev => {
      const exists = prev.includes(method);
      showToast(
        exists ? `"${method}" quitado de favoritos` : `"${method}" marcado como favorito`,
        'info'
      );
      return exists ? prev.filter(m => m !== method) : [...prev, method];
    });
  };

  const handleToggleFavoriteCard = (cardName: string) => {
    const trimmed = cardName.trim();
    if (!trimmed) return;
    setFavoriteCards(prev => {
      const exists = prev.includes(trimmed);
      showToast(
        exists ? `"${trimmed}" quitada de favoritas` : `"${trimmed}" marcada como favorita`,
        'info'
      );
      return exists ? prev.filter(c => c !== trimmed) : [...prev, trimmed];
    });
  };

  const handleResetDefaultCategories = () => {
    setCategoryMap(DEFAULT_CATEGORY_MAP);
    setCategoryColors(prev => ({ ...prev, ...DEFAULT_CATEGORY_COLORS }));
    setCategoryAliases(prev => {
      const next: Record<string, string> = {};
      Object.entries(prev).forEach(([k, v]) => {
        if (k in DEFAULT_CATEGORY_MAP && typeof v === 'string' && v) next[k] = v;
      });
      return next;
    });
    setFavoriteCategories(prev => prev.filter(c => c in DEFAULT_CATEGORY_MAP));
    setFavoriteSubcategories(prev =>
      prev.filter(k => {
        const idx = k.indexOf('::');
        if (idx <= 0) return false;
        const c = k.slice(0, idx);
        const s = k.slice(idx + 2);
        return Boolean(DEFAULT_CATEGORY_MAP[c]?.includes(s));
      })
    );
    showToast('Catálogo simplificado restaurado (8 categorías)', 'success');
  };

  const handleRenameCategory = (oldName: string, newName: string, alias?: string, color?: string) => {
    const trimmed = newName.trim() || oldName;
    if (!categoryMap[oldName]) return;
    const isRenaming = trimmed !== oldName;
    if (isRenaming && categoryMap[trimmed]) {
      showToast(`Ya existe una categoría llamada "${trimmed}"`, 'error');
      return;
    }

    if (isRenaming) {
      setCategoryMap(prev => {
        const next: CategoryMap = {};
        (Object.entries(prev) as [string, string[]][]).forEach(([k, v]) => {
          next[k === oldName ? trimmed : k] = v;
        });
        return next;
      });
      setCategoryColors(prev => {
        const next = { ...prev };
        if (color) {
          next[trimmed] = color;
          if (oldName !== trimmed) delete next[oldName];
        } else if (oldName in next) {
          next[trimmed] = next[oldName];
          delete next[oldName];
        }
        return next;
      });
      setFavoriteCategories(prev => prev.map(c => (c === oldName ? trimmed : c)));
      setFavoriteSubcategories(prev =>
        prev.map(k => (k.startsWith(`${oldName}::`) ? `${trimmed}::${k.slice(oldName.length + 2)}` : k))
      );
      setBudgets(prev => {
        const nextCats = { ...(prev.categories || {}) };
        if (oldName in nextCats) {
          nextCats[trimmed] = nextCats[oldName];
          delete nextCats[oldName];
        }
        return { ...prev, categories: nextCats, updatedAt: Date.now() };
      });
      setTransactions(prev => prev.map(tx => tx.categoria === oldName ? { ...tx, categoria: trimmed } : tx));
    } else if (color) {
      setCategoryColors(prev => ({ ...prev, [oldName]: color }));
    }

    if (alias !== undefined) {
      const trimmedAlias = alias.trim();
      setCategoryAliases(prev => {
        const next = { ...prev };
        if (isRenaming) delete next[oldName];
        if (trimmedAlias) {
          next[trimmed] = trimmedAlias;
        } else {
          delete next[trimmed];
        }
        return next;
      });
    } else if (isRenaming) {
      setCategoryAliases(prev => {
        if (!(oldName in prev)) return prev;
        const next = { ...prev };
        next[trimmed] = next[oldName];
        delete next[oldName];
        return next;
      });
    }

    showToast(isRenaming ? `Categoría actualizada a "${trimmed}"` : `Categoría "${trimmed}" actualizada`, 'success');
  };

  const handleRenameSubcategory = (catName: string, oldSubName: string, newSubName: string) => {
    const trimmed = newSubName.trim();
    if (!trimmed || trimmed === oldSubName || !categoryMap[catName]) return;
    if ((categoryMap[catName] || []).includes(trimmed)) return;
    setCategoryMap(prev => ({
      ...prev,
      [catName]: (prev[catName] || []).map(s => (s === oldSubName ? trimmed : s)),
    }));
    const oldFavKey = makeSubFavKey(catName, oldSubName);
    const newFavKey = makeSubFavKey(catName, trimmed);
    setFavoriteSubcategories(prev => prev.map(k => (k === oldFavKey ? newFavKey : k)));
    setBudgets(prev => {
      const nextSubs = { ...(prev.subcategories || {}) };
      if (oldSubName in nextSubs) {
        nextSubs[trimmed] = nextSubs[oldSubName];
        delete nextSubs[oldSubName];
      }
      return { ...prev, subcategories: nextSubs, updatedAt: Date.now() };
    });
    setTransactions(prev =>
      prev.map(tx =>
        tx.categoria === catName && tx.subcategoria === oldSubName ? { ...tx, subcategoria: trimmed } : tx
      )
    );
    showToast(`Subcategoría renombrada a "${trimmed}"`, 'success');
  };

  const handleSettleDebt = (notes: string) => {
    if (debtInfo.debtAmount <= 0) return;

    const debtor = debtInfo.whoOwesWhom === 'user1_owes_user2' ? profile.user1Name : profile.user2Name;
    const creditor = debtInfo.whoOwesWhom === 'user1_owes_user2' ? profile.user2Name : profile.user1Name;

    const record: SettlementRecord = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      totalSettled: debtInfo.totalCoupleSpent,
      payerName: debtor,
      receiverName: creditor,
      amount: debtInfo.debtAmount,
      notes,
    };

    setSettlementHistory(prev => [record, ...prev]);

    // Insert a compensating balancing transaction
    const balancingTx: Transaction = {
      id: Date.now().toString(),
      concepto: `Liquidación de cuentas (${debtor} → ${creditor})`,
      descripcion: notes || 'Saldado de balance en común',
      monto: debtInfo.debtAmount,
      moneda: profile.currency || 'ARS',
      categoria: 'Otros Gastos',
      subcategoria: 'Liquidación',
      fecha: new Date().toISOString().split('T')[0],
      tipo: 'individual',
      pagadoPor: debtInfo.whoOwesWhom === 'user1_owes_user2' ? 'user1' : 'user2',
      metodoPago: 'Transferencia',
    };

    setTransactions(prev => [balancingTx, ...prev]);
    showToast('¡Cuentas saldadas y registradas con éxito!', 'success');
  };

  const updateBudgetsWithTimestamp = (nextBudgets: Budgets) => {
    setBudgets({
      ...nextBudgets,
      categories: nextBudgets?.categories || {},
      subcategories: nextBudgets?.subcategories || {},
      updatedAt: Date.now(),
    });
  };

  // Goals Handlers
  const handleAddGoal = (goalData: Omit<Goal, 'id' | 'createdAt'>): Goal => {
    const now = Date.now();
    const newGoal: Goal = {
      ...goalData,
      id: 'goal-' + now,
      createdAt: now,
      updatedAt: now,
    };
    setGoals(prev => [newGoal, ...prev]);
    showToast(`Caja de meta "${newGoal.nombre}" creada con éxito`, 'success');
    return newGoal;
  };

  const handleUpdateGoal = (id: string, updated: Partial<Goal>) => {
    const now = Date.now();
    setGoals(prev => prev.map(g => (g.id === id ? { ...g, ...updated, updatedAt: now } : g)));
    showToast('Caja de meta actualizada', 'success');
  };

  const handleDeleteGoal = (id: string) => {
    const now = Date.now();
    setGoals(prev => prev.map(g => (g.id === id ? { ...g, deletedAt: now, updatedAt: now } : g)));
    showToast('Caja de meta eliminada', 'info');
  };

  // ─── Handlers de Vencimientos ─────────────────────────────────────────────────

  const handleAddVencimiento = (v: Omit<Vencimiento, 'id'>) => {
    const now = Date.now();
    const newV: Vencimiento = { ...v, id: 'venc-' + now, updatedAt: now };
    setVencimientos(prev => [...prev, newV].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
    showToast(`Vencimiento "${v.title}" agregado`, 'success');
  };

  const handleMarkVencimientoPaid = (id: string) => {
    const now = Date.now();
    setVencimientos(prev => prev.map(v => {
      if (v.id !== id) return v;
      // Si es recurrente, avanzar al próximo mes en lugar de eliminar
      if (v.isRecurring) {
        const next = new Date(v.dueDate);
        next.setMonth(next.getMonth() + 1);
        const pad = (n: number) => n.toString().padStart(2, '0');
        const nextDate = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
        return { ...v, dueDate: nextDate, isPaid: false, updatedAt: now };
      }
      return { ...v, isPaid: true, paidAt: now, updatedAt: now };
    }));
    showToast('Vencimiento marcado como pagado ✓', 'success');
  };

  const handleDeleteVencimiento = (id: string) => {
    const now = Date.now();
    setVencimientos(prev => prev.map(v => (v.id === id ? { ...v, deletedAt: now, updatedAt: now } : v)));
    showToast('Vencimiento eliminado', 'info');
  };

  const syncVencimientosFromAlertItems = (nextItems: any[]) => {
    const now = Date.now();
    const converted = dueAlertItemsToVencimientos(nextItems);
    setVencimientos(prev => {
      const prevMap = new Map<string, Vencimiento>();
      prev.forEach(v => {
        if (v?.id) prevMap.set(v.id, v);
      });
      const nextIds = new Set(converted.map(v => v.id));

      const stripTs = (x: Vencimiento) => {
        const { updatedAt: _u, deletedAt: _d, ...rest } = x;
        return JSON.stringify(rest);
      };

      const result: Vencimiento[] = [];
      for (const nextV of converted) {
        const existing = prevMap.get(nextV.id);
        if (!existing) {
          result.push({ ...nextV, updatedAt: now });
        } else {
          const mergedItem: Vencimiento = {
            ...existing,
            ...nextV,
            deletedAt: undefined,
          };
          const changed = Boolean(existing.deletedAt) || stripTs(existing) !== stripTs(mergedItem);
          result.push({
            ...mergedItem,
            updatedAt: changed ? now : (existing.updatedAt || now),
          });
        }
      }

      for (const oldV of prev) {
        if (!oldV?.id || nextIds.has(oldV.id)) continue;
        if (oldV.deletedAt) {
          result.push(oldV);
        } else {
          result.push({ ...oldV, deletedAt: now, updatedAt: now });
        }
      }

      return result.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    });
  };

  const handleExportData = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(transactions, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `gastoar_export_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast('Datos exportados exitosamente en formato JSON', 'success');
    } catch {
      showToast('Error al exportar datos', 'error');
    }
  };

  const handleAddContribution = (goalId: string, contribution: Omit<GoalContribution, 'id'>) => {
    const now = Date.now();
    setGoals(prev => prev.map(g => {
      if (g.id !== goalId) return g;
      const contribId = 'contrib-' + now;
      const newContrib: GoalContribution = {
        ...contribution,
        id: contribId,
      };
      const delta = contribution.tipo === 'retiro' ? -contribution.monto : contribution.monto;
      const nextAmount = Math.max(0, g.montoActual + delta);
      const isCompleted = g.montoObjetivo > 0 && nextAmount >= g.montoObjetivo;

      if (contribution.tipo === 'aporte') {
        if (isCompleted && !g.completada) {
          showToast(`🎉 ¡Felicitaciones! ¡Alcanzaste la meta "${g.nombre}"!`, 'success');
        } else {
          showToast(`Aporte registrado en "${g.nombre}"`, 'success');
        }
      } else {
        showToast(`Retiro / pago registrado en "${g.nombre}"`, 'info');
      }

      return {
        ...g,
        montoActual: nextAmount,
        completada: isCompleted,
        historial: [...(g.historial || []), newContrib],
        updatedAt: now,
      };
    }));
  };

  const handleGenerateNewCode = async (): Promise<string> => {
    const newCode = await requestUniqueAccountCode();
    setProfile(prev => ({ ...prev, accountCode: newCode, currentUser: 'user1' }));
    setPartnerConnected(false);
    if (currentUserAccount) {
      await handleUpdateAccount({ accountCode: newCode, accountType: currentUserAccount.accountType });
    }
    if (auth.currentUser?.uid && !isDemoMode) {
      await ensureOrSyncCoupleRoomInFirestore({
        accountCode: newCode,
        userUid: auth.currentUser.uid,
        userEmail: currentUserAccount?.email || auth.currentUser.email || '',
        userName: currentUserAccount?.name || profile.user1Name || 'Usuario',
        currentUserRole: 'user1',
        partnerName: profile.user2Name,
        sharedTransactions: sharedSyncRef.current.txs,
        settlementHistory: sharedSyncRef.current.settlements,
        sharedBudgets: sharedSyncRef.current.budgets,
        sharedGoals: sharedSyncRef.current.goals,
        sharedVencimientos: sharedSyncRef.current.vencimientos,
        forceWrite: true,
      }).catch(() => {});
    }
    showToast(`Nuevo código único asignado: ${newCode}`, 'success');
    return newCode;
  };

  const handleJoinAccount = async (code: string): Promise<{ success: boolean; error?: string }> => {
    const cleanCode = normalizeAccountCode(code);
    if (!cleanCode || cleanCode.length < 6) {
      const msg = 'Ingresá un código de cuenta compartida válido.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const currentNormalized = normalizeAccountCode(profile.accountCode);
    if (currentNormalized && cleanCode === currentNormalized) {
      const msg = 'Ese es tu propio código actual. Pedile a tu pareja el código de su perfil para vincularse.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const joinEmail = currentUserAccount?.email || auth.currentUser?.email || '';
    const joinName = currentUserAccount?.name || profile.user1Name || auth.currentUser?.displayName || 'Integrante';

    try {
      // 1. Primary lookup & join via Firestore (/parejas/{accountCode}) — works across any device/server
      let resolvedResult: {
        success: boolean;
        notFound?: boolean;
        error?: string;
        accountCode?: string;
        assignedRole?: 'user1' | 'user2';
        user1Name?: string;
        user2Name?: string;
        members?: CoupleRoomMember[];
        sharedTransactions?: Transaction[];
        settlementHistory?: SettlementRecord[];
        sharedBudgets?: Budgets;
        sharedGoals?: Goal[];
        sharedVencimientos?: Vencimiento[];
      } | null = null;

      if (auth.currentUser?.uid && !isDemoMode) {
        try {
          resolvedResult = await joinCoupleRoomInFirestore({
            targetCode: cleanCode,
            userUid: auth.currentUser.uid,
            userEmail: joinEmail,
            userName: joinName,
            currentAccountCode: currentNormalized,
          });
        } catch (fsErr) {
          console.warn('Firestore couple join notice:', fsErr);
        }
      }

      // 2. Fallback / mirror via Express API (/api/couple/join)
      if (!resolvedResult || !resolvedResult.success) {
        try {
          const res = await fetch('/api/couple/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              targetCode: cleanCode,
              email: joinEmail,
              userName: joinName,
              currentAccountCode: currentNormalized,
            }),
          });
          const contentType = res.headers.get('content-type') || '';
          const srvJson = contentType.includes('application/json') ? await res.json() : null;
          if (res.ok && srvJson?.success) {
            resolvedResult = srvJson;
          } else if (srvJson?.error && (!resolvedResult || resolvedResult.notFound)) {
            resolvedResult = { success: false, error: srvJson.error };
          }
        } catch (srvErr) {
          console.warn('Express couple join notice:', srvErr);
        }
      } else {
        // Firestore succeeded — mirror to Express in background
        fetch('/api/couple/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountCode: cleanCode,
            email: joinEmail,
            userName: joinName,
            currentUserRole: resolvedResult.assignedRole || 'user2',
            partnerName: resolvedResult.user1Name || profile.user2Name,
            sharedTransactions: resolvedResult.sharedTransactions || [],
            settlementHistory: resolvedResult.settlementHistory || [],
            sharedBudgets: resolvedResult.sharedBudgets,
            sharedGoals: resolvedResult.sharedGoals || [],
            sharedVencimientos: resolvedResult.sharedVencimientos || [],
          }),
        }).catch(() => {});
      }

      if (!resolvedResult?.success) {
        const errMsg = !auth.currentUser?.uid
          ? 'Tu sesión en la nube no está activa. Cerrá sesión, volvé a ingresar con tu correo o Google y reintentá vincular.'
          : (resolvedResult?.error ||
            'No encontramos una cuenta compartida con ese código. Verificá que esté bien escrito y que tu pareja haya iniciado sesión al menos una vez en la app.');
        showToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }

      const finalCode = resolvedResult.accountCode || cleanCode;
      const assignedRole: 'user1' | 'user2' = resolvedResult.assignedRole === 'user1' ? 'user1' : 'user2';
      const resolvedUser1Name: string = resolvedResult.user1Name || profile.user1Name || 'Titular 1';
      const resolvedUser2Name: string =
        resolvedResult.user2Name || joinName || profile.user2Name || 'Cuenta Compartida';

      // Merge shared ('pareja') transactions, settlements, budgets, goals & vencimientos
      applyCoupleRoomSnapshot({
        members: resolvedResult.members,
        user1Name: resolvedUser1Name,
        user2Name: resolvedUser2Name,
        sharedTransactions: resolvedResult.sharedTransactions,
        settlementHistory: resolvedResult.settlementHistory,
        sharedBudgets: resolvedResult.sharedBudgets,
        sharedGoals: resolvedResult.sharedGoals,
        sharedVencimientos: resolvedResult.sharedVencimientos,
      });

      const nextProfile: CoupleProfile = {
        ...profile,
        accountCode: finalCode,
        currentUser: assignedRole,
        user1Name: resolvedUser1Name,
        user2Name: resolvedUser2Name,
        defaultSplit: profile.defaultSplit === '100_user1' ? '50_50' : profile.defaultSplit,
      };
      setProfile(nextProfile);
      try {
        localStorage.setItem('control_gastos_profile_v3', JSON.stringify(nextProfile));
      } catch {}

      if (auth.currentUser?.uid && !isDemoMode) {
        syncAppStateToFirestore(auth.currentUser.uid, { profile: nextProfile }).catch(() => {});
      }

      if (currentUserAccount) {
        const nextAccount: UserAccount = {
          ...currentUserAccount,
          accountCode: finalCode,
          accountType: 'pareja',
          partnerName: assignedRole === 'user2' ? resolvedUser1Name : resolvedUser2Name,
          updatedAt: Date.now(),
        };
        setCurrentUserAccount(nextAccount);
        localStorage.setItem('control_gastos_account_v1', JSON.stringify(nextAccount));
        if (auth.currentUser?.uid && !isDemoMode) {
          syncUserProfileToFirestore(auth.currentUser.uid, nextAccount).catch(() => {});
        }
      }

      const members = Array.isArray(resolvedResult.members) ? resolvedResult.members : [];
      setPartnerConnected(members.length >= 2 || assignedRole === 'user2');
      setIsCoupleModalOpen(false);
      const partnerDisplay = assignedRole === 'user2' ? resolvedUser1Name : resolvedUser2Name;
      showToast(`¡Cuenta vinculada con ${partnerDisplay} en sala ${finalCode}!`, 'success');
      return { success: true };
    } catch (err) {
      console.warn('Error joining couple room:', err);
      const errMsg = 'Error de conexión al vincular las cuentas. Intentá nuevamente.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  const handleImportData = (data: { transactions: Transaction[]; profile: CoupleProfile }) => {
    if (data.transactions) setTransactions(data.transactions);
    if (data.profile) setProfile(data.profile);
  };

  // Profile Modal Updates
  const handleUpdateAccount = async (updates: Partial<UserAccount>) => {
    const baseAccount: UserAccount = currentUserAccount || {
      id: auth.currentUser?.uid || `acc-${Date.now()}`,
      email: (auth.currentUser?.email || '').trim().toLowerCase() || 'usuario@gastoar.com',
      name: updates.name || auth.currentUser?.displayName || profile.user1Name || 'Usuario',
      accountType: updates.accountType || (profile.defaultSplit === '100_user1' ? 'individual' : 'pareja'),
      accountCode: normalizeAccountCode(profile.accountCode) || generateUniqueLocalCode('COMPARTIDA'),
      currency: profile.currency || 'ARS',
      createdAt: Date.now(),
    };

    const normalizedCode = updates.accountCode ? normalizeAccountCode(updates.accountCode) : undefined;
    const trimmedPartnerUpdate =
      updates.partnerName !== undefined ? updates.partnerName.trim() : undefined;
    const hasRealPartnerUpdate = Boolean(
      trimmedPartnerUpdate && !isGenericPartnerName(trimmedPartnerUpdate),
    );
    const updated: UserAccount = {
      ...baseAccount,
      ...updates,
      ...(hasRealPartnerUpdate && !updates.accountType ? { accountType: 'pareja' } : {}),
      ...(normalizedCode ? { accountCode: normalizedCode } : {}),
      updatedAt: Date.now(),
    };
    setCurrentUserAccount(updated);
    localStorage.setItem('control_gastos_account_v1', JSON.stringify(updated));

    setProfile(prev => {
      const role = prev.currentUser || 'user1';
      if (role === 'user2') {
        const nextU2 = updated.name || prev.user2Name;
        const nextU1 =
          trimmedPartnerUpdate &&
          !isGenericPartnerName(trimmedPartnerUpdate) &&
          trimmedPartnerUpdate.toLowerCase() !== nextU2.trim().toLowerCase()
            ? trimmedPartnerUpdate
            : prev.user1Name;
        return {
          ...prev,
          user1Name: nextU1,
          user2Name: nextU2,
          accountCode: updated.accountCode || prev.accountCode,
          currency: updated.currency || prev.currency,
        };
      }
      const nextU1 = updated.name || prev.user1Name;
      const nextU2 =
        trimmedPartnerUpdate &&
        !isGenericPartnerName(trimmedPartnerUpdate) &&
        trimmedPartnerUpdate.toLowerCase() !== nextU1.trim().toLowerCase()
          ? trimmedPartnerUpdate
          : prev.user2Name;
      return {
        ...prev,
        user1Name: nextU1,
        user2Name: nextU2,
        accountCode: updated.accountCode || prev.accountCode,
        currency: updated.currency || prev.currency,
        defaultSplit:
          prev.defaultSplit === '100_user1' && hasRealPartnerUpdate
            ? '50_50'
            : prev.defaultSplit,
      };
    });

    if (auth.currentUser?.uid && !isDemoMode) {
      syncUserProfileToFirestore(auth.currentUser.uid, updated).catch((err) => {
        console.warn('Could not sync user profile to Firestore:', err);
      });
    }

    try {
      await fetch('/api/auth/update-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: updated.email,
          updates: {
            ...updates,
            name: updated.name,
            lastName: updated.lastName,
            phone: updated.phone,
            partnerName: updated.partnerName,
            currency: updated.currency,
            accountType: updated.accountType,
            ...(normalizedCode ? { accountCode: normalizedCode } : {}),
          },
        }),
      });
    } catch (err) {
      console.warn('Could not sync account update to server:', err);
    }

    showToast('Datos de cuenta actualizados y guardados en la nube', 'success');
  };

  const handleUpdateCoupleProfile = (newProf: Partial<CoupleProfile>) => {
    const role = newProf.currentUser || profile.currentUser || 'user1';
    const nextU1 = (newProf.user1Name !== undefined ? newProf.user1Name : profile.user1Name).trim() || 'Titular 1';
    const rawU2 = (newProf.user2Name !== undefined ? newProf.user2Name : profile.user2Name).trim() || 'Cuenta Compartida';
    const nextU2 = rawU2.toLowerCase() === nextU1.toLowerCase() ? 'Cuenta Compartida' : rawU2;

    setProfile(prev => ({
      ...prev,
      ...newProf,
      user1Name: nextU1,
      user2Name: nextU2,
    }));

    const editedPartnerName = role === 'user2' ? nextU1 : nextU2;
    const editedSelfName = role === 'user2' ? nextU2 : nextU1;
    if (currentUserAccount) {
      const hasRealPartner = !isGenericPartnerName(editedPartnerName);
      const nextAccount: UserAccount = {
        ...currentUserAccount,
        ...(editedSelfName && !isGenericPartnerName(editedSelfName) ? { name: editedSelfName } : {}),
        ...(hasRealPartner
          ? {
              partnerName: editedPartnerName,
              accountType: 'pareja',
            }
          : {}),
        ...(newProf.currency ? { currency: newProf.currency } : {}),
        updatedAt: Date.now(),
      };
      setCurrentUserAccount(nextAccount);
      try {
        localStorage.setItem('control_gastos_account_v1', JSON.stringify(nextAccount));
      } catch {}
      if (auth.currentUser?.uid && !isDemoMode) {
        syncUserProfileToFirestore(auth.currentUser.uid, nextAccount).catch(() => {});
      }
      if (hasRealPartner) {
        fetch('/api/auth/update-account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: nextAccount.email,
            updates: {
              name: nextAccount.name,
              partnerName: nextAccount.partnerName,
              accountType: nextAccount.accountType,
              currency: nextAccount.currency,
            },
          }),
        }).catch(() => {});
      }
    }
  };

  const handleApplyDiscountCode = (code: string) => {
    showToast(`¡Código "${code}" aplicado con 20% de descuento en suscripciones!`, 'success');
  };

  const handleLinkCoupleCode = async (code: string): Promise<{ success: boolean; error?: string }> => {
    return await handleJoinAccount(code);
  };

  // Auth Handlers (Cloud-enabled for seamless Mobile <-> PC sync)
  const handleLogin = async (
    email: string,
    password?: string,
    options?: { biometricVerified?: boolean },
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      setCloudSyncStatus('syncing');
      const cleanInput = email.trim();
      const cleanEmail = cleanInput.toLowerCase();

      // Firebase Auth es la fuente de verdad para cuentas nuevas. A diferencia
      // del archivo temporal de Vercel, funciona igual desde cualquier equipo.
      if (!options?.biometricVerified) {
        try {
          const firebaseUser = await loginWithEmailFirebase(cleanEmail, password || '');
        const savedProfile = await getUserProfileFromFirestore(firebaseUser.uid);
        const cloudState = await getAppStateFromFirestore(firebaseUser.uid);
        const now = Date.now();
        const acc: UserAccount = savedProfile
          ? {
              ...savedProfile,
              accountCode:
                savedProfile.accountCode && !isPlaceholderAccountCode(savedProfile.accountCode, savedProfile.email)
                  ? normalizeAccountCode(savedProfile.accountCode)
                  : await requestUniqueAccountCode(),
            }
          : {
              id: firebaseUser.uid,
              email: firebaseUser.email || cleanEmail,
              name: firebaseUser.displayName || cleanEmail.split('@')[0],
              accountType: 'individual',
              accountCode: await requestUniqueAccountCode(),
              currency: 'ARS',
              createdAt: now,
            };
        if (!savedProfile || isPlaceholderAccountCode(savedProfile.accountCode, savedProfile.email)) {
          syncUserProfileToFirestore(firebaseUser.uid, acc).catch(() => {});
        }
        // Hydrate the account before enabling the cloud sync effects.
        // If Firestore has no state yet, start from a completely clean account.
        const state = cloudState || {};
        let hydratedCategoryMap: CategoryMap = DEFAULT_CATEGORY_MAP;
        let didMigrateHydratedMap = false;
        let migratedHydratedBudgets: Budgets | undefined;

        if (state.categoryMap && Object.keys(state.categoryMap as object).length > 0) {
          const migrated = migrateLegacyCategoryData(
            state.categoryMap as CategoryMap,
            state.budgets && typeof state.budgets === 'object' ? (state.budgets as Budgets) : undefined
          );
          hydratedCategoryMap = migrated.categoryMap;
          didMigrateHydratedMap = migrated.didMigrate;
          migratedHydratedBudgets = migrated.budgets;
          setCategoryMap(hydratedCategoryMap);
        } else {
          setCategoryMap(DEFAULT_CATEGORY_MAP);
        }
        const rawHydratedTxs = Array.isArray(state.transactions)
          ? (state.transactions as Transaction[])
          : [];
        const txHydratedMigrated = migrateTransactionsCategories(rawHydratedTxs, hydratedCategoryMap);
        setTransactions(txHydratedMigrated.transactions);
        setFavoriteCategories(Array.isArray(state.favoriteCategories) ? state.favoriteCategories as string[] : []);
        setFavoriteSubcategories(Array.isArray(state.favoriteSubcategories) ? state.favoriteSubcategories as string[] : []);
        setFavoritePaymentMethods(Array.isArray(state.favoritePaymentMethods) ? state.favoritePaymentMethods as PaymentMethod[] : []);
        setFavoriteCards(Array.isArray(state.favoriteCards) ? state.favoriteCards as string[] : []);
        setCategoryAliases(
          state.categoryAliases && typeof state.categoryAliases === 'object'
            ? (state.categoryAliases as Record<string, string>)
            : {}
        );
        setCategoryColors(
          state.categoryColors && Object.keys(state.categoryColors as object).length > 0
            ? {
                ...(state.categoryColors as CategoryColors),
                ...DEFAULT_CATEGORY_COLORS,
              }
            : DEFAULT_CATEGORY_COLORS,
        );
        if (migratedHydratedBudgets || (state.budgets && typeof state.budgets === 'object')) {
          const rawHydratedBudgets = migratedHydratedBudgets || (state.budgets as Budgets);
          const sanitizedHydrated = sanitizeBudgetCategories(
            rawHydratedBudgets.categories,
            rawHydratedBudgets.subcategories,
            hydratedCategoryMap
          );
          const cleanHydratedBudgets: Budgets = {
            ...rawHydratedBudgets,
            categories: sanitizedHydrated.categories,
          };
          setBudgets(cleanHydratedBudgets);
          if (didMigrateHydratedMap || sanitizedHydrated.didClean || txHydratedMigrated.didMigrate) {
            syncAppStateToFirestore(firebaseUser.uid, {
              ...(txHydratedMigrated.didMigrate ? { transactions: txHydratedMigrated.transactions } : {}),
              categoryMap: hydratedCategoryMap,
              budgets: cleanHydratedBudgets,
              categoryCatalogVersion: CATEGORY_CATALOG_VERSION,
            }).catch(() => {});
            if (didMigrateHydratedMap || sanitizedHydrated.didClean) {
              syncBudgetsToFirestore(firebaseUser.uid, cleanHydratedBudgets).catch(() => {});
            }
          }
        } else {
          setBudgets({ categories: {}, subcategories: {} });
          if (txHydratedMigrated.didMigrate) {
            syncAppStateToFirestore(firebaseUser.uid, {
              transactions: txHydratedMigrated.transactions,
              categoryCatalogVersion: CATEGORY_CATALOG_VERSION,
            }).catch(() => {});
          }
        }
        setProfile(
          state.profile
            ? {
                ...(state.profile as CoupleProfile),
                accountCode: isPlaceholderAccountCode((state.profile as CoupleProfile).accountCode, acc.email)
                  ? acc.accountCode
                  : normalizeAccountCode((state.profile as CoupleProfile).accountCode),
              }
            : {
                user1Name: acc.name,
                user2Name: acc.partnerName || 'Cuenta Compartida',
                currentUser: 'user1',
                currency: acc.currency || 'ARS',
                defaultSplit: acc.accountType === 'individual' ? '100_user1' : '50_50',
                accountCode: acc.accountCode,
              },
        );
        setSettlementHistory(
          Array.isArray(state.settlementHistory)
            ? state.settlementHistory as SettlementRecord[]
            : [],
        );
        setGoals(
          Array.isArray(state.goals)
            ? state.goals as Goal[]
            : [],
        );
        if (Array.isArray(state.subscriptions) && state.subscriptions.length > 0) {
          setSubscriptions(state.subscriptions as UserSubscription[]);
        }
        setVencimientos(
          Array.isArray(state.vencimientos)
            ? state.vencimientos as Vencimiento[]
            : readScopedStorage<Vencimiento[]>('gastoar_vencimientos_v1', firebaseUser.uid, []),
        );

        latestCoupleRoomRef.current = null;
        isInitialCloudLoadDone.current = false;
        setCurrentUserAccount(acc);
        localStorage.setItem('control_gastos_account_v1', JSON.stringify(acc));
        setIsAdmin(false);
        setIsDemoMode(false);
        setIsAuthenticated(true);
        localStorage.setItem('control_gastos_is_authenticated', 'true');
        localStorage.setItem('control_gastos_is_admin', 'false');
        localStorage.setItem('control_gastos_is_demo', 'false');
        setCloudSyncStatus('synced');
        markSessionUnlocked();
        setIsAppLocked(false);
        showToast('¡Sesión iniciada! Tus datos se están sincronizando desde la nube ☁️', 'success');
        return { success: true };
      } catch (firebaseError: any) {
        // Se conserva el camino heredado sólo para cuentas creadas antes de la
        // migración; las cuentas nuevas no dependen de él.
        if (!['auth/user-not-found', 'auth/invalid-credential'].includes(firebaseError?.code)) {
          return { success: false, error: 'No se pudo iniciar sesión. Revisá el correo y la contraseña.' };
        }
      }
      }

      let json: any = null;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanInput, password }),
        });

        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          json = await res.json();
        } else {
          console.warn('Non-JSON response from /api/auth/login:', res.status);
        }
      } catch (fetchErr) {
        console.warn('Network call to /api/auth/login failed:', fetchErr);
      }

      if (json && json.success && json.account) {
        const acc: UserAccount = json.account;
        setCurrentUserAccount(acc);
        localStorage.setItem('control_gastos_account_v1', JSON.stringify(acc));

        if (json.data) {
          const data = json.data;
          const demoTxIds = new Set(DEFAULT_TRANSACTIONS.map(t => t.id));
          const cleanTxs = Array.isArray(data.transactions)
            ? (data.transactions as Transaction[]).filter((t: any) => t && !demoTxIds.has(t.id) && !String(t.id).startsWith('tx-'))
            : [];
          const loginMigrated =
            data.categoryMap && Object.keys(data.categoryMap as object).length > 0
              ? migrateLegacyCategoryData(
                  data.categoryMap as CategoryMap,
                  data.budgets && typeof data.budgets === 'object' ? (data.budgets as Budgets) : undefined
                )
              : null;
          const loginEffectiveMap = loginMigrated?.categoryMap || data.categoryMap || DEFAULT_CATEGORY_MAP;
          const loginTxMigrated = migrateTransactionsCategories(cleanTxs, loginEffectiveMap);
          setTransactions(loginTxMigrated.transactions);
          if (loginMigrated) {
            setCategoryMap(loginMigrated.categoryMap);
          } else if (data.categoryMap) {
            setCategoryMap(data.categoryMap);
          }
          if (data.categoryColors) setCategoryColors(data.categoryColors);
          if (loginMigrated?.budgets) {
            setBudgets({
              ...loginMigrated.budgets,
              categories: sanitizeBudgetCategories(
                loginMigrated.budgets.categories,
                loginMigrated.budgets.subcategories,
                loginMigrated.categoryMap
              ).categories,
            });
          } else if (data.budgets) {
            setBudgets({
              ...data.budgets,
              categories: sanitizeBudgetCategories(
                data.budgets.categories,
                data.budgets.subcategories,
                loginMigrated?.categoryMap || DEFAULT_CATEGORY_MAP
              ).categories,
            });
          }
          if (data.profile) setProfile(data.profile);
          if (Array.isArray(data.settlementHistory)) setSettlementHistory(data.settlementHistory);
          if (Array.isArray(data.goals)) setGoals(data.goals);
          if (Array.isArray(data.subscriptions) && data.subscriptions.length > 0) {
            setSubscriptions(data.subscriptions);
          } else if (json.subscription) {
            setSubscriptions([json.subscription]);
          }
          const demoVencimientoIds = new Set(['v1', 'v2', 'v3', 'v4', 'v5']);
          const cleanVencs = Array.isArray(data.vencimientos)
            ? (data.vencimientos as Vencimiento[]).filter((v: any) => v && !demoVencimientoIds.has(v.id))
            : [];
          setVencimientos(cleanVencs);
        } else {
          // If server didn't have data, check if we already have local scoped transactions
          const ownerId = acc.id || acc.email;
          const localScopedTxs = readScopedStorage<Transaction[]>('control_gastos_tx_v5', ownerId, []);
          const demoTxIds = new Set(DEFAULT_TRANSACTIONS.map(t => t.id));
          const cleanLocal = localScopedTxs.filter(t => t && !demoTxIds.has(t.id) && !String(t.id).startsWith('tx-'));
          const resolvedProfile: CoupleProfile = {
            user1Name: acc.name,
            user2Name: acc.partnerName || 'Cuenta Compartida',
            currentUser: 'user1',
            currency: acc.currency || 'ARS',
            defaultSplit: acc.accountType === 'individual' ? '100_user1' : '50_50',
            accountCode: normalizeAccountCode(acc.accountCode) || generateUniqueLocalCode('COMPARTIDA'),
          };
          if (cleanLocal.length > 0) {
            setTransactions(cleanLocal);
            fetch('/api/sync/save', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: acc.email,
                accountCode: resolvedProfile.accountCode,
                data: { transactions: cleanLocal, profile: resolvedProfile }
              })
            }).catch(() => {});
          } else {
            clearPreviousSessionData();
          }
          setProfile(resolvedProfile);
        }

        setIsAdmin(false);
        setIsDemoMode(false);
        localStorage.setItem('control_gastos_is_admin', 'false');
        localStorage.setItem('control_gastos_is_demo', 'false');
        setIsAuthenticated(true);
        localStorage.setItem('control_gastos_is_authenticated', 'true');
        setCloudSyncStatus('synced');
        isInitialCloudLoadDone.current = true;

        // Sync profile to Firestore in background
        if (acc.id) {
          syncUserProfileToFirestore(acc.id, acc).catch(() => {});
        }

        markSessionUnlocked();
        setIsAppLocked(false);
        showToast('¡Sesión iniciada con éxito! Información sincronizada desde la nube ☁️', 'success');
        return { success: true };
      }

      // If server returned structured error (e.g. invalid password or user not found)
      if (json && !json.success && json.error) {
        setCloudSyncStatus('offline');
        // Check local storage before failing if account exists locally
        const savedAccountStr = localStorage.getItem('control_gastos_account_v1');
        if (savedAccountStr) {
          try {
            const savedAccount: UserAccount = JSON.parse(savedAccountStr);
            if (
              savedAccount.email.toLowerCase() === cleanEmail ||
              savedAccount.name.toLowerCase() === cleanEmail ||
              savedAccount.accountCode.toUpperCase() === cleanInput.toUpperCase()
            ) {
              if (savedAccount.password && password && savedAccount.password !== password) {
                return { success: false, error: 'Contraseña incorrecta. Por favor verificala.' };
              }
              setCurrentUserAccount(savedAccount);
              clearPreviousSessionData();
              setIsDemoMode(false);
              setIsAuthenticated(true);
              localStorage.setItem('control_gastos_is_authenticated', 'true');
              localStorage.setItem('control_gastos_is_demo', 'false');
              showToast('¡Sesión iniciada con tu cuenta guardada localmente!', 'success');
              return { success: true };
            }
          } catch {}
        }
        return { success: false, error: json.error };
      }

      // Fallback local login if server offline or returned non-JSON
      const savedAccountStr = localStorage.getItem('control_gastos_account_v1');
      if (savedAccountStr) {
        try {
          const savedAccount: UserAccount = JSON.parse(savedAccountStr);
          if (
            savedAccount.email.toLowerCase() === cleanEmail ||
            savedAccount.name.toLowerCase() === cleanEmail ||
            savedAccount.accountCode.toUpperCase() === cleanInput.toUpperCase()
          ) {
            if (savedAccount.password && password && savedAccount.password !== password) {
              return { success: false, error: 'Contraseña incorrecta. Por favor verificala.' };
            }
            setCurrentUserAccount(savedAccount);
            clearPreviousSessionData();
            setIsDemoMode(false);
            setIsAuthenticated(true);
            localStorage.setItem('control_gastos_is_authenticated', 'true');
            localStorage.setItem('control_gastos_is_demo', 'false');
            showToast('¡Sesión iniciada en modo local!', 'success');
            return { success: true };
          }
        } catch {}
      }

      return {
        success: false,
        error: 'No se encontró ninguna cuenta con este correo o usuario. Seleccioná "Crear Cuenta" o ingresá en "Modo Demo".',
      };
    } catch (err: any) {
      console.error('Error logging in:', err);
      return { success: false, error: 'No se pudo conectar al servidor. Podés ingresar en Modo Demo.' };
    }
  };

  /**
   * Put the client in a guaranteed clean state before entering a real account.
   * This is intentionally separate from Demo mode: a real account must never
   * reuse the demo/unscoped localStorage keys.
   */
  const clearPreviousSessionData = () => {
    latestCoupleRoomRef.current = null;
    setTransactions([]);
    setGoals([]);
    setSettlementHistory([]);
    setVencimientos([]);
    setBudgets({ categories: {}, subcategories: {} });
    setCategoryMap(DEFAULT_CATEGORY_MAP);
    setCategoryColors(DEFAULT_CATEGORY_COLORS);
    setFavoriteCategories([]);
    setFavoriteSubcategories([]);
    setFavoritePaymentMethods([]);
    setFavoriteCards([]);
    setProfile(DEFAULT_COUPLE_PROFILE);
    setSubscriptions([]);

    const emptyValues: Record<string, unknown> = {
      'control_gastos_tx_v5': [],
      'control_gastos_budgets_v5': { categories: {}, subcategories: {} },
      'control_gastos_goals_v1': [],
      'control_gastos_settlements_v3': [],
      'control_gastos_card_alerts_v2': [],
      'gastoar_vencimientos_alerts_v5': [],
      'gastoar_vencimientos_alerts_v4': [],
      'gastoar_vencimientos_alerts_v3': [],
    };

    Object.entries(emptyValues).forEach(([key, value]) => {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    });

    // Remove disposable demo-only global data so it cannot be mistaken for
    // real account data during a session transition. A later explicit Demo
    // entry recreates these values through handleGuestDemo().
    [
      'control_gastos_tx_v5',
      'control_gastos_budgets_v5',
      'control_gastos_goals_v1',
      'control_gastos_settlements_v3',
      'gastoar_vencimientos_v1',
      'control_gastos_profile_v3',
      'control_gastos_subscriptions_v1',
    ].forEach((key) => {
      try { localStorage.removeItem(key); } catch {}
    });

    localStorage.setItem('control_gastos_is_demo', 'false');
    localStorage.setItem('control_gastos_is_admin', 'false');
  };

  const handleRegister = async (data: {
    name: string;
    lastName?: string;
    phone?: string;
    email: string;
    password?: string;
    accountType: 'pareja' | 'individual';
    partnerName?: string;
    currency?: string;
    accountCode?: string;
    selectedPlanId?: SubscriptionPlanId;
    emailVerified?: boolean;
  }): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = data.email.trim().toLowerCase();
    try {
      setCloudSyncStatus('syncing');

      if (!data.password) {
        return { success: false, error: 'Ingresá una contraseña para crear tu cuenta.' };
      }

      // Guard onAuthStateChanged so registering from Mobile or Desktop never races with Firestore profile write
      try {
        sessionStorage.setItem('gastoar_pending_reg_email', cleanEmail);
      } catch {}

      const today = new Date();
      const trialEnd = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
      const chosenPlan = SUBSCRIPTION_PLANS.find(p => p.id === (data.selectedPlanId || (data.accountType === 'individual' ? 'individual' : 'pareja'))) || SUBSCRIPTION_PLANS[1];

      const requestedCode = normalizeAccountCode(data.accountCode);
      const uniqueAccountCode =
        requestedCode && !isPlaceholderAccountCode(requestedCode, cleanEmail)
          ? requestedCode
          : await requestUniqueAccountCode();

      let firebaseUser = auth.currentUser;
      const alreadyRegisteredSameUser =
        firebaseUser && firebaseUser.email?.toLowerCase() === cleanEmail;

      if (!alreadyRegisteredSameUser) {
        try {
          firebaseUser = await registerWithEmailFirebase(cleanEmail, data.password, data.name.trim(), data.lastName?.trim());
        } catch (firebaseError: any) {
          if (firebaseError?.code === 'auth/email-already-in-use') {
            return { success: false, error: 'Ya existe una cuenta con este correo. Elegí “Iniciar sesión”.' };
          }
          return { success: false, error: 'No se pudo crear la cuenta. Intentá nuevamente.' };
        }
      }

      if (!firebaseUser) {
        return { success: false, error: 'No se pudo completar el registro en Firebase.' };
      }

      const cleanPartnerName = data.partnerName ? data.partnerName.trim() : undefined;
      const cleanLastName = data.lastName ? data.lastName.trim() : undefined;
      const cleanPhone = data.phone ? data.phone.trim() : undefined;

      const initialSub: UserSubscription = {
        id: 'sub-' + Date.now(),
        userId: firebaseUser.uid,
        userEmail: cleanEmail,
        userName: `${data.name.trim()}${cleanLastName ? ' ' + cleanLastName : ''}`,
        ...(cleanPartnerName ? { partnerName: cleanPartnerName } : {}),
        accountCode: uniqueAccountCode,
        planId: chosenPlan.id,
        planName: chosenPlan.name,
        status: 'trial',
        billingCycle: 'monthly',
        pricePaid: 0,
        currency: data.currency || 'ARS',
        paymentMethod: 'Mercado Pago',
        startDate: today.toISOString().split('T')[0],
        trialEndsDate: trialEnd.toISOString().split('T')[0],
        trialDaysGranted: 15,
        autoRenew: true,
        createdAt: Date.now(),
        notes: 'Período de prueba de 15 días concedido al registrarse.',
      };

      const cleanProfile: CoupleProfile = {
        accountCode: uniqueAccountCode,
        user1Name: data.name.trim(),
        user2Name: data.accountType === 'individual' ? 'Fondo Ahorro' : (cleanPartnerName || 'Cuenta Compartida'),
        currentUser: 'user1',
        currency: data.currency || 'ARS',
        defaultSplit: data.accountType === 'individual' ? '100_user1' : '50_50',
      };

      const payload = {
        name: data.name.trim(),
        lastName: cleanLastName,
        phone: cleanPhone,
        email: cleanEmail,
        password: data.password,
        accountType: data.accountType,
        partnerName: cleanPartnerName,
        currency: data.currency || 'ARS',
        accountCode: uniqueAccountCode,
        selectedPlanId: chosenPlan.id,
        initialData: {
          transactions: [],
          categoryMap: DEFAULT_CATEGORY_MAP,
          categoryColors: DEFAULT_CATEGORY_COLORS,
          budgets: { categories: {}, subcategories: {} },
          profile: cleanProfile,
          settlementHistory: [],
          goals: [],
          subscriptions: [initialSub],
          vencimientos: [],
        },
      };

      // Register with server first so any server-enforced unique accountCode becomes authoritative everywhere
      let authoritativeCode = uniqueAccountCode;
      try {
        const srvRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const ct = srvRes.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const srvJson = await srvRes.json();
          if (srvJson?.account?.accountCode) {
            authoritativeCode = normalizeAccountCode(srvJson.account.accountCode);
          }
        }
        if (srvRes.status === 409) {
          await fetch('/api/auth/update-account', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: cleanEmail,
              updates: {
                id: firebaseUser.uid,
                name: data.name.trim(),
                lastName: cleanLastName,
                phone: cleanPhone,
                partnerName: cleanPartnerName,
                accountType: data.accountType,
                currency: data.currency || 'ARS',
                selectedPlanId: chosenPlan.id,
                ...(authoritativeCode ? { accountCode: authoritativeCode } : {}),
              },
            }),
          }).catch(() => {});
        }
      } catch (srvErr) {
        console.warn('Server registration sync notice:', srvErr);
      }

      initialSub.accountCode = authoritativeCode;
      cleanProfile.accountCode = authoritativeCode;
      payload.accountCode = authoritativeCode;
      payload.initialData.profile = cleanProfile;
      payload.initialData.subscriptions = [initialSub];

      const newAcc: UserAccount = {
        id: firebaseUser.uid,
        email: cleanEmail,
        name: data.name.trim(),
        lastName: cleanLastName,
        phone: cleanPhone,
        accountType: data.accountType,
        partnerName: cleanPartnerName,
        currency: data.currency || 'ARS',
        accountCode: authoritativeCode,
        selectedPlanId: chosenPlan.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        emailVerified: Boolean(data.emailVerified ?? firebaseUser.emailVerified),
      };

      // Sync to Firestore resiliently so transient cloud issues never drop local/server profile persistence
      await Promise.allSettled([
        syncUserProfileToFirestore(firebaseUser.uid, newAcc),
        syncAppStateToFirestore(firebaseUser.uid, payload.initialData),
        ensureOrSyncCoupleRoomInFirestore({
          accountCode: authoritativeCode,
          userUid: firebaseUser.uid,
          userEmail: cleanEmail,
          userName: data.name.trim(),
          currentUserRole: 'user1',
          partnerName: cleanPartnerName,
          sharedTransactions: [],
          settlementHistory: [],
          forceWrite: true,
        }),
      ]);

      // Reset prior session/demo caches BEFORE hydrating the new account
      clearPreviousSessionData();

      setCurrentUserAccount(newAcc);
      localStorage.setItem('control_gastos_account_v1', JSON.stringify(newAcc));

      try {
        localStorage.removeItem('gastoar_pending_reg_draft_v1');
      } catch {}

      try {
        const knownStr = localStorage.getItem('control_gastos_known_accounts_v1');
        const known = knownStr ? JSON.parse(knownStr) : {};
        known[cleanEmail] = {
          email: cleanEmail,
          name: data.name.trim(),
          lastName: cleanLastName || '',
          phone: cleanPhone || '',
          accountCode: authoritativeCode,
          createdAt: Date.now(),
        };
        localStorage.setItem('control_gastos_known_accounts_v1', JSON.stringify(known));
      } catch {}

      setProfile(cleanProfile);
      setSubscriptions([initialSub]);

      setIsAdmin(false);
      setIsDemoMode(false);
      localStorage.setItem('control_gastos_is_admin', 'false');
      localStorage.setItem('control_gastos_is_demo', 'false');

      setIsAuthenticated(true);
      localStorage.setItem('control_gastos_is_authenticated', 'true');
      setCloudSyncStatus('synced');
      isInitialCloudLoadDone.current = true;
      setActiveTab('dashboard');
      markSessionUnlocked();
      setIsAppLocked(false);

      showToast('¡Cuenta creada y sincronizada en la nube con 15 días de prueba gratis! ☁️', 'success');
      return { success: true };
    } catch (err: any) {
      console.error('Error registering:', err);
      return { success: false, error: 'Error al registrar la cuenta. Verificá tus datos e intentá nuevamente.' };
    } finally {
      try {
        sessionStorage.removeItem('gastoar_pending_reg_email');
      } catch {}
    }
  };

  const handleGoogleLogin = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      setCloudSyncStatus('syncing');
      const user = await signInWithGoogle();
      if (!user || !user.email) {
        return { success: false, error: 'No se pudo completar el inicio de sesión con Google.' };
      }

      const email = user.email.toLowerCase();
      const name = user.displayName || email.split('@')[0];

      // 1. Check if this Google account already exists in Firestore or Express DB
      const [existingFirestoreProfile, existingCloudState] = await Promise.all([
        getUserProfileFromFirestore(user.uid).catch(() => null),
        getAppStateFromFirestore(user.uid).catch(() => null),
      ]);

      let existingServerAcc: UserAccount | null = null;
      let existingServerData: any = null;
      if (!existingFirestoreProfile) {
        try {
          const srvRes = await fetch(`/api/sync/load?email=${encodeURIComponent(email)}`);
          if (srvRes.ok) {
            const ct = srvRes.headers.get('content-type') || '';
            if (ct.includes('application/json')) {
              const srvJson = await srvRes.json();
              if (srvJson?.account) existingServerAcc = srvJson.account;
              if (srvJson?.data) existingServerData = srvJson.data;
            }
          }
        } catch {}
      }

      const knownExistingAcc = existingFirestoreProfile || existingServerAcc;

      if (knownExistingAcc) {
        const resolvedCode = isPlaceholderAccountCode(knownExistingAcc.accountCode, email)
          ? await requestUniqueAccountCode()
          : normalizeAccountCode(knownExistingAcc.accountCode);

        const acc: UserAccount = {
          ...knownExistingAcc,
          id: user.uid,
          email,
          name: knownExistingAcc.name || name,
          accountCode: resolvedCode,
          updatedAt: Date.now(),
        };

        const state = existingCloudState || existingServerData || {};
        clearPreviousSessionData();
        let googleCategoryMap: CategoryMap = DEFAULT_CATEGORY_MAP;
        let googleDidMigrate = false;
        let googleMigratedBudgets: Budgets | undefined;

        if (state.categoryMap && Object.keys(state.categoryMap as object).length > 0) {
          const migrated = migrateLegacyCategoryData(
            state.categoryMap as CategoryMap,
            state.budgets && typeof state.budgets === 'object' ? (state.budgets as Budgets) : undefined
          );
          googleCategoryMap = migrated.categoryMap;
          googleDidMigrate = migrated.didMigrate;
          googleMigratedBudgets = migrated.budgets;
          setCategoryMap(googleCategoryMap);
        } else {
          setCategoryMap(DEFAULT_CATEGORY_MAP);
        }
        const rawGoogleTxs = Array.isArray(state.transactions) ? (state.transactions as Transaction[]) : [];
        const googleTxMigrated = migrateTransactionsCategories(rawGoogleTxs, googleCategoryMap);
        setTransactions(googleTxMigrated.transactions);
        setFavoriteCategories(Array.isArray(state.favoriteCategories) ? state.favoriteCategories as string[] : []);
        setFavoriteSubcategories(Array.isArray(state.favoriteSubcategories) ? state.favoriteSubcategories as string[] : []);
        setFavoritePaymentMethods(Array.isArray(state.favoritePaymentMethods) ? state.favoritePaymentMethods as PaymentMethod[] : []);
        setFavoriteCards(Array.isArray(state.favoriteCards) ? state.favoriteCards as string[] : []);
        setCategoryAliases(
          state.categoryAliases && typeof state.categoryAliases === 'object'
            ? (state.categoryAliases as Record<string, string>)
            : {}
        );
        setCategoryColors(
          state.categoryColors && Object.keys(state.categoryColors as object).length > 0
            ? { ...(state.categoryColors as CategoryColors), ...DEFAULT_CATEGORY_COLORS }
            : DEFAULT_CATEGORY_COLORS,
        );
        if (googleMigratedBudgets || (state.budgets && typeof state.budgets === 'object')) {
          const rawGoogleBudgets = googleMigratedBudgets || (state.budgets as Budgets);
          const sanitizedGoogle = sanitizeBudgetCategories(
            rawGoogleBudgets.categories,
            rawGoogleBudgets.subcategories,
            googleCategoryMap
          );
          const cleanGoogleBudgets: Budgets = {
            ...rawGoogleBudgets,
            categories: sanitizedGoogle.categories,
          };
          setBudgets(cleanGoogleBudgets);
          if (googleDidMigrate || sanitizedGoogle.didClean || googleTxMigrated.didMigrate) {
            syncAppStateToFirestore(user.uid, {
              ...(googleTxMigrated.didMigrate ? { transactions: googleTxMigrated.transactions } : {}),
              categoryMap: googleCategoryMap,
              budgets: cleanGoogleBudgets,
              categoryCatalogVersion: CATEGORY_CATALOG_VERSION,
            }).catch(() => {});
            if (googleDidMigrate || sanitizedGoogle.didClean) {
              syncBudgetsToFirestore(user.uid, cleanGoogleBudgets).catch(() => {});
            }
          }
        } else {
          setBudgets({ categories: {}, subcategories: {} });
          if (googleTxMigrated.didMigrate) {
            syncAppStateToFirestore(user.uid, {
              transactions: googleTxMigrated.transactions,
              categoryCatalogVersion: CATEGORY_CATALOG_VERSION,
            }).catch(() => {});
          }
        }
        setSettlementHistory(Array.isArray(state.settlementHistory) ? state.settlementHistory as SettlementRecord[] : []);
        setGoals(Array.isArray(state.goals) ? state.goals as Goal[] : []);
        if (Array.isArray(state.subscriptions) && state.subscriptions.length > 0) {
          setSubscriptions(state.subscriptions as UserSubscription[]);
        }
        setVencimientos(Array.isArray(state.vencimientos) ? state.vencimientos as Vencimiento[] : []);

        const remoteProf = state.profile as CoupleProfile | undefined;
        setProfile({
          accountCode: resolvedCode,
          user1Name: remoteProf?.user1Name || acc.name,
          user2Name: remoteProf?.user2Name || acc.partnerName || 'Cuenta Compartida',
          currentUser: remoteProf?.currentUser || 'user1',
          currency: remoteProf?.currency || acc.currency || 'ARS',
          defaultSplit: remoteProf?.defaultSplit || (acc.accountType === 'individual' ? '100_user1' : '50_50'),
        });

        setCurrentUserAccount(acc);
        localStorage.setItem('control_gastos_account_v1', JSON.stringify(acc));
        if (!existingFirestoreProfile || isPlaceholderAccountCode(knownExistingAcc.accountCode, email)) {
          syncUserProfileToFirestore(user.uid, acc).catch(() => {});
        }
      } else {
        // Brand-new Google user -> assign unique account code + 15-day trial
        const freshCode = await requestUniqueAccountCode();
        const today = new Date();
        const trialEnd = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
        const initialSub: UserSubscription = {
          id: 'sub-' + Date.now(),
          userId: user.uid,
          userEmail: email,
          userName: name,
          accountCode: freshCode,
          planId: 'individual',
          planName: 'Plan Personal',
          status: 'trial',
          billingCycle: 'monthly',
          pricePaid: 0,
          currency: 'ARS',
          paymentMethod: 'Mercado Pago',
          startDate: today.toISOString().split('T')[0],
          trialEndsDate: trialEnd.toISOString().split('T')[0],
          trialDaysGranted: 15,
          autoRenew: true,
          createdAt: Date.now(),
          notes: 'Período de prueba de 15 días concedido al registrarse.',
        };
        const cleanProfile: CoupleProfile = {
          accountCode: freshCode,
          user1Name: name,
          user2Name: 'Cuenta Compartida',
          currentUser: 'user1',
          currency: 'ARS',
          defaultSplit: '100_user1',
        };
        const acc: UserAccount = {
          id: user.uid,
          email,
          name,
          accountType: 'individual',
          selectedPlanId: 'individual',
          accountCode: freshCode,
          currency: 'ARS',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          emailVerified: true,
        };

        try {
          await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: acc.name,
              email: acc.email,
              accountType: acc.accountType,
              currency: acc.currency,
              accountCode: freshCode,
              selectedPlanId: 'individual',
              initialData: {
                transactions: [],
                categoryMap: DEFAULT_CATEGORY_MAP,
                categoryColors: DEFAULT_CATEGORY_COLORS,
                budgets: { categories: {}, subcategories: {} },
                profile: cleanProfile,
                settlementHistory: [],
                goals: [],
                subscriptions: [initialSub],
                vencimientos: [],
              },
            }),
          });
        } catch {}

        await syncUserProfileToFirestore(user.uid, acc).catch(() => {});
        await syncAppStateToFirestore(user.uid, {
          transactions: [],
          categoryMap: DEFAULT_CATEGORY_MAP,
          categoryColors: DEFAULT_CATEGORY_COLORS,
          favoriteCategories: [],
          favoriteSubcategories: [],
          favoritePaymentMethods: [],
          favoriteCards: [],
          categoryCatalogVersion: CATEGORY_CATALOG_VERSION,
          budgets: { categories: {}, subcategories: {} },
          profile: cleanProfile,
          settlementHistory: [],
          goals: [],
          subscriptions: [initialSub],
          vencimientos: [],
        }).catch(() => {});

        clearPreviousSessionData();
        setCurrentUserAccount(acc);
        localStorage.setItem('control_gastos_account_v1', JSON.stringify(acc));
        setCategoryMap(DEFAULT_CATEGORY_MAP);
        setCategoryColors(DEFAULT_CATEGORY_COLORS);
        setProfile(cleanProfile);
        setSubscriptions([initialSub]);
      }

      setIsAdmin(false);
      setIsDemoMode(false);
      localStorage.setItem('control_gastos_is_admin', 'false');
      localStorage.setItem('control_gastos_is_demo', 'false');

      setIsAuthenticated(true);
      localStorage.setItem('control_gastos_is_authenticated', 'true');
      setCloudSyncStatus('synced');
      isInitialCloudLoadDone.current = true;
      setActiveTab('dashboard');

      markSessionUnlocked();
      setIsAppLocked(false);
      showToast(`¡Bienvenido/a, ${name}! Sesión iniciada con Google ☁️`, 'success');
      return { success: true };
    } catch (err: any) {
      console.error('Error with Google Sign In:', err);
      return { success: false, error: err.message || 'Error al conectar con Google.' };
    }
  };

  const handleBiometricLogin = async (
    config: BiometricSecurityConfig,
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await handleLogin(config.userEmail, undefined, { biometricVerified: true });
    if (res.success) {
      return res;
    }
    if (config.authProvider === 'google') {
      return await handleGoogleLogin();
    }
    return {
      success: false,
      error:
        'Huella verificada, pero cerraste sesión por completo. Ingresá tu contraseña por única vez para volver a activar la sesión.',
    };
  };

  const handleGuestDemo = () => {
    // In Demo mode, populate with sample data for exploration
    setTransactions(DEFAULT_TRANSACTIONS);
    setGoals(DEFAULT_GOALS);
    setProfile(DEFAULT_COUPLE_PROFILE);
    setBudgets(DEFAULT_BUDGETS);
    localStorage.setItem('control_gastos_tx_v5', JSON.stringify(DEFAULT_TRANSACTIONS));
    localStorage.setItem('control_gastos_goals_v1', JSON.stringify(DEFAULT_GOALS));
    localStorage.setItem('control_gastos_profile_v3', JSON.stringify(DEFAULT_COUPLE_PROFILE));
    localStorage.setItem('control_gastos_budgets_v5', JSON.stringify(DEFAULT_BUDGETS));

    setIsAdmin(false);
    setIsDemoMode(true);
    localStorage.setItem('control_gastos_is_admin', 'false');
    localStorage.setItem('control_gastos_is_demo', 'true');
    setIsAuthenticated(true);
    localStorage.setItem('control_gastos_is_authenticated', 'true');
    setActiveTab('dashboard');
    showToast('Modo Demostración activo con datos de prueba.', 'info');
  };

  const handleExitDemo = () => {
    setIsDemoMode(false);
    setIsAuthenticated(false);
    localStorage.setItem('control_gastos_is_demo', 'false');
    localStorage.setItem('control_gastos_is_authenticated', 'false');
    // Limpieza total del estado demo
    setTransactions([]);
    setGoals([]);
    setBudgets({ categories: {}, subcategories: {} });
    setVencimientos([]);
    setSettlementHistory([]);
    setProfile({
      accountCode: generateUniqueLocalCode('COMPARTIDA'),
      user1Name: 'Mi Usuario',
      user2Name: 'Cuenta Compartida',
      currentUser: 'user1',
      currency: 'ARS',
      defaultSplit: '50_50',
    });
    localStorage.removeItem('control_gastos_tx_v5');
    localStorage.removeItem('control_gastos_budgets_v5');
    localStorage.removeItem('control_gastos_goals_v1');
    localStorage.removeItem('control_gastos_settlements_v3');
    localStorage.removeItem('gastoar_vencimientos_v1');
    localStorage.removeItem('gastoar_vencimientos_alerts_v5');
    localStorage.removeItem('gastoar_card_alerts_v2');
    showToast('Has salido del modo demostración. ¡Registrate para crear tu cuenta real!', 'info');
  };

  const handleOpenAdminPanel = () => {
    setIsAdmin(true);
    setIsDemoMode(false);
    localStorage.setItem('control_gastos_is_admin', 'true');
    localStorage.setItem('control_gastos_is_demo', 'false');
    setIsAuthenticated(true);
    localStorage.setItem('control_gastos_is_authenticated', 'true');
    setActiveTab('admin_subscriptions');
    showToast('Modo Administrador activado. Gestión de suscripciones y clientes.', 'info');
  };

  const handleLogout = async () => {
    try {
      await logOutFirebase();
    } catch (e) {
      console.warn('Error signing out of Firebase:', e);
    }
    setIsAuthenticated(false);
    setIsAdmin(false);
    setIsDemoMode(false);
    setPartnerConnected(false);
    latestCoupleRoomRef.current = null;
    setCurrentUserAccount(null);
    setTransactions([]);
    setGoals([]);
    setBudgets({ categories: {}, subcategories: {} });
    setVencimientos([]);
    setSettlementHistory([]);
    setProfile({
      accountCode: generateUniqueLocalCode('COMPARTIDA'),
      user1Name: 'Mi Usuario',
      user2Name: 'Cuenta Compartida',
      currentUser: 'user1',
      currency: 'ARS',
      defaultSplit: '50_50',
    });
    localStorage.removeItem('control_gastos_is_authenticated');
    localStorage.removeItem('control_gastos_is_admin');
    localStorage.removeItem('control_gastos_is_demo');
    localStorage.removeItem('control_gastos_account_v1');
    showToast('Has cerrado sesión correctamente. ¡Hasta pronto!', 'info');
    navigate('/login', { replace: true });
  };

  // Active User Subscription & Permissions
  const normalizedCurrentEmail = (currentUserAccount?.email || auth.currentUser?.email || '').trim().toLowerCase();
  const activeUserSub = subscriptions.find(s => {
    if (!s) return false;
    const subEmail = (s.userEmail || '').trim().toLowerCase();
    if (normalizedCurrentEmail && subEmail && subEmail === normalizedCurrentEmail) return true;
    if (currentUserAccount?.id && s.userId && s.userId === currentUserAccount.id) return true;
    if (profile.accountCode && s.accountCode && s.accountCode.toUpperCase() === profile.accountCode.toUpperCase()) return true;
    return false;
  });
  const currentPlanId: SubscriptionPlanId = activeUserSub?.planId || currentUserAccount?.selectedPlanId || (currentUserAccount?.accountType === 'individual' ? 'individual' : 'pareja');
  const canManageCategories = isAdmin || (currentPlanId !== 'individual' && currentPlanId !== 'free');

  // Check if Trial is Expired
  const isTrialExpired = useMemo(() => {
    if (isAdmin || isDemoMode || !activeUserSub) return false;
    if (activeUserSub.status === 'active') return false;
    if (activeUserSub.status === 'expired') return true;
    if (activeUserSub.status === 'trial') {
      if (!activeUserSub.trialEndsDate) return false;
      const todayStr = new Date().toISOString().split('T')[0];
      return todayStr > activeUserSub.trialEndsDate;
    }
    return false;
  }, [isAdmin, isDemoMode, activeUserSub]);

  return (
    <>
      {/* Toast Notification Layer */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Routes>
        {/* Public Login Route */}
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to={(location.state as any)?.from?.pathname || '/'} replace />
            ) : (
              <>
                <AuthLandingPage
                  onLogin={async (email, pass) => {
                    const res = await handleLogin(email, pass);
                    if (res.success) {
                      navigate((location.state as any)?.from?.pathname || '/', { replace: true });
                    }
                    return res;
                  }}
                  onBiometricLogin={async (cfg) => {
                    const res = await handleBiometricLogin(cfg);
                    if (res.success) {
                      navigate((location.state as any)?.from?.pathname || '/', { replace: true });
                    }
                    return res;
                  }}
                  onRegister={async (data) => {
                    const res = await handleRegister(data);
                    if (res.success) {
                      navigate((location.state as any)?.from?.pathname || '/', { replace: true });
                    }
                    return res;
                  }}
                  onGoogleLogin={async () => {
                    const res = await handleGoogleLogin();
                    if (res.success) {
                      navigate((location.state as any)?.from?.pathname || '/', { replace: true });
                    }
                    return res;
                  }}
                  onGuestDemo={() => {
                    handleGuestDemo();
                    navigate('/', { replace: true });
                  }}
                  onOpenAdminPanel={() => {
                    setIsAdminAuthModalOpen(true);
                  }}
                />
              </>
            )
          }
        />

        {/* Protected App Routes (Expenses Management, Balance, Alerts, Categories, Sync, Admin, etc.) */}
        <Route
          path="/*"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} isAuthLoading={isAuthLoading}>
              {!isDemoMode && !isAdmin && isAppLocked && biometricConfig?.enabled ? (
                <BiometricLockScreen
                  config={biometricConfig}
                  onUnlock={() => {
                    markSessionUnlocked();
                    setIsAppLocked(false);
                  }}
                  onLogout={() => {
                    setIsAppLocked(false);
                    handleLogout();
                  }}
                />
              ) : isTrialExpired ? (
                <TrialExpiredBlockedScreen
                  userAccount={currentUserAccount}
                  subscription={activeUserSub}
                  onSelectPlanPayment={handleSelectPlanPayment}
                  onLogout={handleLogout}
                  onOpenAdminPanel={() => setIsAdminAuthModalOpen(true)}
                />
              ) : (
                <div className={`min-h-screen flex flex-col md:flex-row antialiased selection:bg-purple-100 selection:text-purple-900 transition-colors duration-300 ${isDarkMode ? 'dark bg-[#0a0314] text-purple-50' : 'bg-slate-50 text-slate-800'}`}>

      {/* Sidebar Navigation */}
      <Sidebar
        isOpenMobile={isSidebarOpenMobile}
        isPinned={isSidebarPinned}
        onTogglePin={toggleSidebarPin}
        onCloseMobile={() => setIsSidebarOpenMobile(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeMode={activeMode}
        onModeChange={handleModeChange}
        profile={profile}
        onOpenTransactionModal={() => { setEditingTransaction(null); setInitialIsCuotas(false); setTxModalInitialType('gasto'); setIsTxModalOpen(true); }}
        onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
        onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        onOpenAiModal={() => setIsAiModalOpen(true)}
        onOpenImageModal={() => setIsImageModalOpen(true)}
        onOpenCardAlerts={() => setIsCardAlertsModalOpen(true)}
        onOpenSettlementModal={() => setIsSettlementModalOpen(true)}
        onOpenLogoDownload={() => setIsLogoModalOpen(true)}
        debtInfo={debtInfo}
        onLogout={handleLogout}
        isAdmin={isAdmin}
        isDemoMode={isDemoMode}
        onExitDemo={handleExitDemo}
        isDarkMode={isDarkMode}
        urgentVencimientosCount={urgentCount}
        onOpenAdminAuth={() => setIsAdminAuthModalOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen pb-20 md:pb-8">
        
        {/* Top Header */}
        <Header
          profile={profile}
          userAccount={currentUserAccount}
          activeMode={activeMode}
          onModeChange={handleModeChange}
          onOpenTransactionModal={(initialType) => { 
            setEditingTransaction(null); 
            setInitialIsCuotas(false); 
            setTxModalInitialType(initialType || 'gasto'); 
            setIsTxModalOpen(true); 
          }}
          onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          onOpenAiModal={() => setIsAiModalOpen(true)}
          onOpenImageModal={() => setIsImageModalOpen(true)}
          onNavigateHome={() => setActiveTab('dashboard')}
          onToggleSidebar={() => setIsSidebarOpenMobile(prev => !prev)}
          isSidebarPinned={isSidebarPinned}
          isDemoMode={isDemoMode}
          onExitDemo={handleExitDemo}
          cloudSyncStatus={cloudSyncStatus}
          onOpenCloudSync={() => setIsCloudSyncModalOpen(true)}
          isDarkMode={isDarkMode}
        />

        {/* Dashboard Main Container */}
        <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6 flex-1 w-full min-w-0 overflow-x-hidden space-y-6">
          {/* Sub-navigation tabs for grouped sections */}
          {(() => {
            const subTabGroups: Array<{
              tabs: Array<{ id: string; label: string; badge?: number; hasDot?: boolean }>;
            }> = [
              {
                tabs: [
                  { id: 'transactions', label: 'Todos' },
                  { id: 'installments', label: 'Cuotas' },
                  { id: 'couple_balance', label: 'Compartido', hasDot: debtInfo.debtAmount > 0 },
                  { id: 'charts', label: 'Reportes' },
                ],
              },
              {
                tabs: [
                  { id: 'budgets', label: 'Presupuesto' },
                  { id: 'goals', label: 'Metas & Cajas' },
                  { id: 'categories', label: 'Categorías' },
                ],
              },
              {
                tabs: [
                  { id: 'cashflow', label: 'Flujo y Calendario' },
                  { id: 'card_alerts', label: 'Vencimientos', badge: urgentCount > 0 ? urgentCount : undefined },
                ],
              },
              {
                tabs: [
                  { id: 'wallets', label: 'Cuentas y Tarjetas' },
                  { id: 'currency', label: 'Dólar & Divisas' },
                ],
              },
            ];

            const activeGroup = subTabGroups.find((group) =>
              group.tabs.some((tab) => tab.id === activeTab)
            );
            if (!activeGroup) return null;

            return (
              <nav
                aria-label="Subsecciones"
                className="flex items-center gap-1 border-b border-slate-200/80 dark:border-purple-900/60 overflow-x-auto no-scrollbar -mb-2"
              >
                {activeGroup.tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id as typeof activeTab)}
                      className={`relative shrink-0 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
                        isActive
                          ? 'text-purple-700 dark:text-purple-300'
                          : 'text-slate-500 dark:text-purple-200/60 hover:text-slate-800 dark:hover:text-purple-100'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.badge !== undefined && tab.badge > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-rose-500 rounded-md">
                          {tab.badge}
                        </span>
                      )}
                      {tab.hasDot && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                      {isActive && (
                        <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-purple-600 dark:bg-purple-400 rounded-t-full" />
                      )}
                    </button>
                  );
                })}
              </nav>
            );
          })()}

          {/* TAB 0.5: WALLETS & ACCOUNT BALANCES */}
          {activeTab === 'wallets' && (
            <WalletsSection
              wallets={wallets}
              transfers={walletTransfers}
              transactions={activeTransactions}
              cardConfigs={cardConfigs}
              favoritePaymentMethods={favoritePaymentMethods}
              favoriteCards={favoriteCards}
              onSaveWallets={(nextWallets) => {
                setWallets(nextWallets);
              }}
              onSaveTransfers={(nextTransfers) => {
                setWalletTransfers(nextTransfers);
              }}
              onSaveCardConfigs={(configs) => {
                setCardConfigs(configs);
                showToast('Configuración de tarjetas guardada', 'success');
              }}
              onRenameCard={(oldName, newName) => {
                const trimmedOld = oldName.trim();
                const trimmedNew = newName.trim();
                if (!trimmedOld || !trimmedNew || trimmedOld === trimmedNew) return;
                const oldLower = trimmedOld.toLowerCase();
                setFavoriteCards((prev) => {
                  const replaced = prev.map((c) => (c.toLowerCase() === oldLower ? trimmedNew : c));
                  return Array.from(new Set(replaced));
                });
                setTransactions((prev) => {
                  let changed = false;
                  const next = prev.map((tx) => {
                    if (tx.tarjetaNombre && tx.tarjetaNombre.toLowerCase() === oldLower) {
                      changed = true;
                      return { ...tx, tarjetaNombre: trimmedNew, updatedAt: Date.now() };
                    }
                    return tx;
                  });
                  return changed ? next : prev;
                });
              }}
              onToggleFavoritePaymentMethod={handleToggleFavoritePaymentMethod}
              onToggleFavoriteCard={handleToggleFavoriteCard}
              onSaveTransaction={handleSaveTransaction}
              onShowToast={(msg) => showToast(msg, 'success')}
            />
          )}

          {/* TAB 1: DEDICATED INSTALLMENTS SECTION */}
          {activeTab === 'installments' && (
            <InstallmentsSection
              transactions={activeTransactions}
              profile={profile}
              cardConfigs={cardConfigs}
              onSaveCardConfigs={(configs) => {
                setCardConfigs(configs);
                showToast('Configuración de cierres y vencimientos guardada', 'success');
              }}
              onOpenMyCards={() => setActiveTab('wallets')}
              onOpenImportModal={() => {
                setImportDefaultMethod('Crédito');
                setIsImportModalOpen(true);
              }}
              onOpenNewInstallmentModal={() => {
                setEditingTransaction(null);
                setInitialIsCuotas(true);
                setIsTxModalOpen(true);
              }}
              onOpenPriorInstallmentsModal={() => setIsPriorInstallmentsModalOpen(true)}
              onOpenCardAlerts={() => setIsCardAlertsModalOpen(true)}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onUpdateInstallmentProgress={handleUpdateInstallmentProgress}
              onCompleteInstallment={handleCompleteInstallment}
            />
          )}

          {/* TAB 1.5: VENCIMIENTOS */}
          {activeTab === 'card_alerts' && (
            <AlertsSection
              profile={profile}
              transactions={activeTransactions}
              syncedVencimientos={activeVencimientos}
              isDemoMode={isDemoMode}
              onShowToast={showToast}
              onSaveTransaction={handleSaveTransaction}
              onSyncVencimientos={syncVencimientosFromAlertItems}
              onOpenTransactionModal={() => {
                setEditingTransaction(null);
                setInitialIsCuotas(false);
                setTxModalInitialType('gasto');
                setIsTxModalOpen(true);
              }}
              onOpenCalendarModal={() => setIsCardAlertsModalOpen(true)}
            />
          )}

          {/* TAB 2: COUPLE BALANCE & SETTLEMENTS */}
          {activeTab === 'couple_balance' && (
            <CoupleBalanceSection
              transactions={activeTransactions}
              profile={profile}
              debtInfo={debtInfo}
              categoryMap={categoryMap}
              categoryColors={categoryColors}
              partnerConnected={partnerConnected}
              onOpenCoupleSettings={() => setIsCoupleModalOpen(true)}
              onOpenMonthlyReport={() => setIsMonthlyReportModalOpen(true)}
              onOpenSettlementModal={() => setIsSettlementModalOpen(true)}
              onOpenTransactionModal={() => {
                setEditingTransaction(null);
                setInitialIsCuotas(false);
                setTxModalInitialType('gasto');
                setActiveMode('pareja');
                setIsTxModalOpen(true);
              }}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {/* TAB 3: BUDGETS & LIMITS */}
          {activeTab === 'budgets' && (
            <div className="space-y-6">
              <BudgetSection
                budgets={budgets}
                categoryMap={categoryMap}
                categoryColors={categoryColors}
                categoryAliases={categoryAliases}
                transactions={activeTransactions}
                currency={profile.currency}
                isPro={currentPlanId === 'pro_ai' || isAdmin || isDemoMode}
                onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
                onCreateBudget={(mode) => {
                  if (mode) setBudgetCreateStartMode(mode);
                  setIsBudgetCreateModalOpen(true);
                }}
                onUpdateBudgets={(newBudgets) => {
                  updateBudgetsWithTimestamp(newBudgets);
                  showToast('Límites de presupuesto actualizados con éxito', 'success');
                }}
                onSelectCategory={(category) => {
                  setFilters(prev => ({
                    ...prev,
                    categoria: category || 'ALL',
                    subcategoria: 'ALL',
                  }));
                  setActiveTab('transactions');
                }}
                onUpgradeToPro={() => setActiveTab('subscriptions')}
                onAddSubcategory={handleAddSubcategory}
                onRenameCategory={handleRenameCategory}
                onRenameSubcategory={handleRenameSubcategory}
                onDeleteSubcategory={handleDeleteSubcategory}
                onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
                favoriteCategories={favoriteCategories}
                favoriteSubcategories={favoriteSubcategories}
                onToggleFavoriteCategory={handleToggleFavoriteCategory}
                onToggleFavoriteSubcategory={handleToggleFavoriteSubcategory}
              />
            </div>
          )}

          {/* TAB 4: CATEGORIES MANAGER */}
          {activeTab === 'categories' && (
            <CategoriesSection
              categoryMap={categoryMap}
              categoryColors={categoryColors}
              categoryAliases={categoryAliases}
              favoriteCategories={favoriteCategories}
              favoriteSubcategories={favoriteSubcategories}
              canManageCategories={canManageCategories}
              onUpgradePlan={() => setActiveTab('subscriptions')}
              onAddCategory={handleAddCategory}
              onRenameCategory={handleRenameCategory}
              onAddSubcategory={handleAddSubcategory}
              onDeleteCategory={handleDeleteCategory}
              onDeleteSubcategory={handleDeleteSubcategory}
              onToggleFavoriteCategory={handleToggleFavoriteCategory}
              onToggleFavoriteSubcategory={handleToggleFavoriteSubcategory}
              onResetDefaultCategories={handleResetDefaultCategories}
              onShowToast={showToast}
            />
          )}

          {/* TAB 5: GOALS & SAVINGS */}
          {activeTab === 'goals' && (
            <GoalsSection
              goals={activeGoals}
              profile={profile}
              currency={profile.currency}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
              onAddContribution={handleAddContribution}
              onSaveTransaction={handleSaveTransaction}
            />
          )}

          {/* TAB 6: TRANSACTIONS LIST & FILTERS */}
          {activeTab === 'transactions' && (
            <TransactionsTable
              transactions={activeTransactions}
              filteredTransactions={filteredTransactions}
              filters={filters}
              onFilterChange={(newFilters) => setFilters(prev => ({ ...prev, ...newFilters }))}
              onResetFilters={() => setFilters({
                search: '',
                mode: 'all',
                categoria: 'ALL',
                subcategoria: 'ALL',
                dateRange: 'all',
                pagadoPor: 'ALL',
                metodoPago: 'ALL',
                soloCuotas: 'ALL',
                startDate: undefined,
                endDate: undefined,
                selectedMonth: undefined,
              })}
              categoryMap={categoryMap}
              categoryColors={categoryColors}
              profile={profile}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onExportCSV={() => exportTransactionsToCSV(filteredTransactions, profile.currency)}
              onOpenImportModal={() => {
                setImportDefaultMethod('Débito');
                setIsImportModalOpen(true);
              }}
              onOpenMonthlyReport={() => setIsMonthlyReportModalOpen(true)}
              onResetData={handleGuestDemo}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onOpenCloudSync={() => setIsCloudSyncModalOpen(true)}
              onOpenImageModal={() => setIsImageModalOpen(true)}
              onOpenNewTransaction={() => {
                setEditingTransaction(null);
                setInitialIsCuotas(false);
                setTxModalInitialType('gasto');
                setIsTxModalOpen(true);
              }}
            />
          )}

          {/* TAB 7: MAIN DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-7">
              <DashboardOverview
                transactions={activeTransactions}
                profile={profile}
                userAccount={currentUserAccount}
                categoryColors={categoryColors}
                categoryMap={categoryMap}
                budgets={budgets}
                goals={activeGoals}
                wallets={wallets}
                isDemoMode={isDemoMode}
                activeMode={activeMode}
                onModeChange={handleModeChange}
                onOpenTransactionModal={(initialType) => { 
                  setEditingTransaction(null); 
                  setInitialIsCuotas(false); 
                  setTxModalInitialType(initialType || 'gasto'); 
                  setIsTxModalOpen(true); 
                }}
                onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
                onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onSelectCategory={(category) => {
                  setFilters(prev => ({
                    ...prev,
                    categoria: category || 'ALL',
                    subcategoria: 'ALL',
                  }));
                  setActiveTab('transactions');
                }}
                vencimientos={activeVencimientos}
                onMarkVencimientoPaid={handleMarkVencimientoPaid}
                onDeleteVencimiento={handleDeleteVencimiento}
                onAddVencimiento={handleAddVencimiento}
                isPro={currentPlanId === 'pro_ai' || isAdmin || isDemoMode}
                onUpgradeToPro={() => setActiveTab('subscriptions')}
                onOpenCashFlowTab={(view) => {
                  setCashFlowSubView(view || 'overview');
                  setActiveTab('cashflow');
                }}
                onOpenVoiceModal={() => setIsAiModalOpen(true)}
                onOpenImageModal={() => setIsImageModalOpen(true)}
                onOpenProfileModal={() => setIsProfileModalOpen(true)}
                onOpenSettlementModal={() => setIsSettlementModalOpen(true)}
                onOpenImportModal={() => {
                  setImportDefaultMethod('Crédito');
                  setIsImportModalOpen(true);
                }}
                onRestartTour={handleRestartOnboardingTour}
              />
            </div>
          )}

          {/* TAB 7.5: REPORTES & ANALYTICS CHARTS */}
          {activeTab === 'charts' && (
            <div className="space-y-6">
              <ChartsSection
                transactions={filteredTransactions}
                categoryMap={categoryMap}
                categoryColors={categoryColors}
                currency={profile.currency}
                onOpenTransactionModal={() => {
                  setEditingTransaction(null);
                  setInitialIsCuotas(false);
                  setTxModalInitialType('gasto');
                  setIsTxModalOpen(true);
                }}
              />
            </div>
          )}

          {/* TAB: FLUJO DE CAJA (CASH FLOW PRO) */}
          {activeTab === 'cashflow' && (
            <CashFlowSection
              transactions={activeTransactions}
              currentBalance={appAvailableBalance}
              scheduledPayments={appScheduledPayments}
              vencimientos={activeVencimientos}
              initialView={cashFlowSubView}
              isPro={currentPlanId === 'pro_ai' || isAdmin || isDemoMode}
              onUpgradePro={() => setActiveTab('subscriptions')}
              isDarkMode={isDarkMode}
              ownerKey={localStorageOwnerId || 'usuario'}
              pushState={{
                permission: notifPermission,
                settings: notifSettings,
                isWebPushActive,
                proactiveAlerts,
                onEnablePush: enableProactivePush,
                onDisablePush: disableProactivePush,
                onTriggerTest: triggerPushTest,
                onUpdateSettings: updateNotifSettings,
              }}
            />
          )}

          {/* TAB: COTIZACIONES MULTIMONEDA & CONVERSOR DÓLAR */}
          {activeTab === 'currency' && (
            <MultiCurrencyWidget
              variant="full"
              currentBalance={appAvailableBalance}
              monthlyExpenses={appTotalExpenses}
              isPro={currentPlanId === 'pro_ai' || isAdmin || isDemoMode}
              onUpgradePro={() => setActiveTab('subscriptions')}
              isDarkMode={isDarkMode}
              onApplyConversion={() => {
                setEditingTransaction(null);
                setInitialIsCuotas(false);
                setTxModalInitialType('gasto');
                setIsTxModalOpen(true);
              }}
            />
          )}

          {/* TAB 9: ADMIN PANEL FOR CLIENT SUBSCRIPTIONS */}
          {activeTab === 'admin_subscriptions' && isAdmin && (
            <SubscriptionAdminPanel
              subscriptions={subscriptions}
              onUpdateSubscription={handleUpdateSubscription}
              onAddSubscription={handleAddSubscription}
              onDeleteSubscription={handleDeleteSubscription}
            />
          )}

          {activeTab === 'admin_subscriptions' && !isAdmin && (
            <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-3xl shadow-xl border border-purple-100 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto border border-amber-500/20">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-slate-900">Acceso Restringido a Administradores</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                El panel de administración requiere autenticación de doble factor mediante <strong>PIN + Google Authenticator juntos</strong>.
              </p>
              <button
                type="button"
                onClick={() => setIsAdminAuthModalOpen(true)}
                className="w-full py-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-lg shadow-purple-700/20 transition-all cursor-pointer"
              >
                Ingresar con PIN + Google Authenticator
              </button>
            </div>
          )}

          {/* TAB: SUSCRIPCIÓN PRO (Pantalla 8) */}
          {activeTab === 'subscriptions' && (
            <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-purple-100">
              <MobileSubscriptionScreen
                onBack={() => setActiveTab('dashboard')}
                onSelectPlanPayment={(plan, cycle) => {
                  handleSelectPlanPayment(plan, cycle);
                  setActiveTab('dashboard');
                }}
                onShowToast={showToast}
              />
            </div>
          )}

          {/* TAB 10: MI PERFIL (Pantalla 6) */}
          {activeTab === 'profile' && (
            <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-purple-100">
              <ProfileScreen
                onBack={() => setActiveTab('dashboard')}
                onClose={() => setActiveTab('dashboard')}
                userAccount={currentUserAccount}
                profile={profile}
                subscription={activeUserSub}
                partnerConnected={partnerConnected}
                onJoinAccount={handleJoinAccount}
                onGenerateNewCode={handleGenerateNewCode}
                onUpdateProfile={(data) => {
                  handleUpdateCoupleProfile(data);
                  showToast('Perfil actualizado con éxito', 'success');
                }}
                onUpdateAccount={handleUpdateAccount}
                onUpdateSubscription={handleUpdateSubscription}
                onSelectPlanPayment={handleSelectPlanPayment}
                onNavigateToTab={(tab) => {
                  if (tab === 'admin' || tab === 'admin_subscriptions') {
                    if (!isAdmin) {
                      setIsAdminAuthModalOpen(true);
                      return;
                    }
                  }
                  setActiveTab(tab as any);
                }}
                onOpenCloudSync={() => setIsCloudSyncModalOpen(true)}
                onLogout={handleLogout}
                onShowToast={showToast}
                onRestartTour={handleRestartOnboardingTour}
              />
            </div>
          )}

          {/* TAB 11: CONFIGURACIÓN (Pantalla 7) */}
          {activeTab === 'settings' && (
            <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-purple-100">
              <SettingsScreen
                userAccount={currentUserAccount}
                profile={profile}
                isDarkMode={isDarkMode}
                onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
                onUpdateProfile={(data) => {
                  handleUpdateCoupleProfile(data);
                }}
                onExportData={handleExportData}
                onLogout={handleLogout}
                onShowToast={showToast}
                onOpenOnboarding={handleRestartOnboardingTour}
                onSecurityConfigChange={(cfg) => {
                  setBiometricConfig(cfg);
                  if (!cfg?.enabled) {
                    setIsAppLocked(false);
                  }
                }}
                onLockApp={() => {
                  const cfg = getBiometricConfig();
                  if (cfg?.enabled) {
                    setBiometricConfig(cfg);
                    lockCurrentSession();
                    setIsAppLocked(true);
                  }
                }}
              />
            </div>
          )}

        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'ai') setIsAiModalOpen(true);
          else if (tab === 'couple_balance') setActiveTab('couple_balance');
          else setActiveTab(tab);
        }}
        onOpenVoiceExpense={() => setIsAiModalOpen(true)}
        onOpenImageExpense={() => setIsImageModalOpen(true)}
        onOpenManualExpense={() => {
          setEditingTransaction(null);
          setInitialIsCuotas(false);
          setTxModalInitialType('gasto');
          setIsTxModalOpen(true);
        }}
        onOpenIncomeExpense={() => setIsIncomeModalOpen(true)}
        onToggleSidebar={() => setIsSidebarOpenMobile(prev => !prev)}
        hasDebt={debtInfo.debtAmount > 0}
        urgentVencimientosCount={urgentCount}
        onRestartTour={handleRestartOnboardingTour}
      />

      {/* Floating Demo Mode Exit & Register Pill / Bar (Req: fácil salida y registro) */}
      {isDemoMode && (
        <aside
          aria-label="Aviso de Modo Demostración"
          className="fixed bottom-20 md:bottom-6 right-3 sm:right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-[calc(100vw-24px)] pointer-events-auto"
        >
          <div className="flex items-center gap-2 sm:gap-3 bg-slate-900/95 backdrop-blur-md text-white p-2 pl-3.5 sm:pl-4 rounded-2xl shadow-2xl border border-purple-500/40 ring-2 ring-purple-400/20">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping shrink-0" />
              <div className="text-left min-w-0">
                <p className="text-[11px] sm:text-xs font-black text-amber-300 leading-tight">
                  Modo Demo
                </p>
                <p className="text-[10px] text-slate-300 truncate hidden xs:block">
                  ¿Querés guardar tus datos?
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExitDemo}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-[#7928CA] to-[#F95420] hover:from-[#6A1FB8] hover:to-[#E04412] text-white text-xs sm:text-sm font-black shadow-lg flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all"
              title="Salir del modo demo y registrar tu cuenta real"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Salir y Registrarme</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </aside>
      )}

      {/* MODALS */}
      <TransactionModal
        isOpen={isTxModalOpen}
        onClose={() => { setIsTxModalOpen(false); setEditingTransaction(null); setInitialIsCuotas(false); }}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
        editingTransaction={editingTransaction}
        categoryMap={categoryMap}
        favoriteCategories={favoriteCategories}
        favoriteSubcategories={favoriteSubcategories}
        favoritePaymentMethods={favoritePaymentMethods}
        favoriteCards={favoriteCards}
        onToggleFavoriteCard={handleToggleFavoriteCard}
        profile={profile}
        wallets={wallets}
        initialIsCuotas={initialIsCuotas}
        initialTransactionType={txModalInitialType}
        activeMode={activeMode}
      />

      <IncomeModal
        isOpen={isIncomeModalOpen}
        onClose={() => setIsIncomeModalOpen(false)}
        onSave={handleSaveTransaction}
        profile={profile}
        activeMode={activeMode}
      />

      <PriorInstallmentsModal
        isOpen={isPriorInstallmentsModalOpen}
        onClose={() => setIsPriorInstallmentsModalOpen(false)}
        onSave={handleSaveTransaction}
        profile={profile}
        categoryMap={categoryMap}
      />

      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        categoryMap={categoryMap}
        profile={profile}
        transactions={activeTransactions}
        budgets={budgets}
        goals={activeGoals}
        activeMode={activeMode}
        onAddGoal={handleAddGoal}
        onAddGoalContribution={handleAddContribution}
        onAddTransaction={handleSaveTransaction}
        onShowToast={showToast}
        onOpenImageModal={() => setIsImageModalOpen(true)}
      />

      <ReceiptImageModal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        onAddTransaction={handleSaveTransaction}
        categoryMap={categoryMap}
        profile={profile}
        wallets={wallets}
        activeMode={activeMode}
        onShowToast={showToast}
        onOpenVoiceModal={() => setIsAiModalOpen(true)}
      />

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categoryMap={categoryMap}
        categoryColors={categoryColors}
        categoryAliases={categoryAliases}
        canManageCategories={canManageCategories}
        onUpgradePlan={() => setActiveTab('subscriptions')}
        onAddCategory={handleAddCategory}
        onRenameCategory={handleRenameCategory}
        onAddSubcategory={handleAddSubcategory}
        onDeleteCategory={handleDeleteCategory}
        onDeleteSubcategory={handleDeleteSubcategory}
      />

      <BudgetCreateModal
        isOpen={isBudgetCreateModalOpen}
        onClose={() => setIsBudgetCreateModalOpen(false)}
        initialStartMode={budgetCreateStartMode}
        budgets={budgets}
        categoryMap={categoryMap}
        categoryColors={categoryColors}
        transactions={activeTransactions}
        currency={profile?.currency || 'ARS'}
        onCreate={(newBudgets) => {
          updateBudgetsWithTimestamp(newBudgets);
          showToast('Presupuesto creado con éxito', 'success');
        }}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        budgets={budgets}
        categoryMap={categoryMap}
        profile={profile}
        currency={profile?.currency || 'ARS'}
        transactions={filteredTransactions}
        onSaveBudgets={(newBudgets) => {
          updateBudgetsWithTimestamp(newBudgets);
          showToast('Presupuestos actualizados con éxito', 'success');
        }}
      />

      <CoupleSettingsModal
        isOpen={isCoupleModalOpen}
        onClose={() => setIsCoupleModalOpen(false)}
        profile={profile}
        partnerConnected={partnerConnected}
        onUpdateProfile={(newProfile) => {
          handleUpdateCoupleProfile(newProfile);
        }}
        onShowToast={showToast}
        onGenerateNewCode={handleGenerateNewCode}
        onJoinAccount={handleJoinAccount}
        onImportData={handleImportData}
        transactions={activeTransactions}
      />

      <SettlementModal
        isOpen={isSettlementModalOpen}
        onClose={() => setIsSettlementModalOpen(false)}
        debtInfo={debtInfo}
        profile={profile}
        transactions={activeTransactions}
        settlementHistory={settlementHistory}
        onSettleDebt={handleSettleDebt}
      />

      <StatementImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        categoryMap={categoryMap}
        profile={profile}
        defaultPaymentMethod={importDefaultMethod}
        onImportTransactions={handleBulkImportTransactions}
        onShowToast={(msg) => showToast(msg, 'success')}
      />

      <MonthlyReportModal
        isOpen={isMonthlyReportModalOpen}
        onClose={() => setIsMonthlyReportModalOpen(false)}
        transactions={activeTransactions}
        profile={profile}
        onShowToast={(msg) => showToast(msg, 'success')}
      />

      {/* User Profile & Account Settings Modal (Req 12) */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={profile}
        userAccount={currentUserAccount}
        activeSubscription={activeUserSub}
        partnerConnected={partnerConnected}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(prev => !prev)}
        onUpdateProfile={(newProf) => {
          handleUpdateCoupleProfile(newProf);
          showToast('Perfil actualizado con éxito', 'success');
        }}
        onUpdateAccount={handleUpdateAccount}
        onUpdateSubscription={handleUpdateSubscription}
        onApplyDiscountCode={handleApplyDiscountCode}
        onJoinAccount={handleJoinAccount}
        onLinkCoupleCode={handleLinkCoupleCode}
        onGenerateNewCode={handleGenerateNewCode}
        onOpenSubscriptionsTab={() => {
          setIsProfileModalOpen(false);
          setActiveTab('subscriptions');
        }}
        onLogout={handleLogout}
        onSelectPlanPayment={handleSelectPlanPayment}
        onShowToast={showToast}
        onNavigateToTab={(tab) => {
          setIsProfileModalOpen(false);
          setActiveTab(tab as any);
        }}
        onOpenCloudSync={() => {
          setIsProfileModalOpen(false);
          setIsCloudSyncModalOpen(true);
        }}
        onRestartTour={() => {
          setIsProfileModalOpen(false);
          handleRestartOnboardingTour();
        }}
      />

      {/* Firebase Cloud Sync & Selective Historic Partition Loader Modal */}
      <FirebaseCloudSyncModal
        isOpen={isCloudSyncModalOpen}
        onClose={() => setIsCloudSyncModalOpen(false)}
        userId={activeUserId}
        userAccount={currentUserAccount}
        profile={profile}
        budgets={budgets}
        transactions={transactions}
        onMergeTransactions={handleMergeTransactions}
        onShowToast={showToast}
      />

      {/* Logo Download Modal (Req 6) */}
      <LogoDownloadModal
        isOpen={isLogoModalOpen}
        onClose={() => setIsLogoModalOpen(false)}
      />

      {/* Pro Card Alerts & Google Calendar Modal */}
      <ProCardAlertsModal
        isOpen={isCardAlertsModalOpen}
        onClose={() => setIsCardAlertsModalOpen(false)}
        transactions={transactions}
        profile={profile}
        isDemoMode={isDemoMode}
        onUpgradePlan={() => { setIsCardAlertsModalOpen(false); setActiveTab('subscriptions'); }}
        onShowToast={showToast}
        isProOrTrial={activeUserSub ? (activeUserSub.status === 'active' || activeUserSub.status === 'trial') : true}
        onSyncVencimientos={syncVencimientosFromAlertItems}
      />

      {/* Financial Health Diagnosis Modal */}
      <FinancialDiagnosisModal
        isOpen={isDiagnosisModalOpen}
        onClose={() => setIsDiagnosisModalOpen(false)}
        transactions={transactions}
        profile={profile}
        budgets={budgets}
        onUpgradePlan={() => { setIsDiagnosisModalOpen(false); setActiveTab('subscriptions'); }}
      />

      {/* Pantalla 4: Onboarding Tutorial Modal */}
      {isOnboardingModalOpen && (
        <div className="fixed inset-0 z-[99998] flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-purple-100 max-h-[92vh] flex flex-col">
            <OnboardingScreen
              onFinish={() => {
                localStorage.setItem('gastoar_onboarding_completed', 'true');
                setIsOnboardingModalOpen(false);
                showToast('¡Tutorial completado!', 'success');
              }}
              onSkip={() => {
                localStorage.setItem('gastoar_onboarding_completed', 'true');
                setIsOnboardingModalOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Guided Onboarding 1: Welcome Modal */}
      <OnboardingWelcomeModal
        isOpen={isWelcomeModalOpen}
        onStartTour={handleStartOnboardingTour}
        onSkipTour={handleSkipOnboardingTour}
        currentName={currentUserAccount?.name || profile.user1Name}
        onUpdateName={handleUpdateUserName}
      />

      {/* Guided Onboarding 2: Spotlight + Tooltips Step-by-Step Tour */}
      <OnboardingSpotlightTour
        isActive={isTourActive}
        onCompleteTour={handleCompleteOnboardingTour}
        onDismissTour={handleSkipOnboardingTour}
        onSaveInitialBalance={handleSaveInitialBalance}
        onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        onOpenTransactionModal={() => {
          setEditingTransaction(null);
          setInitialIsCuotas(false);
          setTxModalInitialType('gasto');
          setIsTxModalOpen(true);
        }}
      />

      {/* Pantalla 1: Native Splash Screen on App Launch */}
      {showSplash && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#0D041A]">
          <div className="w-full max-w-md h-full min-h-[580px] bg-[#0D041A] flex flex-col">
            <SplashScreen 
              onFinish={() => {
                sessionStorage.setItem('gastoar_splash_seen', 'true');
                setShowSplash(false);
              }} 
            />
          </div>
        </div>
      )}
                </div>
              )}
            </ProtectedRoute>
          }
        />
      </Routes>

      {/* Global Admin Auth Modal */}
      <AdminAuthModal
        isOpen={isAdminAuthModalOpen}
        onClose={() => {
          setIsAdminAuthModalOpen(false);
          if (!isAdmin && activeTab === 'admin_subscriptions') {
            setActiveTab('dashboard');
            navigate('/dashboard', { replace: true });
          }
        }}
        onSuccess={() => {
          setIsAdminAuthModalOpen(false);
          handleOpenAdminPanel();
          navigate('/admin', { replace: true });
        }}
      />
    </>
  );
}
