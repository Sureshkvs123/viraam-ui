import { Home, Gauge as GaugeIcon, ListOrdered, Settings } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { BottomNav, createStore } from '@viraam/ui';
import { DEMO_SERVER, RAVI_DEVICE, RAVI_KEY } from '@viraam/api';

export const trusted = createStore('viraam.trusted.v1', {
  onboarded: true, name: 'Ravi', protects: 'Asha', server: DEMO_SERVER, deviceId: RAVI_DEVICE, keyId: RAVI_KEY,
});

export function TrustedNav() {
  const { t } = useI18n();
  return (
    <BottomNav
      label={t('nav.main')}
      items={[
        { to: '/home', label: t('nav.home'), icon: Home, testId: 'tnav-home' },
        { to: '/limit', label: t('nav.limit'), icon: GaugeIcon, testId: 'tnav-limit' },
        { to: '/decisions', label: t('nav.decisions'), icon: ListOrdered, testId: 'tnav-decisions' },
        { to: '/settings', label: t('nav.settings'), icon: Settings, testId: 'tnav-settings' },
      ]}
    />
  );
}
