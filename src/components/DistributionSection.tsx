import React, { useId } from 'react';
import { ArrowRight } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';

const DISTRIBUTION_RANGES = [
  {
    id: 'ferro-alloys',
    title: 'Ferro Alloys',
    subtitle: 'High-strength alloys for steel production',
    description:
      'Sourced from leading smelters and supplied to exact metallurgical requirements for specialist steelmaking.',
    products: ['Ferro Chrome · HC / MC', 'Ferro Manganese · lumps & powder'],
    image: '/assets/lauls-catalog/dist-ferro-alloys.jpg',
    imageAlt: 'Ferro alloy material prepared for industrial steelmaking',
  },
  {
    id: 'steel-rounds',
    title: 'Steel Rounds',
    subtitle: 'Alloy and mild steel rounds',
    description:
      'Heavy-duty rounds for automotive, machinery, and industrial applications, with consistent machinability and strength.',
    products: ['Alloy · SAE 4140 / 4340', 'Mild steel · IS 2062 / ASTM A36'],
    image: '/assets/lauls-catalog/dist-steel-rounds.jpg',
    imageAlt: 'Steel rounds stocked for industrial distribution',
  },
  {
    id: 'wire-rods',
    title: 'Wire Rods',
    subtitle: 'High-tensile wire rods for precision forming',
    description:
      'Rod grades with strong drawability and surface finish for fasteners, springs, and other demanding forming work.',
    products: ['Carbon / alloy · SAE 1010', 'Size range · 5.5–14 mm'],
    image: '/assets/lauls-catalog/dist-wire-rods.jpg',
    imageAlt: 'Steel wire rod coils ready for distribution',
  },
  {
    id: 'precision-tubes',
    title: 'Precision Tubes',
    subtitle: 'ERW and CEW tubes for industrial use',
    description:
      'Structural and mechanical tubes with controlled dimensions for hydraulic, automotive, and chassis applications.',
    products: ['ERW · IS 3601 / ASTM A500', 'Seamless · ASTM A106 / A53'],
    image: '/assets/lauls-catalog/dist-precision-tubes.jpg',
    imageAlt: 'Precision steel tubes organized in a distribution yard',
  },
] as const;

const DISTRIBUTION_STATS = [
  { value: '28+', label: 'Years experience' },
  { value: '500+', label: 'Global clients' },
  { value: '50K+', label: 'Tons delivered' },
] as const;

export const DistributionSection: React.FC = () => {
  const uid = useId().replace(/:/g, '');

  return (
    <section
      id="lauls-distribution"
      aria-labelledby={`distribution-heading-${uid}`}
      className="w-full scroll-mt-20 border-t border-slate-200 bg-white text-slate-950"
    >
      <div className="mx-auto max-w-[1480px] px-6 pt-14 pb-9 sm:px-10 sm:pt-18 lg:px-14">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#006bd6]">
              LAULS.IN · Steel Distribution
            </p>
            <h2
              id={`distribution-heading-${uid}`}
              className="mt-2 text-[clamp(1.85rem,1.25rem+2.2vw,3.1rem)] font-medium leading-[1.1] tracking-[-0.025em] text-slate-950 [text-wrap:balance]"
            >
              Premium Steel Distribution
            </h2>
          </div>
          <p className="max-w-[56ch] text-[0.95rem] leading-[1.55] text-slate-600 [text-wrap:pretty]">
            High-grade ferro alloys, steel rounds, wire rods, and precision tubes,
            delivered through Lauls’ industrial network and green freight corridors.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1480px] px-6 pb-9 sm:px-10 lg:px-14">
        <dl className="m-0 grid grid-cols-1 border-l border-t border-slate-200 sm:grid-cols-3">
          {DISTRIBUTION_STATS.map((stat) => (
            <div
              key={stat.label}
              className="border-b border-r border-slate-200 px-6 py-5 sm:px-7"
            >
              <dd className="m-0 text-[clamp(1.65rem,1.2rem+1.3vw,2.25rem)] font-semibold leading-none tracking-tight text-[#03237a]">
                {stat.value}
              </dd>
              <dt className="mt-2 text-[0.8rem] font-medium uppercase tracking-[0.1em] text-slate-500">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>

      <div className="mx-auto max-w-[1480px] px-6 pb-12 sm:px-10 sm:pb-16 lg:px-14">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Our product range
            </p>
            <h3 className="mt-1 text-[1.4rem] font-semibold tracking-tight text-slate-950">
              Comprehensive steel solutions
            </h3>
          </div>
          <a
            href="#lauls-products"
            className="inline-flex w-fit items-center gap-2 text-[0.875rem] font-medium text-[#006bd6] hover:text-[#03237a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#03237a]"
          >
            Browse product specifications
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 border-l border-t border-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {DISTRIBUTION_RANGES.map((range, index) => (
            <article
              key={range.id}
              className="lauls-eco-card relative flex min-h-[29rem] flex-col border-b border-r border-slate-200 bg-white p-5 sm:p-6"
            >
              <OptimizedImage
                asset={range.image}
                alt={range.imageAlt}
                width={1200}
                height={800}
                sizes="(max-width: 640px) 92vw, (max-width: 1023px) 46vw, 24vw"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-200 ease-out"
              />
              <div className="mt-5 flex items-center justify-between gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.13em] text-slate-500">
                <span>Distribution division</span>
                <span className="font-mono">0{index + 1}</span>
              </div>
              <h4 className="mt-2 flex items-center justify-between gap-2 text-[1.125rem] font-semibold leading-snug tracking-tight">
                <a
                  href={`#lauls-product-${range.id}`}
                  className="lauls-eco-card-btn text-left focus-visible:outline-none"
                >
                  {range.title}
                </a>
                <ArrowRight className="lauls-eco-card-arrow h-4 w-4 shrink-0" aria-hidden="true" />
              </h4>
              <p className="mt-1.5 text-[0.9rem] font-medium leading-snug opacity-90">
                {range.subtitle}
              </p>
              <p className="mt-3 text-[0.9rem] leading-[1.55] opacity-80">
                {range.description}
              </p>
              <ul className="mt-auto space-y-2 pt-5 text-[0.8rem] leading-snug opacity-90">
                {range.products.map((product) => (
                  <li key={product} className="border-t border-current/15 pt-2">
                    {product}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
