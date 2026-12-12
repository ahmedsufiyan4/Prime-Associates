import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import emailjs from '@emailjs/browser'
import { contact, quoteServices } from '../data/content'
import { prefersReducedMotion } from '../lib/env'
import type { Prefill } from './PrintLab'
import Magnetic from './Magnetic'
import { Arrow, Mail, Phone, Pin, WhatsApp } from './Icons'

// Same EmailJS account, service and template the original site used; the
// template receives exactly the same fields as before.
const EMAILJS = { publicKey: 'CK0367y7ejTxamtfo', service: 'service_dg2lnt6', template: 'template_7nwje3m' }

type Status = 'idle' | 'sending' | 'sent' | 'error'

function Field({
  label,
  name,
  type = 'text',
  required,
  autoComplete,
  value,
  onChange,
  inputMode,
  className = '',
  shortLabel,
}: {
  label: string
  /** shown instead of `label` on phones, where the field is half width */
  shortLabel?: string
  name: string
  type?: string
  required?: boolean
  autoComplete?: string
  value: string
  onChange: (v: string) => void
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  className?: string
}) {
  return (
    <label className={`group relative block min-w-0 ${className}`}>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        className="peer w-full rounded-2xl border border-line bg-white/80 px-4 pb-2 pt-5 text-base sm:pb-2.5 sm:pt-6 sm:text-[1.02rem] text-ink outline-none transition focus:border-ink focus:bg-white focus:ring-4 focus:ring-cyan/15"
      />
      <span className="pointer-events-none absolute left-4 top-1/2 max-w-[calc(100%-2rem)] -translate-y-1/2 truncate text-[0.95rem] text-muted transition-all duration-300 peer-focus:top-3.5 peer-focus:text-[11px] sm:peer-focus:top-4 peer-focus:tracking-wide peer-[:not(:placeholder-shown)]:top-3.5 peer-[:not(:placeholder-shown)]:text-[11px] sm:peer-[:not(:placeholder-shown)]:top-4 peer-[:not(:placeholder-shown)]:tracking-wide">
        {shortLabel ? (
          <>
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        ) : (
          label
        )}
        {required && <span className="text-magenta"> *</span>}
      </span>
    </label>
  )
}

function Receipt({ name, services, onReset }: { name: string; services: string[]; onReset: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const no = useRef(`PA-${Math.floor(1000 + Math.random() * 9000)}`)
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    gsap.fromTo(ref.current, { yPercent: -100, clipPath: 'inset(0 0 100% 0)' }, { yPercent: 0, clipPath: 'inset(0 0 0% 0)', duration: 1.8, ease: 'steps(14)' })
  }, [])
  const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date())
  return (
    <div className="relative">
      <div className="mx-auto h-3 w-[92%] rounded-full bg-ink-deep/90" aria-hidden="true" />
      <div ref={ref} className="relative mx-auto w-[86%] overflow-hidden bg-white px-6 pb-8 pt-6 font-mono text-[13px] text-ink-deep shadow-xl" role="status">
        <div className="text-center">
          <div className="display text-2xl text-ink">PRIME ASSOCIATES</div>
          <div className="mt-1 text-[11px] uppercase tracking-widest text-muted">Quote request received</div>
        </div>
        <div className="my-4 border-t border-dashed border-ink/30" />
        <div className="flex justify-between">
          <span>Ticket</span>
          <span>{no.current}</span>
        </div>
        <div className="flex justify-between">
          <span>Date</span>
          <span>{when}</span>
        </div>
        <div className="flex justify-between">
          <span>For</span>
          <span className="max-w-[60%] truncate">{name || 'You'}</span>
        </div>
        <div className="my-4 border-t border-dashed border-ink/30" />
        {(services.length ? services : ['General enquiry']).map((s) => (
          <div key={s} className="flex justify-between gap-4">
            <span className="truncate">{s}</span>
            <span>✓</span>
          </div>
        ))}
        <div className="my-4 border-t border-dashed border-ink/30" />
        <p className="text-center leading-relaxed">
          Thank you! We’ll get back to you shortly.
          <br />
          Need it urgently? Call {contact.phone}
        </p>
        <div className="mt-4 flex justify-center gap-1" aria-hidden="true">
          {['#0091e9', '#e2187a', '#f9e70a', '#1e1e24'].map((c) => (
            <i key={c} className="block h-3 w-3 rounded-[2px]" style={{ background: c }} />
          ))}
        </div>
        {/* torn edge */}
        <div
          className="absolute inset-x-0 bottom-0 h-3"
          style={{ background: 'radial-gradient(circle at 6px 12px, var(--color-paper-2) 6px, transparent 6.5px) 0 0/12px 12px repeat-x' }}
          aria-hidden="true"
        />
      </div>
      <div className="mt-6 text-center">
        <button type="button" onClick={onReset} className="link-sweep text-sm font-medium text-ink">
          Send another request
        </button>
      </div>
    </div>
  )
}

export default function Contact() {
  const section = useRef<HTMLElement>(null)
  const [form, setForm] = useState({ fullName: '', email: '', contactNumber: '', businessName: '', message: '' })
  const [services, setServices] = useState<string[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const msgRef = useRef<HTMLTextAreaElement>(null)

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  // Print Lab → "Quote this"
  useEffect(() => {
    const onPrefill = (e: Event) => {
      const d = (e as CustomEvent<Prefill>).detail
      setStatus('idle')
      setServices((s) => (s.includes(d.service) ? s : [...s, d.service]))
      if (d.message) {
        setForm((f) => ({ ...f, message: d.message ?? f.message }))
        setTimeout(() => msgRef.current?.focus({ preventScroll: true }), 1400)
      }
    }
    window.addEventListener('prime:prefill', onPrefill)
    return () => window.removeEventListener('prime:prefill', onPrefill)
  }, [])

  useEffect(() => {
    const el = section.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-contact-in]', {
        y: 50,
        opacity: 0,
        duration: 1.2,
        stagger: 0.08,
        ease: 'expo.out',
        // hand the cards back to CSS afterwards so their hover lift works and nothing is left offset
        clearProps: 'transform,translate,opacity',
        scrollTrigger: { trigger: el, start: 'top 70%' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  const toggle = (s: string) => setServices((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.fullName.trim() || !form.email.trim() || !form.contactNumber.trim()) {
      setError('Please add your name, email and phone number so we can reach you.')
      return
    }
    setStatus('sending')
    try {
      await emailjs.send(
        EMAILJS.service,
        EMAILJS.template,
        {
          fullName: form.fullName,
          email: form.email,
          contactNumber: form.contactNumber,
          businessName: form.businessName,
          services: services.join(', '),
          message: form.message,
        },
        { publicKey: EMAILJS.publicKey },
      )
      setStatus('sent')
    } catch {
      setStatus('error')
      setError('That didn’t go through. Please try again, or message us on WhatsApp.')
    }
  }

  const reset = () => {
    setForm({ fullName: '', email: '', contactNumber: '', businessName: '', message: '' })
    setServices([])
    setStatus('idle')
  }

  return (
    <section id="contact" ref={section} className="relative z-[2] py-16 md:py-36" aria-labelledby="contact-title">
      <div className="wrap grid gap-8 sm:gap-14 lg:grid-cols-12 lg:gap-x-16 lg:gap-y-6">
        {/* both columns stretch to one height: the contact cards sit at the bottom of this one, and
            the form's message box grows, so the form ends level with the address card */}
        <div className="lg:col-span-5 lg:flex lg:flex-col">
          <h2 data-contact-in id="contact-title" className="h-section text-ink">
            Let’s make something <span className="serif-i text-red">people keep.</span>
          </h2>
          <p data-contact-in className="mt-4 max-w-md text-pretty text-ink-deep/70 sm:mt-6">Tell us what and when. We’ll reply with a clear quote.</p>

          <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-10 sm:block sm:space-y-3 lg:mt-auto lg:pt-10">
            <a
              data-contact-in
              href={contact.whatsapp}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col items-center gap-2 rounded-2xl bg-ink px-2 py-3.5 text-center text-white transition-[translate] duration-500 hover:-translate-y-0.5 sm:flex-row sm:gap-4 sm:rounded-3xl sm:p-5 sm:text-left"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10 sm:h-12 sm:w-12">
                <WhatsApp className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              <span className="flex-1">
                <span className="label hidden text-white/60 sm:block">Fastest</span>
                <span className="text-sm font-semibold sm:text-lg">
                  <span className="sm:hidden">WhatsApp</span>
                  <span className="hidden sm:inline">Chat on WhatsApp</span>
                </span>
              </span>
              <Arrow className="hidden h-5 w-5 transition-transform duration-500 group-hover:translate-x-1 sm:block" />
            </a>
            <a data-contact-in href={contact.phoneHref} aria-label={`Call ${contact.phone}`} className="sheet group flex flex-col items-center gap-2 rounded-2xl px-2 py-3.5 text-center transition-[translate] duration-500 hover:-translate-y-0.5 sm:flex-row sm:gap-4 sm:rounded-3xl sm:p-5 sm:text-left">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-cyan/10 text-cyan sm:h-12 sm:w-12">
                <Phone />
              </span>
              <span className="flex-1">
                <span className="label hidden text-muted sm:block">Call</span>
                <span className="text-sm font-semibold text-ink sm:hidden">Call</span>
                <span className="hidden text-lg font-semibold text-ink sm:inline">{contact.phone}</span>
              </span>
            </a>
            <a data-contact-in href={contact.emailHref} aria-label={`Email ${contact.email}`} className="sheet group flex flex-col items-center gap-2 rounded-2xl px-2 py-3.5 text-center transition-[translate] duration-500 hover:-translate-y-0.5 sm:flex-row sm:gap-4 sm:rounded-3xl sm:p-5 sm:text-left">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-magenta/10 text-magenta sm:h-12 sm:w-12">
                <Mail />
              </span>
              <span className="min-w-0 flex-1">
                <span className="label hidden text-muted sm:block">Email</span>
                <span className="text-sm font-semibold text-ink sm:hidden">Email</span>
                <span className="hidden truncate text-lg font-semibold text-ink sm:block">{contact.email}</span>
              </span>
            </a>
            <a
              data-contact-in
              href={contact.mapsHref}
              target="_blank"
              rel="noreferrer"
              className="sheet group col-span-3 flex items-start gap-3 rounded-2xl p-4 transition-[translate] duration-500 hover:-translate-y-0.5 sm:gap-4 sm:rounded-3xl sm:p-5"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-yellow/30 text-ink sm:h-12 sm:w-12">
                <Pin />
              </span>
              <span className="flex-1">
                <span className="label block text-muted">Visit the office</span>
                <span className="block text-[0.92rem] font-medium leading-snug text-ink sm:text-base">
                  {contact.addressLines.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </span>
                <span className="link-sweep mt-2 inline-block text-sm font-semibold text-magenta">Open in Google Maps</span>
              </span>
            </a>
          </div>
        </div>

        {/* the card's top edge lines up with the top of the heading's capital letters (0.016em below its box) */}
        <div className="min-w-0 lg:col-span-7 lg:flex lg:flex-col lg:pt-[calc(clamp(2.8rem,7.6vw,7.4rem)*0.016)]">
          <div data-contact-in className="sheet relative overflow-hidden rounded-[26px] p-4 pt-6 sm:rounded-[32px] sm:p-8 lg:flex lg:flex-1 lg:flex-col lg:p-10">
            <div className="absolute inset-x-0 top-0 flex h-1.5" aria-hidden="true">
              <span className="flex-1 bg-cyan" />
              <span className="flex-1 bg-magenta" />
              <span className="flex-1 bg-yellow" />
              <span className="flex-1 bg-ink" />
            </div>
            {status === 'sent' ? (
              <div className="py-6">
                <Receipt name={form.fullName} services={services} onReset={reset} />
              </div>
            ) : (
              <form className="min-w-0 lg:flex lg:flex-1 lg:flex-col" onSubmit={submit} noValidate aria-describedby={error ? 'form-error' : undefined}>
                <h3 className="display mb-4 text-[1.75rem] text-ink sm:mb-6 sm:text-3xl md:text-4xl">Request a quote</h3>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <Field label="Full name" name="fullName" required autoComplete="name" value={form.fullName} onChange={set('fullName')} className="max-sm:col-span-2" />
                  <Field label="Business / school" shortLabel="Organisation" name="businessName" autoComplete="organization" value={form.businessName} onChange={set('businessName')} className="max-sm:order-last" />
                  <Field label="Email" name="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} className="max-sm:col-span-2" />
                  <Field
                    label="Phone"
                    name="contactNumber"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    value={form.contactNumber}
                    onChange={set('contactNumber')}
                  />
                </div>

                <fieldset className="mt-5 min-w-0 sm:mt-6">
                  <legend className="label mb-2.5 flex w-full items-center justify-between gap-3 text-muted sm:mb-3">
                    <span>What do you need? Pick any</span>
                    {services.length > 0 && <span className="text-ink tabular-nums">{services.length} picked</span>}
                  </legend>
                  <div className="chip-scroll -mx-4 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0">
                  <div className="flex w-[46rem] flex-wrap gap-2 sm:w-auto">
                    {quoteServices.map((s) => {
                      const on = services.includes(s)
                      return (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(s)}
                          className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-[0.82rem] transition-all duration-300 sm:px-3.5 sm:py-2 sm:text-[0.85rem] ${
                            on ? 'border-ink bg-ink text-white' : 'border-line bg-white/70 text-ink hover:border-ink/50'
                          }`}
                        >
                          {on ? '✓ ' : ''}
                          {s}
                        </button>
                      )
                    })}
                  </div>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted sm:hidden" aria-hidden="true">Swipe for more →</p>
                </fieldset>

                <label className="mt-5 block sm:mt-6 lg:flex lg:flex-1 lg:flex-col">
                  <span className="label mb-2 block text-muted">Tell us about the job</span>
                  <textarea
                    ref={msgRef}
                    name="message"
                    rows={4}
                    value={form.message}
                    onChange={(e) => set('message')(e.target.value)}
                    placeholder="Quantities, sizes, deadline, any artwork you already have…"
                    className="h-[6.5rem] w-full resize-y rounded-2xl sm:h-auto lg:min-h-[8rem] lg:flex-1 lg:resize-none border border-line bg-white/80 px-4 py-3 text-base text-ink outline-none transition placeholder:text-muted/70 sm:text-[1.02rem] focus:border-ink focus:bg-white focus:ring-4 focus:ring-cyan/15"
                  />
                </label>

                {error && (
                  <p id="form-error" role="alert" className="mt-4 rounded-2xl bg-red/10 px-4 py-3 text-sm text-red">
                    {error}{' '}
                    {status === 'error' && (
                      <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="font-semibold underline">
                        Open WhatsApp
                      </a>
                    )}
                  </p>
                )}

                <div className="mt-5 flex flex-col-reverse items-stretch gap-3 sm:mt-6 sm:flex-row sm:gap-4 sm:items-center sm:justify-between">
                  <p className="text-center text-xs text-muted sm:text-left">We only use your details to reply to this request.</p>
                  <Magnetic>
                    <button type="submit" disabled={status === 'sending'} className="btn btn-ink w-full justify-center disabled:opacity-60 sm:w-auto">
                      {status === 'sending' ? 'Sending to press…' : 'Send request'}
                      <Arrow />
                    </button>
                  </Magnetic>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Google's embed can't be restyled, so it is shown in greys and tinted with the site's ink and
            paper (a duotone): dark map detail turns navy, light areas turn paper. */}
        <a
          data-contact-in
          href={contact.mapsHref}
          target="_blank"
          rel="noreferrer"
          className="group relative isolate block overflow-hidden rounded-[26px] border border-line sm:rounded-[32px] lg:col-span-12"
          aria-label="Open Prime Associates in Google Maps"
        >
          <iframe
            title="Prime Associates on Google Maps"
            src={contact.mapsEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="pointer-events-none block h-[240px] w-full sm:h-[320px] grayscale brightness-[0.65] contrast-[3.4] md:h-[420px]"
            tabIndex={-1}
          />
          <span className="pointer-events-none absolute inset-0 bg-ink mix-blend-lighten" aria-hidden="true" />
          <span className="pointer-events-none absolute inset-0 bg-paper mix-blend-multiply" aria-hidden="true" />
          <span className="pointer-events-none absolute inset-0 bg-ink opacity-35 mix-blend-color" aria-hidden="true" />
          {/* our own pin, in the brand's CMYK, sits on the business's exact point (the map is centred on it) */}
          <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full" aria-hidden="true">
            <span className="relative grid h-12 w-12 place-items-center rounded-full rounded-br-none bg-magenta shadow-[0_12px_30px_-8px_rgb(226_24_122/0.6)] [rotate:45deg]">
              <span className="h-4 w-4 rounded-full bg-paper" />
            </span>
          </span>
          <span className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-8 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-ink/25 blur-[2px]" aria-hidden="true" />
          <span className="absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-paper/90 px-4 py-3 shadow-[0_10px_30px_-15px_rgb(21_22_74/0.35)] backdrop-blur md:bottom-6 md:left-6">
            <span className="block">
              <span className="label block text-muted">Prime Associates</span>
              <span className="block text-sm font-medium text-ink">Indiranagar 2nd Stage, Bengaluru</span>
            </span>
            <span className="link-sweep text-sm font-semibold text-magenta">Directions</span>
          </span>
        </a>
      </div>
      <style>{`
        @media (max-width: 639px){
          .chip-scroll{ mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 28px), transparent) }
        }
      `}</style>
    </section>
  )
}
