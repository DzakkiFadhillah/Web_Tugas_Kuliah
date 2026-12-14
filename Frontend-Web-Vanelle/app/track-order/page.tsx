'use client';
import {useState, type FormEvent} from 'react';
import Link from 'next/link';
import {SiteShell} from '../components/Chrome';
import {useStore} from '../components/StoreProvider';
import {money} from '../../lib/products';
import type {CartItem} from '../../lib/store';

type Lookup = {id:string;date:string;destination:string;status:string;items:CartItem[];subtotal:number;shipping:number;total:number};

export default function TrackOrder() {
  const [id,setId] = useState('');
  const [email,setEmail] = useState('');
  const [error,setError] = useState('');
  const [result,setResult] = useState<Lookup|null>(null);
  const [loading,setLoading] = useState(false);
  const {orders,ready} = useStore();

  async function submit(event:FormEvent) {
    event.preventDefault();
    setError('');setResult(null);setLoading(true);
    try {
      const response = await fetch('/api/orders/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:id,email})});
      const data:{ok?:boolean;order?:Lookup;error?:string} = await response.json();
      if (response.ok && data.ok && data.order) {setResult(data.order);return;}
      // Local-only fallback is for the demo running in one browser; no live-tracking claim.
      if (ready && (response.status===503 || response.status===404)) {
        const local = orders.find(order=>order.id.toLowerCase()===id.trim().toLowerCase() && order.email.toLowerCase()===email.trim().toLowerCase());
        if (local) {setResult({id:local.id,date:local.date,destination:`${local.city}, ${local.country}`,status:local.status,items:local.items,subtotal:local.subtotal,shipping:local.shipping,total:local.total});return;}
      }
      throw new Error(data.error || 'No matching order found.');
    } catch (cause) {setError(cause instanceof Error?cause.message:'Unable to check your order.');}
    finally {setLoading(false);}
  }

  return <SiteShell><main className="tracking-page"><div className="container tracking-grid"><div className="tracking-image"><img src="/vanelle/beans-main.webp" alt="Vanilla beans bundled together on natural fabric"/></div>
    <div className="tracking-content"><p className="eyebrow">Order Lookup</p><h1>Find Your <em>Order.</em></h1><p>Enter the reference number and email you used at checkout to view the recorded order details.</p>
      <form className="tracking-form" onSubmit={submit}><label>Order Number<input required value={id} onChange={e=>{setId(e.target.value);setError('');setResult(null);}} placeholder="e.g. VN-..."/></label><label>Email Address<input required type="email" value={email} onChange={e=>{setEmail(e.target.value);setError('');setResult(null);}} placeholder="you@example.com"/></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-brown" disabled={loading}>{loading?'Checking...':'Find Order'}</button>
      </form>
      {result && <section className="order-lookup-result" aria-live="polite"><p className="eyebrow">Order record found</p><h2>{result.id}</h2><p>Recorded: {new Date(result.date).toLocaleDateString('en-US')} · {result.destination}</p><p>Status: <b>{result.status}</b>. Carrier tracking is available only after dispatch.</p>
        {result.items.map(item=><div className="summary-line" key={item.key}><span>{item.name} ({item.size}) ×{item.qty}</span><strong>{money(item.qty*item.unitPrice)}</strong></div>)}
        <div className="summary-total"><span>Order total</span><strong>{money(result.total)}</strong></div></section>}
      <small>Only orders recorded by this demo can be found. Delivery status is not connected to a courier.</small>
      <p className="tracking-sub"><Link href="/account">My Account</Link></p>
    </div>
  </div></main></SiteShell>;
}
