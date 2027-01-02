// Builds the Android app (the compact city) from the web game.
//   ANDROID_HOME=<sdk with platforms;android-35 and build-tools;35.0.0> node scripts/android/build.mjs [--web-only]
// 1. vite build into android/assets, 2. keeps public/city and the other files the game asks for (android/files.txt, recorded by record.cjs),
// 3. adds licences, loading picture and its text, 4. Gradle -> android/app/build/outputs/apk/release/app-release.apk
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),out=path.join(root,'android/assets'),run=(c,a,cwd=root)=>execFileSync(c,a,{cwd,stdio:'inherit',env:{...process.env,DUSTI_APP:'1'}});
run('npx',['vite','build','--base','./','--outDir',out,'--emptyOutDir','--logLevel','warn']);
const keep=new Set(fs.readFileSync(path.join(root,'android/files.txt'),'utf8').split('\n').filter(Boolean)),seen=new Set(),licences=[];let bytes=0;
const walk=dir=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name),f=path.relative(out,p).split(path.sep).join('/');
 if(e.isDirectory()){walk(p);if(!fs.readdirSync(p).length)fs.rmdirSync(p);continue;}
 if(/LICENSE|CREDITS\.md$/.test(e.name))licences.push([f,fs.readFileSync(p,'utf8')]);
 if(f==='index.html'||f.startsWith('assets/')||f.startsWith('city/')||keep.has(f)){seen.add(f);bytes+=fs.statSync(p).size;}else fs.unlinkSync(p);}};walk(out);
const lost=[...keep].filter(f=>!seen.has(f));if(lost.length)throw Error('Files missing from the build: '+lost.join(', '));
fs.writeFileSync(path.join(out,'licenses.txt'),licences.sort((a,b)=>+/^basis/.test(a[0])-+/^basis/.test(b[0])||(a[0]<b[0]?-1:1)).map(([f,t])=>'===== '+f+'\n\n'+t.trim()+'\n').join('\n'));
fs.copyFileSync(path.join(root,'android/extra/loading.jpg'),path.join(out,'loading.jpg'));
const page=path.join(out,'index.html'),html=fs.readFileSync(page,'utf8'),mark='<span id="loadText">Загрузка города…</span>';if(!html.includes(mark))throw Error('index.html changed: loading text not found');
fs.writeFileSync(page,html.replace(mark,'<b style="font-size:24px">Душанбе</b><br><span id="loadText">Загрузка города…</span>').replace('</style>','#load{background:linear-gradient(#101a2100 40%,#101a21e6),url(loading.jpg) center/cover!important;align-items:end!important;padding-bottom:8vh!important;text-shadow:0 1px 4px #000}</style>'));
console.log('web files',seen.size+2,'size',(bytes/1e6).toFixed(1)+' MB');
if(!process.argv.includes('--web-only')){run('gradle',['-q','testReleaseUnitTest','assembleRelease'],path.join(root,'android'));const apk=path.join(root,'android/app/build/outputs/apk/release/app-release.apk');console.log(apk,(fs.statSync(apk).size/1e6).toFixed(1)+' MB');}
