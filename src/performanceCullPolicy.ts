/** Optional LOW visibility preset. Existing explicit flags remain independent.
 * Never auto-enable on HIGH, and runtime's existing safe-render guard still
 * controls context, shadow, XR, clipping, inspection, secondary-camera passes. */
export function performanceCullPolicy(q:URLSearchParams,high:boolean,hybrid=false){
 const requested=q.get('perfCull')==='1'||(hybrid&&q.get('perfCull')!=='0');
 const enabled=requested&&!high;
 const opt=(key:string)=>q.get(key)==='1'||(enabled&&q.get(key)!=='0');
 return {requested,enabled,occlusion:opt('occlusion'),occlusionChunks:opt('occlusionChunks'),exactFrustum:opt('exactFrustum'),smartOcclusion:enabled&&q.get('occlusionSmart')!=='0',reason:enabled?(hybrid?'HYBRID conservative main-view visibility':'explicit LOW conservative visibility preset'):requested?'HIGH excluded from preset':'preset off'};
}
