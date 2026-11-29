type PhotoPlaceholderProps = {
  label: string;
  detail: string;
  className?: string;
};

export default function PhotoPlaceholder({
  label,
  detail,
  className = "",
}: PhotoPlaceholderProps) {
  return (
    <div
      role="img"
      aria-label={`${label}. Placeholder image: ${detail}`}
      className={`relative isolate overflow-hidden bg-navy-800 ${className}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(217,185,106,0.22),transparent_30%),linear-gradient(145deg,transparent_25%,rgba(201,160,79,0.08)_25%,rgba(201,160,79,0.08)_45%,transparent_45%)]" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(160deg,transparent_0_22%,rgba(10,14,26,0.8)_22.5%_38%,rgba(15,21,38,0.9)_38.5%_55%,rgba(10,14,26,0.95)_55.5%)]" />
      <div className="absolute inset-x-5 bottom-5 z-10 border-l border-gold-400/60 pl-4 text-cream-50 sm:inset-x-7 sm:bottom-7">
        <p className="text-xs uppercase tracking-[0.2em] text-gold-400">
          Image placeholder
        </p>
        <p className="mt-2 max-w-sm font-serif text-lg italic leading-snug">
          {label}
        </p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-cream-100/60">
          {detail}
        </p>
      </div>
    </div>
  );
}
