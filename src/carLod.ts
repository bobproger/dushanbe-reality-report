/**
 * Detail of the user-supplied minibus on phone tiers: index-only, same vertices, normals, UVs and materials.
 * Stage 35: the body is a moving ClusterModel (277 cells, millimetre levels, hidden and averted parts are not drawn), the wheels have four whole
 * levels. Without cluster data the two Stage 34 body tiers are used. Glass always keeps its original mesh. ?carLod=0 disables everything.
 */
import * as T from 'three';
import {ClusterModel} from './clusterModels';
import type {RasterOcclusion} from './rasterOcclusion';
/** distance from the body at which each level stays below about one phone pixel */
const FROM=[1.2,3.5,8,24];
type Part={mesh:T.Mesh,levels:T.BufferGeometry[],body:boolean};
export class CarLod{
 readonly info={tier:0,bodyTriangles:0,wheelTriangles:0,clusters:false,cells:0,visible:0};private box=new T.Box3();private local=new T.Vector3();private tier=-1;private clustered=false;
 private constructor(private car:T.Object3D,private sets:Part[],readonly clusters:ClusterModel|null){const inv=new T.Matrix4();car.updateWorldMatrix(true,true);inv.copy(car.matrixWorld).invert();for(const s of sets){const g=s.levels[0];if(!g.boundingBox)g.computeBoundingBox();this.box.union(g.boundingBox!.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,s.mesh.matrixWorld)));}this.info.clusters=!!clusters;}
 static async load(base:string,gltf:any,car:T.Object3D,clusters:boolean):Promise<CarLod|null>{
  try{const [m,bin]=await Promise.all([fetch(base+'gameplay/minibus_lod34.json').then(r=>{if(!r.ok)throw Error('manifest');return r.json();}),fetch(base+'gameplay/minibus_lod34.bin').then(r=>{if(!r.ok)throw Error('data');return r.arrayBuffer();})]);
   if(m.schema!=='dusti-car-lod-v1'||bin.byteLength!==m.bytes)throw Error('unexpected data');
   if(globalThis.crypto?.subtle){const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bin)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==m.sha256)throw Error('SHA mismatch');}
   const sets:Part[]=[];gltf.scene.traverse((o:any)=>{const a=o.isMesh&&gltf.parser.associations.get(o),p=a&&m.primitives.find((v:any)=>v.mesh===a.meshes&&v.primitive===(a.primitives??0));if(!p)return;const full=o.geometry as T.BufferGeometry;if(full.index?.count!==p.original)throw Error('primitive mismatch');
    if(!full.boundingBox)full.computeBoundingBox();if(!full.boundingSphere)full.computeBoundingSphere();
    sets.push({mesh:o,body:p.mesh===m.primitives[0].mesh,levels:[full,...p.tiers.map((t:any)=>{const g=new T.BufferGeometry();for(const [k,v] of Object.entries(full.attributes))g.setAttribute(k,v as T.BufferAttribute);g.setIndex(new T.BufferAttribute(new Uint32Array(bin,t.offset,t.count),1));g.boundingBox=full.boundingBox;g.boundingSphere=full.boundingSphere;return g;})]});});
   if(sets.length!==m.primitives.length)throw Error('body not found');return new CarLod(car,sets,clusters?await ClusterModel.loadMoving(base,'gameplay/minibus_clusters35.json','car',gltf.scene,gltf.parser):null);
  }catch(e){console.warn('Minibus distance tiers unavailable, original mesh kept',e);return null;}
 }
 update(camera:T.Camera){const d=this.box.distanceToPoint(this.car.worldToLocal(this.local.copy(camera.position)));let next=0;while(next<FROM.length&&d>=FROM[next]*(next<this.tier?.94:1))next++;if(next===this.tier)return;this.tier=next;this.apply();}
 private apply(){let n=0,w=0;for(const s of this.sets){const g=s.levels[Math.min(this.tier,s.levels.length-1)];if(!s.body){s.mesh.geometry=g;w+=g.index!.count/3;}else{if(!this.clustered)s.mesh.geometry=g;n+=g.index!.count/3;}}this.info.tier=this.tier;this.info.bodyTriangles=n;this.info.wheelTriangles=w;}
 /** main view only; restore() gives the whole-mesh tier back to every other pass */
 cluster(camera:T.PerspectiveCamera,planes:T.Plane[],occ:RasterOcclusion|null,height:number){if(!this.clusters||!this.car.visible)return;this.car.updateWorldMatrix(true,true);this.clustered=true;this.clusters.update(camera,planes,occ,height);const s=this.clusters.stat;this.info.bodyTriangles=s.triangles;this.info.cells=s.cells;this.info.visible=s.visible;}
 restore(){if(!this.clustered)return;this.clustered=false;this.clusters!.restore();for(const s of this.sets)if(s.body)s.mesh.geometry=s.levels[Math.min(Math.max(0,this.tier),s.levels.length-1)];}
}
