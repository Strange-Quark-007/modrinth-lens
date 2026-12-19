'use client';

import { Check, Copy, Download } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/utils';
import { type CsvExportConfig, downloadCsv, serializeCsv } from '@/lib/csv';

interface ExportCsvButtonProps {
  config: CsvExportConfig;
  disabled?: boolean;
}

export function ExportCsvButton({ config, disabled = false }: ExportCsvButtonProps) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const isDisabled = disabled || config.rows.length === 0;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(serializeCsv(config));
      setCopied(true);
    } catch {
      // Clipboard may be unavailable in non-secure contexts; ignore silently.
    }
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="xs"
        disabled={isDisabled}
        onClick={handleCopy}
        aria-label={copied ? t('label.copied') : t('label.copyCsv')}
        title={copied ? t('label.copied') : t('label.copyCsv')}
      >
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        <span>{copied ? t('label.copied') : t('label.copy')}</span>
      </Button>
      <Button type="button" variant="outline" size="xs" disabled={isDisabled} onClick={() => downloadCsv(config)}>
        <Download className="size-3.5" aria-hidden="true" />
        <span>{t('label.exportCsv')}</span>
      </Button>
    </div>
  );
}
