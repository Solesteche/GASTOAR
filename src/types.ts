export type ExpenseMode = 'all' | 'individual' | 'pareja';

export type SplitType = '50_50' | '60_40' | '70_30' | '100_user1' | '100_user2' | 'custom_percent' | 'custom_amount';

export type PaymentMethod = 'Efectivo' | 'Débito' | 'Crédito' | 'Transferencia' | 'Mercado Pago' | 'Otro';

export interface TransactionConfidence {
  amount: number;
  category: number;
  paymentMethod: number;
  installments: number;
}

export interface Transaction {
  id: string;
  concepto: string;
  descripcion?: string;
  monto: number; // Monto total de la compra o ingreso
  moneda: string;
  categoria: string;
  subcategoria: string;
  fecha: string; // YYYY-MM-DD
  tipo: 'individual' | 'pareja';
  tipoTransaccion?: 'gasto' | 'ingreso'; // Indica si es un gasto o un ingreso
  pagadoPor: string; // user1 ID/Name or user2 ID/Name (quién pagó o quién recibió el ingreso)
  splitType?: SplitType;
  // User percentages for shared expenses: user1Percent + user2Percent = 100
  user1Percent?: number;
  user2Percent?: number;
  // Exact user amounts if custom_amount
  user1Amount?: number;
  user2Amount?: number;
  metodoPago?: PaymentMethod;
  // Spoken voice, image & AI interpretation audit fields
  inputMethod?: 'audio' | 'image' | 'manual';
  audioTranscription?: string;
  confidence?: TransactionConfidence;
  // Installment (Cuotas) fields
  esCuotas?: boolean;
  cuotasTotal?: number; // Total number of installments (e.g. 3, 6, 12, 18, 24)
  cuotaActual?: number; // Current paid installment (e.g. 1 of 6)
  montoCuota?: number; // Amount per installment (calculated as monto / cuotasTotal or custom)
  tarjetaNombre?: string; // e.g. "Visa Santander", "Mastercard BBVA", "Amex Galicia", etc.
  primerMesCuota?: string; // YYYY-MM representing the first billing month
  fechaPrimerPago?: string; // YYYY-MM-DD exact due date / payment date of the 1st installment
  hora?: string;
  notas?: string;
  comprobanteUrl?: string;
  createdAt?: number;
  updatedAt?: number;
  learnedPreferenceApplied?: boolean;
  learnedMerchantId?: string;
  walletId?: string;
  deletedAt?: number;
}

export type WalletAccountType = 'billetera_virtual' | 'banco' | 'efectivo' | 'ahorro_usd';

export interface WalletAccount {
  id: string;
  nombre: string;
  tipo: WalletAccountType;
  moneda: 'ARS' | 'USD';
  saldoInicial: number;
  color: string;
  icono: string;
  metodoPagoAsociado?: PaymentMethod;
  aliasCbu?: string;
}

export interface WalletTransfer {
  id: string;
  origenWalletId: string;
  destinoWalletId: string;
  montoOrigen: number;
  monedaOrigen: 'ARS' | 'USD';
  montoDestino: number;
  monedaDestino: 'ARS' | 'USD';
  fecha: string; // YYYY-MM-DD
  nota?: string;
  createdAt: number;
}

export interface CreditCardConfig {
  id: string;
  tarjetaNombre: string;
  apodo?: string; // Apodo o referencia opcional (ej. "La negra", "Gastos casa", "4521")
  diaCierre: number; // 1-31
  diaVencimiento: number; // 1-31
  limite?: number;
  color?: string;
}

export interface LearnedMerchant {
  id: string;
  keyword: string;
  merchantName: string;
  categoria: string;
  subcategoria: string;
  defaultMetodoPago?: PaymentMethod;
  frequency: number;
  lastUsed: number;
  source: 'auto_learned' | 'manual';
}

export interface CoupleProfile {
  accountCode: string;
  user1Name: string;
  user2Name: string;
  currentUser: 'user1' | 'user2';
  currency: string;
  defaultSplit: SplitType;
  lastSettledDate?: string;
}

export interface CategoryMap {
  [category: string]: string[];
}

export interface CategoryColors {
  [category: string]: string;
}

export interface Budgets {
  categories: { [category: string]: number };
  subcategories: { [subcategory: string]: number };
  alertThresholdPercent?: number; // Percentage (e.g. 70, 80, 85, 90) when warning alert triggers
  projectionGrowthPercent?: number; // Last applied growth/inflation projection percentage
  lastProjectedDate?: string;
  // Optional metadata used by the budget creation flow.
  name?: string;
  startDate?: string;
  endDate?: string;
  income?: number;
  createdAt?: string;
  updatedAt?: number;
}

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  lastName?: string;
  phone?: string;
  password?: string;
  partnerName?: string;
  accountType: 'pareja' | 'individual';
  accountCode: string;
  currency: string;
  selectedPlanId?: SubscriptionPlanId;
  createdAt: number;
  updatedAt?: number;
  emailVerified?: boolean;
}

export interface SettlementRecord {
  id: string;
  date: string;
  totalSettled: number;
  payerName: string;
  receiverName: string;
  amount: number;
  notes?: string;
}

export type DateRangePreset = 
  | 'all' 
  | 'today' 
  | 'this_week' 
  | 'this_month' 
  | 'last_month' 
  | 'last_30_days' 
  | 'last_90_days' 
  | 'this_year' 
  | 'custom';

export interface GoalContribution {
  id: string;
  monto: number;
  fecha: string; // YYYY-MM-DD
  nota?: string;
  tipo: 'aporte' | 'retiro';
}

export type GoalCategory = 'viaje' | 'deuda' | 'emergencia' | 'hogar' | 'vehiculo' | 'ahorro' | 'otro';

export interface Goal {
  id: string;
  nombre: string;
  categoria: GoalCategory;
  montoObjetivo: number;
  montoActual: number;
  fechaObjetivo?: string; // YYYY-MM-DD
  color: string; // Hex color code or Tailwind accent
  emoji: string;
  icono?: string;
  descripcion?: string;
  historial?: GoalContribution[];
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number;
  completada?: boolean;
}

export interface FilterState {
  search: string;
  mode: ExpenseMode;
  categoria: string;
  subcategoria: string;
  dateRange: DateRangePreset;
  startDate?: string;
  endDate?: string;
  selectedMonth?: string;
  pagadoPor: string;
  metodoPago: string;
  soloCuotas?: 'ALL' | 'solo_cuotas' | 'sin_cuotas';
}

export type SubscriptionPlanId = 'free' | 'individual' | 'pareja' | 'pro_ai';

export type SubscriptionStatus = 'active' | 'trial' | 'pending_payment' | 'past_due' | 'canceled';

export type BillingCycle = 'monthly' | 'annual';

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  name: string;
  badge?: string;
  badgeText?: string;
  tagline: string;
  description?: string;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  features: string[];
  isPopular?: boolean;
  highlighted?: boolean;
  isPro?: boolean;
  maxUsers: number;
  hasAiAssistant: boolean;
  hasCoupleSync: boolean;
  hasInstallmentManager: boolean;
}

export interface UserSubscription {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  partnerName?: string;
  accountCode: string;
  planId: SubscriptionPlanId;
  planName: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  pricePaid: number;
  currency: string;
  paymentMethod: string; // e.g. "Mercado Pago"
  mercadopagoPaymentId?: string;
  mercadopagoPreferenceId?: string;
  startDate: string; // YYYY-MM-DD
  lastPaymentDate?: string; // YYYY-MM-DD
  nextRenewalDate?: string; // YYYY-MM-DD
  trialEndsDate?: string; // YYYY-MM-DD
  trialDaysGranted?: number; // e.g. 15
  createdAt: number;
  autoRenew: boolean;
  notes?: string;
}

export interface MercadoPagoPaymentDetails {
  paymentId: string;
  status: 'approved' | 'pending' | 'rejected' | 'in_process';
  statusDetail?: string;
  transactionAmount: number;
  paymentMethodId: string; // 'account_money' | 'credit_card' | 'debit_card' | 'bank_transfer' | 'ticket'
  cardLastFourDigits?: string;
  installments?: number;
  payerEmail: string;
  payerName?: string;
  dateApproved?: string;
  qrCode?: string;
  qrCodeBase64?: string;
  ticketUrl?: string;
}

export interface ScoreCategoryBreakdown {
  score: number;
  maxScore: number;
  label: string;
  description: string;
  status: 'perfect' | 'good' | 'warning' | 'bad';
}

export interface ScoreDimension {
  key: string;
  label: string;
  emoji: string;
  points: number;      // puntos obtenidos
  maxPoints: number;   // puntos máximos
  pct: number;         // 0–100
  feedback: string;    // mensaje específico
  tip: string;         // acción concreta para mejorar
}

export type ScoreTier =
  | 'excelente'   // 90–100
  | 'muy_bien'    // 75–89
  | 'bien'        // 60–74
  | 'regular'     // 40–59
  | 'critico';    // 0–39

export interface DailyFinancialScore {
  date: string; // YYYY-MM-DD
  total: number; // 0–100
  score: number; // 0 to 100 (alias for total)
  tier: ScoreTier;
  rating: string;
  ratingEmoji: string;
  color: string;
  dimensions: ScoreDimension[];
  streak: number;
  streakDays: number;
  dailySpent?: number;
  dailyLimit?: number;
  isWithinLimit?: boolean;
  breakdown?: {
    limit: ScoreCategoryBreakdown;
    logging: ScoreCategoryBreakdown;
    budgetPacing: ScoreCategoryBreakdown;
    streak: ScoreCategoryBreakdown;
  };
  tip?: string;
  unlockedAt?: number;
}

// ─── Vencimiento ──────────────────────────────────────────────────────────────
export interface Vencimiento {
  id: string;
  icon: string;           // emoji, ej: "💳"
  title: string;          // nombre, ej: "Tarjeta Visa"
  cat: string;            // categoría, ej: "Tarjeta de crédito"
  amount: number;         // monto en ARS
  dueDate: string;        // ISO date "YYYY-MM-DD"
  isPaid?: boolean;       // si ya fue pagado
  isRecurring?: boolean;  // si se repite cada mes
  notes?: string;         // nota opcional
  provider?: string;
  categorySlug?: string;
  closeDay?: number;
  paymentCode?: string;
  autoDebit?: boolean;
  lastDigits?: string;
  reminderDaysBeforeDue?: number;
  paidAt?: number;
  paidMonth?: string;
  updatedAt?: number;
  deletedAt?: number;
}

// ─── Modo Inflación IPC (Plan Pro) ────────────────────────────────────────────
export type {
  IPCData,
  InflationSettings,
  BudgetProjection,
  InflationReport,
} from './InflationModeEngine';

// ─── Flujo de Caja (Plan Pro) ────────────────────────────────────────────────
export type {
  RecurringPattern,
  ScheduledPayment,
  DayProjection,
  CashFlowProjection,
  CashFlowAlert,
} from './CashFlowEngine';


