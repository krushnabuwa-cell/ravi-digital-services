import React from 'react';
import { supabase } from './supabaseClient.js';
import './LeadCapture.css';

const serviceOptions = [
  'Data Entry & Management',
  'Excel & MIS Support',
  'Document Processing',
  'Back-office Operations',
  'Quality & Verification',
  'Cyber Cafe Document Work'
];

export default function LeadCapture({ serviceTitle = '' }) {
  const [form, setForm] = React.useState({
    company_name: '', contact_person: '', phone: '', email: '',
    city: 'Nashik', business_type: 'Other', required_services: serviceTitle ? [serviceTitle] : [],
    monthly_workload: '', message: '', website: ''
  });
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState('');

  function update(key, value) {
    setForm(current => ({ ...current, [key]: value }));
  }
  function toggleService(value) {
    setForm(current => ({
      ...current,
      required_services: current.required_services.includes(value)
        ? current.required_services.filter(item => item !== value)
        : [...current.required_services, value]
    }));
  }
  async function submit(event) {
    event.preventDefault();
    if (form.website) return;
    if (!supabase) {
      setError('Enquiry service सध्या उपलब्ध नाही. कृपया WhatsApp वर संपर्क करा.');
      return;
    }
    setBusy(true); setError('');
    try {
      const params = new URLSearchParams(window.location.search);
      const referrer = document.referrer || '';
      const utmSource = params.get('utm_source') || '';
      const inferredSource = utmSource || (
        /instagram/i.test(referrer) ? 'instagram' :
        /facebook/i.test(referrer) ? 'facebook' :
        /google/i.test(referrer) ? 'google' :
        referrer ? 'referral' : 'website_direct'
      );
      const { error: insertError } = await supabase.from('b2b_leads').insert({
        company_name: form.company_name.trim(),
        contact_person: form.contact_person.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        city: form.city.trim() || 'Nashik',
        business_type: form.business_type,
        required_services: form.required_services,
        monthly_workload: form.monthly_workload || null,
        message: form.message.trim() || null,
        source: 'website',
        source_detail: inferredSource.slice(0, 120),
        utm_source: utmSource.slice(0, 120),
        utm_medium: (params.get('utm_medium') || '').slice(0, 120),
        utm_campaign: (params.get('utm_campaign') || '').slice(0, 180),
        utm_content: (params.get('utm_content') || '').slice(0, 180),
        utm_term: (params.get('utm_term') || '').slice(0, 180),
        landing_page: window.location.pathname.slice(0, 500),
        referrer: referrer.slice(0, 1000) || null
      });
      if (insertError) throw insertError;
      setDone(true);
    } catch (err) {
      setError('Enquiry submit झाली नाही. कृपया पुन्हा प्रयत्न करा किंवा WhatsApp वर संपर्क करा.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="lead-section" id="enquiry">
    <div className="lead-copy">
      <label>BUSINESS ENQUIRY · FREE INITIAL DISCUSSION</label>
      <h2>{serviceTitle ? 'Discuss your ' + serviceTitle.toLowerCase() + ' requirement.' : 'Tell us what your business needs.'}</h2>
      <p>Share a few details. Our team can understand the work volume, discuss the scope and contact you about the next step.</p>
      <div className="lead-benefits"><span>✓ No-obligation initial discussion</span><span>✓ Service-wise enquiry tracking</span><span>✓ Clear scope before work begins</span></div>
      <a className="lead-whatsapp" href={'https://wa.me/919156464793?text='+encodeURIComponent('Hello Pratishtha Ventures, I want to discuss business support services.')} target="_blank" rel="noreferrer">Prefer WhatsApp? +91 91564 64793 ↗</a>
    </div>
    {done ? <div className="lead-success"><span>✓</span><h3>Thank you. Your enquiry is received.</h3><p>Pratishtha Ventures will review the details and contact you. For urgent enquiries, use the WhatsApp link.</p><button type="button" onClick={()=>setDone(false)}>Submit another enquiry</button></div> :
    <form className="lead-form" onSubmit={submit}>
      <div className="lead-form-head"><b>Request a call back</b><small>Fields marked * are required.</small></div>
      <label>Company / Business Name *</label><input required minLength="2" maxLength="160" value={form.company_name} onChange={e=>update('company_name',e.target.value)} placeholder="Your business name"/>
      <label>Contact Person *</label><input required minLength="2" maxLength="100" value={form.contact_person} onChange={e=>update('contact_person',e.target.value)} placeholder="Your name"/>
      <div className="lead-two"><div><label>Mobile Number *</label><input required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength="10" value={form.phone} onChange={e=>update('phone',e.target.value.replace(/\D/g,'').slice(0,10))} placeholder="10-digit number"/></div><div><label>Email (optional)</label><input type="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="name@company.com"/></div></div>
      <div className="lead-two"><div><label>City</label><input maxLength="80" value={form.city} onChange={e=>update('city',e.target.value)} /></div><div><label>Business Type</label><select value={form.business_type} onChange={e=>update('business_type',e.target.value)}>{['Other','CA / Accounting','Real Estate','Hospital / Clinic','Education','Manufacturing / Trading','Transport / Logistics','Loan / Insurance','Distributor / Wholesaler','Retail / Shop'].map(x=><option key={x}>{x}</option>)}</select></div></div>
      <label>Services Required *</label><div className="lead-service-options">{serviceOptions.map(item=><label key={item}><input type="checkbox" checked={form.required_services.includes(item)} onChange={()=>toggleService(item)}/><span>{item}</span></label>)}</div>
      {!serviceTitle && form.required_services.length===0 && <small className="lead-hint">Select at least one service.</small>}
      <label>Approx. Monthly Workload</label><select value={form.monthly_workload} onChange={e=>update('monthly_workload',e.target.value)}><option value="">Select if known</option><option>One-time work</option><option>1–50 records / tasks</option><option>51–200 records / tasks</option><option>201–500 records / tasks</option><option>500+ records / tasks</option><option>Not sure yet</option></select>
      <label>Tell us about the requirement</label><textarea rows="3" maxLength="1200" value={form.message} onChange={e=>update('message',e.target.value)} placeholder="What work do you need help with? Avoid sharing passwords, OTPs or identity numbers."/>
      <input className="lead-honeypot" tabIndex="-1" autoComplete="off" aria-hidden="true" value={form.website} onChange={e=>update('website',e.target.value)}/>
      {error&&<p className="lead-error">{error}</p>}
      <button type="submit" disabled={busy||form.required_services.length===0}>{busy?'Submitting…':'Submit Enquiry ↗'}</button>
      <small className="lead-consent">By submitting, you agree that Pratishtha Ventures may contact you about this enquiry. Do not submit sensitive credentials or OTPs.</small>
    </form>}
  </section>;
}
