export function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={className}
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  showIcon = true,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  showIcon?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-neutral-300 pb-2">
      {showIcon && <SearchIcon className="text-neutral-400 flex-shrink-0" />}
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none bg-transparent"
      />
    </div>
  );
}
