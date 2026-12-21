export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="7" className="fill-zinc-900 dark:fill-zinc-100" />
      <path
        d="M7.5 19.5C9.5 19.5 10.5 15 14 14C17.5 13 18.5 8.5 20.5 8.5"
        className="stroke-blue-500 dark:stroke-blue-600"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="7.5" cy="19.5" r="2.2" className="fill-white dark:fill-zinc-900" />
      <circle cx="14" cy="14" r="2" className="fill-blue-400 dark:fill-blue-600" />
      <circle cx="20.5" cy="8.5" r="2.2" className="fill-white dark:fill-zinc-900" />
    </svg>
  );
}
