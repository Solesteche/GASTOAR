import { Vencimiento } from '../types';
import { DueAlertItem } from '../components/AlertsSection';
import {
  ProactiveAlertSnapshot,
  ProactivePushAlert,
  evaluateProactiveAlerts,
} from '../utils/proactiveAlertsEvaluator';

export interface VencimientoNotificationAlert {
  id: string;
  title: string;
  amount: number;
  dueDate: string;          // ISO format YYYY-MM-DD
  dueTimestamp: number;     // ms of payment deadline (23:59:59 of dueDate)
  hoursRemaining: number;   // exact hours until payment deadline
  isUnder48Hours: boolean;  // hoursRemaining <= 48 && hoursRemaining >= -24
  urgencyLevel: 'expired' | 'critical' | 'warning' | 'normal'; // critical: <= 24h, warning: <= 48h
  urgencyMessage: string;   // e.g. "¡Vence hoy!", "Vence en 14 horas", "Vence en 38 horas"
  category?: string;
  icon?: string;
  source: 'vencimiento' | 'alert_item';
  isPaid?: boolean;
}

export interface LocalNotificationSettings {
  enabled: boolean;
  sound: boolean;
  thresholdHours: number; // default 48
  proactivePushEnabled: boolean;
  lowBalanceThreshold: number; // default 50000 ARS
  enableLowBalanceAlerts: boolean;
  enableDueShortfallAlerts: boolean;
  customPaydayDay: number | null; // optional manual payday day-of-month (1-31)
}

const STORAGE_KEY_SETTINGS = 'gastoar_vencimientos_notif_settings_v1';
const STORAGE_KEY_LOG = 'gastoar_vencimientos_notif_log_v2';
const STORAGE_KEY_PROACTIVE_LOG = 'gastoar_proactive_notif_log_v1';
const STORAGE_KEY_ENABLED = 'gastoar_vencimientos_notif_v1';

/**
 * Converts a URL-safe base64 VAPID key into a Uint8Array for PushManager.subscribe
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Audio cue using Web Audio API synthesis (cross-platform, zero asset dependency)
 */
export function playNotificationSound(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(698.46, now); // F5
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.18);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.15); // A5
    gain2.gain.setValueAtTime(0.18, now + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.15);
    osc2.stop(now + 0.45);
  } catch (e) {
    console.debug('Audio notification not available:', e);
  }
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      localStorage.setItem(STORAGE_KEY_ENABLED, 'true');
    }
    return permission;
  } catch (err) {
    console.warn('Error requesting notification permission:', err);
    return Notification.permission;
  }
}

export function getNotificationSettings(): LocalNotificationSettings {
  const isGranted =
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';
  const savedEnabled = localStorage.getItem(STORAGE_KEY_ENABLED);
  const isEnabled = savedEnabled !== null ? savedEnabled === 'true' : isGranted;

  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: isEnabled,
        sound: parsed.sound ?? true,
        thresholdHours: 48,
        proactivePushEnabled: parsed.proactivePushEnabled ?? isEnabled,
        lowBalanceThreshold:
          typeof parsed.lowBalanceThreshold === 'number' && parsed.lowBalanceThreshold >= 0
            ? parsed.lowBalanceThreshold
            : 50000,
        enableLowBalanceAlerts: parsed.enableLowBalanceAlerts ?? true,
        enableDueShortfallAlerts: parsed.enableDueShortfallAlerts ?? true,
        customPaydayDay:
          typeof parsed.customPaydayDay === 'number' &&
          parsed.customPaydayDay >= 1 &&
          parsed.customPaydayDay <= 31
            ? parsed.customPaydayDay
            : null,
      };
    }
  } catch {}

  return {
    enabled: isEnabled,
    sound: true,
    thresholdHours: 48,
    proactivePushEnabled: isEnabled,
    lowBalanceThreshold: 50000,
    enableLowBalanceAlerts: true,
    enableDueShortfallAlerts: true,
    customPaydayDay: null,
  };
}

export function saveNotificationSettings(
  settings: Partial<LocalNotificationSettings>
): LocalNotificationSettings {
  const current = getNotificationSettings();
  const updated: LocalNotificationSettings = {
    ...current,
    ...settings,
    thresholdHours: 48,
  };
  localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
  if (settings.enabled !== undefined) {
    localStorage.setItem(STORAGE_KEY_ENABLED, String(settings.enabled));
  }
  return updated;
}

export function convertDueDayToDateStr(dueDay: number, now = new Date()): string {
  const currentDay = now.getDate();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let targetMonth = currentMonth;
  let targetYear = currentYear;

  if (dueDay < currentDay && currentDay - dueDay > 2) {
    targetMonth = currentMonth + 1;
    if (targetMonth > 11) {
      targetMonth = 0;
      targetYear++;
    }
  }

  const maxDays = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(Math.max(1, dueDay), maxDays);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${targetYear}-${pad(targetMonth + 1)}-${pad(clampedDay)}`;
}

export function calculateHoursUntilDue(dueDateStr: string): {
  dueTimestamp: number;
  hoursRemaining: number;
  isUnder48Hours: boolean;
  urgencyLevel: 'expired' | 'critical' | 'warning' | 'normal';
  urgencyMessage: string;
} {
  const parts = dueDateStr.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  const dueDate = new Date(year, month, day, 23, 59, 59, 999);
  const now = new Date();

  const diffMs = dueDate.getTime() - now.getTime();
  const hoursRemaining = diffMs / (1000 * 60 * 60);

  const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueDateOnly = new Date(year, month, day).getTime();
  const daysDiff = Math.round((dueDateOnly - todayDateOnly) / (1000 * 60 * 60 * 24));

  const isUnder48Hours = hoursRemaining <= 48 && hoursRemaining >= -24;

  let urgencyLevel: 'expired' | 'critical' | 'warning' | 'normal' = 'normal';
  let urgencyMessage = '';

  if (hoursRemaining < 0 && hoursRemaining >= -24) {
    urgencyLevel = 'expired';
    urgencyMessage = '¡El plazo vence hoy!';
  } else if (daysDiff === 0 || hoursRemaining <= 24) {
    urgencyLevel = 'critical';
    const hrs = Math.max(1, Math.round(hoursRemaining));
    urgencyMessage =
      daysDiff === 0
        ? `¡Vence hoy! (~${hrs} hs restantes)`
        : `Vence en ${hrs} horas (mañana)`;
  } else if (hoursRemaining <= 48) {
    urgencyLevel = 'warning';
    const hrs = Math.round(hoursRemaining);
    urgencyMessage = `Vence en ${hrs} horas (en 2 días)`;
  } else {
    urgencyLevel = 'normal';
    urgencyMessage = `Vence en ${daysDiff} días`;
  }

  return {
    dueTimestamp: dueDate.getTime(),
    hoursRemaining,
    isUnder48Hours,
    urgencyLevel,
    urgencyMessage,
  };
}

export function analyzeVencimientos(
  vencimientos: Vencimiento[] = [],
  alertItems: DueAlertItem[] = []
): {
  all: VencimientoNotificationAlert[];
  urgentUnder48Hours: VencimientoNotificationAlert[];
  criticalUnder24Hours: VencimientoNotificationAlert[];
} {
  const result: VencimientoNotificationAlert[] = [];
  const seenKeys = new Set<string>();

  for (const v of vencimientos) {
    if (v.isPaid) continue;
    if (!v.dueDate) continue;

    const calc = calculateHoursUntilDue(v.dueDate);
    const item: VencimientoNotificationAlert = {
      id: v.id,
      title: v.title || 'Vencimiento',
      amount: v.amount || 0,
      dueDate: v.dueDate,
      dueTimestamp: calc.dueTimestamp,
      hoursRemaining: calc.hoursRemaining,
      isUnder48Hours: calc.isUnder48Hours,
      urgencyLevel: calc.urgencyLevel,
      urgencyMessage: calc.urgencyMessage,
      category: v.cat,
      icon: v.icon || '💳',
      source: 'vencimiento',
      isPaid: v.isPaid,
    };

    result.push(item);
    seenKeys.add(v.title.toLowerCase().trim());
  }

  for (const a of alertItems) {
    if (a.paidThisMonth) continue;
    const normName = a.name.toLowerCase().trim();
    if (seenKeys.has(normName)) continue;

    const dateStr = convertDueDayToDateStr(a.dueDay);
    const calc = calculateHoursUntilDue(dateStr);

    const item: VencimientoNotificationAlert = {
      id: a.id,
      title: a.name,
      amount: a.estimatedAmount || 0,
      dueDate: dateStr,
      dueTimestamp: calc.dueTimestamp,
      hoursRemaining: calc.hoursRemaining,
      isUnder48Hours: calc.isUnder48Hours,
      urgencyLevel: calc.urgencyLevel,
      urgencyMessage: calc.urgencyMessage,
      category: a.category,
      icon: a.category === 'tarjeta' ? '💳' : a.category === 'expensas' ? '🏢' : '⚡',
      source: 'alert_item',
      isPaid: a.paidThisMonth,
    };

    result.push(item);
    seenKeys.add(normName);
  }

  result.sort((a, b) => a.hoursRemaining - b.hoursRemaining);

  const urgentUnder48Hours = result.filter(r => r.isUnder48Hours);
  const criticalUnder24Hours = result.filter(r => r.hoursRemaining <= 24 && r.hoursRemaining >= -24);

  return {
    all: result,
    urgentUnder48Hours,
    criticalUnder24Hours,
  };
}

export async function dispatchNativeNotification(
  title: string,
  body: string,
  tag: string,
  extraData?: any
): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/gastoar-icon-192.png',
          badge: '/gastoar-icon-192.png',
          tag,
          renotify: true,
          data: extraData || { url: '/flujo-caja' },
        } as any);
        return true;
      }
    }
  } catch (err) {
    console.debug('ServiceWorker notification fallback to window.Notification:', err);
  }

  try {
    const notif = new Notification(title, {
      body,
      icon: '/gastoar-icon-192.png',
      badge: '/gastoar-icon-192.png',
      tag,
    });
    notif.onclick = () => {
      window.focus();
    };
    return true;
  } catch (err) {
    console.warn('Native notification failed:', err);
    return false;
  }
}

/**
 * Registers / retrieves browser Web Push subscription via VAPID and sends it to server.ts
 */
export async function subscribeToProactiveWebPush(
  ownerKey: string,
  snapshot?: ProactiveAlertSnapshot | null
): Promise<{ subscribed: boolean; endpoint?: string; reason?: string }> {
  try {
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') {
      return { subscribed: false, reason: perm === 'denied' ? 'permission_denied' : 'permission_dismissed' };
    }

    if (!isWebPushSupported()) {
      return { subscribed: false, reason: 'push_unsupported' };
    }

    const keyRes = await fetch('/api/push/vapid-public-key');
    const keyData = await keyRes.json();
    if (!keyData?.success || !keyData?.publicKey) {
      return { subscribed: false, reason: 'vapid_unavailable' };
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.publicKey) as BufferSource,
      });
    }

    const subJson = subscription.toJSON();
    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerKey: ownerKey || 'usuario',
        subscription: subJson,
        snapshot: snapshot || null,
      }),
    });

    return { subscribed: true, endpoint: subscription.endpoint };
  } catch (err: any) {
    console.warn('Web Push subscription error (using local SW fallback):', err?.message || err);
    return { subscribed: false, reason: 'browser_push_unavailable' };
  }
}

export async function unsubscribeFromProactiveWebPush(ownerKey: string): Promise<void> {
  try {
    let endpoint: string | undefined;
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager?.getSubscription();
      if (sub) {
        endpoint = sub.endpoint;
        await sub.unsubscribe().catch(() => {});
      }
    }
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerKey, endpoint }),
    });
  } catch (err) {
    console.debug('Unsubscribe push error:', err);
  }
}

export async function getActivePushEndpoint(): Promise<string | null> {
  try {
    if (!('serviceWorker' in navigator)) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    return sub?.endpoint || null;
  } catch {
    return null;
  }
}

/**
 * Syncs latest user financial snapshot to server so background Web Push alerts work even when app is closed
 */
export async function syncProactivePushSnapshot(
  ownerKey: string,
  snapshot: ProactiveAlertSnapshot,
  checkImmediate = false
): Promise<void> {
  try {
    const endpoint = await getActivePushEndpoint();
    await fetch('/api/push/sync-snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerKey: ownerKey || 'usuario',
        endpoint,
        snapshot,
        checkImmediate,
      }),
    });
  } catch (err) {
    console.debug('Push snapshot sync skipped:', err);
  }
}

/**
 * Evaluates proactive cash-flow & due-shortfall alerts locally (with 12h dedup)
 */
export async function checkAndNotifyProactiveAlerts(
  snapshot: ProactiveAlertSnapshot,
  options: { force?: boolean } = {}
): Promise<{ alerts: ProactivePushAlert[]; notificationsSent: number }> {
  const settings = getNotificationSettings();
  const alerts = evaluateProactiveAlerts({
    ...snapshot,
    lowBalanceThreshold: snapshot.lowBalanceThreshold ?? settings.lowBalanceThreshold,
    enableLowBalanceAlerts: snapshot.enableLowBalanceAlerts ?? settings.enableLowBalanceAlerts,
    enableDueShortfallAlerts: snapshot.enableDueShortfallAlerts ?? settings.enableDueShortfallAlerts,
  });

  if (alerts.length === 0) {
    return { alerts: [], notificationsSent: 0 };
  }

  let log: Record<string, number> = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROACTIVE_LOG);
    if (raw) log = JSON.parse(raw);
  } catch {}

  const now = Date.now();
  const TWELVE_HOURS = 12 * 60 * 60 * 1000;
  let notificationsSent = 0;

  if (settings.proactivePushEnabled && getNotificationPermission() === 'granted') {
    for (const alert of alerts.slice(0, 3)) {
      const lastSent = log[alert.key] || 0;
      if (!options.force && now - lastSent < TWELVE_HOURS) continue;

      const ok = await dispatchNativeNotification(alert.title, alert.body, alert.tag, {
        url: alert.url,
        alertType: alert.type,
      });
      if (ok) {
        log[alert.key] = now;
        notificationsSent++;
      }
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY_PROACTIVE_LOG, JSON.stringify(log));
  } catch {}

  return { alerts, notificationsSent };
}

export async function checkAndNotifyVencimientos(
  vencimientos: Vencimiento[],
  alertItems: DueAlertItem[] = [],
  options: {
    force?: boolean;
    onInAppAlert?: (alert: VencimientoNotificationAlert) => void;
  } = {}
): Promise<{
  urgentCount: number;
  urgentAlerts: VencimientoNotificationAlert[];
  notificationsSent: number;
}> {
  const settings = getNotificationSettings();
  const { urgentUnder48Hours } = analyzeVencimientos(vencimientos, alertItems);

  if (urgentUnder48Hours.length === 0) {
    return { urgentCount: 0, urgentAlerts: [], notificationsSent: 0 };
  }

  let log: Record<string, { lastSent: number; level: string }> = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOG);
    if (raw) log = JSON.parse(raw);
  } catch {}

  const now = Date.now();
  const TWELVE_HOURS = 12 * 60 * 60 * 1000;
  let notificationsSent = 0;

  for (const alert of urgentUnder48Hours) {
    const lastEntry = log[alert.id];
    const hoursSinceLast = lastEntry ? now - lastEntry.lastSent : Infinity;

    const shouldSend =
      options.force ||
      !lastEntry ||
      hoursSinceLast > TWELVE_HOURS ||
      (alert.urgencyLevel === 'critical' && lastEntry.level === 'warning');

    if (shouldSend) {
      const formattedAmount = alert.amount > 0 ? `$${alert.amount.toLocaleString('es-AR')}` : '';
      const title = `⚠️ Vencimiento Próximo: ${alert.title}`;
      const body = `${alert.urgencyMessage}${formattedAmount ? ` por ${formattedAmount}` : ''}. No olvides pagarlo para mantener tus finanzas al día.`;

      if (settings.enabled && Notification.permission === 'granted') {
        const ok = await dispatchNativeNotification(title, body, `venc-${alert.id}`, {
          id: alert.id,
          url: '/vencimientos',
        });
        if (ok) notificationsSent++;
      }

      if (settings.sound && (options.force || notificationsSent > 0)) {
        playNotificationSound();
      }

      if (options.onInAppAlert) {
        options.onInAppAlert(alert);
      }

      log[alert.id] = { lastSent: now, level: alert.urgencyLevel };
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY_LOG, JSON.stringify(log));
  } catch {}

  return {
    urgentCount: urgentUnder48Hours.length,
    urgentAlerts: urgentUnder48Hours,
    notificationsSent,
  };
}

export async function sendTestNotification(ownerKey?: string): Promise<boolean> {
  const perm = await requestNotificationPermission();
  playNotificationSound();

  if (perm !== 'granted') return false;

  // Try real server-side Web Push first so it tests background SW push pipeline
  try {
    const endpoint = await getActivePushEndpoint();
    if (endpoint || ownerKey) {
      const res = await fetch('/api/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerKey }),
      });
      if (res.ok) return true;
    }
  } catch {}

  return await dispatchNativeNotification(
    '🔔 Alertas proactivas de GastoAR activas',
    'Te avisaremos incluso con la app cerrada si tu saldo baja de tu umbral o vence un pago sin saldo suficiente.',
    'test-notification',
    { url: '/flujo-caja' }
  );
}
