import { CheckCircle2 } from 'lucide-react';

export default function MaterialAvailabilityTag({ typeLabel }) {
  const accessibleLabel = typeLabel
    ? `${typeLabel}, đã có trong giáo án`
    : 'Đã có trong giáo án';

  return (
    <span className="material-availability-wrap" aria-label={accessibleLabel}>
      <span className="material-availability-dot" aria-hidden="true">·</span>
      <span className="material-availability-tag">
        <CheckCircle2 size={12} strokeWidth={2.4} aria-hidden="true" />
        <span>Đã có</span>
      </span>
    </span>
  );
}
