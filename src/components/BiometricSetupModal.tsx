import React, { useEffect, useState } from 'react';
import {
  Fingerprint,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Lock,
  Loader2,
} from 'lucide-react';
import {
  BiometricSecurityConfig,
  BiometricSupportInfo,
  checkBiometricSupport,
  enrollBiometricCredential,
  getBiometricConfig,
  hashPin,
  markSessionUnlocked,
  saveBiometricConfig,
} from '../utils/biometricAuth';

interface BiometricSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  userName: string;
  userId?: string;
  authProvider?: 'password' | 'google' | 'demo';
  onSaved: (config: BiometricSecurityConfig) => void;
}

export const BiometricSetupModal: React.FC<BiometricSetupModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  userName,
  userId,
  authProvider = 'password',
  onSaved,
}) => {
  const [support, setSupport] = useState<BiometricSupportInfo | null>(null);
  const [checkingSupport, setCheckingSupport] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [credentialId, setCredentialId] = useState<string | undefined>(undefined);
  const [biometricReady, setBiometricReady] = useState(false);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [existingPinHash, setExistingPinHash] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const existing = getBiometricConfig();
    setCredentialId(existing?.credentialId);
    setBiometricReady(Boolean(existing?.biometricEnabled && existing?.credentialId));
    setExistingPinHash(existing?.pinHash);
    setPin('');
    setConfirmPin('');
    setErrorMsg(null);
    setInfoMsg(null);
    setCheckingSupport(true);

    checkBiometricSupport()
      .then((res) => {
        if (!active) return;
        setSupport(res);
      })
      .finally(() => {
        if (active) setCheckingSupport(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleEnrollBiometric = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsEnrolling(true);
    try {
      const result = await enrollBiometricCredential({
        email: userEmail || 'usuario@gastoar.com',
        name: userName || 'Usuario',
        id: userId,
      });

      if (result.ok && result.credentialId) {
        setCredentialId(result.credentialId);
        setBiometricReady(true);
        setInfoMsg('¡Huella / biometría registrada correctamente en este dispositivo!');
      } else {
        setErrorMsg(result.error || 'No se pudo activar la huella en este dispositivo.');
      }
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleSave = async () => {
    setErrorMsg(null);

    const trimmedPin = pin.trim();
    const trimmedConfirm = confirmPin.trim();
    let finalPinHash = existingPinHash;

    if (trimmedPin.length > 0 || trimmedConfirm.length > 0) {
      if (!/^\d{4}$/.test(trimmedPin)) {
        setErrorMsg('El PIN de respaldo debe tener exactamente 4 números.');
        return;
      }
      if (trimmedPin !== trimmedConfirm) {
        setErrorMsg('Los PINs ingresados no coinciden.');
        return;
      }
      finalPinHash = await hashPin(trimmedPin);
    }

    if (!biometricReady && !finalPinHash) {
      setErrorMsg('Registrá tu huella o configurá un PIN de 4 dígitos para activar el bloqueo.');
      return;
    }

    const resolvedAuthProvider: 'password' | 'google' | 'demo' =
      authProvider === 'google' || authProvider === 'demo' ? authProvider : 'password';

    const nextConfig: BiometricSecurityConfig = {
      enabled: true,
      biometricEnabled: biometricReady && Boolean(credentialId),
      credentialId: biometricReady ? credentialId : undefined,
      userEmail: (userEmail || 'usuario@gastoar.com').toLowerCase(),
      userName: userName || 'Usuario',
      authProvider: resolvedAuthProvider,
      pinHash: finalPinHash,
      requireOnStart: true,
      updatedAt: Date.now(),
    };

    saveBiometricConfig(nextConfig);
    markSessionUnlocked();
    onSaved(nextConfig);
    onClose();
  };

  const hasValidPinInput = /^\d{4}$/.test(pin) && pin === confirmPin;
  const canSave = biometricReady || hasValidPinInput || Boolean(existingPinHash && !pin && !confirmPin);

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl border border-emerald-100 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              <Fingerprint className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight">Acceso con Huella y Seguridad</h3>
              <p className="text-[11px] text-emerald-100 font-medium">
                Protegé tus saldos y movimientos al abrir la app
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Biometric Hardware Card */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    biometricReady
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-purple-100 text-purple-700'
                  }`}
                >
                  <Fingerprint className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900 dark:text-white">
                    Huella Digital / Biometría
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {checkingSupport
                      ? 'Verificando sensor del dispositivo...'
                      : biometricReady
                      ? 'Huella vinculada a este dispositivo'
                      : support?.supported
                      ? 'Sensor compatible detectado (Touch ID / Android / Windows Hello)'
                      : support?.reason || 'Sensor no disponible en este navegador'}
                  </p>
                </div>
              </div>

              {biometricReady && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Activa
                </span>
              )}
            </div>

            {!checkingSupport && support?.supported && (
              <button
                type="button"
                onClick={handleEnrollBiometric}
                disabled={isEnrolling}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  biometricReady
                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20'
                } disabled:opacity-60`}
              >
                {isEnrolling ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Esperando confirmación biométrica...</span>
                  </>
                ) : (
                  <>
                    <Fingerprint className="w-4 h-4" />
                    <span>
                      {biometricReady ? 'Volver a registrar huella' : 'Registrar mi Huella ahora'}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Feedback messages */}
          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Optional / Backup 4-digit PIN */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-purple-600" />
                <div>
                  <p className="text-xs font-black text-slate-900 dark:text-white">
                    PIN de respaldo (4 dígitos)
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {existingPinHash
                      ? 'Ya tenés un PIN configurado (dejalo vacío para conservarlo).'
                      : biometricReady
                      ? 'Opcional: útil si el sensor biométrico falla.'
                      : 'Ingresá 4 dígitos para proteger el acceso en este equipo.'}
                  </p>
                </div>
              </div>
              {existingPinHash && (
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                  Configurado
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                  PIN (4 números)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center text-sm font-black tracking-[0.4em] text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                  Confirmar PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center text-sm font-black tracking-[0.4em] text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Al activar el bloqueo, GastoAR solicitará tu huella o PIN al abrir la app y en el inicio de sesión rápido.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="px-4 py-2 rounded-xl text-xs font-extrabold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Activar Bloqueo Local</span>
          </button>
        </div>
      </div>
    </div>
  );
};
