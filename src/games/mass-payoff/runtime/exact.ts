/** Catalog-unit floating quantities. Formatting never changes physical stock. */
export const Q = 1;
export type Ledger = Record<string, number>;
export function exact(value: string | number): number {
  if(typeof value==='string'&&!/^\+?\d+(\.\d*)?([eE][+-]?\d+)?$/.test(value))throw new Error('Enter a nonnegative quantity');
  const n=Number(value);if(!Number.isFinite(n)||n<0)throw new Error('Enter a finite nonnegative quantity');return n;
}
export const min=Math.min,max=Math.max;
export const ceilDiv=(a:number,b:number)=>Math.ceil(a/b-2e-12);
/** Operation-local tolerance: never use a planet's mass to waive a small debit. */
export const tolerance=(amount:number)=>Math.max(1e-12,Math.abs(amount)*2e-12);
export const sufficient=(have:number,need:number)=>have>=need||need-have<=tolerance(need);
export const close=(a:number,b:number)=>Math.abs(a-b)<=Math.max(tolerance(a),tolerance(b));
export function add(stock:Ledger,id:string,amount:number){
  if(!Number.isFinite(amount))throw new Error('Nonfinite quantity');
  const previous=stock[id]??0,next=previous+amount;
  if(next<0&&!sufficient(previous,-amount))throw new Error(`Insufficient ${id.replace(/-/g,' ')}`);
  if(next>0)stock[id]=next;else delete stock[id];
}
export const decimal=(n:number)=>String(n);
export function display(n:number,unit=''):string{
  return `${Math.abs(n)>=1e12||n!==0&&Math.abs(n)<.001?n.toExponential(3):n.toLocaleString('en-US',{maximumFractionDigits:3})}${unit}`;
}
export function clone<T>(value:T):T{return structuredClone(value);}
