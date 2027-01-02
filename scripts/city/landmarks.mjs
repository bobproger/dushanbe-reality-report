/** every recognisable place of the city */
import * as A from './lm_a.mjs';import * as B from './lm_b.mjs';import * as C from './lm_c.mjs';import * as D from './lm_d.mjs';import * as E from './lm_e.mjs';
const skip=new Set(['W','flag','lamp','figure','model']);export const LANDMARKS={};for(const m of[A,B,C,D,E])for(const[n,f]of Object.entries(m))if(typeof f==='function'&&!skip.has(n))LANDMARKS[n]={build:f};
