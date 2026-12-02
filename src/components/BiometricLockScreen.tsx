import React, { useEffect, useRef, useState } from 'react';
import {
  Fingerprint,
  KeyRound,
  LogOut,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Delete,
} from 'lucide-react';
import {
  BiometricSecurityConfig,
  verifyBiometricCredential,
  verifyPin,
} from '../utils/biometricAuth';
import { GastoArBrand } from './GastoArLogo';

interface BiometricLockScreenProps {
  config: BiometricSecurityConfig;
  onUnlock: () => void;
  onLogout: () => void;
}

export const BiometricLockScreen: React.FC<BiometricLockScreenProps> = ({
  config,
  onUnlock,
  onLogout,
}) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPinPad, setShowPinPad] = useState(!config.biometricEnabled && Boolean(config.pinHash));
  const [pinInput, setPinInput] = useState('');
  const autoPromptAttempted = useRef(false);

  const initials = (config.userName || config.userEmail || 'G')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'G';

  const handleBiometricUnlock = async () => {
    if (isVerifying) return;
    setErrorMsg(null);
    setIsVerifying(true);
    try {
      const res = await verifyBiometricCredential(config.credentialId);
      if (res.ok) {
        onUnlock();
        return;
      }
      if (res.blockedByIframe && config.pinHash) {
        setShowPinPad(true);
      }
      setErrorMsg(res.error || 'No se pudo validar tu huella.');
    } finally {
      setIsVerifying(false);
    }
  };

  // Gently auto-prompt biometric unlock once on mount if enabled
  useEffect(() => {
    if (!config.biometricEnabled || autoPromptAttempted.current) return;
    autoPromptAttempted.current = true;
    const timer = setTimeout(() => {
      verifyBiometricCredential(config.credentialId).then((res) => {
        if (res.ok) {
          onUnlock();
        } else if (res.blockedByIframe && config.pinHash) {
          setShowPinPad(true);
        }
      });
    }, 280);
    return () => clearTimeout(timer);
  }, [config.biometricEnabled, config.credentialId, config.pinHash, onUnlock]);

  // Auto-submit 4-digit PIN when complete
  useEffect(() => {
    if (pinInput.length !== 4 || !config.pinHash) return;
    let active = true;
    verifyPin(pinInput, config.pinHash).then((valid) => {
      if (!active) return;
      if (valid) {
        onUnlock();
      } else {
        setErrorMsg('PIN incorrecto. Intentá nuevamente.');
        setPinInput('');
      }
    });
    return () => {
      active = false;
    };
  }, [pinInput, config.pinHash, onUnlock]);

  const handleDigit = (digit: string) => {
    setErrorMsg(null);
    if (pinInput.length < 4) {
      setPinInput((prev) => prev + digit);
    }
  };

  const handleBackspace = () => {
    setPinInput((prev) => prev.slice(0, -1));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Decorative glows */}
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-sm bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 relative z-10">
        <div className="flex justify-center">
          <GastoArBrand size="sm" variant="dark" showTagline={false} />
        </div>

        {/* User identity */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#7928CA] to-[#F95420] flex items-center justify-center text-xl font-black text-white mx-auto shadow-lg shadow-purple-700/30 border-2 border-white/15">
            {initials}
          </div>
          <div>
            <h1 className="text-lg font-black text-white tracking-tight">
              Hola, {config.userName || 'Usuario'}
            </h1>
            <p className="text-xs text-slate-400">{config.userEmail}</p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Acceso protegido en este dispositivo</span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Biometric Unlock CTA */}
        {config.biometricEnabled && !showPinPad && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleBiometricUnlock}
              disabled={isVerifying}
              className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] text-white font-extrabold text-sm shadow-lg shadow-emerald-600/25 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center">
                {isVerifying ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Fingerprint className="w-7 h-7" />
                )}
              </div>
              <span>
                {isVerifying ? 'Verificando huella...' : 'Ingresar con Huella / Biometría'}
              </span>
            </button>

            {config.pinHash && (
              <button
                type="button"
                onClick={() => {
                  setShowPinPad(true);
                  setErrorMsg(null);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Desbloquear con PIN de respaldo</span>
              </button>
            )}
          </div>
        )}

        {/* 4-Digit Backup PIN Pad */}
        {showPinPad && config.pinHash && (
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <p className="text-xs font-bold text-slate-300">Ingresá tu PIN de 4 dígitos</p>
              <div className="flex items-center justify-center gap-3 py-1">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full transition-all ${
                      idx < pinInput.length
                        ? 'bg-emerald-400 scale-110 shadow-sm shadow-emerald-400/50'
                        : 'bg-slate-700 border border-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="py-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 active:scale-95 text-base font-black text-white transition-all cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              {config.biometricEnabled ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowPinPad(false);
                    setPinInput('');
                    setErrorMsg(null);
                    handleBiometricUnlock();
                  }}
                  className="py-3 rounded-xl bg-emerald-900/40 hover:bg-emerald-800/50 text-emerald-300 flex items-center justify-center transition-all cursor-pointer"
                  title="Usar huella"
                >
                  <Fingerprint className="w-5 h-5" />
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="py-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 active:scale-95 text-base font-black text-white transition-all cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="py-3 rounded-xl bg-slate-800/60 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-all cursor-pointer"
                title="Borrar"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Escape / Switch account */}
        <div className="pt-2 border-t border-slate-800 text-center">
          <button
            type="button"
            onClick={onLogout}
            className="text-xs font-semibold text-slate-400 hover:text-rose-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar sesión e ingresar con contraseña</span>
          </button>
        </div>
      </div>
    </div>
  );
};
