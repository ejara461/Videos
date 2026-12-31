// Exporta los personajes de sprites_cap06.html como PNG transparentes. Las variantes de un mismo personaje
// (boca abierta, con paraguas, con cuchara...) comparten el mismo encuadre, para poder cambiarlas en el 3D sin saltos.
// La escala sale de la variante base (sin objetos), para que el paraguas o la cuchara no achiquen al personaje.
const {chromium}=require('playwright');const fs=require('fs');
const OUT=process.argv[2], JSONOUT=process.argv[3];
const GRUPOS={rosa:'rosa_sonrisa',joaco:'joaco',teban:'teban',cachorro:'cachorro_triste',tico:'tico',adulto:'adulto',jueza:'jueza',joven_joaco:'joven_joaco',joven_teban:'joven_teban',pancha:'pancha',conductor:'conductor',gloria:'gloria',max:'max',lila:'lila',canela:'canela',michi:'michi',vecina_marta:'vecina_marta',vecina_luz:'vecina_luz'};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:1000},deviceScaleFactor:1});
  await p.goto('file://'+process.cwd()+'/sprites_cap06.html');await p.waitForTimeout(300);
  const list=await p.evaluate(()=>window.SPRITE_LIST),H=await p.evaluate(()=>window.SPRITE_H);
  const bbox=async n=>{await p.evaluate(n=>drawSprite(n),n);return p.evaluate(()=>{const r=document.getElementById('s').getBBox();return {x:r.x,y:r.y,w:r.width,h:r.height};});};
  const grp=n=>{for(const g in GRUPOS)if(n===g||n.startsWith(g+'_'))return g;return n;};
  const boxes={};for(const n of list)boxes[n]=await bbox(n);
  const union={},base={};
  for(const n of list){const g=grp(n),bb=boxes[n];const u=union[g];union[g]=u?{x1:Math.min(u.x1,bb.x),y1:Math.min(u.y1,bb.y),x2:Math.max(u.x2,bb.x+bb.w),y2:Math.max(u.y2,bb.y+bb.h)}:{x1:bb.x,y1:bb.y,x2:bb.x+bb.w,y2:bb.y+bb.h};}
  for(const g in union){const bn=GRUPOS[g]||g;base[g]=-boxes[bn].y;}   // altura de la figura base (pies en y=0)
  const meta={};
  for(const n of list){const g=grp(n),u=union[g],pad=12;
    const vx=u.x1-pad,vy=u.y1-pad,vw=u.x2-u.x1+2*pad,vh=u.y2-u.y1+2*pad;
    const sc=Math.min(1000/vh,1000/vw),W=Math.round(vw*sc),Hh=Math.round(vh*sc);
    await p.evaluate(n=>drawSprite(n),n);await p.setViewportSize({width:W,height:Hh});
    await p.evaluate(([vx,vy,vw,vh,W,Hh])=>{const s=document.getElementById('s');s.setAttribute('viewBox',`${vx} ${vy} ${vw} ${vh}`);s.setAttribute('width',W);s.setAttribute('height',Hh);},[vx,vy,vw,vh,W,Hh]);
    await p.screenshot({path:`${OUT}/${n}.png`,omitBackground:true,clip:{x:0,y:0,width:W,height:Hh}});
    const m=H[GRUPOS[g]||n]/base[g];
    // cx: posición horizontal de los pies (x=0) dentro de la imagen, en metros desde el borde izquierdo
    meta[n]={w:+(vw*m).toFixed(3),h:+(vh*m).toFixed(3),foot:+((vy+vh)*m).toFixed(3),cx:+((-vx)*m).toFixed(3),px:[W,Hh]};
    await p.evaluate(()=>{const s=document.getElementById('s');s.setAttribute('viewBox','-400 -950 800 1000');s.setAttribute('width',800);s.setAttribute('height',1000);});
    await p.setViewportSize({width:800,height:1000});}
  fs.writeFileSync(JSONOUT,JSON.stringify(meta,null,1));await b.close();console.log('ok',list.length);})();
