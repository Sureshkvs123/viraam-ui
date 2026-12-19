import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from '@viraam/i18n';
import '@viraam/ui/styles.css';
import { TrustedApp } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/*" element={<TrustedApp />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  </StrictMode>,
);
