export default function Logo({ size = 36, showWordmark = true }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="llPinGrad" x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7557F6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#1F2937" />
        <path
          d="M32 9C21.507 9 13 17.36 13 27.67C13 40.72 28.05 52.73 30.9 54.83C31.56 55.31 32.44 55.31 33.1 54.83C35.95 52.73 51 40.72 51 27.67C51 17.36 42.493 9 32 9Z"
          stroke="url(#llPinGrad)"
          strokeWidth="3.75"
          fill="#111827"
        />
        <path
          d="M27.5 31.5L24.5 28.5C22.843 26.843 22.843 24.157 24.5 22.5C26.157 20.843 28.843 20.843 30.5 22.5L32.5 24.5"
          stroke="#22D3EE"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M36.5 24.5L39.5 27.5C41.157 29.157 41.157 31.843 39.5 33.5C37.843 35.157 35.157 35.157 33.5 33.5L31.5 31.5"
          stroke="#7557F6"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-wordmark text-xl font-bold tracking-tight text-[#F8FAFC]">
            Lost<span className="text-[#22D3EE]">Link</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Recovery AI
          </span>
        </div>
      )}
    </div>
  );
}
