import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white pb-20 lg:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-7 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5">
          <Logo size={28} />
          <p className="text-xs text-slate-500">
            Lost Something? Find Your Way Back. Built for college campuses and public places.
          </p>
        </div>
        <p className="text-xs font-medium text-slate-500">
          Privacy-first ownership verification &amp; safe handover
        </p>
      </div>
    </footer>
  );
}
