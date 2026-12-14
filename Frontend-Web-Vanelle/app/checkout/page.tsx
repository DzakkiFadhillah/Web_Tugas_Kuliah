'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {SiteShell,Breadcrumb} from '../components/Chrome';
import {Icon} from '../components/Icons';
import {useStore} from '../components/StoreProvider';
import {money} from '../../lib/products';
import {cartSubtotal,cartUnits,shippingRates} from '../../lib/store';
import type {Order} from '../../lib/store';
import {countries,countryFromPhone} from '../../lib/countries';

type Field = 'email'|'phone'|'name'|'country'|'address'|'city'|'postal';
type Form = Record<Field,string>;
type Errors = Partial<Record<Field,string>>;
const shippingMethods = ['regular','express'] as const;
const paymentOptions = ['Card','PayPal','Bank transfer'] as const;
const initial:Form={email:'',phone:'',name:'',country:'Indonesia',address:'',city:'',postal:''};
function validate(data:Form):Errors {
 const errors:Errors={};
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) errors.email='Enter a valid email address, for example name@example.com.';
 const digits=data.phone.replace(/\D/g,'');
 if(!/^\+/.test(data.phone.trim()) || digits.length<7 || digits.length>15) errors.phone='Include a country code and 7–15 digits, for example +62 812 3456 7890.';
 if(data.name.trim().length<2) errors.name='Enter your full name (at least two characters).';
 if(!countries.some(c=>c.name===data.country))errors.country='Choose a destination country.';
 if(data.address.trim().length<5) errors.address='Enter a complete street address.';
 if(data.city.trim().length<2) errors.city='Enter your city or town.';
 if(!data.postal.trim())errors.postal='Enter your postal or ZIP code.';
 return errors;
}
export default function Checkout(){
 const {cart,directItem,ready,placeOrder}=useStore();
 const [mode,setMode]=useState<'loading'|'cart'|'direct'>('loading');
 useEffect(()=>setMode(new URLSearchParams(window.location.search).get('buy')==='now'?'direct':'cart'),[]);
 const items=mode==='direct'?(directItem?[directItem]:[]):cart;
 const router=useRouter();
 const [form,setForm]=useState<Form>(initial);
 const [delivery,setDelivery]=useState<'regular'|'express'>('regular');
 const [payment,setPayment]=useState<(typeof paymentOptions)[number]>('Card');
 const [errors,setErrors]=useState<Errors>({});
 const [submitting,setSubmitting]=useState(false);
 const [serverError,setServerError]=useState('');
 const manuallySelectedCountry=useRef(false);
 const [phoneSuggestion,setPhoneSuggestion]=useState('');
 const formRef=useRef<HTMLFormElement>(null);
 const subtotal=cartSubtotal(items);
 const shipping=shippingRates[form.country]?.[delivery]??0;
 const total=subtotal+shipping;
 function update(key:Field,value:string){
   setForm(prev=>({...prev,[key]:value}));
   setErrors(prev=>{const next={...prev};delete next[key];return next;});
   setServerError('');
 }
 function updatePhone(value:string){
   const country=countryFromPhone(value);
   setForm(prev=>({...prev,phone:value,...(!manuallySelectedCountry.current && country?{country:country.name}:{})}));
   setErrors(prev=>{const next={...prev};delete next.phone;delete next.country;return next;});
   setPhoneSuggestion(country ? manuallySelectedCountry.current ? `Phone prefix matches ${country.name}. Shipping country remains ${form.country}.` : `Country suggested from your phone code: ${country.name}.` : value.trim().startsWith('+1') ? 'Several countries use +1. Please select your shipping country.' : 'Enter an international number, starting with + and the country code.');
 }
 function fieldError(key:Field){return errors[key]?<span className="checkout-field-error" id={`${key}-error`}>{errors[key]}</span>:null}
 function inputClass(key:Field){return errors[key]?'input-error':undefined}
 async function submit(event:FormEvent<HTMLFormElement>){
   event.preventDefault();
   if(submitting)return;
   setServerError('');
   const found=validate(form);setErrors(found);
   const first=Object.keys(found)[0] as Field|undefined;
   if(first){const el=formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`);el?.focus();el?.scrollIntoView({behavior:'smooth',block:'center'});return;}
   if(!items.length){setServerError('Select a product to continue.');return;}
   setSubmitting(true);
   try {
     const body={...form,delivery,paymentPreference:payment,items:items.map(x=>({slug:x.slug,size:x.size,grade:x.grade||'',qty:x.qty}))};
     const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
     const data:{ok?:boolean;order?:Order;error?:string}=await response.json();
     let order:Order;
     if(response.ok&&data.ok&&data.order){order={...data.order,status:'Awaiting Payment'};}
     else if(response.status===503){
       // Offline/preview fallback. No charge, payment confirmation, or shipment is asserted.
       order={id:'VN-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),date:new Date().toISOString(),...form,email:form.email.trim().toLowerCase(),items,shipping,shippingMethod:delivery,paymentPreference:payment,subtotal,total,status:'Awaiting Payment',backendStored:false};
     } else throw Error(data.error||'Could not place the order. Try again.');
     placeOrder(order,mode==='direct'?'direct':'cart');
     router.push('/payment?order='+encodeURIComponent(order.id));
   }catch(cause){setServerError(cause instanceof Error?cause.message:'Unable to place the order.');setSubmitting(false)}
 }
 const fieldProps=(key:Field)=>({'aria-invalid':!!errors[key],'aria-describedby':errors[key]?`${key}-error`:undefined,'className':inputClass(key)});
 return <SiteShell><main className="checkout-page"><div className="container">
   <Breadcrumb segments={mode==='direct'?[{name:'Shop',href:'/shop'},{name:'Checkout'}]:[{name:'Shop',href:'/shop'},{name:'Shopping Cart',href:'/cart'},{name:'Checkout'}]}/>
   <div className="page-heading tight"><h1>Checkout</h1><p>Enter delivery information and choose how you would like to pay.</p></div>
   {!ready||mode==='loading'?<p className="loading-state">Loading checkout...</p>:!items.length?<div className="empty-state"><h2>No product selected.</h2><Link href="/shop" className="btn btn-brown">Browse the Collection</Link></div>:
   <form ref={formRef} noValidate onSubmit={submit} className="checkout-layout">
     <div className="checkout-form-card">
       {Object.keys(errors).length>0&&<div className="checkout-error-summary" role="alert"><strong>Please check the highlighted fields.</strong><p>Each field has a message explaining what is needed.</p></div>}
       <section className="form-section"><div className="form-section-title"><span>1</span><div><h2>Contact Information</h2><p>We'll use these details to identify your order.</p></div></div>
         <div className="form-grid">
           <label>Email Address <b aria-hidden="true">*</b><input {...fieldProps('email')} name="email" required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com"/>{fieldError('email')}</label>
           <label>Phone Number <b aria-hidden="true">*</b><input {...fieldProps('phone')} name="phone" required type="tel" maxLength={25} autoComplete="tel" value={form.phone} onChange={e=>updatePhone(e.target.value)} placeholder="+62 812 3456 7890"/><span className="field-hint" aria-live="polite">{phoneSuggestion||'Start with + and your country code.'}</span>{fieldError('phone')}</label>
         </div>
       </section>
       <section className="form-section"><div className="form-section-title"><span>2</span><div><h2>Shipping Address</h2><p>Where should we deliver the order?</p></div></div>
         <div className="form-grid">
           <label>Full Name <b aria-hidden="true">*</b><input {...fieldProps('name')} required name="name" autoComplete="name" maxLength={110} value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Full name"/>{fieldError('name')}</label>
           <label>Country / Region <b aria-hidden="true">*</b><select {...fieldProps('country')} required name="country" value={form.country} onChange={e=>{manuallySelectedCountry.current=true;update('country',e.target.value);setPhoneSuggestion('Shipping destination chosen manually.');}}>{countries.map(c=><option key={c.code} value={c.name}>{c.name}</option>)}</select><span className="field-hint">All destinations listed. Shipping costs are estimates.</span>{fieldError('country')}</label>
           <label className="full">Address <b aria-hidden="true">*</b><input {...fieldProps('address')} required name="address" maxLength={300} autoComplete="street-address" value={form.address} onChange={e=>update('address',e.target.value)} placeholder="Street name, number, unit or apartment"/>{fieldError('address')}</label>
           <label>City <b aria-hidden="true">*</b><input {...fieldProps('city')} required name="city" maxLength={120} autoComplete="address-level2" value={form.city} onChange={e=>update('city',e.target.value)} placeholder="City / Town"/>{fieldError('city')}</label>
           <label>Postal Code <b aria-hidden="true">*</b><input {...fieldProps('postal')} required name="postal" maxLength={35} autoComplete="postal-code" value={form.postal} onChange={e=>update('postal',e.target.value)} placeholder="Postal / ZIP code"/>{fieldError('postal')}</label>
         </div>
       </section>
       <div className="checkout-choices">
         <section className="form-section shipping-section"><div className="form-section-title"><span>3</span><div><h2>Shipping Method</h2><p>Regional estimates; subject to confirmation.</p></div></div>
           {shippingMethods.map(method=><label className="radio-card" key={method}><input type="radio" name="shipping" checked={delivery===method} onChange={()=>setDelivery(method)}/><span>{method==='regular'?'Regular shipping':'Express shipping'}</span><strong>{money(shippingRates[form.country]?.[method]??0)}</strong></label>)}
         </section>
         <section className="form-section"><div className="form-section-title"><span>4</span><div><h2>Payment Method</h2><p>Choose a method to review on the next step.</p></div></div>
           {paymentOptions.map(option=><label className="radio-card" key={option}><input type="radio" name="payment" checked={payment===option} onChange={()=>setPayment(option)}/><span>{option}</span></label>)}
         </section>
       </div>
     </div>
     <aside className="summary-card checkout-summary"><div className="summary-top"><h2>Order Summary</h2><Link href={mode==='direct'?'/shop':'/cart'}>{mode==='direct'?'Back to Shop':'Edit Cart'}</Link></div>
       <div className="checkout-items">{items.map(x=><div className="checkout-item" key={x.key}><img src={x.image} alt=""/><div><strong>{x.name}</strong><span>{x.grade?x.grade+' · ':''}{x.size} · ×{x.qty}</span></div><strong>{money(x.qty*x.unitPrice)}</strong></div>)}</div>
       <div className="summary-line"><span>Subtotal ({cartUnits(items)} items)</span><strong>{money(subtotal)}</strong></div>
       <div className="summary-line"><span>Estimated shipping ({delivery})</span><strong>{money(shipping)}</strong></div>
       <div className="summary-total"><span>Estimated total</span><strong>{money(total)}</strong></div>
       {serverError&&<p role="alert" className="form-error">{serverError}</p>}
       <button type="submit" className="btn btn-brown btn-full" disabled={submitting}>{submitting?'Saving order…':'Place Order & Continue to Payment'} <Icon name="arrow" size={18}/></button>
     </aside>
   </form>}
 </div></main></SiteShell>;
}
