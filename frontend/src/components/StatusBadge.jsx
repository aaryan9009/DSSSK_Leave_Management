import { useLanguage } from '../context/LanguageContext.jsx';

const KEY_MAP = {
  PENDING: { cls: 'badge-pending', key: 'common.pending' },
  APPROVED: { cls: 'badge-approved', key: 'common.approved' },
  CANCELLED: { cls: 'badge-cancelled', key: 'common.cancelled' },
  REJECTED: { cls: 'badge-rejected', key: 'common.rejected' },
};

export default function StatusBadge({ status }) {
  const { t } = useLanguage();
  const m = KEY_MAP[status] || KEY_MAP.PENDING;
  return <span className={`badge ${m.cls}`}>{t(m.key)}</span>;
}
