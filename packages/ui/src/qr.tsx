import { useMemo } from 'react';
import QRCode from 'qrcode';

export function QR({ value, size = 232, label, testId }: { value: string; size?: number; label: string; testId?: string }) {
  const { n, d } = useMemo(() => {
    const m = QRCode.create(value, { errorCorrectionLevel: 'M' }).modules;
    let path = '';
    for (let y = 0; y < m.size; y++)
      for (let x = 0; x < m.size; x++) if (m.data[y * m.size + x]) path += `M${x + 2} ${y + 2}h1v1h-1z`;
    return { n: m.size + 4, d: path };
  }, [value]);
  return (
    <svg role="img" aria-label={label} data-testid={testId} viewBox={`0 0 ${n} ${n}`} width={size} height={size} shapeRendering="crispEdges" className="max-w-full">
      <rect width={n} height={n} fill="#fff" />
      <path d={d} fill="#0A0A0A" />
    </svg>
  );
}
