import { useEffect, useState, useCallback, useMemo } from 'react';
import { Transaction, Vencimiento } from '../types';
import { DueAlertItem } from '../components/AlertsSection';
import { CashFlowEngine } from '../CashFlowEngine';
import { ProactivePushAlert } from '../utils/proactiveAlertsEvaluator';
import {
  analyzeVencimientos,
  checkAndNotifyVencimientos,
  checkAndNotifyProactiveAlerts,
  getNotificationPermission,
  requestNotificationPermission,
  sendTestNotification,
  playNotificationSound,
  getNotificationSettings,
  saveNotificationSettings,
  subscribeToProactiveWebPush,
  unsubscribeFromProactiveWebPush,
  syncProactivePushSnapshot,
  getActivePushEndpoint,
  LocalNotificationSettings,
} from '../services/localNotificationService';

export const NOTIF_SETTINGS_EVENT = 'gastoar-notif-settings-changed';

interface UseVencimientoNotificationsOptions {
  vencimientos: Vencimiento[];
  alertItems?: DueAlertItem[];
  transactions?: Transaction[];
  currentBalance?: number;
  ownerKey?: string;
  onShowToast?: (msg: string, type: 'success' | 'error' | 'info') => void;
  checkIntervalMs?: number; // default 15 minutes
}

export function useVencimientoNotifications({
  vencimientos,
  alertItems,
  transactions = [],
  currentBalance = 0,
  ownerKey = 'usuario',
  onShowToast,
  checkIntervalMs = 15 * 60 * 1000,
}: UseVencimientoNotificationsOptions) {
  const [permission, setPermission] = useState<string>(() => getNotificationPermission());
  const [settings, setSettings] = useState<LocalNotificationSettings>(() => getNotificationSettings());
  const [isWebPushActive, setIsWebPushActive] = useState<boolean>(false);

  // Sync settings across components when updated anywhere
  useEffect(() => {
    const syncFromStorage = () => {
      setSettings(getNotificationSettings());
      setPermission(getNotificationPermission());
    };
    window.addEventListener(NOTIF_SETTINGS_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener(NOTIF_SETTINGS_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  // Check active PushManager subscription on mount
  useEffect(() => {
    getActivePushEndpoint().then(ep => setIsWebPushActive(Boolean(ep)));
  }, [permission]);

  // Get alert items from state or fallback to localStorage
  const resolvedAlertItems = useMemo<DueAlertItem[]>(() => {
    if (alertItems && alertItems.length > 0) return alertItems;
    try {
      const saved = localStorage.getItem('gastoar_vencimientos_alerts_v5');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  }, [alertItems]);

  // Compute urgent <48h due list
  const analysis = useMemo(() => {
    return analyzeVencimientos(vencimientos, resolvedAlertItems);
  }, [vencimientos, resolvedAlertItems]);

  // Compute proactive financial snapshot & alerts ("En 9 días tu saldo baja de $50.000", "Mañana vence la Visa y no te alcanza")
  const proactiveSnapshot = useMemo(() => {
    return CashFlowEngine.buildProactiveSnapshot(
      transactions,
      currentBalance,
      vencimientos,
      settings.lowBalanceThreshold,
      {
        customPaydayDay: settings.customPaydayDay,
        enableLowBalanceAlerts: settings.enableLowBalanceAlerts,
        enableDueShortfallAlerts: settings.enableDueShortfallAlerts,
      }
    );
  }, [
    transactions,
    currentBalance,
    vencimientos,
    settings.lowBalanceThreshold,
    settings.customPaydayDay,
    settings.enableLowBalanceAlerts,
    settings.enableDueShortfallAlerts,
  ]);

  const proactiveAlerts = useMemo<ProactivePushAlert[]>(() => {
    return CashFlowEngine.evaluateProactivePushAlerts(
      transactions,
      currentBalance,
      vencimientos,
      settings.lowBalanceThreshold,
      {
        customPaydayDay: settings.customPaydayDay,
        enableLowBalanceAlerts: settings.enableLowBalanceAlerts,
        enableDueShortfallAlerts: settings.enableDueShortfallAlerts,
      }
    );
  }, [
    transactions,
    currentBalance,
    vencimientos,
    settings.lowBalanceThreshold,
    settings.customPaydayDay,
    settings.enableLowBalanceAlerts,
    settings.enableDueShortfallAlerts,
  ]);

  const urgentAlerts = analysis.urgentUnder48Hours;
  const urgentCount = urgentAlerts.length;
  const criticalCount = analysis.criticalUnder24Hours.length;

  // Sync latest snapshot to server whenever enabled & subscription active
  useEffect(() => {
    if (!settings.proactivePushEnabled || permission !== 'granted') return;
    if (transactions.length === 0 && vencimientos.length === 0 && currentBalance === 0) return;
    const timer = setTimeout(() => {
      syncProactivePushSnapshot(ownerKey, proactiveSnapshot, false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [settings.proactivePushEnabled, permission, ownerKey, proactiveSnapshot, transactions.length, vencimientos.length, currentBalance]);

  // Run check and notification dispatch
  const checkNotifications = useCallback(async (force = false) => {
    const dueResult = await checkAndNotifyVencimientos(vencimientos, resolvedAlertItems, {
      force,
    });
    const proactiveResult = await checkAndNotifyProactiveAlerts(proactiveSnapshot, {
      force,
    });
    return {
      ...dueResult,
      proactiveAlerts: proactiveResult.alerts,
      proactiveSent: proactiveResult.notificationsSent,
    };
  }, [vencimientos, resolvedAlertItems, proactiveSnapshot]);

  // Initial check on mount & whenever data changes
  useEffect(() => {
    checkNotifications(false);
  }, [checkNotifications]);

  // Periodic check while tab is open
  useEffect(() => {
    const timer = setInterval(() => {
      checkNotifications(false);
    }, checkIntervalMs);

    return () => clearInterval(timer);
  }, [checkNotifications, checkIntervalMs]);

  // Check on tab visibility / focus change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkNotifications(false);
        setPermission(getNotificationPermission());
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [checkNotifications]);

  // Request notification permissions + register real background Web Push
  const requestPermission = useCallback(async () => {
    const res = await requestNotificationPermission();
    setPermission(res);

    if (res === 'granted') {
      const updated = saveNotificationSettings({
        enabled: true,
        proactivePushEnabled: true,
      });
      setSettings(updated);
      window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));

      const pushRes = await subscribeToProactiveWebPush(ownerKey, proactiveSnapshot);
      setIsWebPushActive(pushRes.subscribed);
      playNotificationSound();

      if (onShowToast) {
        onShowToast(
          pushRes.subscribed
            ? 'Alertas push proactivas activadas (incluso con la app cerrada).'
            : 'Alertas locales activadas. Recibirás avisos automáticos.',
          'success'
        );
      }
      checkNotifications(true);
    } else if (res === 'denied' && onShowToast) {
      onShowToast('Permiso de notificaciones bloqueado en el navegador. Habilitalo desde la configuración del sitio.', 'info');
    }
    return res;
  }, [checkNotifications, onShowToast, ownerKey, proactiveSnapshot]);

  // Disable proactive push
  const disableProactivePush = useCallback(async () => {
    await unsubscribeFromProactiveWebPush(ownerKey);
    setIsWebPushActive(false);
    const updated = saveNotificationSettings({ proactivePushEnabled: false });
    setSettings(updated);
    window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));
    if (onShowToast) {
      onShowToast('Alertas push en segundo plano desactivadas.', 'info');
    }
  }, [ownerKey, onShowToast]);

  // Trigger test notification
  const triggerTest = useCallback(async () => {
    playNotificationSound();
    const ok = await sendTestNotification(ownerKey);
    if (onShowToast) {
      if (ok) {
        onShowToast('Notificación push de prueba enviada con éxito', 'success');
      } else {
        onShowToast('Activá los permisos de notificación para recibir alertas push.', 'info');
      }
    }
    return ok;
  }, [onShowToast, ownerKey]);

  // Update settings
  const updateSettings = useCallback((partial: Partial<LocalNotificationSettings>) => {
    const updated = saveNotificationSettings(partial);
    setSettings(updated);
    window.dispatchEvent(new Event(NOTIF_SETTINGS_EVENT));
  }, []);

  return {
    permission,
    settings,
    isWebPushActive,
    urgentAlerts,
    urgentCount,
    criticalCount,
    proactiveAlerts,
    allVencimientos: analysis.all,
    checkNotifications,
    requestPermission,
    disableProactivePush,
    triggerTest,
    updateSettings,
    playNotificationSound,
  };
}
