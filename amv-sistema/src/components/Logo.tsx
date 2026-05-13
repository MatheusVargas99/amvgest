export function Logo({ size = 36, color = "#F5B82E" }: { size?: number; color?: string }) {
  return (
    <div className="flex items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <g fill={color}>
          <rect x="4" y="22" width="6" height="38" />
          <rect x="14" y="10" width="6" height="50" />
          <rect x="24" y="18" width="6" height="42" />
          <rect x="34" y="6"  width="6" height="54" />
          <rect x="44" y="14" width="6" height="46" />
          <rect x="54" y="26" width="6" height="34" />
        </g>
      </svg>
      <div className="flex flex-col leading-tight">
        <span className="text-xl font-extrabold tracking-wider" style={{ color }}>AMV</span>
        <span className="text-[10px] tracking-[0.3em] text-amv-muted">ENGENHARIA</span>
      </div>
    </div>
  );
}
