import {countries} from './countries';
export type CartItem = {key:string;slug:string;name:string;image:string;grade?:string;size:string;qty:number;unitPrice:number};
export type OrderStatus = 'Awaiting Payment' | 'Payment Submitted' | 'Test Payment Complete' | 'Recorded';
export type Order = {id:string;date:string;email:string;name:string;country:string;city:string;address:string;postal:string;phone?:string;items:CartItem[];shipping:number;shippingMethod:string;paymentPreference:string;subtotal:number;total:number;status:OrderStatus;backendStored?:boolean};
export const cartSubtotal=(items:CartItem[])=>items.reduce((sum,item)=>sum+item.qty*item.unitPrice,0);
export const cartUnits=(items:CartItem[])=>items.reduce((sum,item)=>sum+item.qty,0);
/** Regional estimates only: not actual international carrier quotations. */
const regionalEstimates:Record<string,{regular:number;express:number}>={
  Asia:{regular:18,express:32},Europe:{regular:32,express:54},Americas:{regular:30,express:52},Africa:{regular:35,express:58},Oceania:{regular:25,express:43},Other:{regular:35,express:58}
};
const originalEstimates:Record<string,{regular:number;express:number}>={Indonesia:{regular:5,express:12},Singapore:{regular:12,express:22},Australia:{regular:23,express:40},'United States':{regular:28,express:48},Germany:{regular:32,express:54}};
export const shippingRates:Record<string,{regular:number;express:number}>=Object.fromEntries(countries.map(c=>[c.name,originalEstimates[c.name]??regionalEstimates[c.region]??regionalEstimates.Other]));
