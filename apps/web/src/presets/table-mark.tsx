/** "4" out of "Table 4" or "Hall B, table 4": what fits on a table a finger wide. */
export const tableNumber = (label: string) => /(?:^|\D)(\d{1,3})\s*$/.exec(label)?.[1] ?? null;

/** A set table from above in the ink of whatever it stands on, with its number when it has one. */
export function TableMark({ label, className }: { label: string; className?: string }) {
  const number = tableNumber(label);
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={16.8} y={0.8} width={6.4} height={3.6} rx={1.8} fill="currentColor" transform={`rotate(${i * 45} 20 20)`} />
      ))}
      <circle cx={20} cy={20} r={12} fill="none" stroke="currentColor" strokeWidth={1.8} />
      {number ? (
        <text x={20} y={20} dy="0.35em" textAnchor="middle" fontSize={number.length > 2 ? 11.5 : 15} fontWeight={700} fill="currentColor" stroke="none" style={{ fontFamily: '"Poppins", ui-sans-serif, system-ui, sans-serif', letterSpacing: 0, textShadow: "none" }}>
          {number}
        </text>
      ) : (
        <path d="M20 12.5v15M12.5 20h15" stroke="currentColor" strokeWidth={1.4} opacity={0.7} />
      )}
    </svg>
  );
}
