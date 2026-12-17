import React, { useId } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';

interface ProductItem {
  id: string;
  title: string;
  grade: string;
  application: string;
  specification: string;
  image: string;
  imageAlt: string;
}

interface ProductFamily {
  id: string;
  title: string;
  strapline: string;
  description: string;
  products: readonly ProductItem[];
}

const PRODUCT_FAMILIES: readonly ProductFamily[] = [
  {
    id: 'ferro-alloys',
    title: 'Ferro Alloys',
    strapline: 'Precision-grade inputs for high-performance steel',
    description:
      'Primary-distributor supply sourced directly from leading smelters for Indian and global steel mills, with rigorous quality assurance.',
    products: [
      {
        id: 'ferro-manganese',
        title: 'Ferro Manganese',
        grade: 'HC / MC / LC',
        application: 'Deoxidiser and desulphuriser in steel production',
        specification: 'Mn 60–75% · C 0.1–7%',
        image: '/assets/lauls-catalog/prod-ferro-manganese.jpg',
        imageAlt: 'Ferro manganese alloy in an industrial material bin',
      },
      {
        id: 'ferro-chrome',
        title: 'Ferro Chrome',
        grade: 'HC / MC / LC',
        application: 'Essential alloying input for stainless and alloy steel',
        specification: 'Cr 50–70% · C 0.03–8%',
        image: '/assets/lauls-catalog/prod-ferro-chrome.jpg',
        imageAlt: 'Ferro chrome alloy material for steelmaking',
      },
      {
        id: 'ferro-silicon',
        title: 'Ferro Silicon',
        grade: 'FeSi 45 / 65 / 75',
        application: 'Strengthening and deoxidising steel and cast iron',
        specification: 'Si 45–75% · Al <2%',
        image: '/assets/lauls-catalog/prod-ferro-silicon.jpg',
        imageAlt: 'Ferro silicon alloy material',
      },
      {
        id: 'silico-manganese',
        title: 'Silico Manganese',
        grade: 'Standard / High-Grade',
        application: 'Combined deoxidiser and alloying element',
        specification: 'Mn 60–68% · Si 14–20%',
        image: '/assets/lauls-catalog/prod-silico-manganese.jpg',
        imageAlt: 'Silico manganese alloy material',
      },
    ],
  },
  {
    id: 'wire-rods',
    title: 'Wire Rods',
    strapline: 'Rolled to precision for every industrial application',
    description:
      'Grades for fasteners, springs, tyre cords, welding wires, and cold heading applications, sourced from SAIL, Tata, and JSW mills.',
    products: [
      {
        id: 'alloy-wire-rods',
        title: 'Alloy Steel Wire Rods',
        grade: 'SAE / IS standards',
        application: 'Automotive springs, fasteners, and high-strength bolts',
        specification: 'Dia 5.5–25 mm · Coil weight 1–2 MT',
        image: '/assets/lauls-catalog/prod-alloy-wire-rods.jpg',
        imageAlt: 'Coils of alloy steel wire rods',
      },
      {
        id: 'mild-wire-rods',
        title: 'Mild Steel Wire Rods',
        grade: 'IS 2062 / SAE 1006–1018',
        application: 'Nails, fencing, binding wire, and barbed wire',
        specification: 'Dia 5.5–14 mm · C <0.15%',
        image: '/assets/lauls-catalog/prod-mild-wire-rods.jpg',
        imageAlt: 'Mild steel wire rod coil for downstream forming',
      },
      {
        id: 'stainless-wire-rods',
        title: 'Stainless Steel Wire Rods',
        grade: 'SS 304 / 316 / 410 / 430',
        application: 'Pharmaceutical, food-grade, and marine applications',
        specification: 'Dia 5.5–16 mm · Bright annealed',
        image: '/assets/lauls-catalog/prod-ss-wire-rods.jpg',
        imageAlt: 'Stainless steel wire rod coils',
      },
    ],
  },
  {
    id: 'steel-rounds',
    title: 'Steel Rounds',
    strapline: 'High-strength rounds for heavy engineering',
    description:
      'Forged and rolled rounds across a broad diameter range for engineering, automotive, and other critical load-bearing applications.',
    products: [
      {
        id: 'alloy-rounds',
        title: 'Alloy Steel Rounds',
        grade: 'EN8 / EN19 / EN24 / EN31 / EN36',
        application: 'Gears, axles, shafts, tooling, and dies',
        specification: 'Dia 20–500 mm · Length 3–7 m',
        image: '/assets/lauls-catalog/prod-alloy-rounds.jpg',
        imageAlt: 'Alloy steel rounds stacked in an industrial yard',
      },
      {
        id: 'mild-rounds',
        title: 'Mild Steel Rounds',
        grade: 'IS 2062 E250 / E350',
        application: 'General engineering, construction, and fabrication',
        specification: 'Dia 6–250 mm · Length 3–12 m',
        image: '/assets/lauls-catalog/prod-mild-rounds.jpg',
        imageAlt: 'Mild steel rounds stocked for fabrication and engineering',
      },
    ],
  },
  {
    id: 'precision-tubes',
    title: 'Precision Tubes',
    strapline: 'ERW tubes built for demanding industrial conditions',
    description:
      'Electric-resistance-welded steel tubes supplied to automotive, construction, and infrastructure sectors to IS, ASTM, and DIN standards.',
    products: [
      {
        id: 'erw-tubes',
        title: 'ERW Steel Tubes',
        grade: 'IS 1239 / IS 3601 / ASTM A513',
        application: 'Structural, mechanical, and automotive tube applications',
        specification: 'OD 15–168 mm · Wall 1.6–8 mm',
        image: '/assets/lauls-catalog/prod-erw-tubes.jpg',
        imageAlt: 'ERW steel tubes arranged in a storage rack',
      },
      {
        id: 'hollow-sections',
        title: 'Square & Rectangular Hollow Sections',
        grade: 'IS 4923',
        application: 'Fabrication, furniture, and construction frames',
        specification: '20×20–150×150 mm · Wall 1.6–6 mm',
        image: '/assets/lauls-catalog/prod-hollow-sections.jpg',
        imageAlt: 'Square and rectangular hollow steel sections',
      },
    ],
  },
];

export const ProductsSection: React.FC<{
  onNavigateSection: (sectionId: string) => void;
}> = ({ onNavigateSection }) => {
  const uid = useId().replace(/:/g, '');

  return (
    <section
      id="lauls-products"
      aria-labelledby={`products-heading-${uid}`}
      className="w-full scroll-mt-20 border-t border-slate-200 bg-white text-slate-950"
    >
      <div className="mx-auto max-w-[1480px] px-6 pt-14 pb-9 sm:px-10 sm:pt-18 lg:px-14">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#006bd6]">
              LAULS.IN · Product Catalog
            </p>
            <h2
              id={`products-heading-${uid}`}
              className="mt-2 text-[clamp(1.85rem,1.25rem+2.2vw,3.1rem)] font-medium leading-[1.1] tracking-[-0.025em] text-slate-950 [text-wrap:balance]"
            >
              Our Industrial Product Range
            </h2>
          </div>
          <p className="max-w-[56ch] text-[0.95rem] leading-[1.55] text-slate-600 [text-wrap:pretty]">
            From ferro alloys to precision tubes, mill-sourced steel products for
            the full range of industrial applications.
          </p>
        </div>

        <nav
          aria-label="Jump to product family"
          className="mt-7 flex flex-wrap gap-2 border-t border-slate-200 pt-5"
        >
          {PRODUCT_FAMILIES.map((family) => (
            <a
              key={family.id}
              href={`#lauls-product-${family.id}`}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[0.8rem] font-medium text-slate-700 transition-colors hover:border-[#006bd6] hover:text-[#006bd6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#03237a]"
            >
              {family.title}
            </a>
          ))}
        </nav>
      </div>

      <div className="mx-auto max-w-[1480px] space-y-12 px-6 pb-12 sm:space-y-16 sm:px-10 sm:pb-16 lg:px-14">
        {PRODUCT_FAMILIES.map((family, familyIndex) => (
          <section
            key={family.id}
            id={`lauls-product-${family.id}`}
            aria-labelledby={`product-family-heading-${uid}-${family.id}`}
            className="scroll-mt-20"
          >
            <div className="mb-5 flex flex-col gap-4 border-t border-slate-200 pt-5 md:flex-row md:items-end md:justify-between">
              <div className="flex items-start gap-4">
                <span className="pt-1 font-mono text-[0.8rem] font-semibold text-[#006bd6]">
                  0{familyIndex + 1}
                </span>
                <div>
                  <h3
                    id={`product-family-heading-${uid}-${family.id}`}
                    className="text-[1.5rem] font-semibold tracking-tight text-slate-950"
                  >
                    {family.title}
                  </h3>
                  <p className="mt-1 text-[0.95rem] font-medium text-slate-800">
                    {family.strapline}
                  </p>
                  <p className="mt-2 max-w-[70ch] text-[0.9rem] leading-[1.55] text-slate-600">
                    {family.description}
                  </p>
                </div>
              </div>
              <a
                href="#lauls-distribution"
                className="inline-flex w-fit shrink-0 items-center gap-1.5 text-[0.8rem] font-medium text-slate-500 hover:text-[#006bd6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#03237a]"
              >
                Back to distribution
                <ArrowRight className="h-3.5 w-3.5 rotate-[-45deg]" aria-hidden="true" />
              </a>
            </div>

            <div className="grid grid-cols-1 border-l border-t border-slate-200 sm:grid-cols-2 lg:grid-cols-4">
              {family.products.map((product) => (
                <article
                  key={product.id}
                  className="lauls-eco-card relative flex min-h-[31rem] flex-col border-b border-r border-slate-200 bg-white p-5 sm:p-6"
                >
                  <OptimizedImage
                    asset={product.image}
                    alt={product.imageAlt}
                    width={1200}
                    height={800}
                    sizes="(max-width: 640px) 92vw, (max-width: 1023px) 46vw, 24vw"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-200 ease-out"
                  />
                  <div className="mt-5 text-[0.7rem] font-semibold uppercase tracking-[0.13em] opacity-70">
                    {family.title}
                  </div>
                  <h4 className="mt-2 flex items-start justify-between gap-3 text-[1.05rem] font-semibold leading-snug tracking-tight">
                    <a
                      href="#lauls-contact"
                      onClick={(event) => {
                        event.preventDefault();
                        onNavigateSection('lauls-contact');
                      }}
                      aria-label={`Request specifications for ${product.title}`}
                      className="lauls-eco-card-btn text-left focus-visible:outline-none"
                    >
                      {product.title}
                    </a>
                    <ArrowUpRight className="lauls-eco-card-arrow h-4 w-4 shrink-0" aria-hidden="true" />
                  </h4>
                  <p className="mt-3 inline-flex w-fit rounded-full border border-current/20 px-2.5 py-1 text-[0.75rem] font-medium leading-snug opacity-90">
                    {product.grade}
                  </p>
                  <p className="mt-3 text-[0.88rem] leading-[1.55] opacity-80">
                    {product.application}
                  </p>
                  <p className="mt-auto border-t border-current/15 pt-4 text-[0.8rem] font-semibold leading-snug opacity-90">
                    {product.specification}
                  </p>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="border-t border-slate-200 bg-slate-50/70">
        <div className="mx-auto flex max-w-[1480px] flex-col gap-5 px-6 py-9 sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-11 lg:px-14">
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#006bd6]">
              Ready to order?
            </p>
            <h3 className="mt-1 text-[1.45rem] font-semibold tracking-tight text-slate-950">
              Get a custom quote
            </h3>
            <p className="mt-2 max-w-[65ch] text-[0.92rem] leading-[1.55] text-slate-600">
              Talk with the Lauls team about grades, dimensions, availability, and technical documentation.
            </p>
          </div>
          <a
            href="#lauls-contact"
            onClick={(event) => {
              event.preventDefault();
              onNavigateSection('lauls-contact');
            }}
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-[#006bd6] px-5 py-2.5 text-[0.875rem] font-medium text-white transition-colors hover:bg-[#0058b3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#03237a]"
          >
            Request a quote
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};
