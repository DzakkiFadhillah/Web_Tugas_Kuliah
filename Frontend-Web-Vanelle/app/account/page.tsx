'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { SiteShell, Breadcrumb } from '../components/Chrome';
import { Icon } from '../components/Icons';
import { useStore } from '../components/StoreProvider';
import { money } from '../../lib/products';

type User = { id: string; name: string; email: string };
type Section = 'orders' | 'addresses' | 'settings';
type Mode = 'login' | 'register';

export default function Account() {
  const { orders, ready } = useStore();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<Mode>('login');
  const [section, setSection] = useState<Section>('orders');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [working, setWorking] = useState(false);
  const [accountOrders, setAccountOrders] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async response => response.ok ? response.json() : { user: null })
      .then(async data => {
        if (!mounted) return;
        const nextUser = data.user ?? null;
        setUser(nextUser);
        if (nextUser) {
          try {
            const ordersResponse = await fetch('/api/account/orders', { cache: 'no-store' });
            if (ordersResponse.ok) {
              const ordersData = await ordersResponse.json();
              setAccountOrders(Array.isArray(ordersData.orders) ? ordersData.orders : []);
            }
          } catch { setAccountOrders([]); }
        }
      })
      .catch(() => { if (mounted) setUser(null); })
      .finally(() => { if (mounted) setChecking(false); });
    return () => { mounted = false; };
  }, []);

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback('');
    if (mode === 'register' && password !== confirm) {
      setFeedback('Passwords do not match.');
      return;
    }
    if (password.length < (mode === 'register' ? 10 : 1)) {
      setFeedback(mode === 'register' ? 'Please use at least 10 characters for your password.' : 'Please enter your password.');
      return;
    }
    setWorking(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'register' ? { name, email, password } : { email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        const error = data?.error;
        const message = typeof error === 'string'
          ? error
          : typeof error?.message === 'string'
            ? error.message
            : 'Could not continue.';
        setFeedback(message);
        return;
      }
      if (mode === 'register') {
        setMode('login');
        setEmail(email.trim());
        setPassword('');
        setConfirm('');
        setFeedback('Account created. Please sign in with your email and password.');
        return;
      }
      setUser(data.user); setPassword(''); setConfirm(''); setSection('orders');
      try {
        const ordersResponse = await fetch('/api/account/orders', { cache: 'no-store' });
        if (ordersResponse.ok) {
          const ordersData = await ordersResponse.json();
          setAccountOrders(Array.isArray(ordersData.orders) ? ordersData.orders : []);
        }
      } catch { setAccountOrders([]); }
    } catch { setFeedback('Could not connect to the account service. Please try again.'); }
    finally { setWorking(false); }
  }

  async function logout() {
    setWorking(true);
    try { await fetch('/api/auth/logout', { method: 'POST' }); }
    finally { setUser(null); setAccountOrders([]); setWorking(false); setMode('login'); setPassword(''); setFeedback(''); }
  }

  const ownOrders = accountOrders;

  return <SiteShell><main className="account-page"><div className="container">
    <Breadcrumb segments={[{ name: 'My Account' }]}/>
    {checking ? <div className="account-loading" role="status">Checking your account…</div> : !user ? <>
      <section className="account-auth-layout">
        <div className="account-auth-intro">
          <p className="eyebrow">Vanelle / Account</p>
          <h1>Welcome to <em>Vanelle.</em></h1>
          <p>Manage your orders and saved delivery information in one place.</p>
          <div className="account-auth-guest">
            <span>Prefer not to register?</span>
            <Link href="/shop">Continue shopping as a guest</Link>
            <Link href="/track-order">Find a guest order</Link>
          </div>
        </div>
        <div className="account-auth-panel">
          <div className="auth-mode" role="tablist" aria-label="Account access">
            <button role="tab" type="button" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setFeedback(''); }}>Sign In</button>
            <button role="tab" type="button" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setFeedback(''); }}>Create Account</button>
          </div>
          <h2>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h2>
          <p className="auth-subtitle">{mode === 'login' ? 'Enter your details to access your account.' : 'Register to keep your account details together.'}</p>
          <form onSubmit={submitAccount} className="account-auth-form">
            {mode === 'register' && <label>Full Name
              <input required autoComplete="name" minLength={2} maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Your full name" />
            </label>}
            <label>Email Address
              <input required type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
            </label>
            <label>Password
              <span className="password-field">
                <input required type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 10 : 1} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} placeholder={mode === 'register' ? 'At least 10 characters' : 'Enter password'}/>
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Hide' : 'Show'}</button>
              </span>
            </label>
            {mode === 'register' && <label>Confirm Password
              <input required type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={10} maxLength={128} value={confirm} onChange={event => setConfirm(event.target.value)} placeholder="Repeat your password"/>
            </label>}
            {feedback && <p className="auth-feedback" role="alert">{feedback}</p>}
            <button type="submit" disabled={working} className="btn btn-brown auth-submit">{working ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}</button>
          </form>
          <p className="auth-note">Prefer not to sign in? Guest checkout is available.</p>
        </div>
      </section>
    </> : <>
      <div className="page-heading account-user-heading"><p className="eyebrow">Account</p><h1>My <em>Account.</em></h1><p>Welcome, {user.name}. Your account email is {user.email}.</p></div>
      <div className="account-menu-row">
        <nav className="account-tabs" aria-label="Account sections">
          <button type="button" className={section === 'orders' ? 'active' : ''} onClick={() => setSection('orders')}>My Orders</button>
          <button type="button" className={section === 'addresses' ? 'active' : ''} onClick={() => setSection('addresses')}>Addresses</button>
          <button type="button" className={section === 'settings' ? 'active' : ''} onClick={() => setSection('settings')}>Account Settings</button>
        </nav>
        <button type="button" className="account-signout" disabled={working} onClick={logout}>Sign Out</button>
      </div>
      {section === 'orders' && <section className="account-content">
        <div className="account-content-heading"><h2>Order History</h2><span>{ownOrders.length} orders</span></div>
        {!ready ? <p>Loading order history…</p> : ownOrders.length === 0 ? <div className="empty-state compact"><h3>No orders yet.</h3><p>Orders placed with your account email will appear here.</p><Link href="/shop" className="btn btn-brown">Browse the Collection</Link></div> : <div className="order-history">{ownOrders.map(order => <Link key={order.id} className="history-row" href={'/orders/' + order.id}><img src={order.items[0].image} alt=""/><div><strong>{order.id}</strong><span>{new Date(order.date).toLocaleDateString('en-US')} · {order.items.length} products · {money(order.total)}</span></div><span className="status-label">{order.status}</span><Icon name="arrow" size={18}/></Link>)}</div>}
      </section>}
      {section === 'addresses' && <section className="account-content"><h2>Delivery Addresses</h2>{ownOrders.length === 0 ? <p className="account-empty-copy">No addresses from orders placed on this device yet.</p> : <div className="address-grid">{ownOrders.slice(0, 3).map(order => <div key={order.id} className="address-item"><strong>{order.name}</strong><p>{order.address}<br/>{order.city} {order.postal}<br/>{order.country}</p></div>)}</div>}</section>}
      {section === 'settings' && <section className="account-content"><h2>Account Settings</h2><p className="account-empty-copy">Signed in as {user.email}. Password and account changes are not available in this version.</p></section>}
      <div className="account-bottom-link">Placed an order as a guest? <Link href="/track-order">Find your order</Link></div>
    </>}
  </div></main></SiteShell>;
}
