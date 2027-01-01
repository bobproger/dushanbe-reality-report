/** One KTX2/Basis transcoder (worker pool) for every compressed asset of the page. */
import * as T from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
let loader:KTX2Loader|null=null;
export function sharedKtx2(base:string,renderer:T.WebGLRenderer){if(!loader)loader=new KTX2Loader().setTranscoderPath(base+'basis_stage14/').setWorkerLimit(Math.max(1,Math.min(3,(navigator.hardwareConcurrency||4)-1))).detectSupport(renderer);return loader;}
/** Frees the WASM workers once the map is assembled. */
export function releaseKtx2(){loader?.dispose();loader=null;}
