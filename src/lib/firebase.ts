import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  setPersistence,
  browserLocalPersistence,
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut as firebaseSignOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  updateDoc,
  getDoc, 
  getDocs, 
  deleteDoc, 
  collection, 
  getDocFromServer,
  query,
  orderBy,
  serverTimestamp,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Budgets, Goal, SettlementRecord, Transaction, UserAccount, Vencimiento } from '../types';
import { migrateTransactionsCategories, sanitizeBudgetCategories } from '../data/initialData';

// 1. Initialize Firebase App and Firestore with required firestoreDatabaseId
const app = initializeApp(firebaseConfig);
const databaseId = (firebaseConfig as any).firestoreDatabaseId;
export const db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
export const auth = getAuth(app);

// Forzar la persistencia local en el navegador/dispositivo para acelerar y mantener el inicio de sesión
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error('Error al configurar la persistencia de autenticación:', error);
});

export const googleProvider = new GoogleAuthProvider();
// Scope para sincronizar eventos con Google Calendar
googleProvider.addScope('https://www.googleapis.com/auth/calendar.events');
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Cache del token de acceso en memoria (NUNCA en localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

// Limpiar token en memoria cuando el usuario cierre sesión
onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedAccessToken = null;
  }
});

export { onAuthStateChanged, setPersistence, browserLocalPersistence };

// 2. Error Handler with strict FirestoreErrorInfo JSON serialization
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// 3. Test initial connection to Firestore
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase connection test: client offline or database cold-start.');
    }
    return false;
  }
}

// Format month key: 'YYYY-MM' (ej: '2026-09')
export function getMesKeyFromDate(fechaStr: string): string {
  if (!fechaStr) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }
  return fechaStr.substring(0, 7);
}

// Spanish month names helper
export const MONTH_NAMES_ES: { [key: string]: string } = {
  '01': 'Enero',
  '02': 'Febrero',
  '03': 'Marzo',
  '04': 'Abril',
  '05': 'Mayo',
  '06': 'Junio',
  '07': 'Julio',
  '08': 'Agosto',
  '09': 'Septiembre',
  '10': 'Octubre',
  '11': 'Noviembre',
  '12': 'Diciembre',
};

export function getReadableMonthName(mesKey: string): string {
  const parts = mesKey.split('-');
  if (parts.length === 2) {
    const monthName = MONTH_NAMES_ES[parts[1]] || parts[1];
    return `${monthName} ${parts[0]}`;
  }
  return mesKey;
}

// -------------------------------------------------------------
// FIRESTORE SERVICES FOLLOWING REQUESTED HIERARCHY:
// usuarios -> presupuestos -> movimientos -> [mes ej. septiembre]
// -------------------------------------------------------------

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * 1. USUARIOS: Guarda o sincroniza perfil del usuario
 * Path: /users/{userId}
 */
export async function syncUserProfileToFirestore(userId: string, account: UserAccount): Promise<void> {
  const path = `users/${userId}`;
  try {
    const rawEmail = (account.email || auth.currentUser?.email || '').trim().slice(0, 120);
    const rawName = (account.name || auth.currentUser?.displayName || 'Usuario').trim().slice(0, 100) || 'Usuario';
    const rawLastName = (account.lastName || '').trim().slice(0, 100);
    const rawPhone = (account.phone || '').trim().slice(0, 30);
    const rawCurrency = (account.currency || 'ARS').trim().slice(0, 10) || 'ARS';

    await setDoc(doc(db, 'users', userId), stripUndefinedDeep({
      id: userId,
      email: rawEmail,
      name: rawName,
      lastName: rawLastName,
      phone: rawPhone,
      partnerName: (account.partnerName || '').trim().slice(0, 100),
      accountType: account.accountType === 'pareja' ? 'pareja' : 'individual',
      accountCode: account.accountCode || '',
      selectedPlanId: account.selectedPlanId || (account.accountType === 'pareja' ? 'pareja' : 'individual'),
      emailVerified: Boolean(account.emailVerified),
      currency: rawCurrency,
      updatedAt: new Date().toISOString(),
      createdAt: account.createdAt ? new Date(account.createdAt).toISOString() : new Date().toISOString()
    }), { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * 1. USUARIOS: Obtiene el perfil del usuario
 * Path: /users/{userId}
 */
export async function getUserProfileFromFirestore(userId: string): Promise<UserAccount | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (snap.exists()) {
      return snap.data() as UserAccount;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * 2. PRESUPUESTOS: Guarda la configuración de presupuestos
 * Path: /users/{userId}/presupuestos/actual
 */
export async function syncBudgetsToFirestore(userId: string, budgets: Budgets): Promise<void> {
  const path = `users/${userId}/presupuestos/actual`;
  try {
    const cleanCategories = sanitizeBudgetCategories(budgets.categories, budgets.subcategories).categories;
    await setDoc(doc(db, 'users', userId, 'presupuestos', 'actual'), {
      userId,
      categories: cleanCategories,
      subcategories: budgets.subcategories || {},
      alertThresholdPercent: budgets.alertThresholdPercent ?? 80,
      projectionGrowthPercent: budgets.projectionGrowthPercent ?? 0,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * 2. PRESUPUESTOS: Lee los presupuestos del usuario
 * Path: /users/{userId}/presupuestos/actual
 */
export async function getBudgetsFromFirestore(userId: string): Promise<Budgets | null> {
  const path = `users/${userId}/presupuestos/actual`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'presupuestos', 'actual'));
    if (snap.exists()) {
      const data = snap.data();
      return {
        categories: sanitizeBudgetCategories(data.categories, data.subcategories).categories,
        subcategories: data.subcategories || {},
        alertThresholdPercent: data.alertThresholdPercent,
        projectionGrowthPercent: data.projectionGrowthPercent,
        lastProjectedDate: data.updatedAt
      };
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Escucha en tiempo real los presupuestos del usuario.
 * Path: /users/{userId}/presupuestos/actual
 */
export function listenToBudgets(
  userId: string,
  onUpdate: (budgets: Budgets) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'users', userId, 'presupuestos', 'actual'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        onUpdate({
          categories: sanitizeBudgetCategories(data.categories, data.subcategories).categories,
          subcategories: data.subcategories || {},
          alertThresholdPercent: data.alertThresholdPercent,
          projectionGrowthPercent: data.projectionGrowthPercent,
          lastProjectedDate: data.updatedAt
        });
      }
    },
    (error) => {
      console.warn('Realtime listener error on budgets:', error);
      onError?.(error);
    }
  );
}

/**
 * Estado que no forma parte de un movimiento individual. Mantenerlo en
 * Firestore evita que un dispositivo nuevo dependa de localStorage o de la
 * carpeta temporal de un servidor serverless.
 */
export async function syncAppStateToFirestore(userId: string, state: Record<string, unknown>): Promise<void> {
  const path = `users/${userId}/estado/actual`;
  try {
    const rawState = { ...(state || {}) };
    const hasBudgets = Boolean(rawState.budgets && typeof rawState.budgets === 'object');
    if (hasBudgets) {
      const b = rawState.budgets as Budgets;
      rawState.budgets = {
        ...b,
        categories: sanitizeBudgetCategories(
          b.categories,
          b.subcategories,
          rawState.categoryMap as Record<string, string[]> | undefined
        ).categories,
      };
    }
    const hasCategoryMap = Boolean(rawState.categoryMap && typeof rawState.categoryMap === 'object');
    const cleanState = stripUndefinedDeep(rawState);
    const payload = {
      ...cleanState,
      userId,
      updatedAt: serverTimestamp(),
    };
    await setDoc(
      doc(db, 'users', userId, 'estado', 'actual'),
      payload,
      hasBudgets || hasCategoryMap ? { mergeFields: Object.keys(payload) } : { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getAppStateFromFirestore(userId: string): Promise<Record<string, unknown> | null> {
  const path = `users/${userId}/estado/actual`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'estado', 'actual'));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Escucha cambios en tiempo real del estado de la aplicación (PC <-> Celular).
 * Path: /users/{userId}/estado/actual
 */
export function listenToAppState(
  userId: string,
  onUpdate: (state: Record<string, unknown>) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'users', userId, 'estado', 'actual'),
    (snap) => {
      // Emit an empty state for brand-new accounts so the client can
      // distinguish "no data exists yet" from "keep old local data".
      onUpdate(
        snap.exists()
          ? snap.data() as Record<string, unknown>
          : {},
      );
    },
    (error) => {
      console.warn('Realtime listener error on appState:', error);
      onError?.(error);
    }
  );
}

/**
 * 3. MOVIMIENTOS PARTICIONADOS POR MES (Optimización de lecturas):
 * Path: /users/{userId}/movimientos/{mesKey}/items/{txId}
 * No descarga el histórico completo; cada mes es independiente.
 */
export async function saveMovementToFirestore(userId: string, tx: Transaction): Promise<void> {
  const mesKey = getMesKeyFromDate(tx.fecha);
  const monthDocPath = `users/${userId}/movimientos/${mesKey}`;
  const itemDocPath = `${monthDocPath}/items/${tx.id}`;

  try {
    // 1. Guardar o actualizar el contenedor del mes
    await setDoc(doc(db, 'users', userId, 'movimientos', mesKey), {
      userId,
      mesKey,
      nombreMes: getReadableMonthName(mesKey),
      updatedAt: new Date().toISOString()
    }, { merge: true });

    // 2. Guardar el movimiento específico bajo el mes correspondiente
    await setDoc(doc(db, 'users', userId, 'movimientos', mesKey, 'items', tx.id), {
      id: tx.id,
      userId,
      mesKey,
      concepto: tx.concepto,
      descripcion: tx.descripcion || '',
      monto: Number(tx.monto) || 0,
      moneda: tx.moneda || 'ARS',
      categoria: tx.categoria || 'Varios',
      subcategoria: tx.subcategoria || '',
      fecha: tx.fecha,
      tipo: tx.tipo || 'individual',
      tipoTransaccion: tx.tipoTransaccion || 'gasto',
      pagadoPor: tx.pagadoPor || 'user1',
      splitType: tx.splitType || '50_50',
      user1Percent: tx.user1Percent ?? 50,
      user2Percent: tx.user2Percent ?? 50,
      user1Amount: tx.user1Amount ?? 0,
      user2Amount: tx.user2Amount ?? 0,
      metodoPago: tx.metodoPago || 'Efectivo',
      esCuotas: Boolean(tx.esCuotas),
      cuotasTotal: tx.cuotasTotal || 1,
      cuotaActual: tx.cuotaActual || 1,
      montoCuota: tx.montoCuota || tx.monto,
      tarjetaNombre: tx.tarjetaNombre || '',
      createdAt: tx.createdAt || Date.now()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, itemDocPath);
  }
}

/**
 * Elimina un movimiento de su mes correspondiente en Firestore
 */
export async function deleteMovementFromFirestore(userId: string, txId: string, fecha: string): Promise<void> {
  const mesKey = getMesKeyFromDate(fecha);
  const itemDocPath = `users/${userId}/movimientos/${mesKey}/items/${txId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'movimientos', mesKey, 'items', txId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, itemDocPath);
  }
}

/**
 * Obtiene ÚNICAMENTE los movimientos de un mes específico (ej: septiembre '2026-09').
 * ¡Esto evita leer o transferir todos los gastos históricos del usuario!
 * Path: /users/{userId}/movimientos/{mesKey}/items
 */
export async function getMonthMovementsFromFirestore(userId: string, mesKey: string): Promise<Transaction[]> {
  const collectionPath = `users/${userId}/movimientos/${mesKey}/items`;
  try {
    const q = query(
      collection(db, 'users', userId, 'movimientos', mesKey, 'items'),
      orderBy('fecha', 'desc')
    );
    const snap = await getDocs(q);
    const results: Transaction[] = [];
    snap.forEach((docSnap) => {
      results.push(docSnap.data() as Transaction);
    });
    return results;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionPath);
  }
}

/**
 * Escucha en tiempo real los movimientos de un mes (PC <-> Celular).
 * Al registrar un gasto en la PC, el celular lo recibe inmediatamente, y viceversa.
 * Path: /users/{userId}/movimientos/{mesKey}/items
 */
export function listenToMonthMovements(
  userId: string,
  mesKey: string,
  onUpdate: (transactions: Transaction[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const itemsCollection = collection(db, 'users', userId, 'movimientos', mesKey, 'items');
  return onSnapshot(
    itemsCollection,
    (snap) => {
      const results: Transaction[] = [];
      snap.forEach((docSnap) => {
        results.push(docSnap.data() as Transaction);
      });
      // Ordenar en memoria descendente por fecha y fecha de creación
      results.sort((a, b) => {
        const dateDiff = (b.fecha || '').localeCompare(a.fecha || '');
        if (dateDiff !== 0) return dateDiff;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      onUpdate(results);
    },
    (error) => {
      console.warn(`Realtime listener error on movimientos ${mesKey}:`, error);
      onError?.(error);
    }
  );
}

/**
 * Obtiene la lista de meses disponibles (índice ligero sin descargar sus transacciones).
 * Permite al usuario elegir qué mes histórico desea ver sin gastar lecturas en sus ítems.
 * Path: /users/{userId}/movimientos
 */
export async function getAvailableMonthsFromFirestore(userId: string): Promise<{ mesKey: string; nombreMes: string }[]> {
  const collectionPath = `users/${userId}/movimientos`;
  try {
    const snap = await getDocs(collection(db, 'users', userId, 'movimientos'));
    const months: { mesKey: string; nombreMes: string }[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      months.push({
        mesKey: docSnap.id,
        nombreMes: data.nombreMes || getReadableMonthName(docSnap.id)
      });
    });
    // Ordenar descendente (más recientes primero)
    months.sort((a, b) => b.mesKey.localeCompare(a.mesKey));
    return months;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionPath);
  }
}

export interface CoupleRoomMember {
  uid?: string;
  email: string;
  name: string;
  role: 'user1' | 'user2';
  lastSeen: number;
}

export interface CoupleRoomData {
  accountCode: string;
  ownerUid: string;
  ownerEmail?: string;
  user1Name: string;
  user2Name: string;
  memberUids: string[];
  members: CoupleRoomMember[];
  sharedTransactions: Transaction[];
  settlementHistory: SettlementRecord[];
  sharedBudgets?: Budgets;
  sharedGoals?: Goal[];
  sharedVencimientos?: Vencimiento[];
  createdAt?: number;
  updatedAt: number;
}

const GENERIC_PARTNER_LABELS = new Set([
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

const isGenericLabel = (val?: string | null): boolean =>
  GENERIC_PARTNER_LABELS.has(String(val || '').trim().toLowerCase());

export function normalizeFirestoreAccountCode(raw?: string | null): string {
  return (raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

function hasBudgetEntries(b?: Budgets | null): boolean {
  if (!b || typeof b !== 'object') return false;
  if (Object.values(b.categories || {}).some((val) => Number(val || 0) > 0)) return true;
  if (Object.values(b.subcategories || {}).some((val) => Number(val || 0) > 0)) return true;
  if (Boolean(b.name || b.income)) return true;
  return false;
}

export function hasMeaningfulBudgets(b?: Budgets | null): boolean {
  if (!b || typeof b !== 'object') return false;
  if (hasBudgetEntries(b)) return true;
  if (Number(b.updatedAt || 0) > 0) return true;
  return false;
}

export function mergeBudgetsForRoom(
  localBudgets?: Budgets | null,
  remoteBudgets?: Budgets | null,
): { merged: Budgets; changedVsRemote: boolean } {
  const localHas = hasMeaningfulBudgets(localBudgets);
  const remoteHas = hasMeaningfulBudgets(remoteBudgets);
  const normalize = (b: Budgets, fallbackTs?: number): Budgets => ({
    ...b,
    categories: sanitizeBudgetCategories(b.categories, b.subcategories).categories,
    subcategories: b.subcategories || {},
    updatedAt: Number(b.updatedAt || fallbackTs || 0) || undefined,
  });

  if (!remoteHas && !localHas) {
    return {
      merged: remoteBudgets ? normalize(remoteBudgets) : { categories: {}, subcategories: {} },
      changedVsRemote: false,
    };
  }
  if (localHas && !remoteHas) {
    return {
      merged: normalize(localBudgets!, Date.now()),
      changedVsRemote: true,
    };
  }
  if (!localHas && remoteHas) {
    return {
      merged: normalize(remoteBudgets!),
      changedVsRemote: false,
    };
  }

  const localTs = Number(localBudgets?.updatedAt || 0);
  const remoteTs = Number(remoteBudgets?.updatedAt || 0);

  if (localTs > remoteTs) {
    return {
      merged: normalize(localBudgets!, localTs),
      changedVsRemote: true,
    };
  }

  // Legacy accounts without timestamps on both sides, or remote touched only metadata without entries
  if (
    localTs === remoteTs ||
    (localTs === 0 && hasBudgetEntries(localBudgets) && !hasBudgetEntries(remoteBudgets))
  ) {
    const mergedCats: Record<string, number> = { ...(remoteBudgets?.categories || {}) };
    for (const [k, val] of Object.entries(localBudgets?.categories || {})) {
      const numVal = Number(val || 0);
      if (numVal > 0 && !(Number(mergedCats[k] || 0) > 0)) {
        mergedCats[k] = numVal;
      } else if (!(k in mergedCats)) {
        mergedCats[k] = numVal;
      }
    }
    const mergedSubs: Record<string, number> = { ...(remoteBudgets?.subcategories || {}) };
    for (const [k, val] of Object.entries(localBudgets?.subcategories || {})) {
      const numVal = Number(val || 0);
      if (numVal > 0 && !(Number(mergedSubs[k] || 0) > 0)) {
        mergedSubs[k] = numVal;
      } else if (!(k in mergedSubs)) {
        mergedSubs[k] = numVal;
      }
    }
    const sanitizedMergedCats = sanitizeBudgetCategories(mergedCats, mergedSubs).categories;
    const mergedObj: Budgets = {
      ...(remoteBudgets || {}),
      ...(localBudgets || {}),
      name: remoteBudgets?.name || localBudgets?.name,
      income: remoteBudgets?.income || localBudgets?.income,
      alertThresholdPercent: remoteBudgets?.alertThresholdPercent ?? localBudgets?.alertThresholdPercent,
      projectionGrowthPercent: remoteBudgets?.projectionGrowthPercent ?? localBudgets?.projectionGrowthPercent,
      categories: sanitizedMergedCats,
      subcategories: mergedSubs,
      updatedAt: Math.max(localTs, remoteTs) || Date.now(),
    };
    const changedVsRemote =
      JSON.stringify({ ...(remoteBudgets || {}), updatedAt: undefined }) !==
      JSON.stringify({ ...mergedObj, updatedAt: undefined });
    return {
      merged: mergedObj,
      changedVsRemote,
    };
  }

  return {
    merged: normalize(remoteBudgets!, remoteTs),
    changedVsRemote: false,
  };
}

export function mergeGoalsForRoom(
  localGoals: Goal[],
  remoteGoals: Goal[],
): { merged: Goal[]; changedVsRemote: boolean } {
  const map = new Map<string, Goal>();
  for (const g of remoteGoals || []) {
    if (g?.id) map.set(g.id, g);
  }
  let changedVsRemote = false;
  for (const g of localGoals || []) {
    if (!g?.id) continue;
    const prev = map.get(g.id);
    if (!prev) {
      map.set(g.id, g);
      changedVsRemote = true;
    } else if (g.deletedAt && !prev.deletedAt) {
      map.set(g.id, {
        ...prev,
        ...g,
        deletedAt: g.deletedAt,
        updatedAt: Math.max(Number(g.updatedAt || 0), Number(g.deletedAt || 0)),
      });
      changedVsRemote = true;
    } else if (!g.deletedAt && prev.deletedAt) {
      continue;
    } else {
      const prevTs = Number(prev.updatedAt || prev.createdAt || 0);
      const nextTs = Number(g.updatedAt || g.createdAt || 0);
      if (nextTs > prevTs) {
        map.set(g.id, { ...prev, ...g });
        changedVsRemote = true;
      }
    }
  }
  const merged = Array.from(map.values())
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .slice(0, 200);
  return { merged, changedVsRemote };
}

export function mergeVencimientosForRoom(
  localVencs: Vencimiento[],
  remoteVencs: Vencimiento[],
): { merged: Vencimiento[]; changedVsRemote: boolean } {
  const map = new Map<string, Vencimiento>();
  for (const v of remoteVencs || []) {
    if (v?.id) map.set(v.id, v);
  }
  let changedVsRemote = false;
  for (const v of localVencs || []) {
    if (!v?.id) continue;
    const prev = map.get(v.id);
    if (!prev) {
      map.set(v.id, v);
      changedVsRemote = true;
    } else if (v.deletedAt && !prev.deletedAt) {
      map.set(v.id, {
        ...prev,
        ...v,
        deletedAt: v.deletedAt,
        updatedAt: Math.max(Number(v.updatedAt || 0), Number(v.deletedAt || 0)),
      });
      changedVsRemote = true;
    } else if (!v.deletedAt && prev.deletedAt) {
      continue;
    } else {
      const prevTs = Number(prev.updatedAt || 0);
      const nextTs = Number(v.updatedAt || 0);
      if (nextTs > prevTs) {
        map.set(v.id, { ...prev, ...v });
        changedVsRemote = true;
      }
    }
  }
  const merged = Array.from(map.values())
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
    .slice(0, 500);
  return { merged, changedVsRemote };
}

export function mergeSharedTransactionsForRoom(
  localTxs: Transaction[],
  remoteTxs: Transaction[],
): { merged: Transaction[]; changedVsRemote: boolean } {
  const map = new Map<string, Transaction>();
  for (const tx of remoteTxs || []) {
    if (tx?.id && tx.tipo === 'pareja') {
      map.set(tx.id, tx);
    }
  }
  let changedVsRemote = false;
  for (const tx of localTxs || []) {
    if (!tx?.id || tx.tipo !== 'pareja') continue;
    const prev = map.get(tx.id);
    if (!prev) {
      map.set(tx.id, tx);
      changedVsRemote = true;
    } else if (tx.deletedAt && !prev.deletedAt) {
      map.set(tx.id, { ...prev, ...tx, deletedAt: tx.deletedAt });
      changedVsRemote = true;
    } else if (!tx.deletedAt && prev.deletedAt) {
      // Preserve tombstone if already deleted
      continue;
    } else {
      const prevTs = Number(prev.updatedAt || prev.createdAt || 0);
      const nextTs = Number(tx.updatedAt || tx.createdAt || 0);
      if (nextTs > prevTs) {
        map.set(tx.id, { ...prev, ...tx });
        changedVsRemote = true;
      }
    }
  }
  const rawMerged = Array.from(map.values())
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
    .slice(0, 2000);
  const { transactions: merged, didMigrate } = migrateTransactionsCategories(rawMerged);
  return { merged, changedVsRemote: changedVsRemote || didMigrate };
}

function mergeSettlementsForRoom(
  localList: SettlementRecord[],
  remoteList: SettlementRecord[],
): { merged: SettlementRecord[]; changedVsRemote: boolean } {
  const map = new Map<string, SettlementRecord>();
  for (const st of remoteList || []) {
    if (st?.id) map.set(st.id, st);
  }
  let changedVsRemote = false;
  for (const st of localList || []) {
    if (st?.id && !map.has(st.id)) {
      map.set(st.id, st);
      changedVsRemote = true;
    }
  }
  return { merged: Array.from(map.values()).slice(0, 500), changedVsRemote };
}

/**
 * Crea o sincroniza la sala compartida de Plan Dúo en Firestore (`/parejas/{accountCode}`).
 * Permite que cualquier otro dispositivo encuentre el código de forma instantánea y segura.
 */
export async function ensureOrSyncCoupleRoomInFirestore(params: {
  accountCode: string;
  userUid: string;
  userEmail: string;
  userName: string;
  currentUserRole: 'user1' | 'user2';
  partnerName?: string;
  sharedTransactions: Transaction[];
  settlementHistory: SettlementRecord[];
  sharedBudgets?: Budgets;
  sharedGoals?: Goal[];
  sharedVencimientos?: Vencimiento[];
  forceWrite?: boolean;
}): Promise<CoupleRoomData | null> {
  const cleanCode = normalizeFirestoreAccountCode(params.accountCode);
  if (!cleanCode || cleanCode.length < 6 || !params.userUid) return null;

  const path = `parejas/${cleanCode}`;
  const roomRef = doc(db, 'parejas', cleanCode);
  const now = Date.now();
  const cleanEmail = (params.userEmail || '').trim().toLowerCase().slice(0, 120);
  const displayName = (params.userName || 'Integrante').trim().slice(0, 100) || 'Integrante';
  const cleanSharedTxs = (params.sharedTransactions || [])
    .filter((t) => t && t.tipo === 'pareja')
    .slice(0, 2000);
  const cleanSettlements = (params.settlementHistory || []).slice(0, 500);
  const cleanGoals = (params.sharedGoals || []).filter((g) => Boolean(g?.id)).slice(0, 200);
  const cleanVencs = (params.sharedVencimientos || []).filter((v) => Boolean(v?.id)).slice(0, 500);

  try {
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      const initialPartner = (params.partnerName || '').trim().slice(0, 100);
      const resolvedPartner = !isGenericLabel(initialPartner) ? initialPartner : '';
      const { merged: initialBudgets } = mergeBudgetsForRoom(params.sharedBudgets, undefined);
      const initialRoom: CoupleRoomData = {
        accountCode: cleanCode,
        ownerUid: params.userUid.slice(0, 128),
        ownerEmail: cleanEmail,
        user1Name: params.currentUserRole === 'user1' ? displayName : (resolvedPartner || 'Titular 1'),
        user2Name: params.currentUserRole === 'user2' ? displayName : (resolvedPartner || 'Cuenta Compartida'),
        memberUids: [params.userUid.slice(0, 128)],
        members: [
          {
            uid: params.userUid.slice(0, 128),
            email: cleanEmail,
            name: displayName,
            role: params.currentUserRole,
            lastSeen: now,
          },
        ],
        sharedTransactions: cleanSharedTxs,
        settlementHistory: cleanSettlements,
        ...(hasMeaningfulBudgets(initialBudgets) ? { sharedBudgets: initialBudgets } : {}),
        ...(cleanGoals.length > 0 ? { sharedGoals: cleanGoals } : {}),
        ...(cleanVencs.length > 0 ? { sharedVencimientos: cleanVencs } : {}),
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(roomRef, stripUndefinedDeep(initialRoom));
      return initialRoom;
    }

    const existing = snap.data() as CoupleRoomData;
    const existingMemberUids = Array.isArray(existing.memberUids) ? [...existing.memberUids] : [];
    const isMember = existingMemberUids.includes(params.userUid);
    if (!isMember && existingMemberUids.length >= 4) {
      return existing;
    }

    const members: CoupleRoomMember[] = Array.isArray(existing.members)
      ? existing.members.slice(0, 4).map((m) => ({ ...m }))
      : [];
    const existingMemberIdx = members.findIndex(
      (m) => m.uid === params.userUid || (cleanEmail && m.email === cleanEmail),
    );
    const previousLastSeen = existingMemberIdx >= 0 ? Number(members[existingMemberIdx].lastSeen || 0) : 0;
    const previousMemberName = existingMemberIdx >= 0 ? members[existingMemberIdx].name : '';

    if (existingMemberIdx >= 0) {
      members[existingMemberIdx] = {
        uid: params.userUid.slice(0, 128),
        email: cleanEmail || members[existingMemberIdx].email || '',
        name: displayName,
        role: members[existingMemberIdx].role || params.currentUserRole,
        lastSeen: now,
      };
    } else if (members.length < 4) {
      members.push({
        uid: params.userUid.slice(0, 128),
        email: cleanEmail,
        name: displayName,
        role: params.currentUserRole,
        lastSeen: now,
      });
    }

    const user1Member =
      members.find((m) => m.role === 'user1') ||
      members.find((m) => m.uid === existing.ownerUid) ||
      members[0];
    const isSameMember = (a?: CoupleRoomMember, b?: CoupleRoomMember) =>
      Boolean(
        a &&
          b &&
          ((a.uid && b.uid && a.uid === b.uid) ||
            (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase())),
      );
    const user2Member =
      members.find((m) => !isSameMember(m, user1Member) && m.role === 'user2') ||
      members.find((m) => !isSameMember(m, user1Member));

    const resolvedUser1Name = (
      (!isGenericLabel(user1Member?.name) ? user1Member?.name : '') ||
      (!isGenericLabel(existing.user1Name) ? existing.user1Name : '') ||
      user1Member?.name ||
      existing.user1Name ||
      'Titular 1'
    ).slice(0, 100);
    const cleanPartnerParam = (params.partnerName || '').trim();
    const safeUser2MemberName =
      user2Member?.name &&
      !isGenericLabel(user2Member.name) &&
      user2Member.name.trim().toLowerCase() !== resolvedUser1Name.toLowerCase()
        ? user2Member.name.trim()
        : '';
    const safePartnerParam =
      cleanPartnerParam &&
      !isGenericLabel(cleanPartnerParam) &&
      cleanPartnerParam.toLowerCase() !== resolvedUser1Name.toLowerCase()
        ? cleanPartnerParam
        : '';
    const safeExistingUser2 =
      existing.user2Name &&
      !isGenericLabel(existing.user2Name) &&
      existing.user2Name.trim().toLowerCase() !== resolvedUser1Name.toLowerCase()
        ? existing.user2Name.trim()
        : '';
    const resolvedUser2Name = (
      safeUser2MemberName ||
      safePartnerParam ||
      safeExistingUser2 ||
      (user2Member?.name && user2Member.name.trim().toLowerCase() !== resolvedUser1Name.toLowerCase() ? user2Member.name : '') ||
      'Cuenta Compartida'
    ).slice(0, 100);

    let activeMemberUids = existingMemberUids.slice(0, 4);
    if (!isMember) {
      // Auto-reparar membresía para cuentas ya vinculadas antes de crear /parejas en Firestore (Regla Branch 2)
      activeMemberUids = [...existingMemberUids, params.userUid.slice(0, 128)].slice(0, 4);
      await updateDoc(
        roomRef,
        stripUndefinedDeep({
          memberUids: activeMemberUids,
          members,
          user2Name: resolvedUser2Name,
          updatedAt: now,
        }),
      );
    }

    const { merged: mergedTxs, changedVsRemote: txsChanged } = mergeSharedTransactionsForRoom(
      cleanSharedTxs,
      existing.sharedTransactions || [],
    );
    const { merged: mergedSettlements, changedVsRemote: settlementsChanged } = mergeSettlementsForRoom(
      cleanSettlements,
      existing.settlementHistory || [],
    );
    const { merged: mergedBudgets, changedVsRemote: budgetsChanged } = mergeBudgetsForRoom(
      params.sharedBudgets,
      existing.sharedBudgets,
    );
    const { merged: mergedGoals, changedVsRemote: goalsChanged } = mergeGoalsForRoom(
      cleanGoals,
      existing.sharedGoals || [],
    );
    const { merged: mergedVencimientos, changedVsRemote: vencimientosChanged } = mergeVencimientosForRoom(
      cleanVencs,
      existing.sharedVencimientos || [],
    );

    const namesChanged =
      resolvedUser1Name !== (existing.user1Name || '') ||
      resolvedUser2Name !== (existing.user2Name || '') ||
      displayName !== previousMemberName;
    const staleHeartbeat = now - previousLastSeen > 60_000;

    if (
      params.forceWrite ||
      !isMember ||
      txsChanged ||
      settlementsChanged ||
      budgetsChanged ||
      goalsChanged ||
      vencimientosChanged ||
      namesChanged ||
      staleHeartbeat
    ) {
      await updateDoc(
        roomRef,
        stripUndefinedDeep({
          user1Name: resolvedUser1Name,
          user2Name: resolvedUser2Name,
          memberUids: activeMemberUids,
          members,
          sharedTransactions: mergedTxs,
          settlementHistory: mergedSettlements,
          ...(hasMeaningfulBudgets(mergedBudgets) ? { sharedBudgets: mergedBudgets } : {}),
          sharedGoals: mergedGoals,
          sharedVencimientos: mergedVencimientos,
          updatedAt: now,
        }),
      );
    }

    return {
      ...existing,
      user1Name: resolvedUser1Name,
      user2Name: resolvedUser2Name,
      memberUids: activeMemberUids,
      members,
      sharedTransactions: mergedTxs,
      settlementHistory: mergedSettlements,
      sharedBudgets: hasMeaningfulBudgets(mergedBudgets) ? mergedBudgets : existing.sharedBudgets,
      sharedGoals: mergedGoals,
      sharedVencimientos: mergedVencimientos,
      updatedAt: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Busca una sala por su código único COMPARTIDA-XXXXXX en Firestore y vincula al usuario actual.
 */
export async function joinCoupleRoomInFirestore(params: {
  targetCode: string;
  userUid: string;
  userEmail: string;
  userName: string;
  currentAccountCode?: string;
}): Promise<{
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
}> {
  const cleanTargetCode = normalizeFirestoreAccountCode(params.targetCode);
  const cleanCurrentCode = normalizeFirestoreAccountCode(params.currentAccountCode);

  if (!cleanTargetCode || cleanTargetCode.length < 6) {
    return {
      success: false,
      error: 'Ingresá un código de vínculo válido (ej: COMPARTIDA-8WNEBA).',
    };
  }
  if (cleanCurrentCode && cleanTargetCode === cleanCurrentCode) {
    return {
      success: false,
      error: 'Ese es tu propio código actual. Pedile a tu pareja el código de su perfil para vincularse.',
    };
  }
  if (!params.userUid) {
    return {
      success: false,
      error: 'Iniciá sesión para vincular tu cuenta.',
    };
  }

  const path = `parejas/${cleanTargetCode}`;
  const roomRef = doc(db, 'parejas', cleanTargetCode);
  const now = Date.now();
  const cleanEmail = (params.userEmail || '').trim().toLowerCase().slice(0, 120);
  const joinName = (params.userName || 'Pareja').trim().slice(0, 100) || 'Pareja';

  try {
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      return {
        success: false,
        notFound: true,
        error: 'No encontramos una cuenta compartida con ese código. Verificá que esté bien escrito y que tu pareja haya iniciado sesión en la app.',
      };
    }

    const room = snap.data() as CoupleRoomData;
    const existingMemberUids = Array.isArray(room.memberUids) ? [...room.memberUids] : [];
    const alreadyInUids = existingMemberUids.includes(params.userUid);

    if (!alreadyInUids && existingMemberUids.length >= 4) {
      return {
        success: false,
        error: 'Esta cuenta compartida ya alcanzó el máximo de integrantes permitidos.',
      };
    }

    const assignedRole: 'user1' | 'user2' = room.ownerUid === params.userUid ? 'user1' : 'user2';
    const nextMemberUids = alreadyInUids
      ? existingMemberUids.slice(0, 4)
      : [...existingMemberUids, params.userUid.slice(0, 128)].slice(0, 4);

    const members: CoupleRoomMember[] = Array.isArray(room.members)
      ? room.members.slice(0, 4).map((m) => ({ ...m }))
      : [];
    const existingIdx = members.findIndex(
      (m) => m.uid === params.userUid || (cleanEmail && m.email === cleanEmail),
    );
    if (existingIdx >= 0) {
      members[existingIdx] = {
        uid: params.userUid.slice(0, 128),
        email: cleanEmail || members[existingIdx].email || '',
        name: joinName,
        role: assignedRole,
        lastSeen: now,
      };
    } else if (members.length < 4) {
      members.push({
        uid: params.userUid.slice(0, 128),
        email: cleanEmail,
        name: joinName,
        role: assignedRole,
        lastSeen: now,
      });
    }

    const ownerMember =
      members.find((m) => m.role === 'user1') ||
      members.find((m) => m.uid === room.ownerUid) ||
      members[0];
    const isSameMember = (a?: CoupleRoomMember, b?: CoupleRoomMember) =>
      Boolean(
        a &&
          b &&
          ((a.uid && b.uid && a.uid === b.uid) ||
            (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase())),
      );
    const partnerMember =
      members.find((m) => !isSameMember(m, ownerMember) && m.role === 'user2') ||
      members.find((m) => !isSameMember(m, ownerMember));

    const user1Name = (
      (!isGenericLabel(ownerMember?.name) ? ownerMember?.name : '') ||
      (!isGenericLabel(room.user1Name) ? room.user1Name : '') ||
      ownerMember?.name ||
      room.user1Name ||
      'Titular 1'
    ).slice(0, 100);
    const safePartnerMember =
      partnerMember?.name &&
      !isGenericLabel(partnerMember.name) &&
      partnerMember.name.trim().toLowerCase() !== user1Name.toLowerCase()
        ? partnerMember.name
        : '';
    const safeRoomUser2 =
      room.user2Name &&
      !isGenericLabel(room.user2Name) &&
      room.user2Name.trim().toLowerCase() !== user1Name.toLowerCase()
        ? room.user2Name
        : '';
    const user2Name = (
      assignedRole === 'user2'
        ? joinName
        : safePartnerMember || safeRoomUser2 || 'Cuenta Compartida'
    ).slice(0, 100);

    await updateDoc(
      roomRef,
      stripUndefinedDeep({
        memberUids: nextMemberUids,
        members,
        user2Name,
        updatedAt: now,
      }),
    );

    return {
      success: true,
      accountCode: cleanTargetCode,
      assignedRole,
      user1Name,
      user2Name,
      members,
      sharedTransactions: Array.isArray(room.sharedTransactions)
        ? room.sharedTransactions.filter((t) => t && t.tipo === 'pareja')
        : [],
      settlementHistory: Array.isArray(room.settlementHistory) ? room.settlementHistory : [],
      sharedBudgets: room.sharedBudgets,
      sharedGoals: Array.isArray(room.sharedGoals) ? room.sharedGoals : [],
      sharedVencimientos: Array.isArray(room.sharedVencimientos) ? room.sharedVencimientos : [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Escucha cambios en tiempo real de la sala compartida en Firestore (`/parejas/{accountCode}`).
 */
export function listenToCoupleRoomInFirestore(
  accountCode: string,
  onUpdate: (room: CoupleRoomData | null) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const cleanCode = normalizeFirestoreAccountCode(accountCode);
  if (!cleanCode || cleanCode.length < 6) {
    return () => {};
  }
  const path = `parejas/${cleanCode}`;
  return onSnapshot(
    doc(db, 'parejas', cleanCode),
    (snap) => {
      onUpdate(snap.exists() ? (snap.data() as CoupleRoomData) : null);
    },
    (error) => {
      console.warn(`Realtime listener error on ${path}:`, error);
      onError?.(error);
    },
  );
}


/**
 * Registro con Correo y Contraseña mediante Firebase Auth
 * Crea la cuenta en Firebase Auth y despacha automáticamente el correo de verificación.
 */
export async function registerWithEmailFirebase(
  email: string, 
  pass: string, 
  name: string,
  lastName?: string
): Promise<FirebaseUser> {
  const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
  const fullName = `${name} ${lastName || ''}`.trim();
  if (fullName) {
    try {
      await updateProfile(userCredential.user, { displayName: fullName });
    } catch (e) {
      console.warn('Could not update displayName:', e);
    }
  }

  // Envía el correo de verificación oficial de Firebase
  try {
    await sendEmailVerification(userCredential.user);
  } catch (err) {
    console.warn('Error sending verification email via Firebase Auth:', err);
  }

  return userCredential.user;
}

/**
 * Reenviar correo de verificación oficial de Firebase
 * Si no hay sesión activa pero se proveen email y pass, recupera la sesión primero.
 */
export async function sendVerificationEmailFirebase(email?: string, pass?: string): Promise<boolean> {
  let user = auth.currentUser;
  if (!user && email && pass) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      user = cred.user;
    } catch (loginErr) {
      console.warn('Could not auto-login to resend verification:', loginErr);
    }
  }

  if (user) {
    await sendEmailVerification(user);
    return true;
  }

  return false;
}

/**
 * Iniciar sesión con Correo y Contraseña mediante Firebase Auth
 */
export async function loginWithEmailFirebase(email: string, pass: string): Promise<FirebaseUser> {
  const userCredential = await signInWithEmailAndPassword(auth, email, pass);
  return userCredential.user;
}

/**
 * Recarga y verifica el estado de verificación de correo en Firebase
 */
export async function checkEmailVerifiedFirebase(email?: string, pass?: string): Promise<boolean> {
  let user = auth.currentUser;
  if (!user && email && pass) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      user = cred.user;
    } catch {}
  }
  if (!user) return false;
  try {
    await user.reload();
    return Boolean(user.emailVerified);
  } catch {
    return false;
  }
}

/**
 * Enviar correo de restablecimiento de contraseña mediante Firebase
 */
export async function sendPasswordResetFirebase(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

/**
 * Autenticación con Google
 */
export async function signInWithGoogle(): Promise<FirebaseUser | null> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
    }
    return result.user;
  } catch (error) {
    console.error('Error in signInWithGoogle:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
}

/**
 * Solicita o reutiliza el token de acceso para Google Calendar
 */
export async function requestGoogleCalendarAccessToken(): Promise<string> {
  if (cachedAccessToken) {
    return cachedAccessToken;
  }

  // 1. Intentar con ventana emergente de Firebase Google Auth
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
      return credential.accessToken;
    }
  } catch (err: any) {
    console.warn('Firebase popup calendar auth:', err);
    if (err?.code === 'auth/popup-closed-by-user') {
      throw new Error('La ventana de autorización de Google fue cerrada antes de completar el permiso.');
    }
  } finally {
    isSigningIn = false;
  }

  // 2. Si GIS está disponible en window.google, usar TokenClient
  if (typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2) {
    const clientId = firebaseConfig?.oAuthClientId || '680075201806-lgen61pj6kgv1q9otflvuanfkj6ckskg.apps.googleusercontent.com';
    return new Promise((resolve, reject) => {
      try {
        const client = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'https://www.googleapis.com/auth/calendar.events',
          callback: (res: any) => {
            if (res && res.access_token) {
              cachedAccessToken = res.access_token;
              resolve(res.access_token);
            } else if (res && res.error) {
              reject(new Error(res.error));
            } else {
              reject(new Error('No se pudo obtener el token de acceso de Google'));
            }
          },
          error_callback: (err: any) => {
            reject(new Error(err?.message || 'Error en Google Identity Services'));
          }
        });
        client.requestAccessToken({ prompt: 'consent' });
      } catch (gisError) {
        reject(gisError);
      }
    });
  }

  throw new Error('No se pudo obtener acceso a Google Calendar. Por favor autoriza la conexión con Google.');
}

/**
 * Cerrar sesión
 */
export async function logOutFirebase(): Promise<void> {
  cachedAccessToken = null;
  await firebaseSignOut(auth);
}

export { onSnapshot };
export type { Unsubscribe };

