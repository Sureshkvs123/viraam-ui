import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppBase } from '@viraam/ui';
import { trusted } from './store';
import { Onboarding, Scan } from './screens/Onboarding';
import { Decisions, Home, LimitScreen } from './screens/Home';
import { Decide, Done, Settings } from './screens/Decide';

export interface AppProps { base?: string; siblings?: { payer: string; trusted: string; console: string }; inHub?: boolean }

function Guard({ base, children }: { base: string; children: ReactNode }) {
  return trusted.use().onboarded ? <>{children}</> : <Navigate to={`${base}/onboarding/1`} replace />;
}

export function TrustedApp({ base = '', siblings = { payer: '', trusted: '', console: '' }, inHub = false }: AppProps) {
  const g = (el: ReactNode) => <Guard base={base}>{el}</Guard>;
  return (
    <AppBase value={{ base, siblings, inHub }}>
      <Routes>
        <Route index element={<Navigate to={`${base}/home`} replace />} />
        <Route path="onboarding/:step" element={<Onboarding />} />
        <Route path="scan" element={<Scan />} />
        <Route path="home" element={g(<Home />)} />
        <Route path="limit" element={g(<LimitScreen />)} />
        <Route path="decisions" element={g(<Decisions />)} />
        <Route path="decide/:holdId" element={g(<Decide />)} />
        <Route path="done/:holdId" element={g(<Done />)} />
        <Route path="settings" element={g(<Settings />)} />
        <Route path="*" element={<Navigate to={`${base}/home`} replace />} />
      </Routes>
    </AppBase>
  );
}
