import {useState} from 'react';
import {blankPrints, zones, visibleBounds, type Prints, type Design} from './ArtworkEditor';
import {DEFAULT_CONFIG, SLEEVE_OPTIONS, COLLAR_OPTIONS, BUTTON_OPTIONS, LOGO_METHODS, FABRIC_OPTIONS, FIT_OPTIONS, LABEL_OPTIONS, type TShirtConfig} from '../data/customization';

export const original = {config: DEFAULT_CONFIG, prints: blankPrints};
export type Project = typeof original & {roster?:TShirtConfig[];scope?:'lower'|'higher'|'both'};
function slot(c:TShirtConfig){return (c.ageGroup==='higher'?2:0)+(c.student==='girl'?1:0)}
export function uniforms(p:Project){
  const list=p.roster?.slice()??Array.from({length:4},(_,i):TShirtConfig=>({...p.config,ageGroup:i<2?'lower':'higher',student:i%2?'girl':'boy',bottom:'pair'}));
  list[slot(p.config)]=p.config;
  return list;
}
export function switchStudent(p:Project,student:'boy'|'girl',ageGroup:'lower'|'higher',scope=p.scope??'lower'):Project {
  const roster=uniforms(p);
  return {...p,scope,roster,config:{...roster[slot({ ...p.config,student,ageGroup })],student,ageGroup}};
}
type History = {past: Project[]; current: Project; future: Project[]; group?: string; time?: number};

export function useStudio() {
  const [history, set] = useState<History>({past: [], current:original, future:[]});
  function commit(change: (p: Project) => Project, group?: string) {
    const time = performance.now();
    set(h => ({
      past: group && h.group === group && time - (h.time ?? 0) < 500
        ? h.past : [...h.past.slice(-39),h.current],
      current: change(h.current), group, time, future: [],
    }));
  }
  const undo = () => set(h => h.past.length ? {
    past:h.past.slice(0,-1), current:h.past[h.past.length-1], future:[h.current,...h.future]
  } : h);
  const redo = () => set(h => h.future.length ? {
    past:[...h.past,h.current], current:h.future[0], future:h.future.slice(1)
  } : h);
  const setConfig = (fn: (c:TShirtConfig)=>TShirtConfig) => commit(p=>({...p,config:fn(p.config)}));
  const setPrints = (fn: (a:Prints)=>Prints, group?:string) => commit(p=>({...p,prints:fn(p.prints)}), group);
  return { history, commit, undo, redo, setConfig, setPrints };
}

export function download(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

export function serialize(project: Project) {
  return JSON.stringify({version:1,...project}, (k,v)=> k === 'source' || k === 'bounds' ? undefined : v);
}

const validColor = (value: unknown) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const inRange = (v:number, min:number,max:number)=>Number.isFinite(v) && v>=min && v<=max;
export async function restore(json:string): Promise<Project> {
  const project = JSON.parse(json);
  if (project.version !== 1) throw Error();
  if (project.config.sleeveStyle === 'tank') project.config.sleeveStyle = 'sleeveless';
  const config:TShirtConfig = project.config;
  const valid = (options:{id:string}[], value:string)=>options.some(o=>o.id===value);
  if (![config.bodyColor,config.cuffsColor,config.innerColor,config.sleevesColor,config.collarColor].every(validColor)
    || !valid(SLEEVE_OPTIONS,config.sleeveStyle) || !valid(COLLAR_OPTIONS,config.collarStyle)
    || !valid(BUTTON_OPTIONS,config.buttonStyle) || !valid(LOGO_METHODS,config.logoMethod)
    || !valid(FIT_OPTIONS,config.fitStyle) || !valid(FABRIC_OPTIONS,config.fabricId)
    || !LABEL_OPTIONS.includes(config.labelType)) throw Error();
  const {cuts,panelColors,spec}=config;
  if (cuts!==undefined && (!Array.isArray(cuts)||cuts.length>2||cuts.some((line,i)=>
    !Array.isArray(line)||line.length!==3||line.some((v,j)=>!inRange(v,.029,.971)||(i>0&&v-cuts[0][j]<.039))))) throw Error();
  if(panelColors!==undefined && (!Array.isArray(panelColors)||panelColors.length!==2||!panelColors.every(validColor))) throw Error();
  if(spec!==undefined && (!spec||typeof spec!=='object'||Array.isArray(spec)||Object.values(spec).some(v=>typeof v!=='string'||v.length>80))) throw Error();
  if(config.checkSize!==undefined&&!inRange(config.checkSize,5,48))throw Error();
  if(config.pocketScale!==undefined&&!inRange(config.pocketScale,.7,1.2))throw Error();
  for(const value of [config.bottomColor,config.pocketColor,config.checkColor]) if(value!==undefined&&!validColor(value))throw Error();
  if(config.category!==undefined&&(!Number.isInteger(config.category)||!inRange(config.category,0,5))) throw Error();
  if(config.pocket!==undefined&&!['none','left','right','double','pouch'].includes(config.pocket))throw Error();
  if(config.pocketShape!==undefined&&!['square','point','flap'].includes(config.pocketShape))throw Error();
  if(config.check!==undefined&&!['plain','tartan','windowpane','gingham'].includes(config.check))throw Error();
  if(config.bottom!==undefined&&!['pair','shorts','skirt','trousers'].includes(config.bottom))throw Error();
  if(config.ageGroup!==undefined&&!['lower','higher'].includes(config.ageGroup))throw Error();
  if(config.uniform!==undefined&&!['pinafore','chudidhar','standard'].includes(config.uniform))throw Error();
  if(config.pipingColor!==undefined&&!validColor(config.pipingColor))throw Error();
  if(config.threadColor!==undefined&&!validColor(config.threadColor))throw Error();
  if(config.sockColor!==undefined&&!validColor(config.sockColor))throw Error();
  if(config.student!==undefined&&!['boy','girl'].includes(config.student))throw Error();
  if(config.hemColor!==undefined&&!validColor(config.hemColor))throw Error();
  if(config.bottomLength!==undefined&&!inRange(config.bottomLength,-1,1))throw Error();
  if(config.bottomWidth!==undefined&&!inRange(config.bottomWidth,.85,1.12))throw Error();
  if(config.pleats!==undefined&&![0,12,18,24].includes(config.pleats))throw Error();
  const prints = {} as Prints;
  for (const zone of zones) {
    const stack:Design[] = project.prints[zone];
    if (!Array.isArray(stack) || !stack.length || stack.length>100) throw Error();
    for (const d of stack) {
      if (!['text','image'].includes(d.mode) || typeof d.text !== 'string' || d.text.length>32
        || !validColor(d.color) || !['Arial','Impact','Georgia','monospace'].includes(d.font)
        || !inRange(d.x,0,100) || !inRange(d.y,0,100) || !inRange(d.angle,-180,180)
        || !inRange(d.size,8,96) || !inRange(d.opacity,10,100) || typeof d.trim !== 'boolean') throw Error();
      const a=d.anchor;
      if (a!==undefined && (!a || typeof a.piece!=='string'|| !Number.isSafeInteger(a.triangle) || a.triangle<0
        || !Array.isArray(a.weights)||a.weights.length!==3 || !a.weights.every(w=>inRange(w,-.001,1.001)))) throw Error();
      if (d.image) {
        const {data,name} = d.image;
        if (typeof name!=='string' || typeof data!=='string' || !/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(data)) throw Error();
        const source = new Image();
        source.src = data;
        await source.decode();
        d.image = {source,data,name,vector:data.startsWith('data:image/svg'),bounds:visibleBounds(source)};
      }
    }
    prints[zone] = stack;
  }
  if(project.roster){
    if(config.category!==1||!Array.isArray(project.roster)||project.roster.length!==4||!['lower','higher','both'].includes(project.scope))throw Error();
    const roster=await Promise.all(project.roster.map(async(c:TShirtConfig,i:number)=>{
      if(c.category!==1||slot(c)!==i)throw Error();
      return (await restore(serialize({config:c,prints:blankPrints}))).config;
    }));
    return {config,prints,roster,scope:project.scope};
  }
  return {config, prints};
}

export async function localProject(save?:string) {
  return new Promise<string>((resolve,reject)=>{
    const req = indexedDB.open('wearnext-studio',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('projects');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db = req.result;
      const tx=db.transaction('projects',save?'readwrite':'readonly');
      const store=tx.objectStore('projects');
      const action=save ? store.put(save,'latest') : store.get('latest');
      tx.oncomplete=()=>resolve(action.result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
