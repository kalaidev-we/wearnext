import { type TShirtConfig as Config, type SeamLine } from '../data/customization';

export const startLine:SeamLine=[.50,.50,.50];
export const tones=['#F26522','#10233f'];
export function choices(c:Config) {
  return c.pocket??(c.collarStyle==='hood'?'pouch':c.collarStyle.startsWith('shirt-')?'left':'none');
}
type Props={c:Config; patch:(v:Partial<Config>)=>void; tab:string};
const chip='rounded-xl border border-slate-200 p-2 text-xs cursor-pointer capitalize aria-pressed:bg-[#0B1F3A] aria-pressed:text-white';
export function Tailoring({c,patch,tab}:Props){
  const pocket=choices(c);
  const color=(label:string,value:string,change:(v:string)=>void)=>
    <label className="flex items-center justify-between text-sm">{label}<input type="color" className="w-14 cursor-pointer" value={value} onChange={e=>change(e.target.value)}/></label>;
  if(tab==='pockets') return <div className="space-y-4">
    <h2 className="font-serif text-2xl">Pocket construction</h2>
    <div className="grid grid-cols-2 gap-2">{(['none','left','right','double','pouch'] as const).map(p=>
      <button key={p} className={chip} aria-pressed={p===pocket} onClick={()=>patch({pocket:p})}>{p==='pouch'?'Split pouch':p}</button>)}</div>
    {pocket!=='none'&&<>
      {pocket!=='pouch'&&<div className="grid grid-cols-3 gap-2">{(['square','point','flap'] as const).map(shape=>
        <button key={shape} className={chip} aria-pressed={(c.pocketShape??'square')===shape} onClick={()=>patch({pocketShape:shape})}>{shape}</button>)}</div>}
      <label className="block text-sm">Size · {Math.round((c.pocketScale??1)*100)}%
        <input className="w-full accent-orange-500" type="range" min=".7" max="1.2" step=".05" value={c.pocketScale??1} onChange={e=>patch({pocketScale:+e.target.value})}/></label>
      {color('Pocket fabric',c.pocketColor??c.bodyColor,pocketColor=>patch({pocketColor}))}
      <button className={chip} onClick={()=>patch({pocketColor:undefined})}>Match body</button>
    </>}
  </div>;
  const cuts=c.cuts??[];
  const spec=c.spec??{};
  if(tab==='cuts') return <div className="space-y-4">
    <h2 className="font-serif text-2xl">Cut &amp; Sew</h2>
    <p className="text-xs">Choose two or three panels, then select Edit cuts on the preview. Drag the left, centre or right of the seam. Select Done to rotate the model.</p>
    <div className="flex gap-2">{[0,1,2].map(n=><button key={n} className={chip} aria-pressed={cuts.length===n}
      onClick={()=>patch({cuts:n===0?[]:n===1?[startLine]:[[.32,.32,.32],[.68,.68,.68]]})}>{n+1} {n?'panels':'panel'}</button>)}</div>
    {color('Top panel',c.bodyColor,bodyColor=>patch({bodyColor}))}
    {cuts.map((line,i)=><div className="space-y-2 rounded-xl border border-slate-200 p-3" key={i}>
      {color(i===cuts.length-1?'Bottom panel':'Middle panel',(c.panelColors??tones)[i],v=>patch({panelColors:(c.panelColors??tones).map((a,k)=>i===k?v:a)}))}
      {line.map((h,j)=><label key={j} className="flex items-center justify-between text-xs">{['Left','Curve','Right'][j]} · {Math.round(h*100)}%
        <input type="range" className="accent-orange-500" min={cuts[i-1]?.[j]+.04||.03} max={cuts[i+1]?.[j]-.04||.97} step=".01" value={h}
          onChange={e=>patch({cuts:cuts.map((a,k)=>i===k?a.map((v,b)=>j===b?+e.target.value:v) as SeamLine:a)})}/></label>)}
    </div>)}
    <p className="text-xs text-slate-500">Design preview only. Confirm seam allowances and dimensions before cutting.</p>
  </div>;
  const woven=spec.construction==='Woven';
  return <div className="space-y-3">
    <h2 className="font-serif text-2xl">Textile specification</h2>
    <div className="grid grid-cols-2 gap-2">{(['plain','gingham','windowpane','tartan'] as const).map(check=>
      <button key={check} className={chip} aria-pressed={(c.check??'plain')===check} onClick={()=>patch({check})}>{check}</button>)}</div>
    {c.check&&c.check!=='plain'&&<>
      {color('Check yarn',c.checkColor??'#213858',checkColor=>patch({checkColor}))}
      <label className="block text-xs">Pattern repeats across chest · {c.checkSize??16}
        <input className="w-full accent-orange-500" type="range" min="5" max="48" value={c.checkSize??16} onChange={e=>patch({checkSize:+e.target.value})}/></label>
    </>}
    <p className="text-xs text-slate-600">Production notes are saved with the design. Enter mill specifications or leave blank for confirmation.</p>
    <div className="flex gap-2">{['Knit','Woven'].map(construction=><button key={construction} className={chip} aria-pressed={(spec.construction??'Knit')===construction} onClick={()=>patch({spec:{...spec,construction}})}>{construction}</button>)}</div>
    <div className="grid grid-cols-2 gap-2">
      {['Mill pattern code','Fibre blend (%)','Target GSM','Yarn count & unit',...(woven?['Ends per inch','Picks per inch']:['Wales per inch','Courses per inch']),'Usable width (cm)','Shrinkage limit (%)','Finish','Seam allowance (mm)'].map(k=>
        <label key={k} className="text-xs">{k}<input className="mt-1 w-full rounded-lg border border-slate-200 p-2" maxLength={80} value={spec[k]??''} onChange={e=>patch({spec:{...spec,[k]:e.target.value}})}/></label>)}
    </div>
  </div>;
}
