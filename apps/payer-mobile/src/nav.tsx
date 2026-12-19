import { History, Home, Send, Settings } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { BottomNav } from '@viraam/ui';

export function PayerNav() {
  const { t } = useI18n();
  return (
    <BottomNav
      label={t('nav.main')}
      items={[
        { to: '/home', label: t('nav.home'), icon: Home, testId: 'nav-home' },
        { to: '/pay', label: t('nav.pay'), icon: Send, testId: 'nav-pay' },
        { to: '/history', label: t('nav.history'), icon: History, testId: 'nav-history' },
        { to: '/settings', label: t('nav.settings'), icon: Settings, testId: 'nav-settings' },
      ]}
    />
  );
}
