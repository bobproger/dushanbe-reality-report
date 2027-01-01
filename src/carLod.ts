/**
 * Stage 34 distance tiers for the user-supplied minibus: index-only, same vertices, normals, UVs and materials.
 * The camera inside or within 1.2 m of the body always sees the original mesh. LOW/HYBRID only; ?carLod=0 disables it.
 */
import * as T from 'three';
export class CarLod{
 readonly info={tier:0,bodyTriangles:0};private box=new T.Box3();private local=new T.Vector3();private tier=-1;
 private constructor(private car:T.Object3D,private sets:{mesh:T.Mesh,levels:T.BufferGeometry[]}[]){const inv=new T.Matrix4();car.updateWorldMatrix(true,true);inv.copy(car.matrixWorld).invert();for(const s of sets){const g=s.levels[0];if(!g.boundingBox)g.computeBoundingBox();this.box.union(g.boundingBox!.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,s.mesh.matrixWorld)));}}
 static async load(base:string,gltf:any,car:T.Object3D):Promise<CarLod|null>{
  try{const [m,bin]=await Promise.all([fetch(base+'gameplay/minibus_lod34.json').then(r=>{if(!r.ok)throw Error('manifest');return r.json();}),fetch(base+'gameplay/minibus_lod34.bin').then(r=>{if(!r.ok)throw Error('data');return r.arrayBuffer();})]);
   if(m.schema!=='dusti-car-lod-v1'||bin.byteLength!==m.bytes)throw Error('unexpected data');
   if(globalThis.crypto?.subtle){const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bin)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==m.sha256)throw Error('SHA mismatch');}
   const sets:{mesh:T.Mesh,levels:T.BufferGeometry[]}[]=[];gltf.scene.traverse((o:any)=>{const a=o.isMesh&&gltf.parser.associations.get(o),p=a&&m.primitives.find((v:any)=>v.mesh===a.meshes&&v.primitive===(a.primitives??0));if(!p)return;const full=o.geometry as T.BufferGeometry;if(full.index?.count!==p.original)throw Error('primitive mismatch');
    if(!full.boundingBox)full.computeBoundingBox();if(!full.boundingSphere)full.computeBoundingSphere();
    sets.push({mesh:o,levels:[full,...p.tiers.map((t:any)=>{const g=new T.BufferGeometry();for(const [k,v] of Object.entries(full.attributes))g.setAttribute(k,v as T.BufferAttribute);g.setIndex(new T.BufferAttribute(new Uint32Array(bin,t.offset,t.count),1));g.boundingBox=full.boundingBox;g.boundingSphere=full.boundingSphere;return g;})]});});
   if(sets.length!==m.primitives.length)throw Error('body not found');return new CarLod(car,sets);
  }catch(e){console.warn('Minibus distance tiers unavailable, original mesh kept',e);return null;}
 }
 /** 2 mm tier from 1.2 m, 4 mm tier from 3.5 m: about one screen pixel on a phone. Glass always keeps its original mesh. */
 update(camera:T.Camera){const d=this.box.distanceToPoint(this.car.worldToLocal(this.local.copy(camera.position))),next=d<(this.tier===0?1.2:1.05)?0:d<(this.tier===2?3.3:3.5)?1:2;if(next===this.tier)return;this.tier=next;let n=0;for(const s of this.sets){s.mesh.geometry=s.levels[Math.min(next,s.levels.length-1)];n+=s.mesh.geometry.index!.count/3;}this.info.tier=next;this.info.bodyTriangles=n;}
}
