'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, Trash2, X } from 'lucide-react';
import { BillingInterval, PlanEntitlements, SubscriptionPlan, VipPlanTier } from '@/lib/types';
import { saveSubscriptionPlanAction, deleteSubscriptionPlanAction } from '@/app/actions/subscription';
import {
  getDefaultPlanEntitlements,
  getPlanDefaultsKind,
  getPlanFeatureLabels,
  getPlanEntitlements,
  PLAN_FEATURES,
} from '@/lib/plan-entitlements';

export default function PlansTab({ plans }: { plans: SubscriptionPlan[] }) {
  const router = useRouter();
  const [editingPlan, setEditingPlan] = useState<Partial<SubscriptionPlan> | null>(null);
  const [editorEntitlements, setEditorEntitlements] = useState<PlanEntitlements>(
    getDefaultPlanEntitlements('paid')
  );
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; success: boolean } | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const tier = (fd.get('tier') as VipPlanTier) || 'standard';
    const readLimit = (field: string, unlimitedField: string) => {
      if (fd.get(unlimitedField) === 'on') return null;
      const rawValue = fd.get(field);
      if (typeof rawValue !== 'string' || rawValue.trim() === '') return Number.NaN;
      const value = Number(rawValue);
      return Number.isSafeInteger(value) && value >= 0 ? value : Number.NaN;
    };
    const entitlements: PlanEntitlements = {
      features: editorEntitlements.features,
      limits: {
        dailyRemixes: readLimit('dailyRemixes', 'dailyRemixesUnlimited'),
        dailyOcr: readLimit('dailyOcr', 'dailyOcrUnlimited'),
        maxLegs: readLimit('maxLegs', 'maxLegsUnlimited'),
        maxSplits: Number(fd.get('maxSplits')) as 1 | 2 | 3,
      },
    };
    const plan: SubscriptionPlan = {
      id: (fd.get('id') as string) || `plan_${Date.now()}`,
      name: fd.get('name') as string,
      price: parseFloat((fd.get('price') as string) || '0'),
      currency: (fd.get('currency') as string) || 'USD',
      interval: (fd.get('interval') as BillingInterval) || 'monthly',
      tier,
      entitlements,
      features: getPlanFeatureLabels(entitlements),
      translations: (['fr', 'es', 'pt'] as const).reduce<NonNullable<SubscriptionPlan['translations']>>((all, locale) => {
        const name = String(fd.get(`${locale}_name`) || '').trim();
        if (name) all[locale] = { name };
        return all;
      }, {}),
      is_active: fd.get('is_active') === 'true',
    };
    try {
      const result = await saveSubscriptionPlanAction(plan);
      if (!result.success) {
        setMsg({ text: result.error || 'Plan could not be saved.', success: false });
        return;
      }
      setMsg({ text: 'Plan saved.', success: true });
      setEditingPlan(null);
      router.refresh();
    } catch (error) {
      setMsg({
        text: error instanceof Error ? error.message : 'Plan could not be saved.',
        success: false,
      });
    } finally {
      setLoading(false);
      setTimeout(() => setMsg(null), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Disable this plan? Existing active subscribers keep their current entitlements.')) return;
    try {
      const { success } = await deleteSubscriptionPlanAction(id);
      setMsg({
        text: success ? 'Plan disabled.' : 'Plan could not be disabled.',
        success,
      });
      if (success) router.refresh();
    } catch (error) {
      setMsg({
        text: error instanceof Error ? error.message : 'Plan could not be disabled.',
        success: false,
      });
    }
    setTimeout(() => setMsg(null), 3000);
  };

  const planEntitlements = editorEntitlements;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl bg-[#111C38] p-4 border border-[#1C2541]">
        <div>
          <h2 className="text-base font-black text-white">Subscription & Plan Management</h2>
          <p className="text-xs text-slate-400">Set plan pricing, page access, and usage caps.</p>
        </div>
        <button
          onClick={() => {
            const plan: Partial<SubscriptionPlan> = {
              id: `plan_${Date.now()}`,
              name: '',
              price: 29.99,
              tier: 'standard',
              interval: 'monthly',
              features: [],
              entitlements: getDefaultPlanEntitlements('paid'),
              is_active: true,
            };
            setEditingPlan(plan);
            setEditorEntitlements(getPlanEntitlements(plan as SubscriptionPlan));
          }}
          className="rounded-xl bg-[#48CAE4] px-3.5 py-2 text-xs font-bold text-[#0B132B]"
        >
          + New Plan
        </button>
      </div>

      {msg && <p className={`text-xs ${msg.success ? 'text-emerald-400' : 'text-rose-400'}`}>{msg.text}</p>}

      {editingPlan && (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-[#223156] bg-[#111C38] p-5 space-y-3 text-xs">
          <div className="flex justify-between font-bold text-white">
            <span>Edit Plan</span>
            <button type="button" onClick={() => setEditingPlan(null)}><X className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input name="id" defaultValue={editingPlan.id} placeholder="Plan ID" required className="rounded-xl bg-[#0B132B] border border-[#223156] px-3 py-2 text-white" />
            <input name="name" defaultValue={editingPlan.name} placeholder="Plan Name" required className="rounded-xl bg-[#0B132B] border border-[#223156] px-3 py-2 text-white" />
            <input name="price" type="number" step="0.01" defaultValue={editingPlan.price} placeholder="Price" required className="rounded-xl bg-[#0B132B] border border-[#223156] px-3 py-2 text-white" />
            <select name="currency" defaultValue={editingPlan.currency || 'USD'} className="rounded-xl bg-[#0B132B] border border-[#223156] px-3 py-2 text-white">
              <option value="USD">USD ($)</option>
              <option value="NGN">NGN (₦)</option>
              <option value="GBP">GBP (£)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
          <select
            name="tier"
            defaultValue={editingPlan.tier || 'standard'}
            className="rounded-xl bg-[#0B132B] border border-[#223156] px-3 py-2 text-white"
            onChange={(event) => {
              const tier = event.currentTarget.value as VipPlanTier;
              setEditingPlan((current) => current ? { ...current, tier } : current);
              setEditorEntitlements(getDefaultPlanEntitlements(getPlanDefaultsKind(tier)));
            }}
          >
            <option value="free">Free</option>
            <option value="standard">Standard VIP</option>
            <option value="gold">Gold VIP</option>
            <option value="platinum">Platinum VIP</option>
          </select>
          <select name="interval" defaultValue={editingPlan.interval} className="rounded-xl bg-[#0B132B] border border-[#223156] px-3 py-2 text-white">
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
            <option value="lifetime">Lifetime</option>
          </select>
          <fieldset className="space-y-3 rounded-xl border border-[#223156] bg-[#0B132B]/60 p-3">
            <legend className="px-1 font-bold text-[#48CAE4]">Feature access</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PLAN_FEATURES.map(({ key, labels, page }) => (
                <label key={key} className="flex items-start gap-2 rounded-lg border border-[#223156] bg-[#111C38] p-2">
                  <input
                    type="checkbox"
                    name={key}
                    checked={planEntitlements.features[key]}
                    onChange={(event) => setEditorEntitlements((current) => ({
                      ...current,
                      features: { ...current.features, [key]: event.currentTarget.checked },
                    }))}
                    className="mt-0.5 accent-[#48CAE4]"
                  />
                  <span>
                    <span className="block font-semibold text-slate-100">{labels.en}</span>
                    <span className="text-[10px] text-slate-400">Available on {page}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset key={editingPlan.tier || 'standard'} className="space-y-3 rounded-xl border border-[#223156] bg-[#0B132B]/60 p-3">
            <legend className="px-1 font-bold text-[#48CAE4]">Usage limits</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['dailyRemixes', 'Daily ticket remixes', planEntitlements.limits.dailyRemixes],
                ['dailyOcr', 'Screenshot OCR scans per day', planEntitlements.limits.dailyOcr],
                ['maxLegs', 'Maximum legs per slip', planEntitlements.limits.maxLegs],
              ] as const).map(([field, label, value]) => (
                <div key={field} className="rounded-lg border border-[#223156] bg-[#111C38] p-2">
                  <label htmlFor={field} className="mb-2 block font-semibold text-slate-100">{label}</label>
                  <input
                    id={field}
                    name={field}
                    type="number"
                    min="0"
                    step="1"
                    defaultValue={value ?? ''}
                    disabled={value === null}
                    className="w-full rounded-lg border border-[#223156] bg-[#0B132B] px-2 py-1.5 text-white disabled:opacity-50"
                  />
                  <label className="mt-2 flex items-center gap-2 text-slate-300">
                    <input
                      type="checkbox"
                      name={`${field}Unlimited`}
                      defaultChecked={value === null}
                      onChange={(event) => {
                        const input = event.currentTarget.form?.elements.namedItem(field);
                        if (input instanceof HTMLInputElement) input.disabled = event.currentTarget.checked;
                      }}
                    />
                    Unlimited
                  </label>
                </div>
              ))}
              <label className="rounded-lg border border-[#223156] bg-[#111C38] p-2 font-semibold text-slate-100">
                Maximum slips per split
                <select
                  name="maxSplits"
                  defaultValue={planEntitlements.limits.maxSplits}
                  className="mt-2 w-full rounded-lg border border-[#223156] bg-[#0B132B] px-2 py-1.5 text-white"
                >
                  <option value="1">1 slip</option>
                  <option value="2">2 slips</option>
                  <option value="3">3 slips (current maximum)</option>
                </select>
              </label>
            </div>
          </fieldset>
          <details className="rounded-xl border border-[#223156] bg-[#0B132B]/60 p-3">
            <summary className="cursor-pointer text-xs font-bold text-[#48CAE4]">Translated plan names</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(['fr', 'es', 'pt'] as const).map((locale) => (
                <label key={locale} className="space-y-2">
                  <span className="block text-[10px] font-black uppercase text-slate-300">{locale}</span>
                  <input name={`${locale}_name`} defaultValue={editingPlan.translations?.[locale]?.name || ''} placeholder="Plan name" className="w-full rounded-lg border border-[#223156] bg-[#111C38] px-2 py-1.5 text-xs text-white" />
                </label>
              ))}
            </div>
          </details>
          <div className="flex justify-between items-center">
            <label className="flex items-center gap-1.5 text-slate-300">
              <input type="checkbox" name="is_active" value="true" defaultChecked={editingPlan.is_active !== false} />
              <span>Active</span>
            </label>
            <button type="submit" disabled={loading} className="rounded-xl bg-[#48CAE4] px-4 py-1.5 font-bold text-[#0B132B]">Save Plan</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((p) => (
          <div key={p.id} className="rounded-2xl border border-[#1C2541] bg-[#111C38] p-4 text-xs flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-sm text-white">{p.name}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.is_active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>{p.is_active ? 'ACTIVE' : 'INACTIVE'}</span>
              </div>
              <p className="text-[10px] font-bold uppercase text-amber-300">{p.tier || 'standard'} tier</p>
              <p className="text-xl font-black text-white">${Number(p.price).toFixed(2)} /{p.interval}</p>
              <ul className="mt-2 space-y-1 text-[10px] text-slate-400">
                {p.features.slice(0, 3).map((feature) => <li key={feature}>• {feature}</li>)}
              </ul>
            </div>
            <div className="flex justify-end gap-2 pt-3 mt-3 border-t border-[#1C2541]">
              <button
                onClick={() => {
                  setEditingPlan(p);
                  setEditorEntitlements(getPlanEntitlements(p));
                }}
                className="p-1 text-slate-300 hover:text-white"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => handleDelete(p.id)} className="p-1 text-slate-500 hover:text-rose-400"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
