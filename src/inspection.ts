import * as T from 'three';
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js';

type P=[number,number];
type F={id:number;osmType:string;type:string;points:P[]|P;tags:Record<string,string>;height?:number;heightSource?:string};
type Manual={name:string;address?:string;floors?:string;media?:number;note:string;official?:string;verifiedBy:string;};
const MANUAL:Record<number,Manual>={
 1092558950:{name:'Административное здание (без подтверждённого названия)',floors:'2 (2ГИС)',media:0,note:'Координатное соответствие контура подтверждено. Фото и адрес отсутствуют. Высота 6,4 м оценочная, фасад не показан: нет снимка.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; исходный OSM контур'},
 1375050315:{name:'Государственное учреждение · ул. Джалола Икроми, 8',address:'ул. Джалола Икроми, 8',floors:'4 (2ГИС)',media:0,note:'Координатное соответствие контура и адреса подтверждено. Фото отсутствуют. Высота 12,8 м оценочная, фасад не показан: нет снимка.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; исходный OSM контур'},
 793219318:{name:'Государственное учреждение (без подтверждённого названия)',floors:'3 (2ГИС)',media:0,note:'Совпадение координат отдельного контура подтверждено. Фотографий и адреса нет. Высота модели оценка 9.6 м, фасад не показан: нет снимка.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; исходный OSM контур'},
 1092558944:{name:'Административное здание (без подтверждённого названия)',floors:'2 (2ГИС)',media:0,note:'Совпадение координат отдельного контура подтверждено. Фотографий и адреса нет. Высота модели оценка 6.4 м, фасад не показан: нет снимка.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; исходный OSM контур'},
 1092558946:{name:'Административное здание (без подтверждённого названия)',floors:'1 (2ГИС)',media:0,note:'Совпадение координат отдельного контура подтверждено. Фотографий и адреса нет. Высота модели оценка 3.2 м, фасад не показан: нет снимка.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; исходный OSM контур'},
 1092558947:{name:'Административное здание (без подтверждённого названия)',floors:'1 (2ГИС)',media:0,note:'Совпадение координат отдельного контура подтверждено. Фотографий и адреса нет. Высота модели оценка 3.2 м, фасад не показан: нет снимка.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; исходный OSM контур'},
 793219316:{name:'Государственное учреждение (без подтверждённого названия)',floors:'3 (2ГИС)',media:0,note:'Фасад по уличному снимку с улицы Икроми от 07.01.2020 (Mapillary, CC BY-SA): красная штукатурка, высокие белые полосы окон, белый карниз. Видна только часть фасада; высота 12,6 м оценена по снимку.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; OSM контур'},
 1375050314:{name:'Административное здание «Умный город» · ул. Джалола Икроми, 4',address:'ул. Джалола Икроми, 4',floors:'4 (2ГИС)',media:0,note:'Карточка 2ГИС подтверждает адрес и четыре этажа, фотографии отсутствуют. Фасад реконструирован по публичным фотографиям открытия административного здания «Умный город» в июне 2025 и странице архитектора; идентификация подтверждена по месту, не обмер. Высота оценочная.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; OSM контур; Mino Design и публичная фотография открытия',official:'https://mino.tj/en/biz/sue-smart-city-dushanbe'},
  1092558945:{name:'Административное здание (без подтверждённого названия)',floors:'2 (2ГИС)',media:0,note:'Координатное соответствие карточки 2ГИС подтверждено. Фотографий нет. Высота 6,4 м оценочная (2×3,2), фасад не показан: нет снимка.',verifiedBy:'Координатная проверка карточки 2ГИС; OSM контур'},
  1375034135:{name:'Памятник Исмоили Сомони',media:62,note:'Карточка 2ГИС: 62 фото и видео. Архитектурная высота около 43 м и фигура около 13 м — оценки опубликованных источников, не обмер. Арка и львы — по пользовательской модели Somoni-game.glb; фигура отдельно заменена на новейшую предоставленную пользователем скульптуру, с равномерным масштабом и точной посадкой на постамент; основание адаптировано к контуру OSM. Локальный уровень площади выровнен как реконструкционная оценка. Это не геодезический обмер.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; официальный туризм',official:'https://traveltajikistan.tj/en/monument-of-ismoil-somoni/'},
  528417503:{name:'Национальная библиотека Таджикистана',address:'ул. Техрон, 5',floors:'8 (карточка 2ГИС); официальные блоки 9/6/6/4',note:'Модель заново построена по трём фото марта и апреля 2026 года и снимку входа конца 2025 года. По фото: два крыла высотой около 34 м, середина около 49 м, портал с колоннами, круглые башенки, три лестницы и голубые каскады. Размеры оценочные, не обмер. Задней стороны нет ни на одном фото: там только ряды окон.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС и официальный источник библиотеки',official:'https://kmt.tj/ru/istoriya-biblioteka/'},
  1069549958:{name:'Служба связи — боковая башня',address:'пр. Рудаки, 57 (комплекс)',floors:'26 (OSM); карточка комплекса 30',media:12,note:'Модель построена по фото 2018–2026 годов: синее стекло между светлыми полосами, перемычки между башнями, ажурные экраны. Высота оценочная: боковые башни около 99 м, средняя около 122 м без купола. Стороны, которых нет на фото, повторяют видимые.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; этажи части здания — OSM',official:'https://khovar.tj/rus/2015/04/nachalo-stroitelstva-novogo-kompleksa-administrativnyh-zdanij-sluzhby-svyazi-pri-pravitelstve-rt/'},
  1069549959:{name:'Служба связи — боковая башня',address:'пр. Рудаки, 57 (комплекс)',floors:'26 (OSM); карточка комплекса 30',media:12,note:'Модель построена по фото 2018–2026 годов: синее стекло между светлыми полосами, перемычки между башнями, ажурные экраны. Высота оценочная: боковые башни около 99 м, средняя около 122 м без купола. Стороны, которых нет на фото, повторяют видимые.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; этажи части здания — OSM'},
  1069549960:{name:'Служба связи — центральная башня',address:'пр. Рудаки, 57 (комплекс)',floors:'30 (2ГИС и OSM)',media:12,note:'Модель построена по фото 2018–2026 годов: синее стекло между светлыми полосами, перемычки между башнями, ажурные экраны. Высота оценочная: боковые башни около 99 м, средняя около 122 м без купола. Стороны, которых нет на фото, повторяют видимые.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; OSM'},
  1069827450:{name:'Служба связи — общий подиум',address:'пр. Рудаки, 57 (комплекс)',floors:'3 (OSM; карточка комплекса 30)',media:12,note:'Модель построена по фото января 2024 года и ночному кадру с проспекта: закруглённый портал с куполом, арочные окна, золотая надпись. Размеры оценочные.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; этажи подиума — OSM'},
  592240464:{name:'Административное здание · пр. Рудаки, 53',address:'пр. Рудаки, 53 (вероятное соответствие)',floors:'4 (карточка 2ГИС)',media:2,note:'Отдельное южное административное здание; OSM называет его Министерством связи. По карте 2ГИС и соседнему положению — вероятное соответствие Рудаки, 53, не точный обмер. Высота модели 12,8 м (4×3,2 м). Фото 11.11.2025: светло-бежевый фасад, тёмные горизонтальные оконные полосы, вертикальные простенки, остеклённый первый этаж.',verifiedBy:'Ручной просмотр карточки 2ГИС; визуальное сопоставление контура с OSM, вероятностное'},
  1375030279:{name:'Новый парламент Таджикистана',address:'пр. Рудаки, 56',floors:'10 (2ГИС и OSM)',media:38,note:'Модель построена по фото 2024–2026 годов: белый гранит, портик с колоннами, резной фриз, синий купол. Высота с куполом 70 м — официальная. В квадрат 500×500 м входит только часть здания.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; официальный источник МИД',official:'https://www.mfa.tj/ru/berlin/view/6291/parlament'},
  528417507:{name:'Правительство города Душанбе (исторический парламент)',address:'пр. Рудаки, 42',floors:'3 (2ГИС)',media:11,note:'Фасад исправлен по фото июня 2019 и января 2024 года: красные стены, белые пилястры, портик с шестью колоннами, крыло вдоль проспекта. Карточка 2ГИС: текущее название Правительство города Душанбе, три этажа.',verifiedBy:'Ручная проверка координат и карточки 2ГИС, открыто 3 фото; OSM историческое название'},
  592230691:{name:'Исполнительный орган государственной власти города Душанбе',address:'пр. Рудаки, 40',floors:'9 (карточка 2ГИС всего здания); 2 (OSM низкое крыло)',note:'Ховар (2022): бывшее ЦСИ предоставлено мэрии. Карточка 2ГИС подтверждена, однако в квадрат входит только низкий фрагмент контура OSM; девять этажей не применены ко всему низкому крылу без уточнения границ. Фасад по фото: розово-красный подиум с белыми вертикальными простенками и тёмным остеклением первого этажа.',verifiedBy:'Ручная проверка координат и карточки 2ГИС; Ховар (2022); OSM старое название'},
  592240462:{name:'Жилой дом · пр. Рудаки, 57/1',address:'пр. Рудаки, 57/1',floors:'22 (2ГИС); 15 (OSM — расхождение)',note:'Карточка 2ГИС: жилой дом, один подъезд, 190 квартир. По фотографии от 18.04.2026: тёмный тёплый серо-коричневый фасад, прямоугольные окна, белая вертикальная декоративная полоса, кондиционеры, витрины. Принято 70,4 м (22×3,2 м), оценка, не измерение.',verifiedBy:'Ручное визуальное изучение карточки и фото 2ГИС; координатное сопоставление OSM'},
  592240463:{name:'Жилой дом · пр. Рудаки, 55/1',address:'пр. Рудаки, 55/1',floors:'12 (2ГИС); 9 (OSM — расхождение)',media:1,note:'2ГИС: жилой дом, четыре подъезда, одна фотография. OSM: Пойтахт 80, 9 этажей, адрес 55. В модели для данного участка принято 12 этажей × 3,2 м = 38,4 м; это оценка, не измеренная высота. В целом Пойтахт-80 состоит из 7 разновысотных секций; показанная геометрия не означает, что все секции имеют 12 этажей. Фасад по фотографии 2ГИС от 18.04.2026: тёплый светлый верх, закруглённые балконы с белыми балюстрадами, часть закрытых зелёным остеклением, кондиционеры; коричневые нижние этажи с тёмными поясами и арками. Реконструкция приближённая.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; сопоставление координат OSM'},
  520892162:{name:'Парк Рудаки',media:55,note:'Карточка 2ГИС: 55 фото и видео. В сцене только участок парка внутри границ, деревья по картографическим рядам и приблизительной высадке.',verifiedBy:'Ручное визуальное изучение карточки 2ГИС; OSM-контур'}
};
const modeNames={visual:'Материалы',solid:'Геометрия',wire:'Сетка'} as const;
type Mode=keyof typeof modeNames;
type Setup={scene:T.Scene;renderer:T.WebGLRenderer;camera:T.PerspectiveCamera;controls:OrbitControls;geo:any;groups:Record<string,T.Group>;bGroups:Map<number,T.Group>;overrides:Map<number,T.Group>;level:(x:number,z:number)=>number;render:()=>void;styles:Record<number,{height?:number}>};
const esc=(s:unknown)=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));
function displayName(f:F){return MANUAL[f.id]?.name || f.tags['name:ru'] || f.tags.name || f.tags['name:en'] || (f.tags['building:part']?'Часть здания':'Здание без подтверждённого названия');}
function area(ps:P[]){let a=0;for(let i=0,j=ps.length-1;i<ps.length;j=i++)a+=ps[j][0]*ps[i][1]-ps[i][0]*ps[j][1];return Math.abs(a/2);}
function mid(ps:P[]):P{if(!ps.length)return[0,0];const good=ps.filter((p,i,a)=>i===0||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]);return[good.reduce((s,p)=>s+p[0],0)/good.length,good.reduce((s,p)=>s+p[1],0)/good.length];}
function pInside(x:number,z:number,p:P[]){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;}

export function installInspection(s:Setup){
 const rows:F[]=[...s.geo.buildings,...s.geo.monuments,...s.geo.land.filter((f:F)=>f.id===520892162)];
 const byId=new Map(rows.map(f=>[f.id,f]));
 const select=document.getElementById('inspectSelect') as HTMLSelectElement;
 const panel=document.getElementById('inspectPanel')!;
 const info=document.getElementById('inspectInfo')!;
 const focusBtn=document.getElementById('inspectFocus') as HTMLButtonElement;
 const clearBtn=document.getElementById('inspectClear') as HTMLButtonElement;
 const meshBtn=document.getElementById('inspectToggle') as HTMLButtonElement;
 const modeButtons=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode]'));
 const names=[...rows].sort((a,b)=>Number(!!MANUAL[b.id])-Number(!!MANUAL[a.id])||displayName(a).localeCompare(displayName(b),'ru'));
 select.innerHTML='<option value="">Выбрать объект…</option>'+names.map(f=>'<option value="'+f.id+'">'+esc(displayName(f))+' · '+f.id+'</option>').join('');
 const gray=new T.MeshStandardMaterial({color:0xb7bcc2,roughness:.93,metalness:0});
 const grayLand=new T.MeshStandardMaterial({color:0xa5abb0,roughness:.94});
 const darkRoad=new T.MeshStandardMaterial({color:0x727b82,roughness:.93});
 const grayWater=new T.MeshStandardMaterial({color:0x9aafb8,roughness:.9});
 const wireMaterial=new T.MeshBasicMaterial({color:0x23799b,wireframe:true,transparent:true,opacity:.86});
 const wireLand=new T.MeshBasicMaterial({color:0x7e9199,wireframe:true,transparent:true,opacity:.48});
 const outlineMat=new T.LineBasicMaterial({color:0x10e9ff,depthTest:false,transparent:true,opacity:1});
 const outline=new T.Group();outline.name='inspection-footprint';outline.renderOrder=999;s.scene.add(outline);
 let original=new Map<T.Mesh,T.Material|T.Material[]>(), originalVis:Map<T.Group,boolean>=new Map();
 const originalBackground=s.scene.background,originalEnvironment=s.scene.environment;
 let selected:number|null=null,mode:Mode='visual',open=false;
 function displayMode(next:Mode){
  mode=next;
  if(next==='visual'){
   for(const [m,mat] of original)m.material=mat;
   original.clear();for(const [g,v] of originalVis)g.visible=v;originalVis.clear();
   s.scene.background=originalBackground;s.scene.environment=originalEnvironment;
  }else{
   if(original.size===0){for(const k of Object.keys(s.groups)){
    const group=s.groups[k];
    if(group===s.groups.trees||group===s.groups.details)originalVis.set(group,group.visible);
    group.traverse((o:any)=>{if(o.isMesh)original.set(o,o.material);});
   }}
   for(const [g,v] of originalVis)g.visible=false;
   for(const [m] of original){
    let obj:T.Object3D|null=m,category='';
    while(obj&&obj!==s.scene){if(obj.parent===s.scene){category=obj.name;break;}obj=obj.parent;}
    m.material=next==='wire'?(category==='buildings'||category==='landmarks'?wireMaterial:wireLand):category==='roads'||category==='markings'?darkRoad:category==='water'?grayWater:category==='buildings'||category==='landmarks'?gray:grayLand;
   }
   s.scene.background=new T.Color('#d7e0e7');s.scene.environment=null;
  }
  for(const b of modeButtons)b.classList.toggle('active',b.dataset.mode===mode);
  s.render();return mode;
 }
 function clearOutline(){for(const o of outline.children.slice()){outline.remove(o);if(o instanceof T.Line&&!s.renderer.getContext().isContextLost())o.geometry.dispose();}}
 // The old renderer's dispose listeners refer to the lost GL epoch. Re-create
 // only the tiny transient line geometry before first restored draw, letting
 // obsolete CPU objects be collected without deleting invalid GL handles.
 function restoreOutline(){for(const o of outline.children){if(o instanceof T.Line)o.geometry=o.geometry.clone();}}
 function mark(f:F){clearOutline();let ps:P[];
  if(f.type==='Point'){const [x,z]=f.points as P;ps=Array.from({length:32},(_,i)=>[x+Math.cos(i*Math.PI/16)*1.1,z+Math.sin(i*Math.PI/16)*1.1] as P);}
  else ps=f.points as P[];
  const verts=ps.map(p=>new T.Vector3(p[0],s.level(...p)+.52,p[1]));const line=new T.LineLoop(new T.BufferGeometry().setFromPoints(verts),outlineMat);line.renderOrder=1000;outline.add(line);
 }
 function actualGroup(id:number){return s.overrides.get(id)||s.bGroups.get(id);}
 function setSelected(id:number|null,show=true){
  if(id===null||!byId.has(id)){selected=null;select.value='';clearOutline();info.innerHTML='<p>Нажмите здание на карте или выберите объект в списке. Контур подсветится.</p><p class="dim">Размеры и названия OSM не равны обмеру. Карточки 2ГИС используются только как визуальная справка.</p>';focusBtn.disabled=clearBtn.disabled=true;s.render();return null;}
  selected=id;const f=byId.get(id)!;const man=MANUAL[id];select.value=String(id);focusBtn.disabled=clearBtn.disabled=false;
  const fromOsm=f.tags['addr:street']?[f.tags['addr:street'],f.tags['addr:housenumber']].filter(Boolean).join(', ')+' (OSM)':undefined;
  const ps=f.type==='Point'?null:f.points as P[];
  const mappedArea=ps?area(ps):undefined;
  const heightText=f.height!=null?f.height.toFixed(1)+' м — '+(f.heightSource?.includes('fallback')?'резервная оценка; фото не заменяют обмер':f.heightSource?.includes('levels')?'число этажей × условные 3,2 м':esc(f.heightSource||'OSM, уточнить исходный тег')):'нет указанной картографической высоты';
  const group=actualGroup(id);let modelHeight:string|undefined;
  if(group){const box=new T.Box3().setFromObject(group);if(!box.isEmpty())modelHeight=(box.max.y-box.min.y).toFixed(1)+' м (геометрия сцены, не обмер)';}
  const nearBoundary=ps?.some(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))>=249.99);
  info.innerHTML='<h3>'+esc(displayName(f))+'</h3><dl>'+
   '<dt>OSM ID</dt><dd><a href="https://www.openstreetmap.org/'+esc(f.osmType)+'/'+id+'" target="_blank" rel="noopener">'+esc(f.osmType)+' '+id+'</a></dd>'+
   '<dt>Адрес</dt><dd>'+esc(man?.address||fromOsm||'не подтверждён')+'</dd>'+
   '<dt>Этажность</dt><dd>'+esc(man?.floors||f.tags['building:levels']||'не подтверждена')+'</dd>'+
   '<dt>Контур</dt><dd>'+ (mappedArea!==undefined?Math.round(mappedArea).toLocaleString('ru-RU')+' м²; '+(ps!.length-1)+' вершин'+(nearBoundary?' · обрезан границей карты':''):'точка OSM')+'</dd>'+
   '<dt>Высота GIS</dt><dd>'+heightText+'</dd>'+
   (modelHeight?'<dt>Модель</dt><dd>'+esc(modelHeight)+'</dd>':'')+
   (man?.media!==undefined?'<dt>2ГИС</dt><dd>'+man.media+' фото и видео (ручной просмотр карточки)</dd>':'')+
   '<dt>Достоверность</dt><dd>'+esc(man?.verifiedBy||(f.tags['name:ru']||f.tags.name?'название и контур из OSM; фасад приближённый':'контур OSM; название и фасад не подтверждены'))+'</dd></dl>'+
   (man?.note?'<p class="dim">'+esc(man.note)+'</p>':'<p class="dim">Архитектура обычного здания процедурно восстановлена. Нельзя считать её точной копией до проверки по реальным фото.</p>')+
   (man?.official?'<p><a href="'+esc(man.official)+'" target="_blank" rel="noopener">Официальный источник</a></p>':'');
  mark(f);if(show&&!open)toggle(true);s.render();return f;
 }
 function focus(id:number=selected!){
  if(!byId.has(id))return false;const f=byId.get(id)!;let box=new T.Box3();
  const obj=actualGroup(id);if(obj)box.setFromObject(obj);
  if(box.isEmpty()){if(f.type==='Point'){const p=f.points as P;box.setFromCenterAndSize(new T.Vector3(p[0],s.level(...p),p[1]),new T.Vector3(3,3,3));}
   else for(const p of f.points as P[]){box.expandByPoint(new T.Vector3(p[0],s.level(...p),p[1]));}}
  const c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3()),dist=Math.max(22,sz.length()*1.18);
  let dir=new T.Vector3(1,.56,.8).normalize();s.camera.position.copy(c).addScaledVector(dir,dist);
  s.controls.target.copy(c);s.controls.update();s.render();return true;
 }
 function toggle(next?:boolean){open=next??!open;panel.hidden=!open;meshBtn.classList.toggle('active',open);if(!open){clearOutline();selected=null;select.value='';setSelected(null,false);}else if(selected!==null)mark(byId.get(selected)!);return open;}
 meshBtn.addEventListener('click',()=>toggle());for(const b of modeButtons)b.addEventListener('click',()=>displayMode(b.dataset.mode as Mode));select.addEventListener('change',()=>setSelected(select.value?Number(select.value):null));focusBtn.addEventListener('click',()=>focus());clearBtn.addEventListener('click',()=>setSelected(null));
 document.getElementById('inspectClose')?.addEventListener('click',()=>toggle(false));
 const pointer=new T.Vector2(),ray=new T.Raycaster();let down:{x:number,y:number,t:number}|null=null;
 const getId=(o:T.Object3D)=>{let x:T.Object3D|null=o;while(x){if(x.userData.osmId!==undefined)return Number(x.userData.osmId);x=x.parent;}return null;};
 function selectable(o:T.Object3D){let x:T.Object3D|null=o;while(x){if(!x.visible)return false;x=x.parent;}return true;}
 const canvas=s.renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{if(e.button===0||e.pointerType==='touch')down={x:e.clientX,y:e.clientY,t:performance.now()};});
 canvas.addEventListener('pointerup',e=>{
  if(!open||!down)return;let old=down;down=null;if(Math.hypot(e.clientX-old.x,e.clientY-old.y)>8||performance.now()-old.t>650)return;
  const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,s.camera);
  const hits=ray.intersectObjects([s.groups.buildings,s.groups.landmarks],true);
  for(const hit of hits){const id=getId(hit.object);if(id!==null&&byId.has(id)&&selectable(hit.object)){setSelected(id);return;}}
  const landHits=ray.intersectObjects([s.groups.terrain,s.groups.land],true);
  for(const hit of landHits){const park=byId.get(520892162);if(park&&pInside(hit.point.x,hit.point.z,park.points as P[])){setSelected(park.id);return;}}
 });
 setSelected(null,false);
 return {setMode:displayMode,select:setSelected,focus,toggle,restoreOutline,features:rows,get mode(){return mode},get selected(){return selected},get open(){return open}};
}
