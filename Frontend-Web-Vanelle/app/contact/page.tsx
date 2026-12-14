'use client';
import { Suspense, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { SiteShell, Breadcrumb } from '../components/Chrome';

type InquiryKind = 'customer' | 'business';
type FormState = 'idle' | 'sending' | 'sent' | 'error';

function ContactForm() {
  const searchParams = useSearchParams();
  const initialKind: InquiryKind = searchParams.get('type') === 'business' ? 'business' : 'customer';
  const [type, setType] = useState<InquiryKind>(initialKind);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [company, setCompany] = useState('');
  const [product, setProduct] = useState('');
  const [quantity, setQuantity] = useState('');
  const [destination, setDestination] = useState('');
  const [website, setWebsite] = useState('');
  const [state, setState] = useState<FormState>('idle');
  const [notice, setNotice] = useState('');

  function choose(kind: InquiryKind) {
    setType(kind);
    setState('idle');
    setNotice('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    setNotice('');
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, name, email, subject, message, company, product, quantity, destination, website }),
      });
      const data: { ok?: boolean; error?: string; reference?: string } = await response.json();
      if (response.status === 503) {
        // Demo-only fallback. No server delivery is claimed when the database is unconfigured.
        const reference = `VNI-LOCAL-${Date.now().toString(36).toUpperCase()}`;
        try {
          const existing = JSON.parse(localStorage.getItem('vanelle-local-inquiries-v1') || '[]');
          const inquiries = Array.isArray(existing) ? existing.slice(0, 99) : [];
          localStorage.setItem('vanelle-local-inquiries-v1', JSON.stringify([{ reference, date: new Date().toISOString(), type, name, email, subject, message, company, product, quantity, destination }, ...inquiries]));
        } catch { throw new Error('Could not save this inquiry on your device.'); }
        setState('sent');
        setNotice(`Inquiry saved on this device only. Reference: ${reference}. No message has been sent online.`);
        return;
      }
      if (!response.ok || !data.ok) throw new Error(data.error || 'We could not submit your message.');
      setState('sent');
      setNotice(`Your inquiry was recorded in the server database. Reference: ${data.reference || 'available'}.`);
    } catch (error) {
      setState('error');
      setNotice(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
  }

  if (state === 'sent') {
    return <div className="contact-success" role="status">
      <p className="eyebrow">Inquiry details</p>
      <h2>Thank you for reaching out.</h2>
      <p>{notice}</p>
      <p>Keep the reference above for your records.</p>
      <button type="button" className="btn btn-outline" onClick={() => { setState('idle'); setName(''); setEmail(''); setSubject(''); setMessage(''); setCompany(''); setProduct(''); setQuantity(''); setDestination(''); }}>Send Another Message</button>
    </div>;
  }

  return <form className="vanelle-inquiry-form" onSubmit={submit}>
    <fieldset className="contact-intent">
      <legend>What can we help with?</legend>
      <div className="contact-intent-options">
        <label className={type === 'customer' ? 'selected' : ''}><input type="radio" name="inquiryKind" value="customer" checked={type === 'customer'} onChange={() => choose('customer')}/><span>Product &amp; order questions</span></label>
        <label className={type === 'business' ? 'selected' : ''}><input type="radio" name="inquiryKind" value="business" checked={type === 'business'} onChange={() => choose('business')}/><span>Bulk &amp; business inquiries</span></label>
      </div>
    </fieldset>
    <div className="contact-fields-two">
      <label>Full name <span aria-hidden="true">*</span><input required maxLength={90} autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/></label>
      <label>Email address <span aria-hidden="true">*</span><input required maxLength={254} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
    </div>
    {type === 'business' && <div className="contact-business-fields">
      <p className="contact-context">To discuss quantities or export requirements, add the details you already know.</p>
      <div className="contact-fields-two">
        <label>Company <input maxLength={140} value={company} onChange={e => setCompany(e.target.value)} placeholder="Business name (optional)"/></label>
        <label>Product <select value={product} onChange={e => setProduct(e.target.value)}><option value="">Select if known</option><option>Vanilla Beans</option><option>Vanilla Extract</option><option>Vanilla Paste</option><option>Vanilla Powder</option><option>Vanilla Syrup</option><option>Vanilla Sugar</option><option>Not sure yet</option></select></label>
        <label>Approximate quantity <input maxLength={60} value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="e.g. 5 kg (optional)"/></label>
        <label>Destination country <input maxLength={110} value={destination} onChange={e => setDestination(e.target.value)} placeholder="Country (optional)"/></label>
      </div>
    </div>}
    <label className="contact-full-field">Subject <span aria-hidden="true">*</span><input required minLength={4} maxLength={140} value={subject} onChange={e => setSubject(e.target.value)} placeholder={type === 'business' ? 'e.g. Vanilla bean supply inquiry' : 'e.g. Question about Vanilla Extract'}/></label>
    <label className="contact-full-field">Message <span aria-hidden="true">*</span><textarea required minLength={12} maxLength={3000} rows={5} value={message} onChange={e => setMessage(e.target.value)} placeholder={type === 'business' ? 'Tell us about the intended use, requested specifications and timeframe.' : 'Tell us what you would like to know.'}/></label>
    <div className="contact-honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)}/></label></div>
    <div className="contact-submit-row">
      <button className="btn btn-brown" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : type === 'business' ? 'Send Business Inquiry' : 'Send Message'}</button>
      <p>Only details you submit are included in your inquiry.</p>
    </div>
    {notice && <p className="form-error" role="alert">{notice}</p>}
  </form>;
}

export default function ContactPage() {
  return <SiteShell><main className="contact-page-redesign"><div className="container">
    <Breadcrumb segments={[{ name: 'Contact' }]}/>
    <header className="contact-intro">
      <p className="eyebrow">Vanelle / Contact</p>
      <h1>Start a <em>conversation.</em></h1>
      <p>Questions about an ingredient, an existing order, or sourcing Indonesian vanilla for your business? Choose what you need and share the details.</p>
    </header>
    <div className="contact-workspace">
      <aside className="contact-aside"><p className="eyebrow">How we can help</p>
        <div className="contact-route"><span>01</span><div><h2>Shopping &amp; product help</h2><p>Ask about product formats, available sizes or an order reference.</p><Link href="/shop">Browse our collection</Link></div></div>
        <div className="contact-route"><span>02</span><div><h2>Bulk sourcing</h2><p>Tell us what ingredient, volume, and delivery destination you have in mind.</p><Link href="/for-business">For Business</Link></div></div>
        <div className="contact-route"><span>03</span><div><h2>Checking an order?</h2><p>Use your order number and checkout email to find a recorded order.</p><Link href="/track-order">Find an order</Link></div></div>
      </aside>
      <section className="contact-form-area" aria-label="Contact form"><h2>Send an inquiry</h2><Suspense fallback={<p>Loading contact form…</p>}><ContactForm/></Suspense></section>
    </div>
  </div></main></SiteShell>;
}
