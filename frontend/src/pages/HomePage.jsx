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
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-blue-50/90 via-teal-50/30 to-transparent"
      />

      <section className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <span>Campus &amp; Public Lost-and-Found</span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Lost Something?{' '}
              <span className="bg-gradient-to-r from-blue-800 via-blue-600 to-teal-700 bg-clip-text text-transparent">
                Find Your Way Back.
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:mt-5 sm:text-lg">
              Report lost or found belongings across college campuses and public places. LostLink
              discovers potential matches and protects rightful owners with private verification and
              safe handovers.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to="/report-lost"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 sm:w-auto sm:py-3"
              >
                <span>Report Lost Item</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/report-found"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-600/30 bg-teal-50 px-5 py-3.5 text-sm font-semibold text-teal-800 transition hover:border-teal-600 hover:bg-teal-100 sm:w-auto sm:py-3"
              >
                <span>Report Found Item</span>
              </Link>
              <Link
                to="/browse"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-400 hover:bg-slate-50 sm:w-auto"
              >
                <Search className="h-4 w-4 text-slate-500" />
                <span>Browse Items</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div>
                  <p className="font-wordmark text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                    Recent Activity
                  </p>
                  <h2 className="mt-0.5 text-base font-bold text-slate-900 sm:text-lg">
                    Latest Public Listings
                  </h2>
                </div>
                <Link
                  to="/browse"
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="mt-4 space-y-2.5">
                {loadingItems ? (
                  <p className="py-6 text-center text-xs text-slate-500">Loading recent items…</p>
                ) : recentItems.length === 0 ? (
                  <div className="py-6 text-center">
                    <Package className="mx-auto h-7 w-7 text-slate-400" />
                    <p className="mt-2 text-xs text-slate-500">
                      No public reports yet. Be the first to post a lost or found item.
                    </p>
                  </div>
                ) : (
                  recentItems.map((item) => (
                    <Link
                      key={item.reportId}
                      to={`/reports/${item.reportId}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-blue-300 hover:bg-white"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              item.type === 'lost'
                                ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            }`}
                          >
                            {item.type}
                          </span>
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {item.title}
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0 text-teal-700" />
                          <span className="truncate">{item.venueName}</span>
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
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
            <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-blue-700">
              Safe Recovery Process
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-3xl">
              How LostLink Works
            </h2>
          </div>
          <p className="text-xs text-slate-500 sm:text-sm">
            Matches are leads only—private verification protects every owner.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {WORKFLOW_STEPS.map(({ step, title, description, icon: Icon }) => (
            <div
              key={step}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-blue-300 hover:shadow-sm sm:p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-wordmark text-xs font-semibold text-slate-400">{step}</span>
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
