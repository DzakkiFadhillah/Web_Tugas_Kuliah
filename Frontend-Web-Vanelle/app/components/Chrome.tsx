'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {useStore} from './StoreProvider';
import {cartUnits} from '../../lib/store';
import {products} from '../../lib/products';
import {Icon} from './Icons';
const links=[['Home','/'],['Our Story','/our-story'],['Shop','/shop'],['For Business','/for-business'],['Contact','/contact']];
export function Header(){
 const path=usePathname();const [mobile,setMobile]=useState(false);const [search,setSearch]=useState(false);const [query,setQuery]=useState('');const [scrolled,setScrolled]=useState(false);const ref=useRef<HTMLInputElement>(null);const {cart,ready}=useStore();const router=useRouter();
 useEffect(()=>{setMobile(false);setSearch(false)},[path]);
 useEffect(()=>{if(path!=='/')return;const update=()=>setScrolled(window.scrollY>42);update();window.addEventListener('scroll',update,{passive:true});return ()=>window.removeEventListener('scroll',update)},[path]);
 useEffect(()=>{function onKey(e:KeyboardEvent){if(e.key==='Escape'){setSearch(false);setMobile(false)}}window.addEventListener('keydown',onKey);return ()=>window.removeEventListener('keydown',onKey)},[]);
 useEffect(()=>{if(search)ref.current?.focus()},[search]);
 const matches=products.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())).slice(0,6);
 return <header className={'site-header'+(path==='/'?' is-home-header'+(scrolled?' is-scrolled':''):'')}><div className="site-header-inner container">
  <Link href="/" className="wordmark" aria-label="Vanelle home">Vanelle<span>.</span></Link>
  <nav className={'main-nav'+(mobile?' is-open':'')} aria-label="Primary navigation">{links.map(([label,href])=><Link key={href} href={href} className={path===href||(href==='/shop'&&path.startsWith('/shop'))?'active':''}>{label}</Link>)}</nav>
  <div className="header-actions">
   <button className="icon-control" aria-label={search?'Close product search':'Search products'} aria-expanded={search} onClick={()=>setSearch(v=>!v)}><Icon name={search?'close':'search'} size={21}/></button>
   <Link className="icon-control" href="/account" aria-label="My Account"><Icon name="user" size={21}/></Link>
   <Link className="icon-control bag-control" href="/cart" aria-label={'Shopping Cart, '+(ready?cartUnits(cart):0)+' items'}><Icon name="bag" size={22}/>{ready&&cartUnits(cart)>0&&<span key={cartUnits(cart)} className="bag-count">{cartUnits(cart)}</span>}</Link>
   <button className="icon-control menu-control" aria-label={mobile?'Close menu':'Open menu'} aria-expanded={mobile} onClick={()=>setMobile(v=>!v)}><Icon name={mobile?'close':'menu'} size={23}/></button>
  </div>
 </div>
 {search&&<div className="search-panel"><div className="container search-inner"><label htmlFor="site-search">Search the collection</label><input ref={ref} id="site-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Vanilla extract, beans, paste..." type="search"/><div className="search-matches">{matches.length?matches.map(p=><button key={p.slug} onClick={()=>{router.push('/shop/'+p.slug);setSearch(false);setQuery('')}}>{p.name}<Icon name="arrow" size={18}/></button>):<p>No matching products. Try a different search.</p>}</div></div></div>}
 </header>
}
export function Footer(){return <footer className="site-footer"><div className="container">
 <div className="footer-main"><div className="footer-brand"><Link href="/" className="wordmark">Vanelle<span>.</span></Link><p>A world of vanilla, rooted in Indonesia.</p><small>Indonesian vanilla ingredients for culinary creations.</small></div>
 <div className="footer-nav"><div><h2>Explore</h2><Link href="/">Home</Link><Link href="/our-story">Our Story</Link><Link href="/shop">Shop</Link></div>
 <div><h2>For Business</h2><Link href="/for-business">Business Inquiries</Link><Link href="/contact?type=business">Request a Quote</Link></div>
 <div><h2>Customer Care</h2><Link href="/contact">Contact Us</Link><Link href="/track-order">Track Your Order</Link><Link href="/cart">Shopping Cart</Link></div>
 <div><h2>Account</h2><Link href="/account">My Account</Link><Link href="/account">My Orders</Link></div></div></div>
 <div className="footer-bottom"><span>© 2026 Vanelle.</span><span>Indonesian origin. International perspective.</span><span>EN · USD</span></div>
 </div></footer>}
export function SiteShell({children}:{children:React.ReactNode}){return <><Header/>{children}<Footer/></>}
export function Breadcrumb({segments}:{segments:{name:string;href?:string}[]}){return <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link>{segments.map((s,i)=><span key={i} className="crumb-segment"><Icon name="back" size={14} className="crumb-chevron"/>{s.href?<Link href={s.href}>{s.name}</Link>:<span aria-current="page">{s.name}</span>}</span>)}</nav>}
