import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Cpu,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { fetchReports } from '../services/api';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Report Lost or Found',
    description:
      'Add a photo, category, time, and campus or public venue. Private verification details stay hidden.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Smart Matching',
    description:
      'LostLink compares visual attributes, descriptions, categories, and timestamps to surface likely leads.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Location Context',
    description:
      'Matches weigh nearby campus buildings and public venues without exposing exact private coordinates.',
    icon: MapPin,
  },
  {
    step: '04',
    title: 'Verify & Recover Safely',
    description:
      'Owners answer private questions, staff review uncertain claims, and handovers happen at safe locations.',
    icon: ShieldCheck,
  },
];

export default function HomePage() {
  const [recentItems, setRecentItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);

  useEffect(() => {
    let active = true;
    fetchReports()
      .then((data) => {
        if (active) setRecentItems(data.slice(0, 3));
      })
      .catch(() => {
        if (active) setRecentItems([]);
      })
      .finally(() => {
        if (active) setLoadingItems(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 h-80 w-[34rem] max-w-full -translate-x-1/2 rounded-full bg-gradient-to-r from-[#7557F6]/20 via-[#22D3EE]/15 to-[#7557F6]/10 blur-3xl"
      />

      <section className="mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-medium text-[#22D3EE]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Campus &amp; Public Lost-and-Found</span>
            </div>

            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Lost Something?{' '}
              <span className="bg-gradient-to-r from-[#7557F6] via-[#9b85ff] to-[#22D3EE] bg-clip-text text-transparent">
                Find Your Way Back.
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:mt-5 sm:text-lg">
              Report lost or found belongings across college campuses and public places. LostLink
              discovers potential matches and protects rightful owners with private verification and
              safe handovers.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to="/report-lost"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7557F6] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#7557F6]/25 transition hover:bg-[#6446e5] sm:w-auto sm:py-3"
              >
                <span>Report Lost Item</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/report-found"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#22D3EE]/40 bg-[#1F2937] px-5 py-3.5 text-sm font-semibold text-[#22D3EE] transition hover:border-[#22D3EE] hover:bg-[#1F2937]/80 sm:w-auto sm:py-3"
              >
                <span>Report Found Item</span>
              </Link>
              <Link
                to="/browse"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-transparent px-5 py-3 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-[#1F2937] sm:w-auto"
              >
                <Search className="h-4 w-4 text-slate-400" />
                <span>Browse Items</span>
              </Link>
            </div>
          </div>

          {/* Live Recent Reports Preview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-[#1F2937]/85 p-5 shadow-2xl backdrop-blur sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-700/80 pb-3.5">
                <div>
                  <p className="font-wordmark text-[11px] uppercase tracking-wider text-[#22D3EE]">
                    Recent Activity
                  </p>
                  <h2 className="mt-0.5 text-base font-semibold text-[#F8FAFC] sm:text-lg">
                    Latest Public Listings
                  </h2>
                </div>
                <Link
                  to="/browse"
                  className="text-xs font-semibold text-[#22D3EE] hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="mt-4 space-y-2.5">
                {loadingItems ? (
                  <p className="py-6 text-center text-xs text-slate-400">Loading recent items…</p>
                ) : recentItems.length === 0 ? (
                  <div className="py-6 text-center">
                    <Package className="mx-auto h-7 w-7 text-slate-500" />
                    <p className="mt-2 text-xs text-slate-400">
                      No public reports yet. Be the first to post a lost or found item.
                    </p>
                  </div>
                ) : (
                  recentItems.map((item) => (
                    <Link
                      key={item.reportId}
                      to={`/reports/${item.reportId}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827]/75 p-3 transition hover:border-[#7557F6]/50"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              item.type === 'lost'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-[#10B981]/20 text-[#10B981]'
                            }`}
                          >
                            {item.type}
                          </span>
                          <span className="truncate text-sm font-medium text-[#F8FAFC]">
                            {item.title}
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                          <MapPin className="h-3 w-3 shrink-0 text-[#22D3EE]" />
                          <span className="truncate">{item.venueName}</span>
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:mb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-[#7557F6]">
              Safe Recovery Process
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#F8FAFC] sm:text-3xl">
              How LostLink Works
            </h2>
          </div>
          <p className="text-xs text-slate-400 sm:text-sm">
            Matches are leads only—private verification protects every owner.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {WORKFLOW_STEPS.map(({ step, title, description, icon: Icon }) => (
            <div
              key={step}
              className="rounded-2xl border border-slate-800 bg-[#1F2937]/60 p-5 transition hover:border-[#7557F6]/50 hover:bg-[#1F2937] sm:p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7557F6]/15 text-[#22D3EE] ring-1 ring-[#7557F6]/30">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-wordmark text-xs font-semibold text-slate-500">{step}</span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#F8FAFC]">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
