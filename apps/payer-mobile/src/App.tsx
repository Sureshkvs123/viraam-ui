import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppBase } from '@viraam/ui';
import { payer } from './store';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { NewPayee, Pay } from './screens/Pay';
import { Deciding, Moment, Paused } from './screens/Flow';
import { OtherResult, Sent, Stopped } from './screens/Results';
import { History } from './screens/History';
import { Invite, Settings } from './screens/Settings';

export interface AppProps { base?: string; siblings?: { payer: string; trusted: string; console: string }; inHub?: boolean }

function Guard({ base, children }: { base: string; children: ReactNode }) {
  return payer.use().onboarded ? <>{children}</> : <Navigate to={`${base}/onboarding/1`} replace />;
}

export function PayerApp({ base = '', siblings = { payer: '', trusted: '', console: '' }, inHub = false }: AppProps) {
  const g = (el: ReactNode) => <Guard base={base}>{el}</Guard>;
  return (
    <AppBase value={{ base, siblings, inHub }}>
      <Routes>
        <Route index element={<Navigate to={`${base}/home`} replace />} />
        <Route path="onboarding/:step" element={<Onboarding />} />
        <Route path="home" element={g(<Home />)} />
        <Route path="pay" element={g(<Pay />)} />
        <Route path="pay/new" element={g(<NewPayee />)} />
        <Route path="deciding" element={g(<Deciding />)} />
        <Route path="sent/:id" element={g(<Sent />)} />
        <Route path="moment/:id" element={g(<Moment />)} />
        <Route path="paused/:id" element={g(<Paused />)} />
        <Route path="stopped/:id" element={g(<Stopped />)} />
        <Route path="result/:kind" element={g(<OtherResult />)} />
        <Route path="history" element={g(<History />)} />
        <Route path="settings" element={g(<Settings />)} />
        <Route path="invite" element={g(<Invite />)} />
        <Route path="*" element={<Navigate to={`${base}/home`} replace />} />
      </Routes>
    </AppBase>
  );
}
