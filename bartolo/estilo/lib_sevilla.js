// Piezas de la Bartonovela (Sevilla): cachorro Bartolo, niños, plaza con la ceiba, lluvia. Extraídas de cap01.html.
const INK=P.navy;
const SKY=`<linearGradient id="storm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A5466"/><stop offset=".55" stop-color="#7C8794"/><stop offset="1" stop-color="#A9B2B4"/></linearGradient>`;

function cachorro(x,y,k,t,o={}){ // Bartolo cachorro: el mismo diseño del logo, sin gorra ni morral, más pequeño
  const sh=o.shake?Math.sin(t*55)*3:0;
  const e=o.triste?'sad':(o.ojos>1.1?'worried':(o.feliz?'happy':'neutral'));
  let g=bartolo(0,0,1,{noCap:true,noBag:true,expr:e}).replace('filter="url(#wob)"','');
  if(o.wet)for(let i=0;i<5;i++){const p=((t*1.2+i/5)%1);g+=`<path d="M${-80+i*45},${-170+p*120} q-6,10 0,14 q6,-4 0,-14 Z" fill="#BFE0F5" opacity="${1-p}"/>`;}
  if(o.shake)g+=`<path d="M-130,-180 q-12,10 0,20 q12,10 0,20 M250,-280 q12,10 0,20 q-12,10 0,20" stroke="#EAF2FF" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>`;
  return `<g transform="translate(${x+sh},${y}) scale(${(o.flip?-k:k)*0.62},${k*0.62})" filter="url(#wob)">${g}</g>`;}
function nino(x,y,k,t,o={}){ // niño sencillo, estilo Bartolo. o: {shirt, size, talk, expr, umbrella, botas, carry, run}
  const skin='#E9BC93',hair='#6B4A33',shirt=o.shirt||'#F4F0E8';let g='';
  const run=o.run?Math.sin(t*16)*22:0;
  g+=limb(`M-14,-120 L${-18-run},-6`,'#3C5A86',22)+limb(`M14,-120 L${18+run},-6`,'#3C5A86',22);
  if(o.botas)g+=`<path d="M${-34-run},-36 h32 v34 h-36 Z" fill="#2E3B32" ${ol(4)}/><path d="M${2+run},-36 h32 v34 h-36 Z" fill="#2E3B32" ${ol(4)}/>`;
  g+=`<path d="M-44,-120 C-48,-190 -40,-232 0,-236 C40,-232 48,-190 44,-120 Z" fill="${shirt}" ${ol()}/>`;
  if(o.carry)g+=cachorro(10,-150,0.62,t,{shake:true,wet:true,ojos:1.2}).replace('filter="url(#wob)"','');
  const armR=o.umbrella?'M34,-215 C60,-230 66,-280 60,-320':(o.carry?'M34,-215 C40,-180 30,-160 10,-160':'M36,-215 C52,-180 54,-150 50,-130');
  g+=limb('M-36,-215 C-52,-180 -54,-150 -50,-130',skin,16)+limb(armR,skin,16);
  if(o.umbrella)g+=`<path d="M60,-320 V-470" stroke="${INK}" stroke-width="6"/><path d="M-110,-460 Q60,-600 230,-460 Q200,-475 170,-460 Q140,-480 115,-460 Q90,-480 60,-460 Q30,-480 5,-460 Q-20,-480 -50,-460 Q-80,-478 -110,-460 Z" fill="#2B2B33" ${ol(5)}/><path d="M60,-470 L50,-560" stroke="${INK}" stroke-width="5"/>`;
  // cabeza
  let h=`<circle cx="0" cy="-290" r="56" fill="${skin}" ${ol()}/>`;
  h+=`<path d="M-58,-296 C-62,-360 62,-364 58,-296 C40,-322 10,-330 -20,-318 C-36,-312 -50,-302 -58,-296 Z" fill="${hair}" ${ol(5)}/>`;
  const e=o.expr||'neutro';
  h+=`<circle cx="-20" cy="-290" r="${e==='sorpresa'?8:6}" fill="${INK}"/><circle cx="20" cy="-290" r="${e==='sorpresa'?8:6}" fill="${INK}"/>`;
  if(e==='preocupado')h+=`<path d="M-32,-310 L-10,-305 M32,-310 L10,-305" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  const open=o.talk?Math.abs(Math.sin(t*16))*10:0;
  h+=open>1?`<ellipse cx="0" cy="-258" rx="10" ry="${3+open}" fill="${INK}"/>`:(e==='feliz'?`<path d="M-14,-262 q14,12 28,0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`:`<path d="M-10,-258 h20" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`);
  h+=`<circle cx="-34" cy="-270" r="8" fill="#E77C7C" opacity=".35"/><circle cx="34" cy="-270" r="8" fill="#E77C7C" opacity=".35"/>`;
  g+=h;
  const bob=o.run?-Math.abs(Math.sin(t*16))*10:0;
  return `<g transform="translate(${x},${y+bob*k}) scale(${o.flip?-k:k},${k})" filter="url(#wob)">${g}</g>`;}
function pancha(x,y,k){let g=`<path d="M-120,-140 C-130,-200 80,-210 110,-150 L120,-60 L-120,-60 Z" fill="#8A5A3B" ${ol()}/>`;
  g+=`<path d="M90,-170 L140,-260 L190,-250 L170,-200 L130,-140 Z" fill="#8A5A3B" ${ol()}/><path d="M140,-260 L150,-290 L160,-262" fill="#8A5A3B" ${ol(4)}/><circle cx="165" cy="-240" r="5" fill="${INK}"/><path d="M120,-240 C100,-220 95,-190 100,-170" stroke="#3A2A20" stroke-width="12" fill="none"/>`;
  g+=limb('M-90,-70 L-95,0','#8A5A3B',18)+limb('M-50,-70 L-50,0','#8A5A3B',18)+limb('M60,-70 L60,0','#8A5A3B',18)+limb('M95,-70 L100,0','#8A5A3B',18)+limb('M-120,-130 Q-160,-110 -150,-60','#3A2A20',12);
  return `<g transform="translate(${x},${y}) scale(${k})" filter="url(#wob)">${g}</g>`;}
function cielo(){return `<rect width="1080" height="1920" fill="url(#storm)"/>`+[[200,300,1.3],[700,240,1.1],[460,430,1]].map(([x,y,k])=>`<g transform="translate(${x},${y}) scale(${k})" opacity=".9"><ellipse rx="190" ry="60" fill="#5B6574"/><ellipse cx="-90" cy="-30" rx="110" ry="54" fill="#66707E"/><ellipse cx="80" cy="-36" rx="130" ry="58" fill="#66707E"/></g>`).join('');}
function casita(x,y,w,h,wall,roof){return `<g filter="url(#wob)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wall}" ${ol(3)}/><path d="M${x-8},${y} L${x+w/2},${y-h*0.35} L${x+w+8},${y} Z" fill="${roof}" ${ol(3)}/><rect x="${x+w*0.4}" y="${y+h*0.45}" width="${w*0.2}" height="${h*0.55}" fill="#B53A2E"/></g>`;}
function plaza(t){let g=`<rect width="1080" height="1920" fill="url(#storm)"/>`;
  // casas del marco de la plaza (teja, puertas rojas)
  const C=[[-20,980,260,'#F4F0E8'],[230,1000,220,'#F4F0E8'],[440,990,200,'#EED98A'],[630,1000,250,'#F4F0E8'],[870,985,240,'#F4F0E8']];
  C.forEach(([x,y,w,c])=>{g+=`<g filter="url(#wob)"><rect x="${x}" y="${y}" width="${w}" height="${1380-y}" fill="${c}" ${ol(4)}/><path d="M${x-14},${y} L${x+w+14},${y} L${x+w},${y-60} L${x},${y-60} Z" fill="#9C4A36" ${ol(4)}/><rect x="${x}" y="1330" width="${w}" height="50" fill="#B53A2E"/><rect x="${x+w*0.2}" y="${y+120}" width="${w*0.22}" height="${1330-y-120}" fill="#B53A2E" ${ol(3)}/><rect x="${x+w*0.6}" y="${y+120}" width="${w*0.22}" height="90" fill="#B53A2E" ${ol(3)}/></g>`;});
  g+=`<rect x="0" y="1380" width="1080" height="540" fill="#B9AE9C"/><path d="M0,1380 H1080" ${ol(4)}/>`;
  g+=pancha(930,1470,0.7)+`<path d="M900,1420 L870,1380" stroke="#6B4A33" stroke-width="4"/>`;
  g+=`<g filter="url(#wob)"><rect x="80" y="1400" width="120" height="90" fill="#E3C23A" ${ol(4)}/><path d="M50,1400 L230,1400 L200,1360 L80,1360 Z" fill="#3A7ACC" ${ol(4)}/></g>`;
  // la ceiba: tronco con raíces tablares y copa enorme
  let c=`<g filter="url(#wob)"><path d="M460,1460 C480,1300 490,1150 500,1000 L580,1000 C590,1150 600,1300 640,1460 C600,1440 560,1450 540,1470 C520,1450 490,1440 460,1460 Z" fill="#8E8070" ${ol(6)}/>`;
  c+=`<path d="M420,1470 C460,1440 480,1420 490,1380 M680,1470 C640,1440 620,1420 610,1380" stroke="#6E6254" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  c+=`<path d="M520,1020 C460,920 360,860 240,830 M560,1020 C620,920 720,860 860,840 M540,1000 C540,900 520,820 500,740" stroke="#7A6E60" stroke-width="22" fill="none" stroke-linecap="round"/></g>`;
  const sway=Math.sin(t*1.5)*6;
  [[540,700,330,170,'#3F7E3A'],[300,800,220,130,'#4C8E44'],[800,790,240,140,'#4C8E44'],[420,640,210,120,'#5AA050'],[680,640,220,130,'#5AA050'],[540,560,220,110,'#66AC5A'],[190,860,150,90,'#3F7E3A'],[900,850,160,90,'#3F7E3A']].forEach(([x,y,rx,ry,col])=>c+=`<ellipse cx="${x+sway}" cy="${y}" rx="${rx}" ry="${ry}" fill="${col}" ${ol(5)}/>`);
  g+=c;
  // bombillas de colores
  const BC=['#FFD25A','#F25C54','#4FA3E0','#7BD36A','#F7A1C4'];
  for(const [y0,ph] of [[420,0],[520,1.2]]){let p=`M-20,${y0}`;for(let x=0;x<=1100;x+=20){p+=` L${x},${y0+Math.sin(x/1100*Math.PI)*70+Math.sin(t*2+ph+x/200)*6}`;}
    g+=`<path d="${p}" stroke="${INK}" stroke-width="3" fill="none"/>`;for(let i=0;i<11;i++){const x=40+i*100,yy=y0+Math.sin(x/1100*Math.PI)*70+Math.sin(t*2+ph+x/200)*6;g+=`<path d="M${x},${yy} v10" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="${yy+24}" rx="11" ry="15" fill="${BC[i%5]}" ${ol(3)}/>`;}}
  return g;}
function lluvia(t,op=.6){return rain(t,110,0,1920,op);}
function flashAt2(t,ts){let f=0;for(const a of ts){const d=t-a;if(d>=0&&d<0.35)f=Math.max(f,d<0.06?1:1-(d-0.06)/0.29);}return f;}