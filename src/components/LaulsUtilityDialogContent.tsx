import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { LaulsDialogMode } from './LaulsUtilityBar';
interface DialogContentConfig {
  title: string;
  badge: string;
  summary: string;
  highlights: readonly { label: string; value: string }[];
}

const DIALOG_INFO: Record<
  Exclude<LaulsDialogMode, 'tracking' | 'freight' | 'search'>,
  DialogContentConfig
> = {
  private: {
    title: 'Industrial & Direct Steel Logistics',
    badge: 'Lauls Limited · Direct Supply',
    summary:
      'Lauls partners directly with industrial buyers, automotive plants, and infrastructure contractors across India—providing Just-In-Time (JIT) steel coil, ferro alloy, and precision tube delivery with zero third-party dependency.',
    highlights: [
      { label: 'Annual steel volume', value: '1,000,000+ MT' },
      { label: 'Owned heavy fleet', value: '400+ vehicles' },
      { label: 'HQ & Dispatch', value: '33-B, NIT, Faridabad' },
    ],
  },
  services: {
    title: 'Multi-Modal Freight, Steel & EV Services',
    badge: 'Lauls Limited · Services',
    summary:
      'Integrated logistics combining 55-tonne heavy-duty electric trucks, pan-India LNG/CNG corridors, 12 national warehousing hubs, and RDSO-approved railway track fastener manufacturing.',
    highlights: [
      { label: 'Zero-emission fleet', value: '35 × 55T EV trucks' },
      { label: 'Green fuel corridors', value: '800+ km LNG / CNG' },
      { label: 'Captive solar energy', value: '25 MW' },
    ],
  },
  customer: {
    title: 'Customer Area & Stockyard Portal',
    badge: 'Lauls Limited · Enterprise Partners',
    summary:
      'Dedicated Tata Steel regional stockyard operations in Faridabad and Prithla supporting live dispatch scheduling, coil-weight verification, and Scope 3 emissions reporting.',
    highlights: [
      { label: 'Strategic hubs', value: '12 national centers' },
      { label: 'Tube preservation', value: '50,000+ MT/yr' },
      { label: 'EV charging grid', value: '120 kW+ DC fast chargers' },
    ],
  },
  company: {
    title: 'Lauls Private Limited — Since 1933',
    badge: 'Lauls Limited · Heritage & Scale',
    summary:
      'Founded in 1933 by Shri Girdhari Lal, Lauls has grown over nine decades into an integrated steel distribution, railway manufacturing, and sustainable electric heavy-haulage leader.',
    highlights: [
      { label: 'Established', value: '1933 · Faridabad' },
      { label: 'Diesel-free target', value: '100% by 2027' },
      { label: 'Afforestation drive', value: '2,000,000+ trees' },
    ],
  },
  contact: {
    title: 'Connect with Lauls Limited Dispatch',
    badge: 'Lauls Limited · Contact',
    summary:
      'Reach our corporate headquarters and Delhi-NCR electric haulage operations center at Plot 33-B, NIT, Faridabad, Haryana (121001).',
    highlights: [
      { label: 'Headquarters', value: '33-B, NIT, Faridabad' },
      { label: 'NCR EV Corridor', value: 'Faridabad – Palwal – Delhi' },
      { label: 'Email', value: 'info@lauls.in' },
    ],
  },
  careers: {
    title: 'Careers in Green Heavy Logistics',
    badge: 'Lauls Limited · Careers',
    summary:
      'Join engineering, EV fleet operations, warehousing automation, and railway manufacturing teams building India’s zero-emission heavy industrial logistics network.',
    highlights: [
      { label: 'Focus areas', value: 'EV Fleet · Supply Chain · Rail' },
      { label: 'Primary hub', value: 'Faridabad & Prithla, NCR' },
      { label: 'Contact', value: 'info@lauls.in' },
    ],
  },
};
interface LaulsUtilityDialogContentProps {
  mode: LaulsDialogMode;
  uid: string;
  setDialogMode: (mode: LaulsDialogMode) => void;
  onClose: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export default function LaulsUtilityDialogContent({
  mode,
  uid,
  setDialogMode,
  onClose,
  onNavigateSection,
}: LaulsUtilityDialogContentProps) {
  const [trackingCode, setTrackingCode] = useState('LAULS-5536');
  const [trackingLookup, setTrackingLookup] = useState<string | null>(null);
  const [freightSubmitted, setFreightSubmitted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const renderDialogBody = () => {
      if (!mode) return null;

      if (mode === 'tracking') {
        return (
          <div className="space-y-4">
            <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#006bd6]">
              Lauls Limited · Live Corridor Tracking
            </div>
            <h1 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
              Shipment &amp; Coil Tracking
            </h1>
            <p className="text-[0.95rem] leading-[1.55] text-slate-600">
              Track SANY 55T electric truck dispatches and Tata Steel stockyard consignments across Faridabad, Prithla, and Delhi-NCR corridors.
            </p>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const clean = trackingCode.trim() || 'LAULS-5536';
                setTrackingLookup(clean);
              }}
            >
              <div>
                <label
                  htmlFor={`track-input-${uid}`}
                  className="block text-[0.875rem] font-medium text-slate-800 mb-1.5"
                >
                  Consignment or EV Truck ID
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id={`track-input-${uid}`}
                    type="text"
                    required
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    className="flex-1 min-w-[12rem] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[0.95rem] text-slate-900"
                    placeholder="e.g. LAULS-5536"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#006bd6] hover:bg-[#0058b3] px-4 py-2.5 text-[0.9rem] font-medium text-white cursor-pointer transition-colors"
                  >
                    Check status
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>

            {trackingLookup && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-[0.9rem] text-slate-800 space-y-1.5">
                <div className="font-semibold text-emerald-900">
                  Unit {trackingLookup} · Active Electric Corridor
                </div>
                <p className="text-slate-700 leading-[1.5]">
                  Route: Faridabad NIT Hub → Prithla Tata Steel Stockyard · Payload: 55T Heavy Coil Flatbed · Zero-Emission EV Fleet.
                </p>
              </div>
            )}
          </div>
        );
      }

      if (mode === 'freight') {
        return (
          <div className="space-y-4">
            <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#03237a]">
              Lauls Limited · Freight Dispatch Inquiry
            </div>
            <h1 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
              Request Heavy Steel or EV Freight
            </h1>
            {freightSubmitted ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-2 text-slate-800">
                <p className="font-semibold text-emerald-900">
                  Inquiry prepared for Lauls Limited Dispatch
                </p>
                <p className="text-[0.92rem] leading-[1.55] text-slate-700">
                  Our Faridabad NIT dispatch desk coordinates 55T electric trucks, 400+ pan-India fleet assets, and multi-modal rail stockyards.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateSection('lauls-contact');
                  }}
                  className="inline-flex items-center gap-2 text-[0.9rem] font-semibold text-[#006bd6] underline underline-offset-4"
                >
                  Contact Lauls
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFreightSubmitted(true);
                }}
              >
                <div>
                  <label
                    htmlFor={`company-input-${uid}`}
                    className="block text-[0.875rem] font-medium text-slate-800 mb-1"
                  >
                    Company / Plant Name
                  </label>
                  <input
                    id={`company-input-${uid}`}
                    type="text"
                    required
                    autoComplete="organization"
                    placeholder="e.g. Automotive Stamping Plant"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[0.95rem] text-slate-900"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor={`cargo-select-${uid}`}
                      className="block text-[0.875rem] font-medium text-slate-800 mb-1"
                    >
                      Cargo Division
                    </label>
                    <select
                      id={`cargo-select-${uid}`}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[0.95rem] text-slate-900"
                    >
                      <option value="coils">Heavy Steel Coils (55T EV)</option>
                      <option value="alloys">Tata Steel Ferro Alloys</option>
                      <option value="tubes">Precision / ERW Tubes</option>
                      <option value="rail">RDSO Rail &amp; Multi-Modal</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor={`email-input-${uid}`}
                      className="block text-[0.875rem] font-medium text-slate-800 mb-1"
                    >
                      Work Email
                    </label>
                    <input
                      id={`email-input-${uid}`}
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="logistics@company.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[0.95rem] text-slate-900"
                    />
                  </div>
                </div>
                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateSection('lauls-contact');
                    }}
                    className="text-[0.875rem] font-medium text-[#006bd6] underline underline-offset-4"
                  >
                    Contact Lauls
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full bg-[#03237a] hover:bg-[#02195a] px-5 py-2.5 text-[0.9rem] font-medium text-white cursor-pointer transition-colors"
                  >
                    Submit inquiry
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </div>
        );
      }

      if (mode === 'search') {
        const quickResults = Object.entries(DIALOG_INFO).filter(([, item]) => {
          const q = searchQuery.trim().toLowerCase();
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            item.summary.toLowerCase().includes(q) ||
            item.highlights.some(
              (h) => h.label.toLowerCase().includes(q) || h.value.toLowerCase().includes(q)
            )
          );
        });

        return (
          <div className="space-y-4">
            <h1 id={`dlg-title-${uid}`} className="text-[1.4rem] font-semibold text-slate-950">
              Search Lauls Limited Capabilities
            </h1>
            <div>
              <label htmlFor={`search-input-${uid}`} className="sr-only">
                Search services, hubs, and fleet specs
              </label>
              <input
                id={`search-input-${uid}`}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search EV trucks, 25 MW solar, Tata Steel, RDSO rail..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[0.95rem] text-slate-900"
              />
            </div>
            <ul role="list" className="divide-y divide-slate-200 max-h-64 overflow-auto">
              {quickResults.map(([key, item]) => (
                <li key={key} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => setDialogMode(key as LaulsDialogMode)}
                    className="w-full text-left rounded-lg p-2 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="text-[0.95rem] font-semibold text-slate-900">
                      {item.title}
                    </div>
                    <div className="text-[0.85rem] text-slate-600 line-clamp-2">
                      {item.summary}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      }

      const info = DIALOG_INFO[mode];
      return (
        <div className="space-y-4">
          <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#006bd6]">
            {info.badge}
          </div>
          <h1 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
            {info.title}
          </h1>
          <p className="text-[0.95rem] leading-[1.6] text-slate-700 text-pretty">
            {info.summary}
          </p>
          <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
            {info.highlights.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 px-4 py-2.5"
              >
                <dt className="text-[0.875rem] text-slate-500">{row.label}</dt>
                <dd className="text-[0.875rem] font-semibold text-slate-900 text-right tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="pt-1 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateSection('lauls-contact');
              }}
              className="inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-[#006bd6] underline underline-offset-4"
            >
              Contact Lauls
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      );
      };

  return renderDialogBody();
}
