import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import type {TShirtConfig} from '../data/customization';
import {drawPrint,hasArt,type Prints} from './ArtworkEditor';
import {download} from './studio';
import {tones} from './Tailoring';

// Paths use the original 1536 x 1024 studio photograph. Keep hands and faces outside the masks.
const subjects=[
  {
    chest:[230,318,137,226], shade:90,
    body:'M212 290L262 267L324 267L373 287L365 393L384 557Q312 571 217 564L226 432Z',
    sleeves:'M208 288L160 305L160 418L226 418L221 342ZM374 286L427 306L427 421L363 421L370 340Z',
    collar:'M264 263L274 260L296 289L320 258L331 264L339 312L307 298L304 362L287 362L285 300L260 313Z',
    cuffs:'M173 397L221 410L223 401L175 388ZM370 414L418 403L415 394L368 405Z',
    bottom:'M218 564Q296 569 382 558L386 566L364 579L350 615L358 623L369 604L368 641L379 641L387 705Q333 716 301 708L296 624L294 709Q246 722 207 707L216 648L235 643L231 604L244 620L234 580Z'
  },{
    chest:[534,312,126,133],shade:184,
    body:'M530 295L568 277L624 276L666 293L650 384L665 446Q601 466 526 446L537 381Z',
    sleeves:'M530 285L471 312L471 415L535 415L539 352ZM665 286L713 310L713 415L654 415L657 350Z',
    collar:'M565 269L576 276L598 302L619 274L632 268L647 301L630 314L604 304L588 304L566 311L547 300Z',
    cuffs:'M491 403L532 413L534 401L494 391ZM657 414L703 403L700 391L656 401Z',
    bottom:'M531 449Q600 464 662 447L682 573L663 590L655 620L665 603L666 636L689 632L700 664L668 668L669 681L526 678L525 669L477 663L485 628L507 641L515 635L510 599L521 619L512 575Z'
  },{
    chest:[825,317,138,228],shade:192,
    body:'M814 249L895 276L974 245L962 421L986 599L1008 721Q900 745 789 729L818 428Z',
    sleeves:'M812 240Q783 276 772 469L817 467L830 321ZM975 239Q1003 256 1015 462L969 464L954 316Z',
    collar:'M811 240L834 224Q892 251 949 228L973 238Q955 323 897 337Q843 343 811 240Z',
    cuffs:'M772 469L816 467L817 456L773 458ZM970 464L1014 462L1013 451L969 454Z',
    bottom:'M815 731L883 737L879 902L825 905ZM900 736L970 729L969 901L912 905ZM811 241L834 224Q892 251 949 228L973 238Q955 323 897 337Q843 343 811 241ZM775 471L789 469L789 560L805 614L787 735L758 736ZM1002 466L1014 463L1028 665L1004 670L997 619L1012 587Z'
  },{
    chest:[1158,230,159,184],shade:186,
    body:'M1155 204L1209 178L1263 177L1309 199L1312 326L1320 423Q1232 440 1148 423L1156 329Z',
    sleeves:'M1155 196L1067 203L1067 344L1152 344L1141 285ZM1309 193L1380 203L1380 335L1311 340L1319 271Z',
    collar:'M1204 174L1235 203L1260 169L1275 182L1284 224L1249 210L1235 218L1217 209L1192 226Z',
    cuffs:'M1074 329L1141 345L1143 332L1074 308ZM1310 348L1380 330L1380 304L1310 323Z',
    bottom:'M1149 441L1319 443L1338 533L1324 594L1330 595L1316 900L1246 907L1230 566L1225 908L1157 905L1138 599L1147 586L1135 532Z'
  }
];

export function renderPhoto(canvas:HTMLCanvasElement,img:HTMLImageElement,rows:TShirtConfig[],prints:Prints){
  canvas.width=1536;canvas.height=1024;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(img,0,0);
  const artwork=document.createElement('canvas');
  const front=prints.front.filter(d=>!d.anchor&&hasArt(d));
  if(front.length)drawPrint(artwork,front);
  rows.forEach((c,i)=>{
    const model=subjects[i];
    const [x,y,w,h]=model.chest;
    const offset=[160,468,748,1065][i];
    const width=i===3?325:282;
    const strip=document.createElement('canvas');
    strip.width=width;strip.height=1024;
    const brush=strip.getContext('2d')!;
    const original=ctx.getImageData(offset,0,width,1024);
    brush.translate(-offset,0);
    const fill=(path:string,color:string)=>{
      brush.fillStyle=color;
      brush.fill(new Path2D(path));
    };
    // The cool garment pixels below separate fabric edges from skin and backdrop.
    const top=[256,268,221,165][i], waist=[561,449,730,438][i];
    const bottom=[715,683,904,903][i];
    brush.fillStyle=c.bodyColor;
    brush.fillRect(offset,top,width,waist-top);
    brush.fillStyle=c.bottomColor??'#243450';
    brush.fillRect(offset,waist,width,bottom-waist);
    if(i===2){
      // The scarf tails pass behind the arms and continue below the cuffs.
      fill('M750 230H819L770 381V466H799L816 732H749ZM964 227H1030V685H1002L1018 461L1005 335Z',c.collarColor);
    }
    fill(model.bottom,c.bottomColor??'#243450');
    fill(model.sleeves,c.sleevesColor);
    fill(model.collar,c.collarColor);
    fill(model.cuffs,c.cuffsColor);
    brush.save();
    brush.clip(new Path2D(model.body));
    c.cuts?.forEach(([a,b,d],k)=>{
      const top=y-34,height=h+56;
      brush.beginPath();
      brush.moveTo(x-23,top+a*height);
      brush.quadraticCurveTo(x+w/2,top+b*height,x+w+23,top+d*height);
      brush.lineTo(x+w+23,800);brush.lineTo(x-23,800);brush.closePath();
      brush.fillStyle=(c.panelColors??tones)[k];brush.fill();
    });
    if(front.length)brush.drawImage(artwork,x,y,w,h);
    brush.restore();
    const mask=brush.getImageData(0,0,width,1024).data;
    const pixels=original.data;
    for(let py=top;py<bottom;py++)for(let px=0;px<width;px++){
      const n=4*(py*width+px);
      const r=pixels[n],g=pixels[n+1],b=pixels[n+2];
      const gold=i===0&&py>274&&py<536&&r>190&&g>144&&g-b>45&&r-g<74;
      const white=i===0&&py>285&&py<563&&r>160&&b>=r&&g>150;
      if(!gold&&!white&&b<=r+3)continue;
      const l=.24*r+.65*g+.11*b;
      const dark=i===2&&l<92;
      const band=i===1&&l<100&&py<448;
      const base=gold?199:white?221:dark||band?36:py>=waist?[70,36,29,31][i]:model.shade;
      const shade=Math.min(1.28,Math.max(.32,l/base));
      const scarf=dark&&py<435&&px+offset>765&&px+offset<1019;
      for(let k=0;k<3;k++){
        const channel=scarf?parseInt(c.collarColor.slice(1+2*k,3+2*k),16):mask[n+k];
        pixels[n+k]=channel*shade+Math.max(0,shade-1)*15;
      }
    }
    ctx.putImageData(original,offset,0);
  });
}

const PhotoMesh=lazy(()=>import('./PhotoMesh').then(m=>({default:m.PhotoMesh})));
export function PhotoPreview({rows,prints,scope,index}:{rows:TShirtConfig[];prints:Prints;scope:string;index:number}){
  const [mesh,setMesh]=useState(false);
  const ref=useRef<HTMLCanvasElement>(null);
  const [all,setAll]=useState(scope==='both');
  const [image,setImage]=useState<HTMLImageElement>();
  const [error,setError]=useState(false);
  useEffect(()=>{
    const img=new Image();
    img.onload=()=>setImage(img);img.onerror=()=>setError(true);
    img.src='/assets/school-fit.png';
    return ()=>{img.onload=img.onerror=null};
  },[]);
  useEffect(()=>{
    if(!image||!ref.current)return;
    const canvas=ref.current;
    const id=requestAnimationFrame(()=>{
      renderPhoto(canvas,image,rows,prints);
      if(!all){
        const crop=document.createElement('canvas');
        crop.width=scope==='lower'?738:798;crop.height=1024;
        crop.getContext('2d')!.drawImage(canvas,scope==='lower'?0:-738,0);
        canvas.width=crop.width;canvas.getContext('2d')!.drawImage(crop,0,0);
      }
    });
    return ()=>cancelAnimationFrame(id);
  },[image,rows,prints,scope,all,mesh]);
  return <div className="absolute inset-0 flex flex-col items-center gap-2 p-2 text-center text-xs text-white">
    {!image&&<p>{error?'Photo unavailable. Switch to 3D.':'Loading mockup…'}</p>}
    <button className="rounded-full bg-white/15 px-4 py-2" onClick={()=>setMesh(!mesh)}>{mesh?'Back to photo':'3D photo mesh · Beta'}</button>
    {mesh&&image?<Suspense fallback={<p>Preparing mesh…</p>}><PhotoMesh image={image} rows={rows} prints={prints} index={index}/></Suspense>:<>
    <label className="inline-flex gap-2"><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> Show both age groups</label>
    <canvas ref={ref} className="min-h-0 w-full flex-1 object-contain" aria-label="School uniform front mockup"/>
    <p>Fixed outfits · Colours, panels and front artwork only. Use 3D for fit and placement.</p>
    <button disabled={!image} className="cursor-pointer rounded-full bg-white px-4 py-2 font-semibold text-slate-900" onClick={()=>ref.current?.toBlob(blob=>{if(blob)download(blob,'WearNext-photo.png')})}>Download photo PNG</button></>}
  </div>
}
