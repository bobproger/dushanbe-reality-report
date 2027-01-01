/** Dynamic raster scale without changing geometry. Samples only consecutive active renders;
 * no synchronous GPU readbacks, idle gaps and hidden tabs ignored, exact capture mode disabled. */
export type AdaptiveOptions = { min: number; max: number; targetFps?: number; downCooldownMs?: number; upCooldownMs?: number; idleResetMs?: number;
  /** first ratio used in motion (default max) */ initial?: number;
  /** full resolution only while resting: the next movement continues with the ratio found before */ resume?: boolean };
export type AdaptiveStats = { ratio: number; emaMs: number | null; activeSamples: number; changes: number; targetFps: number; minRatio:number; maxRatio:number; activeFrames:number; ignoredFrames:number; invalidGaps:number; idleRestores:number };
const REST_MS=110;
export class AdaptiveResolution {
  private ratioValue:number; private ema:number|null=null;
  private lastActive:number|null=null; private lastChange=-Infinity;
  private slow=0; private fast=0; private n=0; private changes=0;
  private activeFrames=0;private ignoredFrames=0;private invalidGaps=0;private idleRestores=0;
  private readonly target:number; private readonly min:number; private readonly max:number;
  private readonly resume:boolean;private motion:number|null=null;/** ms per ratio squared, from frames in motion */private cost:number|null=null;private since=0;
  private readonly downCooldown:number; private readonly upCooldown:number; private readonly idleReset:number;
  constructor(opts:AdaptiveOptions){
    if(!Number.isFinite(opts.max)||!Number.isFinite(opts.min)||opts.min<=0||opts.max<opts.min)throw Error('invalid raster limits');
    this.max=opts.max;this.min=opts.min;this.ratioValue=Math.min(this.max,Math.max(this.min,opts.initial??this.max));this.resume=!!opts.resume;this.target=Math.max(24,Math.min(60,Number.isFinite(opts.targetFps)?opts.targetFps!:45));
    this.downCooldown=opts.downCooldownMs??1000;this.upCooldown=opts.upCooldownMs??2400;this.idleReset=opts.idleResetMs??750;
  }
  get ratio(){return this.ratioValue;}
  get stats():AdaptiveStats{return {ratio:this.ratioValue,emaMs:this.ema,activeSamples:this.n,changes:this.changes,targetFps:this.target,minRatio:this.min,maxRatio:this.max,activeFrames:this.activeFrames,ignoredFrames:this.ignoredFrames,invalidGaps:this.invalidGaps,idleRestores:this.idleRestores};}
  /** Visibility/resize/direct-view transitions aren't evidence of slow camera rendering.
   * Reset timing, not the selected ratio; idle restoration remains deliberate. */
  resetCadence(){this.lastActive=null;this.idleSince=null;this.ema=null;this.slow=this.fast=0;}
  /** A resting view may take up to REST_MS (idle animation, first touch): full resolution unless the phone was measured to be too slow for it. */
  private restRatio(){return this.cost===null?this.max:Math.min(this.max,Math.max(this.ratioValue,Math.round(Math.sqrt(REST_MS/this.cost)*1000)/1000));}
  private adjust(next:number,now:number):number|null{
    next=Math.min(this.max,Math.max(this.min,Math.round(next*1000)/1000));
    if(Math.abs(next-this.ratioValue)<.001)return null;
    this.ratioValue=next;this.lastChange=now;this.slow=0;this.fast=0;this.changes++;
    // A resize itself can be expensive; do not feed that transition interval or
    // stale pre-scale EMA into the very next decision.
    this.lastActive=null;this.ema=null;return next;
  }
  /** Return a ratio only on a stable change. `active` means THIS frame draws due
   * to actual camera motion; skipped demand-render RAFs are not timing evidence. */
  sample(now:number,active:boolean,visible=true):number|null {
    if(!Number.isFinite(now))return null;
    if(!visible){this.ignoredFrames++;this.resetCadence();return null;}
    if(!active){
      this.ignoredFrames++;
      // Demand renderer skipped this RAF: it is NOT a frame-time sample. In
      // particular sparse touch events on a fast display must never appear slow.
      const was=this.lastActive;this.lastActive=null;this.slow=this.fast=0;
      if(was!==null||this.idleSince===null)this.idleSince=now;
      const quiet=this.idleSince!==null&&now-this.idleSince>=this.idleReset;
      if(quiet){
        this.ema=null; // clear stale EMA even when already at full quality
        if(this.resume&&this.motion===null){const rest=this.restRatio();if(rest>this.ratioValue+.01){this.motion=this.ratioValue;this.ratioValue=rest;this.idleRestores++;return rest;}return null;}
        if(this.resume)return null;
        if(this.ratioValue<this.max&&now-this.lastChange>=this.downCooldown){
          const reset=this.adjust(this.max,now);if(reset!==null)this.idleRestores++;return reset;
        }
      }
      return null;
    }
    this.activeFrames++;
    if(this.motion!==null){this.ratioValue=this.motion;this.motion=null;this.idleSince=null;this.ema=null;this.slow=this.fast=0;this.lastActive=null;return this.ratioValue;}
    if(this.idleSince!==null&&now-this.idleSince>=this.idleReset){this.ema=null;this.slow=this.fast=0;}
    this.idleSince=null;
    const prev=this.lastActive;this.lastActive=now;
    if(prev===null)return null;
    const observed=now-prev;
    if(observed<=0||observed>1000){this.invalidGaps++;this.ema=null;this.slow=this.fast=0;return null;}
    const dt=Math.min(250,observed);this.n++;if(this.ema===null)this.since=0;this.ema=this.ema===null?dt:this.ema*.82+dt*.18;if(++this.since>=6)this.cost=this.ema/this.ratioValue**2;
    const budget=1000/this.target;
    if(this.ema>budget*1.17){this.slow++;this.fast=0;}
    else if(this.ema<budget*.82){this.fast++;this.slow=0;}
    else{this.slow=Math.max(0,this.slow-1);this.fast=Math.max(0,this.fast-1);}
    if(this.slow>=10&&now-this.lastChange>=this.downCooldown)return this.adjust(this.ratioValue-this.max*.10,now);
    if(this.fast>=80&&now-this.lastChange>=this.upCooldown)return this.adjust(this.ratioValue+this.max*.07,now);
    return null;
  }
  private idleSince:number|null=null;
}
