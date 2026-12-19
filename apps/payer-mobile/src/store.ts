import { createStore } from '@viraam/ui';
import { ASHA_DEVICE, ASHA_KEY, DEMO_SERVER, isOffHour, type DeviceContext, type PaymentRecord } from '@viraam/api';

export interface Sensors {
  call: 'NONE' | 'UNKNOWN' | 'KNOWN'; callStartedAt: number | null; screenShared: boolean; remoteApp: boolean;
  offHour: boolean; sideloaded: boolean; rapid: boolean;
}
export const NO_SENSORS: Sensors = { call: 'NONE', callStartedAt: null, screenShared: false, remoteApp: false, offHour: false, sideloaded: false, rapid: false };

export const payer = createStore('viraam.payer.v1', {
  onboarded: true, name: 'Asha', server: DEMO_SERVER, threshold: 20, recognise: true, model: true,
  contactName: 'Ravi', deviceId: ASHA_DEVICE, keyId: ASHA_KEY, sensors: NO_SENSORS,
});
export type PayerState = ReturnType<typeof payer.get>;

export const setSensors = (patch: Partial<Sensors>) => payer.set((s) => ({ sensors: { ...s.sensors, ...patch } }));

export const callSeconds = (s: Sensors, now: number) => (s.call !== 'NONE' && s.callStartedAt ? Math.max(0, (now - s.callStartedAt) / 1000) : 0);
export const offHourNow = (s: Sensors, now: number) => s.offHour || isOffHour(now);

export function deviceContext(s: PayerState, now = Date.now()): DeviceContext {
  const x = s.sensors;
  return { call: x.call, callSeconds: callSeconds(x, now), screenShared: x.screenShared, remoteApp: x.remoteApp, offHour: offHourNow(x, now), sideloaded: x.sideloaded, rapidSwitching: x.rapid };
}

export function routeFor(p: PaymentRecord): string {
  if (p.outcome === 'REJECTED') return '/result/rejected';
  if (p.status === 'COOLING') return `/moment/${p.paymentId}`;
  if (p.status === 'AWAITING_CONTACT') return `/paused/${p.paymentId}`;
  if (p.status === 'DECLINED') return `/stopped/${p.paymentId}`;
  return `/sent/${p.paymentId}`;
}
