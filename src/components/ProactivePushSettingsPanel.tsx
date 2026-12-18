import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  BellOff,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { ProactivePushAlert } from '../utils/proactiveAlertsEvaluator';
import { LocalNotificationSettings } from '../services/localNotificationService';

interface ProactivePushSettingsPanelProps {
  permission: string;
  settings: LocalNotificationSettings;
  isWebPushActive: boolean;
  proactiveAlerts: ProactivePushAlert[];
  onEnablePush: () => Promise<any>;
  onDisablePush: () => Promise<void>;
  onTriggerTest: () => Promise<boolean>;
  onUpdateSettings: (partial: Partial<LocalNotificationSettings>) => void;
}

const PRESET_THRESHOLDS = [30000, 50000, 100000, 200000];

export const ProactivePushSettingsPanel: React.FC<ProactivePushSettingsPanelProps> = ({
  permission,
  settings,
  isWebPushActive,
  proactiveAlerts,
  onEnablePush,
  onDisablePush,
  onTriggerTest,
  onUpdateSettings,
}) => {
  const [customThreshold, setCustomThreshold] = useState<string>(
    String(settings.lowBalanceThreshold || 50000)
  );
  const [isBusy, setIsBusy] = useState(false);

  const isGranted = permission === 'granted';
  const isActive = isGranted && settings.proactivePushEnabled;

  const handleToggleMain = async () => {
    setIsBusy(true);
    try {
      if (isActive) {
        await onDisablePush();
      } else {
        await onEnablePush();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleApplyThreshold = (val: number) => {
    const clean = Math.max(0, Math.round(val));
    setCustomThreshold(String(clean));
    onUpdateSettings({ lowBalanceThreshold: clean });
  };

  return (
    <div className="space-y-4">
      {/* Main Push Activation Card */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-[#6A35E1]'
              }`}
            >
              {isActive ? <BellRing className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Alertas push proactivas
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Recibí avisos en tu dispositivo incluso cuando no tenés la app abierta: si tu saldo proyectado va a bajar de tu mínimo o si vence una tarjeta sin saldo suficiente.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleToggleMain}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  : 'bg-[#6A35E1] hover:bg-[#5B29D6] text-white shadow-xs'
              }`}
            >
              {isActive ? <BellOff className="w-3.5 h-3.5" /> : <BellRing className="w-3.5 h-3.5" />}
              <span>{isActive ? 'Pausar alertas' : 'Activar alertas push'}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerTest}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Probar</span>
            </button>
          </div>
        </div>

        {/* Status feedback */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 pt-1 border-t border-slate-100">
          <span className="flex items-center gap-1 font-semibold">
            <ShieldCheck className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
            <span>
              Estado:{' '}
              {permission === 'denied'
                ? 'Bloqueadas en el navegador (habilitar en configuración del sitio)'
                : isActive
                ? isWebPushActive
                  ? 'Activas en segundo plano (Web Push + Service Worker)'
                  : 'Activas en el navegador'
                : 'Desactivadas'}
            </span>
          </span>
        </div>

        {/* Threshold & Rules Configuration */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 block">
              Avisarme si mi saldo proyectado baja de:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_THRESHOLDS.map(amt => {
                const active = settings.lowBalanceThreshold === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleApplyThreshold(amt)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#29344D] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    $ {amt.toLocaleString('es-AR')}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={0}
                step={5000}
                value={customThreshold}
                onChange={e => setCustomThreshold(e.target.value)}
                className="w-36 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold tabular-nums text-slate-800"
                placeholder="Otro monto"
              />
              <button
                type="button"
                onClick={() => handleApplyThreshold(Number(customThreshold) || 50000)}
                className="px-3 py-1.5 rounded-xl bg-[#F7F3FC] hover:bg-[#EFE8FA] text-[#6A35E1] text-xs font-bold cursor-pointer"
              >
                Guardar umbral
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="text-xs font-bold text-slate-800 block">Tipos de alerta automática</span>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
              <input
                type="checkbox"
                checked={settings.enableLowBalanceAlerts}
                onChange={e => onUpdateSettings({ enableLowBalanceAlerts: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-[#6A35E1]"
              />
              <span>
                <strong className="block text-slate-900">Caída por debajo del umbral</strong>
                Ej: &ldquo;En 9 días tu saldo baja de $ {(settings.lowBalanceThreshold || 50000).toLocaleString('es-AR')}&rdquo;
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
              <input
                type="checkbox"
                checked={settings.enableDueShortfallAlerts}
                onChange={e => onUpdateSettings({ enableDueShortfallAlerts: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-[#6A35E1]"
              />
              <span>
                <strong className="block text-slate-900">Vencimientos o cuotas sin saldo</strong>
                Ej: &ldquo;Mañana vence la Visa y no te alcanza&rdquo;
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Live Preview of Triggered Proactive Alerts */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-slate-900">
            Alertas detectadas en tu proyección ({proactiveAlerts.length})
          </h4>
          <span className="text-[11px] text-slate-500">Horizonte 30 días</span>
        </div>

        {proactiveAlerts.length === 0 ? (
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            <span>
              No hay alertas de caída por debajo de $ {(settings.lowBalanceThreshold || 50000).toLocaleString('es-AR')} ni vencimientos descubiertos en los próximos 30 días.
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {proactiveAlerts.map(alert => (
              <div
                key={alert.key}
                className={`p-3.5 rounded-2xl border flex items-start gap-3 text-xs ${
                  alert.severity === 'critical'
                    ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                    : 'bg-amber-50/80 border-amber-200 text-amber-950'
                }`}
              >
                {alert.severity === 'critical' ? (
                  <AlertOctagon className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-slate-900">{alert.title}</p>
                  <p className="text-slate-700 mt-0.5 leading-snug">{alert.body}</p>
                </div>
                <span className="text-[11px] font-bold opacity-75 shrink-0 whitespace-nowrap">
                  {alert.daysUntil === 0
                    ? 'Hoy'
                    : alert.daysUntil === 1
                    ? 'Mañana'
                    : `En ${alert.daysUntil} días`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProactivePushSettingsPanel;
