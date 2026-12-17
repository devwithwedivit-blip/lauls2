import React, { useState } from 'react';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';

export const ContactUsSection: React.FC = () => {
  const [emailPrepared, setEmailPrepared] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = `Website enquiry from ${String(form.get('company') || 'a customer')}`;
    const body = [
      `Company: ${form.get('company')}`,
      `Work email: ${form.get('email')}`,
      `Phone: ${form.get('phone')}`,
      `Interested in: ${form.get('interest')}`,
      '',
      'Message:',
      String(form.get('message') || ''),
    ].join('\n');

    setEmailPrepared(true);
    window.location.href = `mailto:info@lauls.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <section
      id="lauls-contact"
      aria-labelledby="lauls-contact-title"
      className="relative isolate scroll-mt-24 overflow-hidden bg-[#f4f8ff] px-5 py-16 text-slate-950 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-32 -top-48 h-[34rem] w-[34rem] rounded-full border-[3rem] border-blue-100/70" />
        <div className="absolute -bottom-72 -left-36 h-[36rem] w-[36rem] rounded-full border-[2rem] border-sky-100/80" />
        <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-blue-50/80 to-transparent" />
      </div>

      <div className="mx-auto grid max-w-[1380px] items-center gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
        <div className="lg:py-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#006bd6]">We’re here to help</p>
          <h2 id="lauls-contact-title" className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Contact Us
          </h2>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
            Tell us what you need. Our team will help you find the right steel, logistics, or freight solution.
          </p>

          <div className="mt-9 space-y-5">
            <a href="mailto:info@lauls.in" className="group flex items-center gap-4 text-slate-900 hover:text-[#006bd6]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#006bd6] transition-colors group-hover:bg-blue-200">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="border-l border-blue-200 pl-4 text-base font-semibold sm:text-lg">info@lauls.in</span>
            </a>
            <a href="tel:+911294098300" className="group flex items-center gap-4 text-slate-900 hover:text-[#006bd6]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#006bd6] transition-colors group-hover:bg-blue-200">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="border-l border-blue-200 pl-4 text-base font-semibold sm:text-lg">+91-129-4098300</span>
            </a>
            <div className="flex items-center gap-4 text-slate-900">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#006bd6]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="border-l border-blue-200 pl-4 text-base font-semibold leading-6 sm:text-lg">
                33-B, NIT, Faridabad,<br className="hidden sm:block" /> Haryana, India
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-blue-200 bg-white/95 p-5 shadow-[0_24px_70px_rgba(15,45,90,0.12)] backdrop-blur sm:p-8 lg:p-9">
          <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">Send an Enquiry</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">Share a few details and we’ll connect you with the right team.</p>

          <form className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            <label className="block">
              <span className="sr-only">Company name</span>
              <input name="company" required autoComplete="organization" placeholder="Company Name *" className="h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-base outline-none transition focus:border-[#006bd6] focus:ring-2 focus:ring-blue-100" />
            </label>
            <label className="block">
              <span className="sr-only">Work email</span>
              <input name="email" type="email" required autoComplete="email" placeholder="Work Email *" className="h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-base outline-none transition focus:border-[#006bd6] focus:ring-2 focus:ring-blue-100" />
            </label>
            <label className="block">
              <span className="sr-only">Phone number</span>
              <input name="phone" type="tel" required autoComplete="tel" placeholder="Phone Number *" className="h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-base outline-none transition focus:border-[#006bd6] focus:ring-2 focus:ring-blue-100" />
            </label>
            <label className="block">
              <span className="sr-only">Interested in</span>
              <select name="interest" required defaultValue="" className="h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-700 outline-none transition focus:border-[#006bd6] focus:ring-2 focus:ring-blue-100">
                <option value="" disabled>Interested In *</option>
                <option>Steel distribution</option>
                <option>Railway manufacturing</option>
                <option>Freight and logistics</option>
                <option>Other</option>
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="sr-only">Message</span>
              <textarea name="message" required rows={4} placeholder="Message *" className="min-h-36 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-[#006bd6] focus:ring-2 focus:ring-blue-100" />
            </label>
            <button type="submit" className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-[#075be5] px-6 text-base font-semibold text-white shadow-[0_10px_24px_rgba(7,91,229,0.2)] transition hover:bg-[#034ac2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#03237a] sm:col-span-2">
              Send Enquiry <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
            {emailPrepared && (
              <p role="status" className="text-sm leading-6 text-slate-600 sm:col-span-2">
                Your enquiry is ready in your email app. If it didn’t open, email <a className="font-semibold text-[#006bd6] underline" href="mailto:info@lauls.in">info@lauls.in</a>.
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
};
