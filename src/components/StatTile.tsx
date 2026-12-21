export function StatTile({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="card px-4 py-3">
      <p className="text-xs text-ink-soft">{label}</p>
      <p className="pt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {detail ? <p className="pt-0.5 text-xs text-ink-soft">{detail}</p> : null}
    </div>
  );
}
