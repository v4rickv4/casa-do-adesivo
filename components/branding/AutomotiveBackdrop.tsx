/**
 * Pure CSS & inline SVG decorative automotive surface accents:
 * subtle metallic grid lines and vinyl-cut geometric angles.
 */
export function AutomotiveBackdrop() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle top-right metallic radial sheen */}
      <div
        className="absolute -top-28 -right-28 h-80 w-80 rounded-full opacity-20 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.18) 0%, rgba(163,163,163,0.06) 45%, transparent 75%)",
        }}
      />

      {/* Precision vinyl-cut diagonal geometric lines */}
      <svg
        className="absolute bottom-0 right-0 h-64 w-64 opacity-[0.07]"
        viewBox="0 0 260 260"
        fill="none"
      >
        <path d="M40 260L200 20" stroke="#FFFFFF" strokeWidth="1" />
        <path d="M85 260L245 20" stroke="#A3A3A3" strokeWidth="1" />
        <path d="M130 260L260 65" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M175 260L260 132" stroke="#A3A3A3" strokeWidth="1" />
      </svg>

      {/* Subtle architectural hairline */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
    </div>
  );
}
