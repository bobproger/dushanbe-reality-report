/** Mobile visual detail and renderer workload are independent. No scene changes
 * to root coordinates, mesh data, user vehicle, or near landmark geometry.
 * Protected near geometry + bounded error gate for authored index tiers. */
export const HYBRID_POLICY=Object.freeze({
 /** Stage35: canvas size per CSS pixel; the scene itself starts at maxPixelRatio and moves between minRasterFactor and this */
 outputPixelRatio:2,maxPixelRatio:1.25, minRasterFactor:.55,targetFps:30,maxAnisotropy:8,
 normalShadow:'verified frozenSun ground atlas; no dynamic shadow pass',
 nearVegetationM:42,cellMeters:32,modelChunkM:9,staticChunkM:18,
 maxProjectedErrorPX:2.0, hysteresisM:9,
});
export type TierErrors=[number,number,number];
export function hybridQualityChoice(quality:string|null){return quality==='hybrid'||quality==='hybrid2k';}
export function hybridDistances(id:number):[number,number,number]{
 // First threshold preserves all significant close silhouettes. The user
 // supplied Somoni remains full at considerably greater range than plain blocks.
 if(id===1375034135)return [175,215,300];
 if(id===528417503)return [80,150,235];
 if(id===528417507)return [65,115,190];
 return [40,76,135];
}
/** Distance -> maximum candidate tier, then test actual per-model manifest bound
 * in current internal render pixels. Hysteresis never bypasses protected near
 * range or the pixel error cap. Unknown data fail to source geometry. */
export function hybridModelTier(id:number,d:number,last:number,errorM:TierErrors,screenHeight:number,fov:number):number {
 const ds=hybridDistances(id);if(!Number.isFinite(d)||d<ds[0]||!Number.isFinite(screenHeight)||screenHeight<=0||!Number.isFinite(fov)||fov<=0||fov>=160||!Array.isArray(errorM)||errorM.length!==3||errorM.some(n=>!Number.isFinite(n)||n<0))return 0;
 let desired=d>=ds[2]?3:d>=ds[1]?2:1;
 // Keep previous tier for a bounded range before degrading; immediately improve
 // if camera approaches protected threshold or error exceeds cap.
 if(desired>last&&last>=0&&last<=2&&d<ds[last]+HYBRID_POLICY.hysteresisM)desired=last;
 const focal=screenHeight/(2*Math.tan(fov*Math.PI/360));
 while(desired>0&&errorM[desired-1]*focal/Math.max(d,1)>HYBRID_POLICY.maxProjectedErrorPX)desired--;
 return desired;
}
export function hybridTreeRatio(detail:'foliage'|'branch'|'flower'|'trunk',d:number){
 // Retain exact near cards. At long range preserve a nonzero foliage prefix;
 // branch/flower internals may reduce, trunks never removed within frustum.
 if(detail==='foliage')return d<42?1:d<85?.66:d<155?.35:.20;
 if(detail==='branch')return d<42?1:d<85?.54:d<155?.18:0;
 if(detail==='flower')return d<32?1:d<65?.45:d<105?.14:0;
 return 1;
}
