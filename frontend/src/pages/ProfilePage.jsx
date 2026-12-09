import { Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, isAdmin } = useAuth();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-800 bg-[#1F2937]/85 p-6 shadow-xl sm:p-8">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7557F6]/20 text-[#22D3EE] ring-1 ring-[#7557F6]/40">
            {isAdmin ? <Shield className="h-7 w-7" /> : <User className="h-7 w-7" />}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#F8FAFC]">{user?.displayName}</h1>
            <p className="text-sm text-slate-400">{user?.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-slate-800 pt-6 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-[#111827] p-4">
            <dt className="text-xs text-slate-400">User ID</dt>
            <dd className="mt-1 font-mono text-xs text-[#22D3EE]">{user?.uid}</dd>
          </div>
          <div className="rounded-xl bg-[#111827] p-4">
            <dt className="text-xs text-slate-400">Role</dt>
            <dd className="mt-1 font-semibold capitalize text-[#F8FAFC]">
              {user?.role?.replace('_', ' ')}
            </dd>
          </div>
          <div className="rounded-xl bg-[#111827] p-4">
            <dt className="text-xs text-slate-400">Organisations</dt>
            <dd className="mt-1 text-slate-200">
              {user?.organisationIds?.length ? user.organisationIds.join(', ') : 'Public'}
            </dd>
          </div>
          <div className="rounded-xl bg-[#111827] p-4">
            <dt className="text-xs text-slate-400">Account Status</dt>
            <dd className="mt-1 font-medium capitalize text-[#10B981]">{user?.accountStatus}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
