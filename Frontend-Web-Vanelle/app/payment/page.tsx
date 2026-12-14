'use client';
import {Suspense} from 'react';
import Link from 'next/link';
import {useRouter,useSearchParams} from 'next/navigation';
import {SiteShell,Breadcrumb} from '../components/Chrome';
import {useStore} from '../components/StoreProvider';
import {money} from '../../lib/products';
function PaymentContent(){
 const query=useSearchParams(); const id=query.get('order')||'';
 const {orders,ready,setOrderStatus}=useStore();const router=useRouter();
 const order=orders.find(o=>o.id===id);
 if(!ready)return <p className="loading-state">Loading payment details…</p>;
 if(!order)return <div className="empty-state"><h1>Order not found.</h1><Link href="/shop" className="btn btn-brown">Return to Shop</Link></div>;
 const bank=order.paymentPreference==='Bank transfer';
 function complete(){
   // No payments are initiated here. This updates only the local preview status.
   setOrderStatus(order!.id,bank?'Payment Submitted':'Test Payment Complete');
   router.push('/order-confirmation?order='+encodeURIComponent(order!.id));
 }
 return <>
 <Breadcrumb segments={[{name:'Checkout',href:'/checkout'},{name:'Payment'}]}/>
 <div className="page-heading tight"><p className="eyebrow">Vanelle / Payment</p><h1>Complete your payment.</h1><p>Your order has been placed. Payment is the next step.</p></div>
 <div className="payment-layout"><section className="payment-panel">
    <div className="payment-step-label">STEP 02 / PAYMENT</div>
    <h2>{bank?'Bank transfer instructions':order.paymentPreference==='PayPal'?'PayPal payment':'Card payment'}</h2>
    <p className="payment-subtitle">Order <strong>{order.id}</strong> · <span className="status-await">{order.status}</span></p>
    <div className="payment-amount"><span>Amount to pay</span><strong>{money(order.total)}</strong></div>
    {bank?<>
      <p>Use the order reference when arranging a bank transfer. Transfer instructions will be available once the merchant banking account is connected.</p>
      <dl className="payment-bank-details"><div><dt>Transfer reference</dt><dd>{order.id}</dd></div><div><dt>Receiving account</dt><dd>Bank details not configured</dd></div><div><dt>Payment status</dt><dd>Awaiting transfer</dd></div></dl>
      <p className="payment-caveat">Do not send funds until an official receiving account is supplied.</p>
      {order.status === 'Awaiting Payment' && <button type="button" className="btn btn-brown btn-full" onClick={complete}>Submit transfer for verification</button>}
      <p className="payment-hint">This action only records a request for review; it does not verify a bank transaction.</p>
    </>:<>
      <p>{order.paymentPreference==='PayPal'?'A PayPal checkout normally opens a secure provider page.':'Card payments normally continue through a secure card processor.'}</p>
      <div className="payment-provider"><strong>{order.paymentPreference}</strong><span>Test payment step</span></div>
      {order.status === 'Awaiting Payment' && <button type="button" className="btn btn-brown btn-full" onClick={complete}>Complete Test Payment</button>}
      <p className="payment-hint">Test mode only. No card details are requested and no real charge takes place.</p>
    </>}
    <Link className="text-link payment-return" href={'/orders/'+encodeURIComponent(order.id)}>View order details instead</Link>
 </section><aside className="summary-card payment-summary"><h2>Order Summary</h2>{order.items.map(item=><div className="checkout-item" key={item.key}><img src={item.image} alt=""/><div><strong>{item.name}</strong><span>{item.grade?item.grade+' · ':''}{item.size} · ×{item.qty}</span></div><strong>{money(item.unitPrice*item.qty)}</strong></div>)}<div className="summary-line"><span>Items</span><strong>{money(order.subtotal)}</strong></div><div className="summary-line"><span>Estimated shipping</span><strong>{money(order.shipping)}</strong></div><div className="summary-total"><span>Total</span><strong>{money(order.total)}</strong></div></aside></div>
 </>
}
export default function PaymentPage(){return <SiteShell><main className="checkout-page"><div className="container"><Suspense fallback={<p className="loading-state">Loading…</p>}><PaymentContent/></Suspense></div></main></SiteShell>}
