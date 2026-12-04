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
import { Budgets, Transaction, UserAccount } from '../types';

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
    await setDoc(doc(db, 'users', userId, 'presupuestos', 'actual'), {
      userId,
      categories: budgets.categories || {},
      subcategories: budgets.subcategories || {},
      alertThresholdPercent: budgets.alertThresholdPercent ?? 80,
      projectionGrowthPercent: budgets.projectionGrowthPercent ?? 0,
      updatedAt: new Date().toISOString()
    }, { merge: true });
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
        categories: data.categories || {},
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
          categories: data.categories || {},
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
    const cleanState = stripUndefinedDeep(state || {});
    await setDoc(doc(db, 'users', userId, 'estado', 'actual'), {
      ...cleanState,
      userId,
      updatedAt: serverTimestamp(),
    }, { merge: true });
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

