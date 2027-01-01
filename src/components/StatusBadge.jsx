import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, AlertTriangle, XCircle } from 'lucide-react';

export function StatusBadge({ status = 'available', waitTimeMinutes = null, size = 'sm' }) {
  const { t } = useTranslation();

  const config = {
    available: {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      dot: 'bg-emerald-500',
      Icon: CheckCircle2,
    },
    delayed: {
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-500',
      Icon: Clock,
    },
    inspection: {
      bg: 'bg-red-50 text-red-800 border-red-200',
      dot: 'bg-red-500',
      Icon: AlertTriangle,
    },
    maintenance: {
      bg: 'bg-red-50 text-red-800 border-red-200',
      dot: 'bg-red-500',
      Icon: AlertTriangle,
    },
    closed: {
      bg: 'bg-red-100 text-red-900 border-red-300',
      dot: 'bg-red-600',
      Icon: XCircle,
    },
  };

  const c = config[status] || config.available;
  const Icon = c.Icon;
  const pad = size === 'md' ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${c.bg} ${pad}`}>
      <Icon className={size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      <span>{t(`status.${status}`, status)}</span>
      {status === 'delayed' && waitTimeMinutes ? (
        <span className="opacity-80">• {waitTimeMinutes}m</span>
      ) : null}
    </span>
  );
}
