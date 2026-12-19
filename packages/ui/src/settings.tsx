import { useState, type ReactNode } from 'react';
import { KeyRound, RotateCcw } from 'lucide-react';
import { useI18n } from '@viraam/i18n';
import { api } from '@viraam/api';
import { Button, Card, Field } from './primitives';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <h2 className="mb-3 font-bold">{title}</h2>
      {children}
    </Card>
  );
}

export function ServerTest({ server, onSave }: { server: string; onSave: (s: string) => void }) {
  const { t } = useI18n();
  const [v, setV] = useState(server);
  const [line, setLine] = useState('');
  const test = async () => {
    onSave(v);
    try { const h = await api.health(); setLine(`✓ ${t('settings.ok', { db: h.db, ms: h.latencyMs })}`); } catch { setLine(`✕ ${t('settings.fail')}`); }
  };
  return (
    <>
      <Field label={t('settings.server')} value={v} onChange={(e) => setV(e.target.value)} className="font-mono" data-testid="settings-server-input" />
      <Button size="md" className="mt-3" onClick={test} data-testid="settings-save-test">{t('settings.saveTest')}</Button>
      {line && <p role="status" className="mt-3 font-mono text-small font-semibold" data-testid="settings-test-result">{line}</p>}
    </>
  );
}

export function KeyCard({ keyId, onRotate }: { keyId: string; onRotate?: () => Promise<void> }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <Card dark data-testid="signing-key-card">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10"><KeyRound size={22} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{t('settings.key')}</h2>
          <p className="break-all font-mono text-small text-white/80" data-testid="signing-key-id">{keyId}</p>
          <p className="mt-1 text-small text-white/70">ECDSA P-256 · {t('settings.keyBody')}</p>
        </div>
      </div>
      {onRotate && (
        <Button size="md" variant="inverse" className="mt-4" icon={<RotateCcw size={18} />} onClick={async () => { await onRotate(); setDone(true); }} data-testid="rotate-key-button">
          {done ? t('settings.rotated') : t('settings.rotate')}
        </Button>
      )}
    </Card>
  );
}

