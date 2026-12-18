'use client';

import React, { useState } from 'react';
import { MonitorPlay, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import type { AdSettings } from '@/lib/types';
import { saveAdSettingsAction } from '@/app/actions/settings';

const DEFAULT_AD_SETTINGS: AdSettings = {
  adsense_enabled: false,
  adsense_client_id: '',
  hide_for_vip: true,
  slots: {
    home_top: '',
    home_bottom: '',
    remix_bottom: '',
    predictions_feed: '',
    footer_banner: '',
  },
  custom_banner_title: '',
  custom_banner_url: '',
  custom_banner_cta: 'Visit Sponsor',
};

export default function AdvertsTab({
  initialSettings,
}: {
  initialSettings?: AdSettings | null;
}) {
  const [settings, setSettings] = useState<AdSettings>({
    ...DEFAULT_AD_SETTINGS,
    ...initialSettings,
    slots: {
      ...DEFAULT_AD_SETTINGS.slots,
      ...(initialSettings?.slots || {}),
    },
  });
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await saveAdSettingsAction(settings);
      if (res.success) {
        setStatusMsg({ type: 'ok', text: res.message });
      } else {
        setStatusMsg({ type: 'err', text: res.message });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Error saving settings.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-[#1C2541] bg-[#111C38]/90 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#1C2541] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <MonitorPlay className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Adverts &amp; Google AdSense Management
            </h2>
            <p className="text-xs text-slate-400">
              Configure Google AdSense publisher ID, individual ad slot IDs, VIP ad-free toggle, and fallback sponsor banners.
            </p>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
            statusMsg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center justify-between rounded-xl border border-[#1C2541] bg-[#0B132B] p-3.5 text-xs cursor-pointer">
          <span className="font-bold text-white">Enable Google AdSense</span>
          <input
            type="checkbox"
            checked={settings.adsense_enabled}
            onChange={(e) => setSettings({ ...settings, adsense_enabled: e.target.checked })}
            className="h-4 w-4 accent-emerald-400"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[#1C2541] bg-[#0B132B] p-3.5 text-xs cursor-pointer">
          <span className="font-bold text-amber-300">Hide Ads for VIP Pro</span>
          <input
            type="checkbox"
            checked={settings.hide_for_vip}
            onChange={(e) => setSettings({ ...settings, hide_for_vip: e.target.checked })}
            className="h-4 w-4 accent-amber-400"
          />
        </label>
      </div>
      <p className="text-[11px] text-slate-400">
        Auto Ads are controlled in your Google AdSense account. This setting loads AdSense on the site and configures the manual ad slots below.
      </p>

      {/* Publisher ID & Slot IDs */}
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1.5">
            Google AdSense Publisher ID
          </label>
          <input
            type="text"
            value={settings.adsense_client_id}
            onChange={(e) => setSettings({ ...settings, adsense_client_id: e.target.value })}
            placeholder="ca-pub-1234567890123456"
            className="w-full rounded-xl border border-[#3A506B] bg-[#0B132B] px-3.5 py-2 text-xs font-mono text-white focus:border-[#48CAE4] focus:outline-none"
          />
          <p className="mt-1 text-[10px] text-slate-500">
            When configured, the site also publishes the matching Google entry at <code>/ads.txt</code>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Home Bottom Ad Slot ID
            </label>
            <input
              type="text"
              value={settings.slots.home_bottom || ''}
              onChange={(e) =>
                setSettings({ ...settings, slots: { ...settings.slots, home_bottom: e.target.value } })
              }
              placeholder="e.g. 1234567890"
              className="w-full rounded-xl border border-[#3A506B] bg-[#0B132B] px-3.5 py-2 text-xs font-mono text-white focus:border-[#48CAE4] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Home Top Ad Slot ID
            </label>
            <input
              type="text"
              value={settings.slots.home_top || ''}
              onChange={(e) =>
                setSettings({ ...settings, slots: { ...settings.slots, home_top: e.target.value } })
              }
              placeholder="e.g. 1234567890"
              className="w-full rounded-xl border border-[#3A506B] bg-[#0B132B] px-3.5 py-2 text-xs font-mono text-white focus:border-[#48CAE4] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Remix Workbench Bottom Slot ID
            </label>
            <input
              type="text"
              value={settings.slots.remix_bottom || ''}
              onChange={(e) =>
                setSettings({ ...settings, slots: { ...settings.slots, remix_bottom: e.target.value } })
              }
              placeholder="e.g. 2345678901"
              className="w-full rounded-xl border border-[#3A506B] bg-[#0B132B] px-3.5 py-2 text-xs font-mono text-white focus:border-[#48CAE4] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Predictions Feed Slot ID
            </label>
            <input
              type="text"
              value={settings.slots.predictions_feed || ''}
              onChange={(e) =>
                setSettings({ ...settings, slots: { ...settings.slots, predictions_feed: e.target.value } })
              }
              placeholder="e.g. 3456789012"
              className="w-full rounded-xl border border-[#3A506B] bg-[#0B132B] px-3.5 py-2 text-xs font-mono text-white focus:border-[#48CAE4] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Footer Banner Slot ID
            </label>
            <input
              type="text"
              value={settings.slots.footer_banner || ''}
              onChange={(e) =>
                setSettings({ ...settings, slots: { ...settings.slots, footer_banner: e.target.value } })
              }
              placeholder="e.g. 4567890123"
              className="w-full rounded-xl border border-[#3A506B] bg-[#0B132B] px-3.5 py-2 text-xs font-mono text-white focus:border-[#48CAE4] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Fallback / Direct Sponsor Banner */}
      <div className="border-t border-[#1C2541] pt-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Direct Sponsor Fallback Banner (Shown when no footer AdSense slot is configured)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={settings.custom_banner_title || ''}
            onChange={(e) => setSettings({ ...settings, custom_banner_title: e.target.value })}
            placeholder="Sponsor Headline"
            className="rounded-xl border border-[#3A506B] bg-[#0B132B] px-3 py-2 text-xs text-white focus:outline-none"
          />
          <input
            type="url"
            value={settings.custom_banner_url || ''}
            onChange={(e) => setSettings({ ...settings, custom_banner_url: e.target.value })}
            placeholder="https://sponsor-link.com"
            className="rounded-xl border border-[#3A506B] bg-[#0B132B] px-3 py-2 text-xs text-white focus:outline-none"
          />
          <input
            type="text"
            value={settings.custom_banner_cta || ''}
            onChange={(e) => setSettings({ ...settings, custom_banner_cta: e.target.value })}
            placeholder="CTA Button (e.g. Claim Bonus)"
            className="rounded-xl border border-[#3A506B] bg-[#0B132B] px-3 py-2 text-xs text-white focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-xl bg-[#48CAE4] px-5 py-2.5 text-xs font-black text-[#0B132B] hover:bg-cyan-300 disabled:opacity-50 transition cursor-pointer"
      >
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Adverts & AdSense Settings'}
      </button>
    </form>
  );
}
