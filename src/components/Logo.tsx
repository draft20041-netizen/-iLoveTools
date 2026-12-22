export function LogoIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="var(--brand-accent, #2563EB)" />
      <path
        d="M11 8.5C11 7.67157 11.6716 7 12.5 7H20.2C20.5978 7 20.9794 7.15804 21.2607 7.43934L25.5607 11.7393C25.842 12.0206 26 12.4022 26 12.8V26.5C26 27.3284 25.3284 28 24.5 28H12.5C11.6716 28 11 27.3284 11 26.5V8.5Z"
        fill="white"
      />
      <path d="M20 7V12C20 12.5523 20.4477 13 21 13H26" fill="#BFDBFE" />
      <rect x="14" y="16" width="8.5" height="2" rx="1" fill="var(--brand-accent, #2563EB)" />
      <rect x="14" y="20" width="5.5" height="2" rx="1" fill="#60A5FA" />
      <circle cx="22.5" cy="21" r="2.2" fill="#172033" />
    </svg>
  );
}

export function Logo({ brandName = 'iLoveTools', iconOnly = false }: { brandName?: string; iconOnly?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <LogoIcon className="w-8 h-8 shrink-0" />
      {!iconOnly && (
        <span className="font-display text-[19px] font-bold tracking-tight text-[#111827] dark:text-white whitespace-nowrap shrink-0">
          {brandName}
        </span>
      )}
    </span>
  );
}
