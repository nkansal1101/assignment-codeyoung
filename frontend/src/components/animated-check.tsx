/** A green circle that pops in, then draws its tick. Stays still when reduced motion is on. */
export function AnimatedCheck() {
  return (
    <div className="relative size-20" aria-hidden>
      <span className="absolute inset-0 rounded-full bg-green-600 opacity-0 motion-safe:animate-check-ring" />
      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-green-600 motion-safe:animate-check-pop">
        <svg viewBox="0 0 24 24" fill="none" className="size-11 stroke-white">
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            className="motion-safe:animate-check-draw"
          />
        </svg>
      </span>
    </div>
  );
}
