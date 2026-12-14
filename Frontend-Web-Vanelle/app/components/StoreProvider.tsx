'use client';
import React,{createContext,useContext,useEffect,useState,useCallback} from 'react';
import type {CartItem,Order} from '../../lib/store';

type Store = {cart:CartItem[];directItem:CartItem|null;orders:Order[];ready:boolean;addItem:(item:CartItem)=>void;buyNow:(item:CartItem)=>void;clearDirectItem:()=>void;updateQty:(key:string,qty:number)=>void;removeItem:(key:string)=>void;clearCart:()=>void;placeOrder:(order:Order,source?:'cart'|'direct')=>void;setOrderStatus:(id:string,status:Order['status'])=>void};
const Context=createContext<Store|null>(null);
export function StoreProvider({children}:{children:React.ReactNode}) {
 const [cart,setCart]=useState<CartItem[]>([]);const [directItem,setDirectItem]=useState<CartItem|null>(null);const [orders,setOrders]=useState<Order[]>([]);const [ready,setReady]=useState(false);
 useEffect(()=>{try{const c=localStorage.getItem('vanelle-cart-v3'),o=localStorage.getItem('vanelle-orders-v3');if(c)setCart(JSON.parse(c));if(o)setOrders(JSON.parse(o));const d=localStorage.getItem('vanelle-direct-item-v1');if(d)setDirectItem(JSON.parse(d));}catch{}setReady(true)},[]);
 useEffect(()=>{if(ready)localStorage.setItem('vanelle-cart-v3',JSON.stringify(cart))},[cart,ready]);
 useEffect(()=>{if(ready)localStorage.setItem('vanelle-orders-v3',JSON.stringify(orders))},[orders,ready]);
 useEffect(()=>{if(ready){if(directItem)localStorage.setItem('vanelle-direct-item-v1',JSON.stringify(directItem));else localStorage.removeItem('vanelle-direct-item-v1')}},[directItem,ready]);
 const addItem=useCallback((item:CartItem)=>setCart(prev=>{const exists=prev.find(x=>x.key===item.key);return exists?prev.map(x=>x.key===item.key?{...x,qty:Math.min(99,x.qty+item.qty)}:x):[...prev,item]}),[]);
 const buyNow=useCallback((item:CartItem)=>setDirectItem(item),[]);
 const clearDirectItem=useCallback(()=>setDirectItem(null),[]);
 const updateQty=useCallback((key:string,qty:number)=>setCart(prev=>prev.map(x=>x.key===key?{...x,qty:Math.min(99,Math.max(1,qty))}:x)),[]);
 const removeItem=useCallback((key:string)=>setCart(prev=>prev.filter(x=>x.key!==key)),[]);
 const clearCart=useCallback(()=>setCart([]),[]);
 const placeOrder=useCallback((order:Order,source:'cart'|'direct'='cart')=>{setOrders(prev=>[order,...prev]);if(source==='direct')setDirectItem(null);else setCart([])},[]);
 const setOrderStatus=useCallback((id:string,status:Order['status'])=>setOrders(prev=>prev.map(o=>o.id===id?{...o,status}:o)),[]);
 return <Context.Provider value={{cart,directItem,orders,ready,addItem,buyNow,clearDirectItem,updateQty,removeItem,clearCart,placeOrder,setOrderStatus}}>{children}</Context.Provider>;
}
export function useStore(){const context=useContext(Context);if(!context)throw Error('StoreProvider missing');return context}
