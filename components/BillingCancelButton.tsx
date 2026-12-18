'use client';

import React, { useState } from 'react';
import { XCircle, Loader2 } from 'lucide-react';
import { cancelSubscriptionAction } from '@/app/actions/subscription';
import { useRouter } from 'next/navigation';

export default function BillingCancelButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleCancel() {
    if (!confirm('Are you sure you want to cancel your active VIP subscription?')) return;
    setLoading(true);
    setMsg(null);
    try {
      const res = await cancelSubscriptionAction();
      if (res.success) {
        setMsg('Subscription canceled.');
        router.refresh();
      } else {
        setMsg(res.error || 'Could not cancel subscription.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start sm:items-end gap-1.5">
      <button
        type="button"
        onClick={handleCancel}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition cursor-pointer"
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
        <span>{loading ? 'Canceling...' : 'Cancel Subscription'}</span>
      </button>
      {msg && <span className="text-[11px] text-amber-300">{msg}</span>}
    </div>
  );
}
