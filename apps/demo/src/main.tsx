import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from '@viraam/i18n';
import '@viraam/ui/styles.css';
import { PayerApp } from '@viraam/payer-mobile';
import { TrustedApp } from '@viraam/trusted-mobile';
import { ConsoleApp } from '@viraam/console';
import { Index } from './Index';
import { DesignSystem } from './DesignSystem';

const siblings = { payer: '/payer', trusted: '/trusted', console: '/console' };

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/design" element={<DesignSystem />} />
          <Route path="/payer/*" element={<PayerApp base="/payer" siblings={siblings} inHub />} />
          <Route path="/trusted/*" element={<TrustedApp base="/trusted" siblings={siblings} inHub />} />
          <Route path="/console/*" element={<ConsoleApp base="/console" siblings={siblings} inHub />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  </StrictMode>,
);
