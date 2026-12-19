export const ASHA_DEVICE = 'dev_asha_01';
export const RAVI_DEVICE = 'dev_ravi_01';
export const ASHA_KEY = 'key_asha_tee_7f3a';
export const RAVI_KEY = 'key_ravi_tee_19c2';
export const DEMO_SERVER = 'http://192.168.1.20:4000';

export interface Payee { id: string; name: string; vpa: string }
const p = (name: string, vpa: string): Payee => ({ id: vpa.split('@')[0], name, vpa });

export const PAYEES: Payee[] = [
  p('Ravi Kirana Store', 'ravi.kirana@mockupi'),
  p('Amma', 'amma.home@mockupi'),
  p('Priya', 'priya.s@mockupi'),
  p('Lakshmi Tiffins', 'lakshmi.tiffins@mockupi'),
  p('City Power Bill', 'citypower.bill@mockupi'),
  p('FitZone Gym', 'fitzone.gym@mockupi'),
];
export const SCAM_PAYEE = p('Cyber Crime Desk', 'scam.desk@mockupi');
export const COOLING_PAYEE = p('Sharma Electronics', 'sharma.electronics@mockupi');

export const SEED_IDS = {
  lastAllow: 'pay_seed_26',
  stepUp: 'pay_seed_stepup',
  approved: 'pay_seed_approved',
  denied: 'pay_seed_denied',
  deniedHold: 'hold_seed_denied',
  rejected: 'pay_seed_rejected',
};
