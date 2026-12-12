export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function nearest(origin,items,range){let best=null,d=range;for(const item of items){if(item.active===false)continue;const n=distance(origin,item.position);if(n<=d){best=item;d=n}}return best}
export function damage(hp,amount){return clamp(hp-Math.max(0,amount),0,100)}
export function movement(x,z){const l=Math.hypot(x,z);return l>1?{x:x/l,z:z/l}:{x,z}}
