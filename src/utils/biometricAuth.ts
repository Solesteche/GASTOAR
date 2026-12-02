export interface BiometricSecurityConfig {
  enabled: boolean;
  biometricEnabled: boolean;
  credentialId?: string;
  userEmail: string;
  userName: string;
  authProvider?: 'password' | 'google' | 'demo';
  pinHash?: string;
  requireOnStart: boolean;
  updatedAt: number;
}

export interface BiometricSupportInfo {
  supported: boolean;
  isSecureContext: boolean;
  reason?: string;
}

export interface BiometricActionResult {
  ok: boolean;
  credentialId?: string;
  error?: string;
  blockedByIframe?: boolean;
  cancelled?: boolean;
}

const STORAGE_KEY = 'gastoar_biometric_security_v1';
const SESSION_UNLOCK_KEY = 'gastoar_session_unlocked_v1';
const LAST_HIDDEN_AT_KEY = 'gastoar_last_hidden_at_v1';

// Helper: ArrayBuffer <-> Base64URL
function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64url: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output.buffer;
}

function randomBytes(length: number): Uint8Array {
  const arr = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return arr;
}

function isIframePermissionsError(err: unknown): boolean {
  const name = (err as any)?.name || '';
  const message = String((err as any)?.message || err || '').toLowerCase();
  return (
    name === 'SecurityError' ||
    message.includes('permissions policy') ||
    message.includes('publickey-credentials') ||
    message.includes('not enabled in this document') ||
    message.includes('feature is not allowed') ||
    message.includes('same-origin')
  );
}

export async function checkBiometricSupport(): Promise<BiometricSupportInfo> {
  if (typeof window === 'undefined') {
    return { supported: false, isSecureContext: false, reason: 'Entorno sin navegador.' };
  }

  const secure = Boolean(window.isSecureContext);
  if (!secure) {
    return {
      supported: false,
      isSecureContext: false,
      reason: 'La biometría requiere conexión segura (HTTPS).',
    };
  }

  if (!('PublicKeyCredential' in window) || !navigator.credentials) {
    return {
      supported: false,
      isSecureContext: secure,
      reason: 'Este navegador no soporta autenticación biométrica WebAuthn.',
    };
  }

  try {
    const fn = window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable;
    if (typeof fn === 'function') {
      const available = await fn.call(window.PublicKeyCredential);
      if (!available) {
        return {
          supported: false,
          isSecureContext: secure,
          reason: 'No se detectó lector de huellas o reconocimiento facial configurado en este equipo.',
        };
      }
    }
    return { supported: true, isSecureContext: secure };
  } catch {
    return {
      supported: false,
      isSecureContext: secure,
      reason: 'No se pudo consultar el sensor biométrico del dispositivo.',
    };
  }
}

export async function hashPin(pin: string): Promise<string> {
  const input = `gastoar-local-pin-v1:${pin.trim()}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below if subtle crypto is unavailable in non-secure test contexts
  }

  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

export async function verifyPin(pin: string, expectedHash?: string): Promise<boolean> {
  if (!expectedHash || !pin) return false;
  const computed = await hashPin(pin);
  return computed === expectedHash;
}

export async function enrollBiometricCredential(user: {
  email: string;
  name: string;
  id?: string;
}): Promise<BiometricActionResult> {
  const support = await checkBiometricSupport();
  if (!support.supported) {
    return {
      ok: false,
      error: support.reason || 'Tu dispositivo no tiene biometría disponible.',
    };
  }

  try {
    const challenge = randomBytes(32);
    const userIdSource = user.id || user.email || 'gastoar-user';
    const userIdBytes =
      typeof TextEncoder !== 'undefined'
        ? new TextEncoder().encode(userIdSource).slice(0, 64)
        : randomBytes(16);

    const publicKey: PublicKeyCredentialCreationOptions = {
      challenge: challenge.buffer as ArrayBuffer,
      rp: {
        name: 'GastoAR',
      },
      user: {
        id: userIdBytes.buffer as ArrayBuffer,
        name: user.email || 'usuario@gastoar.com',
        displayName: user.name || user.email || 'Usuario GastoAR',
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },   // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    };

    const credential = (await navigator.credentials.create({
      publicKey,
    })) as PublicKeyCredential | null;

    if (!credential || !credential.rawId) {
      return {
        ok: false,
        error: 'No se recibió confirmación del sensor biométrico.',
      };
    }

    return {
      ok: true,
      credentialId: bufferToBase64Url(credential.rawId),
    };
  } catch (err: any) {
    const name = err?.name || '';
    if (isIframePermissionsError(err)) {
      return {
        ok: false,
        blockedByIframe: true,
        error:
          'El navegador bloqueó el sensor biométrico dentro de la vista previa integrada. Abrí la app en una pestaña directa o instalala en tu celular para usar tu huella real, o configurá un PIN de respaldo ahora.',
      };
    }
    if (name === 'NotAllowedError') {
      return {
        ok: false,
        cancelled: true,
        error: 'Registro de huella cancelado o tiempo agotado. Podés intentarlo de nuevo.',
      };
    }
    return {
      ok: false,
      error: err?.message || 'No se pudo registrar la huella en este dispositivo.',
    };
  }
}

export async function verifyBiometricCredential(
  credentialId?: string,
): Promise<BiometricActionResult> {
  const support = await checkBiometricSupport();
  if (!support.supported) {
    return {
      ok: false,
      error: support.reason || 'La biometría no está disponible en este dispositivo.',
    };
  }

  try {
    const challenge = randomBytes(32);
    const allowCredentials: PublicKeyCredentialDescriptor[] = credentialId
      ? [
          {
            id: base64UrlToBuffer(credentialId),
            type: 'public-key',
            transports: ['internal', 'hybrid'],
          },
        ]
      : [];

    const publicKey: PublicKeyCredentialRequestOptions = {
      challenge: challenge.buffer as ArrayBuffer,
      allowCredentials,
      userVerification: 'required',
      timeout: 60000,
    };

    const assertion = await navigator.credentials.get({ publicKey });
    if (!assertion) {
      return {
        ok: false,
        error: 'No se pudo verificar la huella.',
      };
    }

    return { ok: true };
  } catch (err: any) {
    const name = err?.name || '';
    if (isIframePermissionsError(err)) {
      return {
        ok: false,
        blockedByIframe: true,
        error:
          'La vista previa integrada bloqueó el sensor biométrico. Usá tu PIN de respaldo o abrí GastoAR fuera del marco.',
      };
    }
    if (name === 'NotAllowedError') {
      return {
        ok: false,
        cancelled: true,
        error: 'Verificación cancelada. Tocá el botón de huella para reintentar o usá tu PIN.',
      };
    }
    return {
      ok: false,
      error: err?.message || 'Error al validar tu huella.',
    };
  }
}

export function getBiometricConfig(): BiometricSecurityConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as BiometricSecurityConfig;
  } catch {
    return null;
  }
}

export function saveBiometricConfig(config: BiometricSecurityConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function disableBiometricLock(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(SESSION_UNLOCK_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(SESSION_UNLOCK_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markSessionUnlocked(): void {
  try {
    sessionStorage.setItem(SESSION_UNLOCK_KEY, 'true');
    localStorage.removeItem(LAST_HIDDEN_AT_KEY);
  } catch {
    // Ignore
  }
}

export function lockCurrentSession(): void {
  try {
    sessionStorage.removeItem(SESSION_UNLOCK_KEY);
  } catch {
    // Ignore
  }
}

export function recordAppHiddenTimestamp(): void {
  try {
    localStorage.setItem(LAST_HIDDEN_AT_KEY, String(Date.now()));
  } catch {
    // Ignore
  }
}

export function shouldAutoLockAfterBackground(maxIdleMs: number = 3 * 60 * 1000): boolean {
  try {
    const raw = localStorage.getItem(LAST_HIDDEN_AT_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts >= maxIdleMs;
  } catch {
    return false;
  }
}
