/* Graphing calculator for the Math whiteboard: home screen, Y=, WINDOW, ZOOM, TRACE, GRAPH, CALC, TABLE, MATH, STAT, MODE */
(function(){
'use strict';
const E=window.MBCalcEngine,H=window.MBCalcHooks||{};
if(!E){console.warn('graphing calculator needs calc.js first');return}
const COLS=26,ROWS=10,SW=320,SH=240,CW=SW/COLS,CHH=SH/ROWS;
const YC=['#1f5bd6','#d62d20','#111111','#118a3d','#e07800','#7a3cff'];
const st={scr:'home',second:false,alpha:false,alock:false,inp:'',cur:0,lines:[],ans:0,last:'',vars:{},angle:'Rad',fmt:{t:'Float',n:9},nfmt:'Normal',
  Y:YC.map(c=>({f:'',on:true,c})),ys:{r:0,cur:0,eq:false},win:{xmin:-10,xmax:10,xscl:1,ymin:-10,ymax:10,yscl:1},ws:{r:0,edit:''},
  tset:{start:0,step:1},ts:{r:0,edit:''},tb:{top:0,r:0,c:0,colOff:0},g:{mode:'view',fi:0,x:0,cx:160,cy:120,calc:null,msg:null,shade:null,inp:null},
  menu:null,err:null,modeSel:{r:0,c:0},lists:{L1:[],L2:[],L3:[],L4:[],L5:[],L6:[]},le:{c:0,r:0,edit:''},note:null};
/* ---------- maths helpers ---------- */
const envOf=X=>({angle:st.angle==='Rad'?'Rad':'Deg',ans:st.ans,vars:X===undefined?st.vars:{...st.vars,X}});
function matchParen(s,i){let d=0;for(let j=i;j<s.length;j++){if(s[j]==='(')d++;else if(s[j]===')'){d--;if(d===0)return j}}return s.length}
function prep(s,depth=0){if(depth>6)throw Error('ERR:NEST');
  s=s.replace(/ᴇ/g,'E').replace(/ nCr /g,'Ｃ').replace(/ nPr /g,'Ｐ');
  let out='',i=0;while(i<s.length){const m=/^Y([1-6])\(/.exec(s.slice(i));if(m){const k=+m[1]-1,j=matchParen(s,i+2),arg=s.slice(i+3,j),f=st.Y[k].f;if(!f)throw Error('ERR:UNDEFINED');
      out+='('+prep(f,depth+1).replace(/X/g,'('+prep(arg,depth+1)+')')+')';i=j+1;continue}
    const m2=/^Y([1-6])/.exec(s.slice(i));if(m2){const f=st.Y[+m2[1]-1].f;if(!f)throw Error('ERR:UNDEFINED');out+='('+prep(f,depth+1)+')';i+=2;continue}
    out+=s[i];i++}
  return out}
function evalStr(s,X){const t=E.parse(prep(s));if(!t)throw Error('ERR:SYNTAX');return E.ev(t,envOf(X))}
function compileY(k){const f=st.Y[k].f;if(!f.trim())return null;try{const t=E.parse(prep(f));if(!t)return null;return x=>{try{return E.ev(t,envOf(x))}catch(e){return NaN}}}catch(e){return null}}
function errName(e){const m=String(e&&e.message||e);if(/^ERR:/.test(m))return m;if(/Syntax/i.test(m))return'ERR:SYNTAX';if(/Math/i.test(m))return'ERR:DOMAIN';if(/Range|unique|Solve/i.test(m))return'ERR:NO SIGN CHNG';return'ERR:'+m.toUpperCase()}
function num(v){if(typeof v!=='number')return String(v);if(!isFinite(v))return'ERR';if(Math.abs(v)<1e-12)v=0;
  if(st.fmt.t==='Fix'&&Math.abs(v)<1e10&&st.nfmt==='Normal')return v.toFixed(st.fmt.n);
  const a=Math.abs(v);if(st.nfmt!=='Normal'||(a>=1e10||(a<1e-3&&a!==0))){let e=Math.floor(Math.log10(a)||0);if(st.nfmt==='Eng')e=Math.floor(e/3)*3;const m=v/10**e;return`${+m.toPrecision(st.fmt.t==='Fix'?st.fmt.n+1:10)}ᴇ${e}`}
  return String(+v.toPrecision(10))}
const gnum=v=>!isFinite(v)?'':String(+(+v).toPrecision(8)).replace('e','ᴇ');
function frac(v){const r=ratio(v,9999);return r?(r[1]===1?String(r[0]):`${r[0]}/${r[1]}`):num(v)}
function ratio(x,maxD){const s=x<0?-1:1;x=Math.abs(x);let h1=1,h0=0,k1=0,k0=1,b=x;for(let i=0;i<40;i++){const a=Math.floor(b);[h1,h0]=[a*h1+h0,h1];[k1,k0]=[a*k1+k0,k1];if(k1>maxD)return null;if(Math.abs(x-h1/k1)<=1e-10*Math.max(1,x))return[s*h1,k1];const f=b-a;if(f<1e-12)break;b=1/f}return null}
/* ---------- home screen execution ---------- */
function exec(){let s=st.inp.trim();if(!s){if(!st.last)return;s=st.last}st.last=s;st.lines.push({t:'in',s});
  try{let m;
    if((m=/^1-Var Stats\s*(L[1-6])?$/.exec(s))){const L=st.lists[m[1]||'L1'].filter(v=>v!=null);const o=E.stats(L.map(v=>[v,0]),'1-VAR');outList('1-Var Stats',o.filter(([k])=>!/bar\{y\}|y/.test(k)))}
    else if((m=/^LinReg\(ax\+b\)\s*(L[1-6])?\s*,?\s*(L[1-6])?$/.exec(s))){const xs=st.lists[m[1]||'L1'],ys=st.lists[m[2]||'L2'],rows=xs.map((v,i)=>[v,ys[i]]).filter(r=>r[0]!=null&&r[1]!=null);const o=Object.fromEntries(E.stats(rows,'A+BX'));
      st.lines.push({t:'out',s:'LinReg',left:1},{t:'out',s:' y=ax+b',left:1},{t:'out',s:' a='+num(o.B),left:1},{t:'out',s:' b='+num(o.A),left:1},{t:'out',s:' r='+num(o.r),left:1},{t:'out',s:' r²='+num(o.r*o.r),left:1})}
    else if((m=/^QuadReg\s*(L[1-6])?\s*,?\s*(L[1-6])?$/.exec(s))){const xs=st.lists[m[1]||'L1'],ys=st.lists[m[2]||'L2'],rows=xs.map((v,i)=>[v,ys[i]]).filter(r=>r[0]!=null&&r[1]!=null);const o=Object.fromEntries(E.stats(rows,'_+CX²'));
      st.lines.push({t:'out',s:'QuadReg',left:1},{t:'out',s:' y=ax²+bx+c',left:1},{t:'out',s:' a='+num(o.C),left:1},{t:'out',s:' b='+num(o.B),left:1},{t:'out',s:' c='+num(o.A),left:1})}
    else if(/^L[1-6]$/.test(s)){st.lines.push({t:'out',s:'{'+st.lists[s].filter(v=>v!=null).map(num).join(' ')+'}'})}
    else{let fr=false,dc=false,target=null;if(s.endsWith('►Frac')){fr=true;s=s.slice(0,-5)}else if(s.endsWith('►Dec')){dc=true;s=s.slice(0,-4)}
      const a=s.lastIndexOf('→');if(a>=0){target=s.slice(a+1).trim();s=s.slice(0,a);if(!/^[A-Zθ]$/.test(target))throw Error('ERR:SYNTAX')}
      const v=evalStr(s);st.ans=v;if(target)st.vars[target]=v;st.lines.push({t:'out',s:fr?frac(v):num(v)})}}
  catch(e){st.lines.pop();st.err={name:errName(e),from:'home'};}
  if(st.lines.length>60)st.lines.splice(0,st.lines.length-60);st.inp='';st.cur=0}
function outList(title,o){st.lines.push({t:'out',s:title,left:1});const nm={'\\bar{x}':'x̄','\\Sigma x':'Σx','\\Sigma x^2':'Σx²','s_x':'Sx','\\sigma_x':'σx','n':'n','\\min(x)':'minX','Q_1':'Q1','\\mathrm{med}':'Med','Q_3':'Q3','\\max(x)':'maxX'};
  o.forEach(([k,v])=>st.lines.push({t:'out',s:' '+(nm[k]||k)+'='+num(v),left:1}))}
/* ---------- input editing (shared by home, Y=, prompts) ---------- */
const TOK=['sin⁻¹(','cos⁻¹(','tan⁻¹(','sin(','cos(','tan(','log(','ln(','√(','∛(','root(','10^(','e^(','abs(','round(','iPart(','fPart(','int(','min(','max(','lcm(','gcd(','nDeriv(','fnInt(','rand','Ans',' nPr ',' nCr ','►Frac','►Dec','⁻¹','1-Var Stats ','LinReg(ax+b) ','QuadReg ','Y1','Y2','Y3','Y4','Y5','Y6','L1','L2','L3','L4','L5','L6'];
function bounds(s){const b=[0];let i=0;while(i<s.length){const t=TOK.find(t=>s.startsWith(t,i));i+=t?t.length:1;b.push(i)}return b}
function edTarget(){if(st.scr==='yeq')return{get:()=>st.Y[st.ys.r].f,set:v=>{st.Y[st.ys.r].f=v},cur:'ys'};
  if(st.scr==='graph'&&st.g.inp!=null)return{get:()=>st.g.inp,set:v=>{st.g.inp=v},cur:null};
  if(st.scr==='win')return{get:()=>st.ws.edit,set:v=>{st.ws.edit=v},cur:null};
  if(st.scr==='tset')return{get:()=>st.ts.edit,set:v=>{st.ts.edit=v},cur:null};
  if(st.scr==='list')return{get:()=>st.le.edit,set:v=>{st.le.edit=v},cur:null};
  if(st.scr==='home')return{get:()=>st.inp,set:v=>{st.inp=v},cur:'home'};return null}
function getCur(t){return t.cur==='ys'?st.ys.cur:t.cur==='home'?st.cur:t.get().length}
function setCur(t,c){if(t.cur==='ys')st.ys.cur=c;else if(t.cur==='home')st.cur=c}
function ins(str){const t=edTarget();if(!t)return;if(st.scr==='home'&&!st.inp&&/^([+\-×÷^²⁻¹→!]|\s?n[CP]r|►)/.test(str)&&st.lines.length)str='Ans'+str;
  if(st.scr==='yeq')st.ys.eq=false;const v=t.get(),c=getCur(t);t.set(v.slice(0,c)+str+v.slice(c));setCur(t,c+str.length)}
function del(){const t=edTarget();if(!t)return;const v=t.get(),c=getCur(t),b=bounds(v);let i=b.indexOf(c);
  if(t.cur&&i<b.length-1){t.set(v.slice(0,c)+v.slice(b[i+1]))}else if(i>0){t.set(v.slice(0,b[i-1])+v.slice(c));setCur(t,b[i-1])}}
function curMove(d){const t=edTarget();if(!t||!t.cur)return false;const v=t.get(),b=bounds(v);let i=b.indexOf(getCur(t));if(i<0)i=b.length-1;const n=i+d;if(n<0||n>=b.length)return false;setCur(t,b[n]);return true}
/* ---------- menus ---------- */
const NA=()=>note('Not available yet');
function note(s){st.note=s;setTimeout(()=>{if(st.note===s){st.note=null;draw()}},1600)}
function openMenu(tabs,tabIdx=0){st.menu={tabs,tab:tabIdx,sel:0,ret:st.scr};st.scr='menu'}
const insItem=(l,str)=>[l,()=>{closeMenu();ins(str)}];
function closeMenu(){st.scr=st.menu?st.menu.ret:'home';st.menu=null;if(st.scr==='graph'||st.scr==='menu')st.scr=st.scr==='menu'?'home':st.scr}
const MENUS={
  math:()=>[{name:'MATH',items:[insItem('►Frac','►Frac'),insItem('►Dec','►Dec'),insItem('³','³'),insItem('∛(','∛('),insItem('ˣ√(','root('),['fMin(',NA],['fMax(',NA],insItem('nDeriv(','nDeriv('),insItem('fnInt(','fnInt('),['solve(',NA]]},
    {name:'NUM',items:[insItem('abs(','abs('),insItem('round(','round('),insItem('iPart(','iPart('),insItem('fPart(','fPart('),insItem('int(','int('),insItem('min(','min('),insItem('max(','max('),insItem('lcm(','lcm('),insItem('gcd(','gcd(')]},
    {name:'PRB',items:[insItem('rand','rand'),insItem('nPr',' nPr '),insItem('nCr',' nCr '),insItem('!','!')]}],
  apps:()=>[{name:'ANGLE',items:[insItem('°','°'),['′',NA],['r',NA],['►DMS',NA]]}],
  zoom:()=>[{name:'ZOOM',items:[['ZBox',NA],['Zoom In',()=>zoomBy(.25)],['Zoom Out',()=>zoomBy(4)],['ZDecimal',()=>setWin(-6.6,6.6,1,-4.1,4.1,1)],['ZSquare',zSquare],['ZStandard',()=>setWin(-10,10,1,-10,10,1)],
    ['ZTrig',()=>setWin(-352.5*Math.PI/180,352.5*Math.PI/180,Math.PI/2,-4,4,1)],['ZInteger',()=>{const w=st.win,cx=(w.xmin+w.xmax)/2,cy=(w.ymin+w.ymax)/2;setWin(cx-160,cx+159,10,cy-120,cy+119,10)}],['ZoomStat',zoomStat],['ZoomFit',zoomFit]]}],
  calc:()=>[{name:'CALCULATE',items:[['value',()=>calcStart('value')],['zero',()=>calcStart('zero')],['minimum',()=>calcStart('min')],['maximum',()=>calcStart('max')],['intersect',()=>calcStart('isect')],['dy/dx',()=>calcStart('dydx')],['∫f(x)dx',()=>calcStart('int')]]}],
  stat:()=>[{name:'EDIT',items:[['Edit…',()=>{st.menu=null;st.scr='list';st.le={c:0,r:0,edit:''}}],['SortA(',NA],['SortD(',NA],['ClrList',()=>{st.menu=null;st.scr='home';for(const k in st.lists)st.lists[k]=[];note('Lists cleared')}]]},
    {name:'CALC',items:[insItem('1-Var Stats','1-Var Stats '),['2-Var Stats',NA],['Med-Med',NA],insItem('LinReg(ax+b)','LinReg(ax+b) '),insItem('QuadReg','QuadReg ')]}],
  vars:()=>[{name:'Y-VARS',items:[1,2,3,4,5,6].map(n=>insItem('Y'+n,'Y'+n))}]};
function menuPick(i){const it=st.menu.tabs[st.menu.tab].items[i];if(!it)return;const ret=st.menu.ret;const fn=it[1];
  if(['ZOOM','CALCULATE'].includes(st.menu.tabs[st.menu.tab].name)){st.menu=null;st.scr='graph';fn();return}
  fn();if(st.scr==='menu'){st.scr=ret==='menu'?'home':ret;st.menu=null}}
/* ---------- window & zoom ---------- */
function setWin(a,b,c,d,e,f){Object.assign(st.win,{xmin:a,xmax:b,xscl:c,ymin:d,ymax:e,yscl:f});st.scr='graph';st.g.mode='view';st.g.calc=null;st.g.msg=null;st.g.shade=null}
function zoomBy(f){const w=st.win,cx=st.g.mode==='trace'?st.g.x:(w.xmin+w.xmax)/2,cy=(w.ymin+w.ymax)/2,hx=(w.xmax-w.xmin)/2*Math.sqrt(f)*1,hy=(w.ymax-w.ymin)/2*Math.sqrt(f);setWin(cx-hx,cx+hx,w.xscl,cy-hy,cy+hy,w.yscl)}
function zSquare(){const w=st.win,ppx=(w.xmax-w.xmin)/SW,ppy=(w.ymax-w.ymin)/SH,p=Math.max(ppx,ppy),cx=(w.xmin+w.xmax)/2,cy=(w.ymin+w.ymax)/2;setWin(cx-p*SW/2,cx+p*SW/2,w.xscl,cy-p*SH/2,cy+p*SH/2,w.yscl)}
function zoomFit(){const w=st.win;let lo=Infinity,hi=-Infinity;st.Y.forEach((y,k)=>{if(!y.on)return;const f=compileY(k);if(!f)return;for(let i=0;i<=SW;i++){const v=f(w.xmin+(w.xmax-w.xmin)*i/SW);if(isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v)}}});
  if(!isFinite(lo)){setWin(w.xmin,w.xmax,w.xscl,w.ymin,w.ymax,w.yscl);return}if(hi-lo<1e-9){lo-=1;hi+=1}setWin(w.xmin,w.xmax,w.xscl,lo,hi,w.yscl)}
function zoomStat(){const xs=st.lists.L1.filter(v=>v!=null),ys=st.lists.L2.filter(v=>v!=null);if(!xs.length){note('Enter data in L1 first');return}
  const pad=(a,b)=>{const d=(b-a)||1;return[a-d*.1,b+d*.1]};const [a,b]=pad(Math.min(...xs),Math.max(...xs)),[c,d]=ys.length?pad(Math.min(...ys),Math.max(...ys)):[-10,10];setWin(a,b,st.win.xscl,c,d,st.win.yscl)}
/* ---------- graph ---------- */
const X2P=x=>(x-st.win.xmin)/(st.win.xmax-st.win.xmin)*(SW-1),Y2P=y=>(st.win.ymax-y)/(st.win.ymax-st.win.ymin)*(SH-1),P2X=p=>st.win.xmin+p*(st.win.xmax-st.win.xmin)/(SW-1);
const onYs=()=>st.Y.map((y,k)=>k).filter(k=>st.Y[k].on&&st.Y[k].f.trim()&&compileY(k));
function graphOpen(){st.scr='graph';if(st.g.mode==='trace'&&!onYs().includes(st.g.fi))st.g.mode='view'}
function traceStart(){const ks=onYs();st.scr='graph';if(!ks.length){st.g.mode='free';st.g.cx=160;st.g.cy=120;return}if(st.g.mode!=='trace'){st.g.mode='trace';st.g.fi=ks.includes(st.g.fi)?st.g.fi:ks[0];st.g.x=snapX((st.win.xmin+st.win.xmax)/2)}}
const snapX=x=>P2X(Math.round(X2P(x)));
function traceMove(d){const g=st.g;g.x=P2X(Math.round(X2P(g.x))+d);const w=st.win;if(g.x>w.xmax||g.x<w.xmin){const s=(w.xmax-w.xmin)/2*(g.x>w.xmax?1:-1);w.xmin+=s;w.xmax+=s}}
function traceSwitch(d){const ks=onYs();if(!ks.length)return;const i=ks.indexOf(st.g.fi);st.g.fi=ks[(i+d+ks.length)%ks.length]}
function fy(k,x){const f=compileY(k);return f?f(x):NaN}
function calcStart(op){const ks=onYs();if(!ks.length){st.scr='graph';note('Enter a function in Y= first');return}
  traceStart();st.g.mode='trace';st.g.msg=null;st.g.shade=null;
  st.g.calc={op,stage:op==='value'?'val':op==='isect'?'c1':op==='int'?'lo':op==='dydx'?'pt':'L'};if(op==='value')st.g.inp=''}
const PROMPT={L:'Left Bound?',R:'Right Bound?',G:'Guess?',G2:'Guess?',c1:'First curve?',c2:'Second curve?',lo:'Lower Limit?',up:'Upper Limit?',pt:'',val:''};
function calcEnter(){const g=st.g,c=g.calc;if(!c)return;
  if(g.inp!=null&&g.inp!==''){let v;try{v=evalStr(g.inp)}catch(e){st.err={name:errName(e),from:'graph'};g.inp=c.stage==='val'?'':null;return}g.inp=c.stage==='val'?'':null;
    if(v<st.win.xmin||v>st.win.xmax){st.err={name:'ERR:INVALID',from:'graph'};return}g.x=v;if(c.stage==='val'){g.calc=null;g.msg=null;return}}
  else if(c.stage==='val'){return}
  const k=g.fi,f=x=>fy(k,x);
  switch(c.stage){
    case'L':c.L=g.x;c.stage='R';return;
    case'R':c.R=g.x;if(c.R<c.L)[c.L,c.R]=[c.R,c.L];c.stage='G';return;
    case'G':{let r;try{r=c.op==='zero'?zeroIn(f,c.L,c.R,g.x):extremum(f,c.L,c.R,c.op==='max')}catch(e){st.err={name:e.message||'ERR:NO SIGN CHNG',from:'graph'};g.calc=null;return}
      g.x=r=nice(f,r);g.calc=null;g.msg={title:c.op==='zero'?'Zero':c.op==='max'?'Maximum':'Minimum',x:r,y:f(r)};return}
    case'c1':c.f1=k;c.stage='c2';traceSwitch(1);return;
    case'c2':c.f2=k;if(c.f2===c.f1){traceSwitch(1);c.f2=g.fi}c.stage='G2';return;
    case'G2':{const f1=x=>fy(c.f1,x),f2=x=>fy(c.f2,x),d=x=>f1(x)-f2(x);let x=g.x;
      for(let i=0;i<80;i++){const h=1e-6*Math.max(1,Math.abs(x)),dv=(d(x+h)-d(x-h))/(2*h);if(!isFinite(dv)||dv===0)break;const nx=x-d(x)/dv;if(Math.abs(nx-x)<1e-12){x=nx;break}x=nx}
      if(!isFinite(d(x))||Math.abs(d(x))>1e-6){st.err={name:'ERR:NO SIGN CHNG',from:'graph'};g.calc=null;return}
      x=nice(d,x);g.x=x;g.fi=c.f1;g.calc=null;g.msg={title:'Intersection',x,y:f1(x)};return}
    case'pt':{const h=1e-4*Math.max(1,Math.abs(g.x)),v=(f(g.x+h)-f(g.x-h))/(2*h);g.calc=null;g.msg={title:null,line:'dy/dx='+gnum(v)};return}
    case'lo':c.lo=g.x;c.stage='up';return;
    case'up':{const a=c.lo,b=g.x,n=400,hh=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=(i%2?4:2)*f(a+i*hh);const v=s*hh/3;g.calc=null;g.shade={k,a:Math.min(a,b),b:Math.max(a,b)};g.msg={title:null,line:'∫f(x)dx='+gnum(v)};return}}
}
function nice(f,x){const fx=f(x),c=[];if(Math.abs(x)<1e-6)c.push(0);for(let p=1;p<=10;p++)c.push(+x.toPrecision(p));
  for(const r of c){if(Math.abs(r-x)<=1e-6*Math.max(1,Math.abs(x))&&Math.abs(f(r)-fx)<=1e-9*Math.max(1,Math.abs(fx)))return r}return x}
function zeroIn(f,a,b,guess){let fa=f(a),fb=f(b);if(!(fa*fb<=0)){const s=40,step=(b-a)/s;let found=false;for(let i=0;i<s;i++){const x0=a+i*step,x1=x0+step;if(f(x0)*f(x1)<=0){a=x0;b=x1;fa=f(a);fb=f(b);found=true;if(guess>=x0&&guess<=x1)break}}if(!found)throw Error('ERR:NO SIGN CHNG')}
  for(let i=0;i<200;i++){const m=(a+b)/2,fm=f(m);if(fa*fm<=0){b=m;fb=fm}else{a=m;fa=fm}if(b-a<1e-13*Math.max(1,Math.abs(m)))break}const r=(a+b)/2;return Math.abs(r)<1e-12?0:r}
function extremum(f,a,b,isMax){const g=x=>isMax?-f(x):f(x),R=(Math.sqrt(5)-1)/2;let c=b-R*(b-a),d=a+R*(b-a);for(let i=0;i<200;i++){if(g(c)<g(d))b=d;else a=c;c=b-R*(b-a);d=a+R*(b-a);if(Math.abs(b-a)<1e-11)break}return(a+b)/2}
/* ---------- key handling ---------- */
const KEYS=[
 ['y','Y=','STAT PLOT','F1','gk'],['win','WINDOW','TBLSET','F2','gk'],['zoom','ZOOM','FORMAT','F3','gk'],['trace','TRACE','CALC','F4','gk'],['graph','GRAPH','TABLE','F5','gk'],
 ['2nd','2nd','','','k2'],['mode','MODE','QUIT',''],['del','DEL','INS',''],['alpha','ALPHA','A-LOCK','','ka'],['xt','X,T,θ,n','LINK',''],['stat','STAT','LIST',''],
 ['math','MATH','TEST','A'],['apps','APPS','ANGLE','B'],['prgm','PRGM','DRAW','C'],['vars','VARS','DISTR',''],['clear','CLEAR','',''],
 ['inv','x⁻¹','MATRIX','D'],['sin','SIN','SIN⁻¹','E'],['cos','COS','COS⁻¹','F'],['tan','TAN','TAN⁻¹','G'],['pow','^','π','H'],
 ['sq','x²','√','I'],['comma',',','EE','J'],['lp','(','{','K'],['rp',')','}','L'],['div','÷','e','M'],
 ['log','LOG','10ˣ','N'],['n7','7','u','O'],['n8','8','v','P'],['n9','9','w','Q'],['mul','×','[','R'],
 ['ln','LN','eˣ','S'],['n4','4','L4','T'],['n5','5','L5','U'],['n6','6','L6','V'],['sub','−',']','W'],
 ['sto','STO→','RCL','X'],['n1','1','L1','Y'],['n2','2','L2','Z'],['n3','3','L3','θ'],['add','+','MEM','"'],
 ['on','ON','OFF',''],['n0','0','CATALOG','␣'],['dot','.','i',':'],['neg','(−)','ANS','?'],['enter','ENTER','ENTRY','SOLVE']];
const KM=Object.fromEntries(KEYS.map(k=>[k[0],k]));
const MAIN={inv:'⁻¹',sin:'sin(',cos:'cos(',tan:'tan(',pow:'^',sq:'²',comma:',',lp:'(',rp:')',div:'÷',log:'log(',mul:'×',ln:'ln(',sub:'-',sto:'→',add:'+',dot:'.',neg:'-',xt:'X'};
const SEC={sin:'sin⁻¹(',cos:'cos⁻¹(',tan:'tan⁻¹(',pow:'π',sq:'√(',comma:'ᴇ',div:'e',log:'10^(',ln:'e^(',neg:'Ans',n1:'L1',n2:'L2',n3:'L3',n4:'L4',n5:'L5',n6:'L6'};
function press(id){
  if(id==='2nd'){st.second=!st.second;draw();return}
  if(id==='alpha'){if(st.second){st.second=false;st.alock=!st.alock;st.alpha=st.alock}else{st.alpha=!st.alpha;st.alock=false}draw();return}
  const S=st.second,A=st.alpha;st.second=false;if(!st.alock)st.alpha=false;st.note=null;
  if(st.err){if(id==='enter'||id==='n1'||id==='clear'||(S&&id==='mode')){const f=st.err.from;st.err=null;st.scr=f==='graph'?'graph':st.scr}else if(id==='n2'){st.err=null}draw();return}
  if(S&&id==='on'){root.hidden=true;H.onClose&&H.onClose();return}
  if(S&&id==='mode'){st.scr='home';st.menu=null;st.g.calc=null;st.g.inp=null;draw();return}
  if(A&&KM[id]&&KM[id][3]&&!['enter'].includes(id)){const l=KM[id][3];if(edTarget()){ins(l==='␣'?' ':l==='"'?'':l);draw();return}}
  // screen switching keys
  if(!S){switch(id){case'y':st.scr='yeq';st.ys.eq=false;st.ys.cur=st.Y[st.ys.r].f.length;draw();return;case'win':st.scr='win';st.ws={r:0,edit:''};draw();return;case'zoom':openMenu(MENUS.zoom());draw();return;
    case'trace':traceStart();draw();return;case'graph':graphOpen();st.g.calc=null;st.g.inp=null;draw();return;case'mode':st.scr='mode';st.modeSel={r:0,c:0};draw();return;
    case'math':if(edTarget()||st.scr==='menu'){openMenu(MENUS.math())}draw();return;case'stat':openMenu(MENUS.stat());draw();return;case'vars':if(edTarget())openMenu(MENUS.vars());draw();return;
    case'apps':NA();draw();return;case'prgm':NA();draw();return}}
  else{switch(id){case'win':st.scr='tset';st.ts={r:0,edit:''};draw();return;case'trace':openMenu(MENUS.calc());st.menu.ret='graph';draw();return;case'graph':st.scr='table';draw();return;
    case'apps':if(edTarget())openMenu(MENUS.apps());draw();return;case'y':case'zoom':case'xt':case'stat':case'math':case'prgm':case'vars':case'inv':case'lp':case'rp':case'n7':case'n8':case'n9':case'mul':case'sub':case'add':case'n0':case'dot':case'del':NA();draw();return;
    case'enter':if(st.scr==='home'){st.inp=st.last;st.cur=st.inp.length}draw();return}}
  const scr=st.scr;
  if(scr==='menu')return menuKey(id),draw();
  if(scr==='mode')return modeKey(id),draw();
  if(scr==='table')return tableKey(id),draw();
  if(scr==='graph')return graphKey(id,S),draw();
  if(scr==='win'||scr==='tset')return fieldKey(id,S),draw();
  if(scr==='list')return listKey(id,S),draw();
  // home / Y= editing
  if(id==='clear'){if(scr==='home'){if(st.inp){st.inp='';st.cur=0}else st.lines=[]}else{st.Y[st.ys.r].f='';st.ys.cur=0}draw();return}
  if(id==='del'){del();draw();return}
  if(id==='left'){if(scr==='yeq'&&st.ys.cur===0){st.ys.eq=true}else curMove(-1);draw();return}
  if(id==='right'){if(scr==='yeq'&&st.ys.eq){st.ys.eq=false}else curMove(1);draw();return}
  if(id==='up'||id==='down'){if(scr==='yeq'){st.ys.r=Math.max(0,Math.min(5,st.ys.r+(id==='up'?-1:1)));st.ys.cur=st.Y[st.ys.r].f.length;st.ys.eq=false}else if(scr==='home'&&id==='up'){const ins=st.lines.filter(l=>l.t==='in');if(ins.length){st.inp=ins[ins.length-1].s;st.cur=st.inp.length}}draw();return}
  if(id==='enter'){if(scr==='home')exec();else{if(st.ys.eq){st.Y[st.ys.r].on=!st.Y[st.ys.r].on}else if(st.ys.r<5){st.ys.r++;st.ys.cur=st.Y[st.ys.r].f.length}}draw();return}
  if(id==='on'){draw();return}
  const s=S?SEC[id]:MAIN[id]!==undefined?MAIN[id]:/^n\d$/.test(id)?id[1]:null;if(s!=null)ins(s);if(id==='sto'&&!S)st.alpha=true;draw()}
function menuKey(id){const m=st.menu,items=m.tabs[m.tab].items;
  if(id==='left'||id==='right'){m.tab=(m.tab+(id==='right'?1:-1)+m.tabs.length)%m.tabs.length;m.sel=0;return}
  if(id==='up'){m.sel=(m.sel-1+items.length)%items.length;return}if(id==='down'){m.sel=(m.sel+1)%items.length;return}
  if(id==='enter'){menuPick(m.sel);return}if(id==='clear'){closeMenu();return}
  if(/^n\d$/.test(id)){const n=+id[1],i=n===0?9:n-1;if(i<items.length)menuPick(i)}}
const MODEROWS=[['NORMAL','SCI','ENG'],['FLOAT','0','1','2','3','4','5','6','7','8','9'],['RADIAN','DEGREE'],['FUNCTION']];
function modeKey(id){const ms=st.modeSel;if(id==='up')ms.r=Math.max(0,ms.r-1),ms.c=0;if(id==='down')ms.r=Math.min(MODEROWS.length-1,ms.r+1),ms.c=0;
  if(id==='left')ms.c=Math.max(0,ms.c-1);if(id==='right')ms.c=Math.min(MODEROWS[ms.r].length-1,ms.c+1);
  if(id==='enter'){const v=MODEROWS[ms.r][ms.c];if(ms.r===0)st.nfmt=v==='NORMAL'?'Normal':v==='SCI'?'Sci':'Eng';if(ms.r===1)st.fmt=v==='FLOAT'?{t:'Float',n:9}:{t:'Fix',n:+v};if(ms.r===2)st.angle=v==='RADIAN'?'Rad':'Deg'}
  if(id==='clear')st.scr='home'}
const WF=[['Xmin','xmin'],['Xmax','xmax'],['Xscl','xscl'],['Ymin','ymin'],['Ymax','ymax'],['Yscl','yscl']],TF=[['TblStart','start'],['ΔTbl','step']];
function fieldKey(id,S){const isW=st.scr==='win',F=isW?WF:TF,sel=isW?st.ws:st.ts,obj=isW?st.win:st.tset;
  const commit=()=>{if(sel.edit){try{const v=evalStr(sel.edit);if(isW&&((F[sel.r][1]==='xmax'&&v<=obj.xmin)||(F[sel.r][1]==='ymax'&&v<=obj.ymin)||(F[sel.r][1]==='xmin'&&v>=obj.xmax)||(F[sel.r][1]==='ymin'&&v>=obj.ymax)))throw Error('ERR:WINDOW RANGE');if(!isW&&F[sel.r][1]==='step'&&v===0)throw Error('ERR:DOMAIN');obj[F[sel.r][1]]=v}catch(e){st.err={name:errName(e),from:st.scr}}sel.edit=''}};
  if(id==='up'||id==='down'){commit();sel.r=Math.max(0,Math.min(F.length-1,sel.r+(id==='up'?-1:1)));return}
  if(id==='enter'){commit();sel.r=Math.min(F.length-1,sel.r+1);return}
  if(id==='clear'){sel.edit='';return}if(id==='del'){sel.edit=sel.edit.slice(0,-1);return}
  const s=S?SEC[id]:MAIN[id]!==undefined?MAIN[id]:/^n\d$/.test(id)?id[1]:null;if(s!=null&&s!=='X')sel.edit+=s}
function tableKey(id){const tb=st.tb,ks=st.Y.map((y,k)=>k).filter(k=>st.Y[k].on&&st.Y[k].f.trim());
  if(id==='down'){if(tb.r<7)tb.r++;else tb.top++}if(id==='up'){if(tb.r>0)tb.r--;else tb.top--}
  if(id==='right'){if(tb.c<Math.min(2,ks.length))tb.c++;else if(tb.colOff+2<ks.length)tb.colOff++}if(id==='left'){if(tb.c>0)tb.c--;else if(tb.colOff>0)tb.colOff--}
  if(id==='clear')st.scr='home'}
function listKey(id,S){const le=st.le,names=['L1','L2','L3'],L=st.lists[names[le.c]];
  const commit=()=>{if(le.edit){try{L[le.r]=evalStr(le.edit)}catch(e){st.err={name:errName(e),from:'list'}}le.edit=''}};
  if(id==='enter'){commit();le.r=Math.min(L.filter(v=>v!=null).length,le.r+1);return}
  if(id==='down'){commit();le.r=Math.min(L.length,le.r+1);return}if(id==='up'){commit();le.r=Math.max(0,le.r-1);return}
  if(id==='left'||id==='right'){commit();le.c=Math.max(0,Math.min(2,le.c+(id==='right'?1:-1)));le.r=Math.min(le.r,st.lists[names[le.c]].length);return}
  if(id==='del'){if(le.edit)le.edit='';else if(le.r<L.length)L.splice(le.r,1);return}if(id==='clear'){le.edit='';return}
  const s=S?SEC[id]:MAIN[id]!==undefined?MAIN[id]:/^n\d$/.test(id)?id[1]:null;if(s!=null&&s!=='X')le.edit+=s}
function graphKey(id,S){const g=st.g;
  if(g.inp!=null&&(/^n\d$/.test(id)||['dot','neg','sub','pow','sq','lp','rp','div','mul','add'].includes(id)||S)){const s=S?SEC[id]:MAIN[id]!==undefined?MAIN[id]:/^n\d$/.test(id)?id[1]:null;if(s!=null&&s!=='X')g.inp+=s;return}
  if(id==='del'&&g.inp){g.inp=g.inp.slice(0,-1);return}
  if(g.calc&&/^n\d$|^dot$|^neg$/.test(id)&&g.inp==null&&g.mode==='trace'){g.inp=MAIN[id]!==undefined?MAIN[id]:id[1];return}
  if(g.mode==='trace'&&g.inp==null&&!g.calc&&/^n\d$|^dot$|^neg$/.test(id)){g.calc={op:'jump',stage:'val'};g.inp=MAIN[id]!==undefined?MAIN[id]:id[1];return}
  if(id==='clear'){if(g.inp){g.inp=g.calc&&g.calc.stage==='val'?'':null;return}if(g.calc||g.msg||g.shade){g.calc=null;g.msg=null;g.shade=null;return}if(g.mode!=='view'){g.mode='view';return}st.scr='home';return}
  if(id==='enter'){if(g.calc)return calcEnter();if(g.mode==='trace'){return}return}
  if(['left','right','up','down'].includes(id)){g.msg=g.calc?g.msg:null;
    if(g.mode==='view'){const ks=onYs();if(ks.length&&(id==='left'||id==='right')){g.mode='free';g.cx=160;g.cy=120}else{g.mode='free';g.cx=160;g.cy=120}}
    if(g.mode==='free'){if(id==='left')g.cx=Math.max(0,g.cx-2);if(id==='right')g.cx=Math.min(SW-1,g.cx+2);if(id==='up')g.cy=Math.max(0,g.cy-2);if(id==='down')g.cy=Math.min(SH-1,g.cy+2);return}
    if(g.mode==='trace'){if(id==='left')traceMove(-1);if(id==='right')traceMove(1);if(id==='up'||id==='down'){if(!g.calc||['c1','c2'].includes(g.calc.stage)||true)traceSwitch(id==='up'?-1:1)}}}}
/* ---------- drawing ---------- */
const root=document.createElement('div');root.id='gcalc';root.hidden=true;root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-label','Graphing calculator');
const kb=(id,extra='')=>{const k=KM[id];return`<div class="gq ${k[4]||''} ${extra}"><span class="gql"><b class="s">${k[2]}</b><b class="a">${k[3]==='␣'?'':k[3]}</b></span><button data-gk="${id}" aria-label="${k[1]}">${k[1]}</button></div>`};
root.innerHTML=`<div class="gbar"><i class="ggrip" aria-hidden="true"></i><div class="ctabs" role="tablist"><button role="tab" data-ctab="sci" aria-selected="false">Scientific</button><button role="tab" data-ctab="gra" aria-selected="true">Graphing</button></div><span></span><button data-gact="copy" title="Put a picture of the screen on the board">Copy to board</button><button data-gact="close" aria-label="Close graphing calculator">×</button></div>
<div class="gbody"><div class="gscreen"><canvas id="gcv2" width="${SW*2}" height="${SH*2}" aria-label="Calculator screen"></canvas></div>
<div class="grow5">${['y','win','zoom','trace','graph'].map(k=>kb(k)).join('')}</div>
<div class="gmid"><div class="gleft">${['2nd','mode','del','alpha','xt','stat'].map(k=>kb(k)).join('')}</div>
<div class="gpad"><button data-gk="up" aria-label="Up">▲</button><button data-gk="left" aria-label="Left">◀</button><button data-gk="right" aria-label="Right">▶</button><button data-gk="down" aria-label="Down">▼</button></div></div>
<div class="grid5">${['math','apps','prgm','vars','clear','inv','sin','cos','tan','pow','sq','comma','lp','rp','div','log','n7','n8','n9','mul','ln','n4','n5','n6','sub','sto','n1','n2','n3','add','on','n0','dot','neg','enter'].map(k=>kb(k,/^n\d$|dot|neg/.test(k)?'gn':['div','mul','sub','add','enter'].includes(k)?'go':'')).join('')}</div></div>`;
const style=document.createElement('style');style.textContent=`
#gcalc{position:absolute;left:96px;top:10px;width:384px;z-index:9;background:linear-gradient(#3a4049,#252a31);color:#e8edf3;border-radius:26px 26px 40px 40px;box-shadow:0 18px 50px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.1);font-family:Lexend,system-ui,sans-serif;outline:none;transform-origin:top left;cursor:move}
#gcalc[hidden]{display:none}#gcalc button{cursor:pointer;font-family:inherit}
#gcalc.drag{box-shadow:0 24px 60px rgba(0,0,0,.5),0 0 0 3px #ffd24a}
.ctabs{display:flex;gap:2px;padding:3px;border-radius:11px;background:rgba(0,0,0,.35)}.ctabs button{min-height:28px!important;padding:0 12px!important;border-radius:8px!important;border:0;font-size:12.5px!important;font-weight:700!important;color:#aab4c0!important;background:transparent!important;white-space:nowrap;cursor:pointer}.ctabs button[aria-selected=true]{background:#2f6bff!important;color:#fff!important;box-shadow:0 1px 3px rgba(0,0,0,.4)}.ctabs button:not([aria-selected=true]):hover{color:#fff!important;background:rgba(255,255,255,.1)!important}
.gbar{display:flex;align-items:center;gap:4px;padding:9px 10px 5px 14px}
.gbar b{font-size:13px;font-weight:600;white-space:nowrap}.gbar button{white-space:nowrap}.gbar em{font-style:normal;font-size:11px;color:#8d99a6;margin-left:6px}.gbar span{flex:1}
.ggrip{width:14px;height:18px;background:radial-gradient(circle,#8d99a6 1.4px,transparent 1.6px) 0 0/7px 6px;flex:none;margin-right:4px}
.gbar button{min-height:32px;min-width:32px;border-radius:9px;color:#e8edf3;font-size:12px;font-weight:600;padding:0 9px;background:rgba(255,255,255,.08);border:0}
.gbar button:hover{background:rgba(255,255,255,.16)}
.gbody{padding:4px 18px 24px}
.gscreen{background:#10151b;border-radius:12px;padding:10px;margin-bottom:12px;box-shadow:inset 0 2px 8px rgba(0,0,0,.6)}
#gcv2{display:block;width:100%;aspect-ratio:4/3;border-radius:3px;background:#fff;image-rendering:auto}
.grow5{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:10px}
.gmid{display:grid;grid-template-columns:1fr 122px;gap:10px;align-items:center;margin-bottom:10px}
.gleft{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 6px}
.gpad{position:relative;width:122px;height:104px;border-radius:50%;background:radial-gradient(circle at 50% 45%,#4f5866,#2a313b);box-shadow:0 3px 0 #11161b,inset 0 1px 0 rgba(255,255,255,.15)}
.gpad button{position:absolute;min-width:36px;min-height:30px;color:#dfe6ee;font-size:12px;border-radius:10px;background:none;border:0}.gpad button:hover{background:rgba(255,255,255,.1)}
.gpad [data-gk=up]{left:43px;top:3px}.gpad [data-gk=down]{left:43px;bottom:3px}.gpad [data-gk=left]{left:3px;top:37px}.gpad [data-gk=right]{right:3px;top:37px}
.grid5{display:grid;grid-template-columns:repeat(5,1fr);gap:8px 6px}
.gq{display:flex;flex-direction:column;min-width:0}
.gql{display:flex;justify-content:space-between;align-items:flex-end;height:15px;font-size:9.5px;line-height:13px;white-space:nowrap;overflow:hidden;padding:0 1px}
.gql .s{color:#7cc4ff;font-weight:600}.gql .a{color:#5fe0a0;font-weight:600;margin-left:auto}
.gq button{min-height:35px;min-width:0;border-radius:9px;border:0;background:linear-gradient(#4d5563,#363d47);color:#f1f4f8;font-size:12.5px;font-weight:600;box-shadow:0 2px 0 #151a20,inset 0 1px 0 rgba(255,255,255,.12);padding:0 2px;white-space:nowrap}
.gq button:active{transform:translateY(1px);box-shadow:0 1px 0 #151a20}
.gq.gk button{background:linear-gradient(#e9edf2,#cfd6df);color:#1d2633;box-shadow:0 2px 0 #7d8794;min-height:30px;font-size:11.5px}
.gleft .gq button{font-size:11.5px;letter-spacing:-.02em;padding:0 1px}
.gq.k2 button{background:linear-gradient(#5aaeff,#2f7fe0);color:#fff;box-shadow:0 2px 0 #1a4f93}
.gq.ka button{background:linear-gradient(#4fd793,#23a866);color:#fff;box-shadow:0 2px 0 #13653b}
.gq.gn button{background:linear-gradient(#f4f6f9,#dde2e9);color:#1d2633;box-shadow:0 2px 0 #8d96a3,inset 0 1px 0 #fff;font-size:18px;min-height:42px}
.gq.go button{background:linear-gradient(#e6ebf1,#c9d1db);color:#1d2633;box-shadow:0 2px 0 #7d8794;font-size:15px;min-height:42px}
#gcalc.s2 .gq.k2 button,#gcalc.al .gq.ka button{box-shadow:inset 0 0 0 2px #fff}
.gq button.tx{font-size:15px;line-height:1;overflow:hidden}.gq button.tx svg{max-width:100%;max-height:26px}
.gq.gn button.tx,.gq.go button.tx{font-size:18px}
.gql .tx{display:inline-flex;align-items:center}.gq.go [data-gk=div],.gq.go [data-gk=mul],.gq.go [data-gk=sub],.gq.go [data-gk=add]{font-size:22px;font-weight:700}
.gql .tx{font-size:10px}.gql .tx svg{max-height:12px;vertical-align:-1px}`;
document.head.appendChild(style);(document.getElementById('stage')||document.body).appendChild(root);
const cv=root.querySelector('#gcv2'),cx=cv.getContext('2d');cx.setTransform(2,0,0,2,0,0);
const FONT='600 18px ui-monospace, Menlo, Consolas, monospace',SMALL='11px Lexend, system-ui, sans-serif';
function txt(r,c,s,o={}){cx.font=o.font||FONT;cx.textBaseline='middle';for(let i=0;i<s.length&&c+i<COLS;i++){const x=(c+i)*CW,y=r*CHH;if(o.inv){cx.fillStyle=o.bg||'#1d2633';cx.fillRect(x,y+1,CW,CHH-2)}cx.fillStyle=o.inv?'#fff':(o.color||'#111');cx.textAlign='center';cx.fillText(s[i],x+CW/2,y+CHH/2+1)}}
function status(){cx.fillStyle='#e9eef4';cx.fillRect(0,0,SW,CHH*0.8);cx.font=SMALL;cx.fillStyle='#3a4552';cx.textBaseline='middle';cx.textAlign='left';
  const parts=[st.nfmt.toUpperCase(),st.fmt.t==='Float'?'FLOAT':'FIX'+st.fmt.n,'AUTO','REAL',st.angle==='Rad'?'RADIAN':'DEGREE'];cx.fillText(parts.join('  '),6,CHH*0.4);
  cx.textAlign='right';if(st.second){cx.fillStyle='#2f7fe0';cx.fillText('2nd',SW-6,CHH*.4)}else if(st.alpha){cx.fillStyle='#23a866';cx.fillText(st.alock?'A-LOCK':'ALPHA',SW-6,CHH*.4)}}
function wrapLines(s,width=COLS){const out=[];for(let i=0;i<s.length;i+=width)out.push(s.slice(i,i+width));if(!out.length)out.push('');return out}
function blinkCur(){return(Date.now()/500|0)%2===0}
function drawHome(){status();const rowsAvail=ROWS-1;const rows=[];
  for(const l of st.lines){if(l.t==='in')wrapLines(l.s).forEach(x=>rows.push({s:x}));else wrapLines(l.s).forEach(x=>rows.push({s:x,right:!l.left}))}
  const inLines=wrapLines(st.inp+' ');const all=rows.concat(inLines.map((s,i)=>({s,input:true,i})));const vis=all.slice(-rowsAvail);
  vis.forEach((row,i)=>{const r=i+1;if(row.right)txt(r,COLS-row.s.length,row.s);else txt(r,0,row.s)});
  // cursor
  const curRow=Math.floor(st.cur/COLS),curCol=st.cur%COLS,firstInputVis=vis.findIndex(v=>v.input);
  if(firstInputVis>=0){const r=1+firstInputVis+curRow;if(r<ROWS&&blinkCur()){cx.fillStyle=st.second?'#2f7fe0':st.alpha?'#23a866':'#1d2633';cx.globalAlpha=.85;cx.fillRect(curCol*CW+1,r*CHH+3,CW-2,CHH-6);cx.globalAlpha=1;const ch=(st.inp+' ')[st.cur];cx.fillStyle='#fff';cx.font=FONT;cx.textAlign='center';cx.fillText(st.second?'↑':st.alpha?'A':ch,curCol*CW+CW/2,r*CHH+CHH/2+1)}}}
function drawYeq(){status();txt(1,0,'Plot1 Plot2 Plot3',{color:'#8a95a3'});
  st.Y.forEach((y,k)=>{const r=2+k;cx.fillStyle=y.c;cx.fillRect(1,r*CHH+4,4,CHH-8);txt(r,0,' ');txt(r,1,'Y'+(k+1));txt(r,3,'=',{inv:y.on||(st.ys.r===k&&st.ys.eq),bg:st.ys.r===k&&st.ys.eq?'#2f7fe0':'#1d2633'});
    const f=y.f.slice(0,COLS-4);txt(r,4,f);if(st.ys.r===k&&!st.ys.eq&&blinkCur()){const c=Math.min(st.ys.cur,COLS-5);cx.fillStyle='#1d2633';cx.globalAlpha=.85;cx.fillRect((4+c)*CW+1,r*CHH+3,CW-2,CHH-6);cx.globalAlpha=1}});
  txt(9,0,'◀ at start + ENTER: on/off',{color:'#8a95a3'})}
function drawFields(){status();const isW=st.scr==='win',F=isW?WF:TF,sel=isW?st.ws:st.ts,obj=isW?st.win:st.tset;txt(1,0,isW?'WINDOW':'TABLE SETUP',{color:'#2f7fe0'});
  F.forEach(([l,k],i)=>{const r=2+i,on=sel.r===i;txt(r,1,l+'=');const v=on&&sel.edit?sel.edit:gnum(obj[k]);txt(r,l.length+2,v,{inv:on&&!sel.edit});if(on&&sel.edit&&blinkCur()){cx.fillStyle='#1d2633';cx.fillRect((l.length+2+sel.edit.length)*CW+1,r*CHH+3,CW-2,CHH-6)}});
  if(!isW)txt(5,1,'Indpnt: Auto',{color:'#8a95a3'})}
function drawMode(){status();MODEROWS.forEach((row,r)=>{let c=0;row.forEach((v,i)=>{const cur=(r===0&&v.startsWith(st.nfmt.toUpperCase()))||(r===1&&((v==='FLOAT'&&st.fmt.t==='Float')||(st.fmt.t==='Fix'&&v===String(st.fmt.n))))||(r===2&&v===(st.angle==='Rad'?'RADIAN':'DEGREE'))||r===3;
  const sel=st.modeSel.r===r&&st.modeSel.c===i;txt(1+r*2,c,v,{inv:cur||sel,bg:sel?'#2f7fe0':'#1d2633'});c+=v.length+1})});txt(9,0,'Arrows + ENTER to choose',{color:'#8a95a3'})}
function drawMenu(){status();const m=st.menu;let c=0;m.tabs.forEach((t,i)=>{txt(1,c,t.name,{inv:i===m.tab,bg:'#2f7fe0'});c+=t.name.length+1});
  const items=m.tabs[m.tab].items,top=Math.max(0,Math.min(m.sel-6,items.length-7));items.slice(top,top+7).forEach((it,j)=>{const i=top+j,n=i===9?'0':String(i+1);txt(2+j,0,n+':',{inv:i===m.sel,bg:'#2f7fe0'});txt(2+j,2,it[0])})}
function drawTable(){status();const ks=st.Y.map((y,k)=>k).filter(k=>st.Y[k].on&&st.Y[k].f.trim()),tb=st.tb,cols=[null,...ks.slice(tb.colOff,tb.colOff+2)],w=Math.floor(COLS/3);
  if(!ks.length){txt(3,1,'Enter a function in Y=');return}
  cols.forEach((k,ci)=>{txt(1,ci*w+1,k===null?'X':'Y'+(k+1),{color:k===null?'#111':YC[k]})});cx.fillStyle='#9aa5b1';cx.fillRect(0,2*CHH-1,SW,1);for(let i=1;i<3;i++)cx.fillRect(i*w*CW-2,CHH,1,CHH*8);
  let selV='';for(let r=0;r<7;r++){const x=st.tset.start+(tb.top+r)*st.tset.step;cols.forEach((k,ci)=>{const v=k===null?x:fy(k,x),s=isFinite(v)?gnum(v):'ERROR',on=r===tb.r&&ci===tb.c;txt(2+r,ci*w,s.slice(0,w-1).padStart(w-1),{inv:on,bg:'#2f7fe0'});if(on)selV=(k===null?'X=':'Y'+(k+1)+'=')+(isFinite(v)?String(+v.toPrecision(10)):'ERROR')})}
  txt(9,0,selV)}
function drawList(){status();const names=['L1','L2','L3'],le=st.le,w=Math.floor(COLS/3);names.forEach((n,ci)=>txt(1,ci*w+2,n,{color:ci===le.c?'#2f7fe0':'#111'}));cx.fillStyle='#9aa5b1';cx.fillRect(0,2*CHH-1,SW,1);
  const top=Math.max(0,le.r-6);for(let r=0;r<7;r++){names.forEach((n,ci)=>{const i=top+r,v=st.lists[n][i];const on=i===le.r&&ci===le.c;const s=v==null?(on?'——':''):gnum(v);txt(2+r,ci*w,s.slice(0,w-1).padStart(w-1),{inv:on,bg:'#2f7fe0'})})}
  txt(9,0,`${names[le.c]}(${le.r+1})=${le.edit||''}`)}
function drawGraph(c,W,Hh,k,forCopy){const w=st.win,X=x=>(x-w.xmin)/(w.xmax-w.xmin)*(W-1),Y=y=>(w.ymax-y)/(w.ymax-w.ymin)*(Hh-1);
  c.save();c.setTransform(k,0,0,k,0,0);c.fillStyle='#fff';c.fillRect(0,0,W,Hh);
  // shade
  const g=st.g;if(g.shade){const f=compileY(g.shade.k);if(f){c.fillStyle='rgba(31,91,214,.25)';c.beginPath();const y0=Math.max(0,Math.min(Hh-1,Y(0)));c.moveTo(X(g.shade.a),y0);for(let px=Math.ceil(X(g.shade.a));px<=X(g.shade.b);px++){c.lineTo(px,Math.max(-5,Math.min(Hh+5,Y(f(w.xmin+px*(w.xmax-w.xmin)/(W-1))))))}c.lineTo(X(g.shade.b),y0);c.closePath();c.fill()}}
  // axes + ticks
  c.strokeStyle='#222';c.lineWidth=1;const ax=Y(0),ay=X(0);c.beginPath();if(ax>=0&&ax<=Hh){c.moveTo(0,Math.round(ax)+.5);c.lineTo(W,Math.round(ax)+.5)}if(ay>=0&&ay<=W){c.moveTo(Math.round(ay)+.5,0);c.lineTo(Math.round(ay)+.5,Hh)}c.stroke();
  c.beginPath();if(w.xscl>0&&(w.xmax-w.xmin)/w.xscl<=160&&ax>=0&&ax<=Hh)for(let t=Math.ceil(w.xmin/w.xscl)*w.xscl;t<=w.xmax;t+=w.xscl){const px=Math.round(X(t))+.5;c.moveTo(px,ax-3);c.lineTo(px,ax+3)}
  if(w.yscl>0&&(w.ymax-w.ymin)/w.yscl<=120&&ay>=0&&ay<=W)for(let t=Math.ceil(w.ymin/w.yscl)*w.yscl;t<=w.ymax;t+=w.yscl){const py=Math.round(Y(t))+.5;c.moveTo(ay-3,py);c.lineTo(ay+3,py)}c.stroke();
  // functions
  c.lineWidth=2;c.lineJoin=c.lineCap='round';
  st.Y.forEach((y,kk)=>{if(!y.on)return;const f=compileY(kk);if(!f)return;c.strokeStyle=y.c;c.beginPath();let on=false,p0=0;
    for(let px=0;px<=W;px+=.5){const py=Y(f(w.xmin+px*(w.xmax-w.xmin)/(W-1)));if(!isFinite(py)||Math.abs(py-Hh/2)>Hh*4){on=false;continue}if(on&&Math.abs(py-p0)>Hh)on=false;on?c.lineTo(px,py):c.moveTo(px,py);on=true;p0=py}c.stroke()});
  if(!forCopy){c.font='13px ui-monospace, Menlo, Consolas, monospace';c.textBaseline='top';
    const label=(s,x,y,col)=>{c.font='13px ui-monospace, Menlo, Consolas, monospace';c.textAlign='left';const tw=c.measureText(s).width;c.fillStyle='rgba(255,255,255,.85)';c.fillRect(x-2,y-1,tw+4,16);c.fillStyle=col||'#111';c.fillText(s,x,y)};
    if(g.mode==='trace'&&onYs().includes(g.fi)){const yv=fy(g.fi,g.x),px=X(g.x),py=Y(yv);const col=st.Y[g.fi].c;
      if(isFinite(py)){c.strokeStyle=col;c.lineWidth=1.5;c.strokeRect(px-4,py-4,8,8);c.beginPath();c.moveTo(px-7,py);c.lineTo(px+7,py);c.moveTo(px,py-7);c.lineTo(px,py+7);c.stroke()}
      label('Y'+(g.fi+1)+'='+st.Y[g.fi].f.slice(0,30),4,3,col);
      if(g.msg&&g.msg.title)label(g.msg.title,4,Hh-38);
      label('X='+gnum(g.x),4,Hh-19);label('Y='+gnum(yv),W/2,Hh-19);
      if(g.msg&&g.msg.line)label(g.msg.line,4,Hh-38);
      if(g.calc){const p=g.calc.stage==='val'||g.calc.op==='jump'?'X='+(g.inp||''):PROMPT[g.calc.stage]+(g.inp!=null?' X='+g.inp:'');if(p)label(p,4,Hh-38,'#2f7fe0');
        if(g.calc.L!=null){const lp=X(g.calc.L);c.fillStyle=col;c.beginPath();c.moveTo(lp,6);c.lineTo(lp+6,0);c.lineTo(lp,0);c.fill()}if(g.calc.lo!=null){c.strokeStyle='#999';c.setLineDash([3,3]);c.beginPath();c.moveTo(X(g.calc.lo),0);c.lineTo(X(g.calc.lo),Hh);c.stroke();c.setLineDash([])}}}
    else if(g.mode==='free'){const x=P2X(g.cx),y=w.ymax-g.cy*(w.ymax-w.ymin)/(Hh-1);c.strokeStyle='#111';c.lineWidth=1;c.beginPath();c.moveTo(g.cx-6,g.cy+.5);c.lineTo(g.cx+6,g.cy+.5);c.moveTo(g.cx+.5,g.cy-6);c.lineTo(g.cx+.5,g.cy+6);c.stroke();label('X='+gnum(x),4,Hh-19);label('Y='+gnum(y),W/2,Hh-19)}
    if(st.note)label(st.note,4,Hh-38,'#d62d20')}
  c.restore()}
function drawErr(){status();txt(2,0,st.err.name,{color:'#d62d20'});txt(4,0,'1:Quit',{inv:true,bg:'#2f7fe0'});txt(5,0,'2:Goto')}
function draw(){root.classList.toggle('s2',st.second);root.classList.toggle('al',st.alpha);cx.setTransform(2,0,0,2,0,0);cx.fillStyle='#fff';cx.fillRect(0,0,SW,SH);
  if(st.err)drawErr();else if(st.scr==='graph')drawGraph(cx,SW,SH,2,false);else if(st.scr==='yeq')drawYeq();else if(st.scr==='win'||st.scr==='tset')drawFields();else if(st.scr==='mode')drawMode();
  else if(st.scr==='menu')drawMenu();else if(st.scr==='table')drawTable();else if(st.scr==='list')drawList();else drawHome();
  if(st.note&&st.scr!=='graph'){cx.setTransform(2,0,0,2,0,0);cx.font=SMALL;const tw=cx.measureText(st.note).width;cx.fillStyle='#1d2633';cx.fillRect(SW-tw-16,SH-22,tw+12,18);cx.fillStyle='#fff';cx.textAlign='left';cx.textBaseline='middle';cx.fillText(st.note,SW-tw-10,SH-13)}}
setInterval(()=>{if(!root.hidden&&['home','yeq','win','tset'].includes(st.scr))draw()},500);
/* ---------- events, drag, fit, copy ---------- */
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.gk){press(b.dataset.gk);root.focus({preventScroll:true})}
  if(b.dataset.gact==='close'){root.hidden=true;H.onClose&&H.onClose()}if(b.dataset.gact==='copy')copy()});
root.addEventListener('keydown',e=>{e.stopPropagation();if(e.ctrlKey||e.metaKey)return;const k=e.key;
  const m={Enter:'enter',Backspace:'del',Delete:'del',Escape:'clear',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'add','-':'sub','*':'mul','/':'div','(':'lp',')':'rp','.':'dot',',':'comma','^':'pow'}[k];
  if(m){e.preventDefault();press(m);return}if(/^[0-9]$/.test(k)){e.preventDefault();press('n'+k);return}if(k==='x'||k==='X'){e.preventDefault();press('xt');return}
  if(/^[a-z]$/i.test(k)&&edTarget()){e.preventDefault();ins(k.toUpperCase());draw()}});
{let d=null;root.addEventListener('pointerdown',e=>{root.style.zIndex=10;const o=document.getElementById('calc');if(o)o.style.zIndex=9;if(e.target.closest('button,canvas'))return;e.preventDefault();root.setPointerCapture(e.pointerId);root.classList.add('drag');
    const r=root.getBoundingClientRect(),p=root.offsetParent.getBoundingClientRect();d={x:e.clientX,y:e.clientY,l:r.left-p.left,t:r.top-p.top,w:r.width,h:r.height}});
  root.addEventListener('pointermove',e=>{if(!d)return;const p=root.offsetParent;root.style.left=Math.max(0,Math.min(p.clientWidth-d.w,d.l+e.clientX-d.x))+'px';root.style.top=Math.max(0,Math.min(p.clientHeight-d.h,d.t+e.clientY-d.y))+'px'});
  const up=()=>{d=null;root.classList.remove('drag')};root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up)}
function fit(){if(root.hidden)return;const p=root.offsetParent;if(!p)return;root.style.transform='none';const nh=root.offsetHeight,nw=root.offsetWidth,ph=p.clientHeight,pw=p.clientWidth;
  const s=Math.max(.42,Math.min(1.6,(ph-20)/nh,(pw-20)/nw));root.style.transform=`scale(${s})`;const l=parseFloat(root.style.left);if(!isNaN(l))root.style.left=Math.max(0,Math.min(pw-nw*s-6,l))+'px';root.style.top=Math.max(6,Math.min(ph-nh*s-6,parseFloat(root.style.top)||10))+'px'}
{const ro=new ResizeObserver(()=>fit());ro.observe(root.offsetParent||document.body)}
function copy(){let url,w,h;if(st.scr==='graph'&&!st.err){const c=document.createElement('canvas');c.width=SW*3;c.height=SH*3;drawGraph(c.getContext('2d'),SW,SH,3,true);
    const cc=c.getContext('2d');cc.setTransform(3,0,0,3,0,0);cc.font='12px Lexend, sans-serif';cc.textBaseline='top';let y=4;st.Y.forEach((yy,k)=>{if(yy.on&&yy.f.trim()){cc.fillStyle='rgba(255,255,255,.85)';const s='Y'+(k+1)+'='+yy.f;const tw=cc.measureText(s).width;cc.fillRect(3,y-1,tw+6,16);cc.fillStyle=yy.c;cc.fillText(s,6,y);y+=17}});
    cc.strokeStyle='#c9d1db';cc.strokeRect(.5,.5,SW-1,SH-1);url=c.toDataURL('image/png');w=400;h=300}
  else{url=cv.toDataURL('image/png');w=400;h=300}
  if(H.addPic)H.addPic(url,w,h);else if(H.toast)H.toast('Copy is not available here')}
/* maths faces for the maths keys */
const GKT={inv:'x^{-1}',sin:'\\sin',cos:'\\cos',tan:'\\tan',pow:'\\wedge',sq:'x^{2}',log:'\\log',ln:'\\ln',sto:'\\mathrm{STO}\\!\\rightarrow',neg:'(-)'};
const GST={sin:'\\sin^{-1}',cos:'\\cos^{-1}',tan:'\\tan^{-1}',pow:'\\pi',sq:'\\sqrt{\\square}',div:'e',log:'10^{x}',ln:'e^{x}',comma:'\\mathrm{EE}'};
let gtex=false;function gTexLabels(){if(gtex||!window.MathJax||!MathJax.tex2svg)return;gtex=true;
  const sv=t=>{try{const s=MathJax.tex2svg(t,{display:false}).querySelector('svg');if(s){s.setAttribute('aria-hidden','true');s.style.verticalAlign='middle'}return s}catch(e){return null}};
  for(const k in GKT){const b=root.querySelector(`[data-gk=${k}]`),s=sv(GKT[k]);if(b&&s){b.replaceChildren(s);b.classList.add('tx')}}
  for(const k in GST){const el=root.querySelector(`[data-gk=${k}]`)?.parentElement?.querySelector('.gql .s'),s=sv(GST[k]);if(el&&s){el.replaceChildren(s);el.classList.add('tx')}}}
window.MBGCalc={toggle(){root.hidden=!root.hidden;if(!root.hidden){if(H.loadMJ)H.loadMJ().then(()=>gTexLabels()).catch(()=>{});if(!root.style.left)root.style.left='96px';root.style.top='10px';fit();draw();root.focus({preventScroll:true});root.style.zIndex=10;const o=document.getElementById('calc');if(o)o.style.zIndex=9}return!root.hidden},isOpen:()=>!root.hidden,press,state:st,fit};
draw();
})();
