import React, { useId } from 'react';
import { BadgeCheck, Truck, Wrench } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';

const VALUE_CARDS = [
  {
    title: 'Certified quality',
    description:
      'Products are quality checked with traceability and mill test certificates available for each consignment.',
    note: 'ISO 9001:2015 · Mill test certificates',
    image: '/assets/lauls-catalog/dist-quality-yard.jpg',
    imageAlt: 'Steel stock being inspected at a quality controlled yard',
    Icon: BadgeCheck,
  },
  {
    title: 'Pan-India delivery',
    description:
      'Stock across major hubs is supported by EV and LNG corridors for dependable, on-time distribution.',
    note: 'Ex-stock · EV fleet · JIT delivery',
    image: '/assets/lauls-catalog/dist-ev-fleet.jpg',
    imageAlt: 'Lauls electric truck fleet supporting steel deliveries',
    Icon: Truck,
  },
  {
    title: 'Custom solutions',
    description:
      'Grades, dimensions, and supply schedules can be tailored to the needs of each application.',
    note: 'Custom grades · Cut-to-length · JIT supply',
    image: '/assets/lauls-catalog/dist-stockyard-hub.jpg',
    imageAlt: 'Covered steel stockyard and distribution hub',
    Icon: Wrench,
  },
] as const;

export const ValuesSection: React.FC = () => {
  const uid = useId().replace(/:/g, '');

  return (
    <section
      id="lauls-values"
      aria-labelledby={`values-heading-${uid}`}
      className="w-full scroll-mt-20 border-t border-slate-200 bg-white text-slate-950"
    >
      <div className="mx-auto max-w-[1480px] px-6 pt-14 pb-9 sm:px-10 sm:pt-18 lg:px-14">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#006bd6]">
              LAULS.IN · Our Values
            </p>
            <h2
              id={`values-heading-${uid}`}
              className="mt-2 text-[clamp(1.85rem,1.25rem+2.2vw,3.1rem)] font-medium leading-[1.1] tracking-[-0.025em] text-slate-950 [text-wrap:balance]"
            >
              The Lauls Advantage
            </h2>
          </div>
          <p className="max-w-[56ch] text-[0.95rem] leading-[1.55] text-slate-600 [text-wrap:pretty]">
            Quality assurance, regional stock, and supply plans shaped around each customer’s requirements.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1480px] px-6 pb-14 sm:px-10 sm:pb-20 lg:px-14">
        <div className="grid grid-cols-1 border-l border-t border-slate-200 md:grid-cols-3">
          {VALUE_CARDS.map(({ title, description, note, image, imageAlt, Icon }) => (
            <article
              key={title}
              className="flex min-h-[26rem] flex-col border-b border-r border-slate-200 bg-white"
            >
              <OptimizedImage
                asset={image}
                alt={imageAlt}
                width={1200}
                height={800}
                sizes="(max-width: 767px) 92vw, 33vw"
                loading="lazy"
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-center gap-2 text-[#006bd6]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <h3 className="text-[1.05rem] font-semibold tracking-tight text-slate-950">
                    {title}
                  </h3>
                </div>
                <p className="mt-3 text-[0.9rem] leading-[1.6] text-slate-600">
                  {description}
                </p>
                <p className="mt-auto border-t border-slate-200 pt-4 text-[0.75rem] font-semibold uppercase tracking-[0.06em] text-[#03237a]">
                  {note}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
