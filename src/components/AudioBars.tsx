interface AudioBarsProps {
  active: boolean;
  className?: string;
}

/** Minimal 3-bar soundwave indicator for active ambient audio. */
export function AudioBars({ active, className = '' }: AudioBarsProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-3.5 items-end gap-[2px] ${className}`}
    >
      <span
        className={`w-[2px] rounded-full bg-current transition-all duration-200 ${
          active ? 'h-full animate-eq-1' : 'h-[45%] opacity-60'
        }`}
      />
      <span
        className={`w-[2px] rounded-full bg-current transition-all duration-200 ${
          active ? 'h-full animate-eq-2' : 'h-[75%] opacity-60'
        }`}
      />
      <span
        className={`w-[2px] rounded-full bg-current transition-all duration-200 ${
          active ? 'h-full animate-eq-3' : 'h-[55%] opacity-60'
        }`}
      />
    </span>
  );
}
