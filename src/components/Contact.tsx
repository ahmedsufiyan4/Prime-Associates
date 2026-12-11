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
}: {
  label: string
  name: string
  type?: string
  required?: boolean
  autoComplete?: string
  value: string
  onChange: (v: string) => void
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
}) {
  return (
    <label className="group relative block">
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        className="peer w-full rounded-2xl border border-line bg-white/80 px-4 pb-2.5 pt-6 text-[1.02rem] text-ink outline-none transition focus:border-ink focus:bg-white focus:ring-4 focus:ring-cyan/15"
      />
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.95rem] text-muted transition-all duration-300 peer-focus:top-4 peer-focus:text-[11px] peer-focus:tracking-wide peer-[:not(:placeholder-shown)]:top-4 peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:tracking-wide">
        {label}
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
    <section id="contact" ref={section} className="relative z-[2] py-24 md:py-36" aria-labelledby="contact-title">
      <div className="wrap grid gap-14 lg:grid-cols-12 lg:gap-x-16 lg:gap-y-6">
        {/* both columns stretch to one height: the contact cards sit at the bottom of this one, and
            the form's message box grows, so the form ends level with the address card */}
        <div className="lg:col-span-5 lg:flex lg:flex-col">
          <h2 data-contact-in id="contact-title" className="h-section text-ink">
            Let’s make something <span className="serif-i text-red">people keep.</span>
          </h2>
          <p data-contact-in className="mt-6 max-w-md text-pretty text-ink-deep/70">Tell us what and when. We’ll reply with a clear quote.</p>

          <div className="mt-10 space-y-3 lg:mt-auto lg:pt-10">
            <a
              data-contact-in
              href={contact.whatsapp}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-4 rounded-3xl bg-ink p-5 text-white transition-[translate] duration-500 hover:-translate-y-0.5"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10">
                <WhatsApp className="h-6 w-6" />
              </span>
              <span className="flex-1">
                <span className="label block text-white/60">Fastest</span>
                <span className="text-lg font-semibold">Chat on WhatsApp</span>
              </span>
              <Arrow className="h-5 w-5 transition-transform duration-500 group-hover:translate-x-1" />
            </a>
            <a data-contact-in href={contact.phoneHref} className="sheet group flex items-center gap-4 rounded-3xl p-5 transition-[translate] duration-500 hover:-translate-y-0.5">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-cyan/10 text-cyan">
                <Phone />
              </span>
              <span className="flex-1">
                <span className="label block text-muted">Call</span>
                <span className="text-lg font-semibold text-ink">{contact.phone}</span>
              </span>
            </a>
            <a data-contact-in href={contact.emailHref} className="sheet group flex items-center gap-4 rounded-3xl p-5 transition-[translate] duration-500 hover:-translate-y-0.5">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-magenta/10 text-magenta">
                <Mail />
              </span>
              <span className="min-w-0 flex-1">
                <span className="label block text-muted">Email</span>
                <span className="block truncate text-lg font-semibold text-ink">{contact.email}</span>
              </span>
            </a>
            <a
              data-contact-in
              href={contact.mapsHref}
              target="_blank"
              rel="noreferrer"
              className="sheet group flex items-start gap-4 rounded-3xl p-5 transition-[translate] duration-500 hover:-translate-y-0.5"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-yellow/30 text-ink">
                <Pin />
              </span>
              <span className="flex-1">
                <span className="label block text-muted">Visit the office</span>
                <span className="block font-medium leading-snug text-ink">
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
        <div className="lg:col-span-7 lg:flex lg:flex-col lg:pt-[calc(clamp(2.8rem,7.6vw,7.4rem)*0.016)]">
          <div data-contact-in className="sheet relative overflow-hidden rounded-[32px] p-5 sm:p-8 lg:flex lg:flex-1 lg:flex-col lg:p-10">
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
              <form className="lg:flex lg:flex-1 lg:flex-col" onSubmit={submit} noValidate aria-describedby={error ? 'form-error' : undefined}>
                <h3 className="display mb-6 text-3xl text-ink md:text-4xl">Request a quote</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Full name" name="fullName" required autoComplete="name" value={form.fullName} onChange={set('fullName')} />
                  <Field label="Business / school" name="businessName" autoComplete="organization" value={form.businessName} onChange={set('businessName')} />
                  <Field label="Email" name="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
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

                <fieldset className="mt-6">
                  <legend className="label mb-3 text-muted">What do you need? Pick any</legend>
                  <div className="flex flex-wrap gap-2">
                    {quoteServices.map((s) => {
                      const on = services.includes(s)
                      return (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(s)}
                          className={`rounded-full border px-3.5 py-2 text-[0.85rem] transition-all duration-300 ${
                            on ? 'border-ink bg-ink text-white' : 'border-line bg-white/70 text-ink hover:border-ink/50'
                          }`}
                        >
                          {on ? '✓ ' : ''}
                          {s}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>

                <label className="mt-6 block lg:flex lg:flex-1 lg:flex-col">
                  <span className="label mb-2 block text-muted">Tell us about the job</span>
                  <textarea
                    ref={msgRef}
                    name="message"
                    rows={5}
                    value={form.message}
                    onChange={(e) => set('message')(e.target.value)}
                    placeholder="Quantities, sizes, deadline, any artwork you already have…"
                    className="w-full resize-y rounded-2xl lg:min-h-[8rem] lg:flex-1 lg:resize-none border border-line bg-white/80 px-4 py-3 text-[1.02rem] text-ink outline-none transition placeholder:text-muted/70 focus:border-ink focus:bg-white focus:ring-4 focus:ring-cyan/15"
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

                <div className="mt-6 flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted">We only use your details to reply to this request.</p>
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
          className="group relative isolate block overflow-hidden rounded-[32px] border border-line lg:col-span-12"
          aria-label="Open Prime Associates in Google Maps"
        >
          <iframe
            title="Prime Associates on Google Maps"
            src={contact.mapsEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="pointer-events-none block h-[320px] w-full grayscale brightness-[0.65] contrast-[3.4] md:h-[420px]"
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
    </section>
  )
}
