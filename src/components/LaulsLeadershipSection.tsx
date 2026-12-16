import React, { useId, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronRight } from 'lucide-react';

interface Leader {
  id: string;
  name: string;
  role: string;
  eyebrow: string;
  quote: string;
  highlights: readonly string[];
  image: string;
  bioHref: string;
  bioLabel: string;
}

const LEADERS: readonly Leader[] = [
  {
    id: 'cs-gupta',
    name: 'Late Shri CS Gupta',
    role: 'Founding Visionary',
    eyebrow: 'Founding Visionary',
    quote:
      "The visionary founder who laid the foundation of Lauls Ltd. in 1933. Late Shri CS Gupta brought together decades of industrial expertise to create a company that would become a cornerstone of India's railway manufacturing and logistics landscape.",
    highlights: [
      'Established Lauls Ltd. in 1933',
      'Pioneered RDSO-certified manufacturing',
      'Built pan-India logistics network',
    ],
    image: '/assets/leadership/late-cs-gupta.jpg',
    bioHref: 'https://lauls.in/about#heritage',
    bioLabel: 'Read Full Story',
  },
  {
    id: 'abhay',
    name: 'Mr. Abhay Sagar Gupta',
    role: 'Director In-Charge',
    eyebrow: 'Board of Directors',
    quote:
      'With over 30 years of leadership, Mr. Abhay Sagar Gupta drives the strategic vision and secures key partnerships with Indian Railways and TATA Steel.',
    highlights: [
      '30+ Years active leadership',
      'Expanded into Ferro Alloys Trading',
      'ISO & OHSAS Certifications Lead',
    ],
    // The source page pairs this portrait with Abhay's profile.
    image: '/assets/leadership/sudhir-gupta.jpg',
    bioHref: 'https://lauls.in/about?leader=abhay#leadership',
    bioLabel: 'Read Bio',
  },
  {
    id: 'sudhir',
    name: 'Mr. Sudhir Gupta',
    role: 'Director, Manufacturing & Trading',
    eyebrow: 'Board of Directors',
    quote:
      'Focuses on the technical excellence and supply chain efficiency of our manufacturing units and trading operations.',
    highlights: [
      'Manufacturing Excellence',
      'Trading Operations Optimization',
      'Supply Chain Global Reach',
    ],
    // The source page pairs this portrait with Sudhir's profile.
    image: '/assets/leadership/abhay-sagar-gupta.jpg',
    bioHref: 'https://lauls.in/about?leader=sudhir#leadership',
    bioLabel: 'Read Bio',
  },
  {
    id: 'kanishk',
    name: 'Mr. Kanishk Sagar Gupta',
    role: 'Director, Logistics',
    eyebrow: 'Board of Directors',
    quote:
      'Mechanical Engineer from University of Nottingham. Specializes in mechanical excellence in logistics and warehousing operations.',
    highlights: ['Logistics Automation', 'Warehousing Modernization', 'Fleet Management'],
    image: '/assets/leadership/kanishk-sagar-gupta.jpg',
    bioHref: 'https://lauls.in/about?leader=kanishk#leadership',
    bioLabel: 'Read Bio',
  },
  {
    id: 'atirav',
    name: 'Mr. Atirav Sagar Gupta',
    role: 'Director, Operations & HR',
    eyebrow: 'Board of Directors',
    quote:
      'Educated at IHL Lausanne, Switzerland. Focuses on operational efficiency and modern HR practices.',
    highlights: ['Operational Scaling', 'Corporate HR Culture', 'International Operations'],
    image: '/assets/leadership/atirav-sagar-gupta.jpg',
    bioHref: 'https://lauls.in/about?leader=atirav#leadership',
    bioLabel: 'Read Bio',
  },
];

export const LaulsLeadershipSection: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const [activeLeaderId, setActiveLeaderId] = useState('atirav');
  const activeLeader = LEADERS.find((leader) => leader.id === activeLeaderId) ?? LEADERS[0];

  return (
    <section
      id="lauls-leadership"
      aria-labelledby={`leadership-heading-${uid}`}
      className="w-full scroll-mt-20 bg-[#f8fafc] px-6 py-16 text-slate-950 sm:px-10 sm:py-20 lg:px-14"
    >
      <div className="mx-auto max-w-[1480px]">
        <header className="mx-auto max-w-[800px] text-center">
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-[#2563eb]">
            Leadership
          </p>
          <h2
            id={`leadership-heading-${uid}`}
            className="mt-4 text-[clamp(2.2rem,1.45rem+2.5vw,3.6rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#0b1729] [text-wrap:balance]"
          >
            Our Visionary Leadership Team
          </h2>
          <p className="mx-auto mt-5 max-w-[66ch] text-[1rem] leading-[1.55] text-slate-500 sm:text-[1.1rem]">
            Meet the leaders who have shaped Lauls Ltd. into a trusted name across railway
            manufacturing, logistics, and global trading.
          </p>
        </header>

        <div className="mt-12 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(340px,0.9fr)_minmax(0,2fr)] lg:gap-10 xl:mt-16">
          <div className="flex flex-col gap-3.5" aria-label="Select a leader">
            {LEADERS.map((leader) => {
              const selected = leader.id === activeLeaderId;
              return (
                <button
                  key={leader.id}
                  type="button"
                  aria-pressed={selected}
                  aria-controls={`leadership-profile-${uid}`}
                  onClick={() => setActiveLeaderId(leader.id)}
                  className={`group flex min-h-[6.1rem] w-full items-center gap-4 rounded-[1.2rem] border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 ${
                    selected
                      ? 'border-[#2563eb] bg-white shadow-[0_14px_32px_rgba(37,99,235,0.1)]'
                      : 'border-transparent bg-white shadow-[0_8px_24px_rgba(15,23,42,0.035)] hover:border-blue-200 hover:shadow-md'
                  }`}
                >
                  <img
                    src={leader.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-16 shrink-0 rounded-full border border-slate-100 bg-slate-100 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.98rem] font-semibold leading-tight text-[#42536b] sm:text-[1.05rem]">
                      {leader.name}
                    </span>
                    <span className="mt-1.5 block text-[0.84rem] leading-snug text-slate-500 sm:text-[0.92rem]">
                      {leader.role}
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 transition-transform ${
                      selected ? 'translate-x-0.5 text-[#2563eb]' : 'text-slate-300 group-hover:translate-x-0.5'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <article
            key={activeLeader.id}
            id={`leadership-profile-${uid}`}
            aria-live="polite"
            className="grid min-h-[34rem] overflow-hidden rounded-[1.75rem] border border-blue-100/80 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.08)] md:grid-cols-[minmax(260px,0.9fr)_minmax(0,1.1fr)] lg:min-h-[38rem]"
          >
            <div className="relative flex min-h-[22rem] items-end justify-center overflow-hidden bg-white px-4 pt-4 md:min-h-full md:px-0 md:pt-0">
              <img
                src={activeLeader.image}
                alt={activeLeader.name}
                loading="lazy"
                decoding="async"
                className="max-h-[30rem] w-full max-w-[31rem] object-contain object-bottom md:absolute md:inset-x-0 md:bottom-0 md:mx-auto md:h-[95%] md:w-full"
              />
            </div>

            <div className="flex flex-col justify-center px-6 pb-8 pt-5 sm:px-9 sm:pb-10 md:px-8 md:py-12 lg:px-10 xl:px-12">
              <div className="flex items-center gap-2.5 text-[0.72rem] font-bold uppercase tracking-[0.11em] text-[#2563eb]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" aria-hidden="true" />
                {activeLeader.eyebrow}
              </div>
              <h3 className="mt-5 text-[clamp(1.8rem,1.45rem+1.1vw,2.45rem)] font-semibold leading-[1.12] tracking-[-0.035em] text-[#071529] [text-wrap:balance]">
                {activeLeader.name}
              </h3>
              <p className="mt-2 text-[1rem] leading-snug text-slate-500 sm:text-[1.1rem]">
                {activeLeader.role}
              </p>

              <blockquote className="mt-8 text-[1rem] italic leading-[1.65] text-slate-600 sm:mt-10 sm:text-[1.05rem]">
                “{activeLeader.quote}”
              </blockquote>

              <ul className="mt-7 space-y-3.5 text-[0.95rem] leading-snug text-slate-600 sm:mt-8 sm:text-[1rem]">
                {activeLeader.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-3">
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#2563eb]"
                      strokeWidth={1.8}
                    />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>

              <a
                href={activeLeader.bioHref}
                aria-label={`${activeLeader.bioLabel}: ${activeLeader.name}`}
                className="mt-9 inline-flex min-h-[3.2rem] w-fit items-center gap-3 rounded-[0.95rem] bg-[#2563eb] px-7 py-3 text-[1rem] font-semibold text-white shadow-[0_8px_18px_rgba(37,99,235,0.2)] transition-all hover:-translate-y-0.5 hover:bg-[#1d4ed8] hover:shadow-[0_12px_24px_rgba(37,99,235,0.28)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
              >
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
                {activeLeader.bioLabel}
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
