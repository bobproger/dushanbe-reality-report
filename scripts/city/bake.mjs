// bake.mjs DIR : writes DIR/bake_in.bin for bake.c (water, round things, boxes, tree crowns, start points)
import fs from 'node:fs';const D=process.argv[2],P=JSON.parse(fs.readFileSync(D+'/plan.json')),X=JSON.parse(fs.readFileSync(D+'/extra.json'));const o=[];
o.push(X.water.length);for(const w of X.water){o.push(w.p.length);for(const q of w.p)o.push(q[0],q[1]);}
const R={lampStreet:.2,lampRudaki:.24,lampPark:.16,lampClassic:.22,signal:.2,bin:.3,lotus:.3},round=[],box=[],KT={fruit:0,plane:6};
for(const p of[...P.props,...X.props]){if(p[0]==='bench')box.push([p[1],p[3],.95,.36,p[4]]);else round.push([p[1],p[3],R[p[0]]??.25]);}
const trees=[...P.trees,...X.trees.map(t=>[t[0],t[1],t[3]??6,t[4]??2,KT[t[2]]??0])];for(const t of trees)round.push([t[0],t[1],Math.min(.34,.12+t[2]*.014)]);// parked cars are not in the grid: the player can take them away, the game keeps them as moving obstacles

o.push(round.length);for(const r of round)o.push(...r);o.push(box.length);for(const b of box)o.push(...b);o.push(trees.length);for(const t of trees)o.push(t[0],t[1],t[2],t[3]);
const sd=[];for(const r of P.roads)for(const q of r.p)sd.push(q[0],q[1]);o.push(sd.length/2,...sd);/* the decks over the water are ground, not water */const br=[...P.ground.bridge,...P.ground.bwalk];o.push(br.length);for(const g of br){o.push(g[0].length);for(const q of g[0])o.push(q[0],q[1]);}fs.writeFileSync(D+'/bake_in.bin',Buffer.from(new Float32Array(o).buffer));console.log('round',round.length,'boxes',box.length,'trees',trees.length);
