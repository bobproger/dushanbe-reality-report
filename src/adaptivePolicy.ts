/** Only real coarse-pointer + touch capabilities in LOW opt into the conservative
 * mobile policy. Desktop/HIGH remain as before, and captures always disable it.
 * Browser capability detection is not a claim about actual hardware FPS. */
export type AdaptivePolicyInput={high:boolean,hybrid?:boolean,coarsePointer:boolean,touchPoints:number,capture:boolean,query:string|null,targetFps:string|null,maxRatio:number};
export type AdaptivePolicy={enabled:boolean,automatic:boolean,reason:string,minRatio:number,maxRatio:number,targetFps:number};
export function adaptivePolicy(input:AdaptivePolicyInput):AdaptivePolicy{
 const touchLow=!input.high&&input.coarsePointer&&input.touchPoints>0;
 const automatic=input.query===null&&(touchLow||!!input.hybrid);
 const explicit=input.query==='1';
 let reason=input.capture?'capture-disabled':input.query==='0'?'explicit-off':automatic?(input.hybrid?'hybrid-adaptive-default':'coarse-touch-low'):explicit?'explicit-opt-in':input.query!==null?'unsupported-option':'desktop-or-high-default-off';
 const enabled=!input.capture&&(automatic||explicit);
 const autoEnabled=enabled&&automatic;
 const requested=input.targetFps===null||input.targetFps.trim()===''?NaN:Number(input.targetFps);
 const target=Math.max(24,Math.min(60,Number.isFinite(requested)?requested:autoEnabled?30:45));
 const max=input.maxRatio;
 const min=max*(input.hybrid?.55:autoEnabled?.72:input.high?.72:.60);
 if(!Number.isFinite(max)||max<=0){reason='invalid-raster-limit';return {enabled:false,automatic:false,reason,minRatio:1,maxRatio:1,targetFps:target};}
 return {enabled,automatic:autoEnabled,reason,minRatio:enabled?min:max,maxRatio:max,targetFps:target};
}
