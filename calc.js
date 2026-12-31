/* Scientific calculator for the Math whiteboard (natural display, COMP / STAT / BASE-N / EQN / TABLE modes) */
(function(){
'use strict';
const H=window.MBCalcHooks||{};
/* ================= engine ================= */
const tokRe=/\s*(?:(\d*\.\d+|\d+\.?)(?:E([−-]?\d+))?|(sinh⁻¹\(|cosh⁻¹\(|tanh⁻¹\(|sin⁻¹\(|cos⁻¹\(|tan⁻¹\(|sinh\(|cosh\(|tanh\(|sin\(|cos\(|tan\(|log\(|ln\(|√\(|∛\(|root\(|Abs\(|∫\(|d\/dx\(|Σ\(|Pol\(|Rec\(|Rnd\(|frac\(|nDeriv\(|fnInt\(|round\(|iPart\(|fPart\(|int\(|min\(|max\(|lcm\(|gcd\(|abs\()|(π|Ans|Ran#|rand|e|▮|▢)|([A-Zθ])|(⁻¹|[-−+×÷*/^(),!%²³°⁄ＣＰ=]))/y;
function tokens(s){const T=[];tokRe.lastIndex=0;
  while(tokRe.lastIndex<s.length){const i=tokRe.lastIndex,m=tokRe.exec(s);
    if(!m){if(/^\s*$/.test(s.slice(i)))break;throw Error('Syntax ERROR')}
    if(m[1]!==undefined)T.push({n:+(m[1]+(m[2]!==undefined?'e'+m[2].replace('−','-'):'')),raw:m[1],ex:m[2]});
    else if(m[3])T.push({f:m[3].slice(0,-1)});else if(m[4])T.push({c:m[4]});else if(m[5])T.push({v:m[5]});
    else T.push({o:m[6]==='−'?'-':m[6]==='*'?'×':m[6]==='/'?'÷':m[6]});
    tokRe.lastIndex=i+m[0].length}
  return T}
function parse(s){const T=tokens(s);let k=0;const pk=()=>T[k],nx=()=>T[k++];
  const startsPrimary=t=>t&&(t.n!==undefined||t.c||t.v||t.f||t.o==='(');
  function expr(){let a=term();while(pk()&&(pk().o==='+'||pk().o==='-')){const o=nx().o;a=['b',o,a,term()]}return a}
  function term(){let a=unary();for(;;){const t=pk();
    if(t&&(t.o==='×'||t.o==='÷'||t.o==='Ｃ'||t.o==='Ｐ')){nx();a=['b',t.o,a,unary()]}
    else if(startsPrimary(t))a=['b','·',a,fracL()];else return a}}
  function unary(){const t=pk();if(t&&t.o==='-'){nx();return['neg',unary()]}if(t&&t.o==='+'){nx();return unary()}return fracL()}
  function fracL(){let a=power();while(pk()&&pk().o==='⁄'){nx();a=['frac',a,power()]}return a}
  function power(){const a=postfix();if(pk()&&pk().o==='^'){nx();return['pow',a,unary()]}return a}
  function postfix(){let a=primary();while(pk()&&['!','%','²','³','⁻¹','°'].includes(pk().o))a=['post',nx().o,a];return a}
  function closeP(){const t=pk();if(!t)return;if(t.o===')'){nx();return}throw Error('Syntax ERROR')}
  function primary(){const t=nx();if(!t)throw Error('Syntax ERROR');
    if(t.n!==undefined)return['n',t.n,t.raw,t.ex];
    if(t.c)return['c',t.c];if(t.v)return['v',t.v];
    if(t.f){const args=[expr()];while(pk()&&pk().o===','){nx();args.push(expr())}closeP();return['f',t.f,args]}
    if(t.o==='('){const a=expr();closeP();return['p',a]}
    throw Error('Syntax ERROR')}
  if(!T.length)return null;let tree=expr();
  if(pk()&&pk().o==='='){nx();tree=['eq',tree,expr()]}
  if(k<T.length)throw Error('Syntax ERROR');return tree}
const fact=n=>{if(n<0||!Number.isInteger(n)||n>170)throw Error('Math ERROR');let r=1;for(let i=2;i<=n;i++)r*=i;return r};
function ev(t,env){const A=env.angle,toR=x=>A==='Deg'?x*Math.PI/180:A==='Gra'?x*Math.PI/200:x,fromR=x=>A==='Deg'?x*180/Math.PI:A==='Gra'?x*200/Math.PI:x;
  const clean=x=>Math.abs(x)<1e-13?0:x,need=x=>{if(!isFinite(x))throw Error('Math ERROR');return x};
  const withX=(f,x)=>ev(f,{...env,vars:{...env.vars,X:x}});
  const E=t=>{switch(t[0]){
    case'n':return t[1];
    case'c':if(t[1]==='▮'||t[1]==='▢')throw Error('Syntax ERROR');return t[1]==='π'?Math.PI:t[1]==='e'?Math.E:t[1]==='rand'?Math.random():t[1]==='Ran#'?Math.round(Math.random()*1000)/1000:env.ans;
    case'v':return env.vars[t[1]]||0;
    case'p':return E(t[1]);
    case'neg':return -E(t[1]);
    case'frac':case'b':if(t[0]==='frac'){const d=E(t[2]);if(d===0)throw Error('Math ERROR');return E(t[1])/d}{
      const a=E(t[2]),b=E(t[3]);switch(t[1]){case'+':return a+b;case'-':return a-b;case'×':case'·':return a*b;
      case'÷':if(b===0)throw Error('Math ERROR');return a/b;
      case'Ｃ':if(!Number.isInteger(a)||!Number.isInteger(b)||b<0||a<b)throw Error('Math ERROR');{let r=1;for(let i=1;i<=b;i++)r=r*(a-b+i)/i;return Math.round(r)}
      case'Ｐ':if(!Number.isInteger(a)||!Number.isInteger(b)||b<0||a<b)throw Error('Math ERROR');{let r=1;for(let i=0;i<b;i++)r*=a-i;return r}}}break;
    case'pow':{const a=E(t[1]),b=E(t[2]);let r=Math.pow(a,b);if(isNaN(r)&&a<0){const q=ratApprox(b,99);if(q&&q[1]%2===1)r=(q[0]%2?-1:1)*Math.pow(-a,b)}return need(r)}
    case'post':{const a=E(t[2]);switch(t[1]){case'!':return fact(a);case'%':return a/100;case'²':return a*a;case'³':return a*a*a;case'⁻¹':if(a===0)throw Error('Math ERROR');return 1/a;
      case'°':return A==='Deg'?a:A==='Rad'?a*Math.PI/180:a*200/180}}break;
    case'eq':return E(t[1])-E(t[2]);
    case'f':{const f=t[1],a=t[2];
      if(f==='∫'){if(a.length<3)throw Error('Syntax ERROR');const lo=E(a[1]),hi=E(a[2]),n=600,h=(hi-lo)/n;let s=withX(a[0],lo)+withX(a[0],hi);for(let i=1;i<n;i++)s+=(i%2?4:2)*withX(a[0],lo+i*h);return clean(need(s*h/3))}
      if(f==='d/dx'){if(a.length<2)throw Error('Syntax ERROR');const x=E(a[1]),h=1e-3*Math.max(1,Math.abs(x)),F=y=>withX(a[0],y);return clean(need((F(x-2*h)-8*F(x-h)+8*F(x+h)-F(x+2*h))/(12*h)))}
      if(f==='nDeriv'){if(a.length<3)throw Error('Syntax ERROR');const x=E(a[2]),h=1e-3*Math.max(1,Math.abs(x)),F=y=>withX(a[0],y);return clean(need((F(x-2*h)-8*F(x-h)+8*F(x+h)-F(x+2*h))/(12*h)))}
      if(f==='fnInt'){if(a.length<4)throw Error('Syntax ERROR');const lo=E(a[2]),hi=E(a[3]),n=600,h=(hi-lo)/n;let s=withX(a[0],lo)+withX(a[0],hi);for(let i=1;i<n;i++)s+=(i%2?4:2)*withX(a[0],lo+i*h);return clean(need(s*h/3))}
      if(f==='Σ'){if(a.length<3)throw Error('Syntax ERROR');const lo=E(a[1]),hi=E(a[2]);if(!Number.isInteger(lo)||!Number.isInteger(hi)||hi<lo||hi-lo>1e6)throw Error('Math ERROR');let s=0;for(let i=lo;i<=hi;i++)s+=withX(a[0],i);return s}
      const v=a.map(E),x=v[0];switch(f){
      case'sin':return clean(Math.sin(toR(x)));case'cos':return clean(Math.cos(toR(x)));
      case'tan':{if(Math.abs(Math.cos(toR(x)))<1e-13)throw Error('Math ERROR');return clean(Math.tan(toR(x)))}
      case'sin⁻¹':if(Math.abs(x)>1)throw Error('Math ERROR');return fromR(Math.asin(x));
      case'cos⁻¹':if(Math.abs(x)>1)throw Error('Math ERROR');return fromR(Math.acos(x));
      case'tan⁻¹':return fromR(Math.atan(x));
      case'sinh':return Math.sinh(x);case'cosh':return Math.cosh(x);case'tanh':return Math.tanh(x);
      case'sinh⁻¹':return Math.asinh(x);case'cosh⁻¹':if(x<1)throw Error('Math ERROR');return Math.acosh(x);case'tanh⁻¹':if(Math.abs(x)>=1)throw Error('Math ERROR');return Math.atanh(x);
      case'log':if(v.length>1){if(x<=0||x===1||v[1]<=0)throw Error('Math ERROR');return Math.log(v[1])/Math.log(x)}if(x<=0)throw Error('Math ERROR');return Math.log10(x);
      case'ln':if(x<=0)throw Error('Math ERROR');return Math.log(x);
      case'√':if(x<0)throw Error('Math ERROR');return Math.sqrt(x);
      case'∛':return Math.cbrt(x);
      case'root':{if(v.length<2)throw Error('Syntax ERROR');const n=x,y=v[1];if(n===0)throw Error('Math ERROR');if(y<0){if(Number.isInteger(n)&&n%2)return -Math.pow(-y,1/n);throw Error('Math ERROR')}return Math.pow(y,1/n)}
      case'Abs':case'abs':return Math.abs(x);
      case'frac':{if(v.length<2)throw Error('Syntax ERROR');if(v[1]===0)throw Error('Math ERROR');return x/v[1]}
      case'round':return +x.toFixed(v.length>1?Math.max(0,Math.min(9,v[1])):9);case'iPart':return Math.trunc(x);case'fPart':return x-Math.trunc(x);case'int':return Math.floor(x);
      case'min':return Math.min(...v);case'max':return Math.max(...v);
      case'gcd':case'lcm':{if(v.length<2||!v.every(Number.isInteger))throw Error('Math ERROR');const g=gcd(v[0],v[1]);return f==='gcd'?g:Math.abs(v[0]*v[1])/g}
      case'Rnd':return +x.toPrecision(10);
      case'Pol':{if(v.length<2)throw Error('Syntax ERROR');const r=Math.hypot(x,v[1]),th=fromR(Math.atan2(v[1],x));env.out={kind:'Pol',r,th};env.vars.X=r;env.vars.Y=th;return r}
      case'Rec':{if(v.length<2)throw Error('Syntax ERROR');const X=clean(x*Math.cos(toR(v[1]))),Y=clean(x*Math.sin(toR(v[1])));env.out={kind:'Rec',x:X,y:Y};env.vars.X=X;env.vars.Y=Y;return X}}}}
    throw Error('Syntax ERROR')};
  const r=E(t);if(!isFinite(r))throw Error('Math ERROR');return r}
/* ---- exact forms ---- */
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a};
function ratApprox(x,maxD){const s=x<0?-1:1;x=Math.abs(x);let h1=1,h0=0,k1=0,k0=1,b=x;
  for(let i=0;i<40;i++){const a=Math.floor(b);[h1,h0]=[a*h1+h0,h1];[k1,k0]=[a*k1+k0,k1];if(k1>maxD)return null;
    if(Math.abs(x-h1/k1)<=1e-11*Math.max(1,x))return[s*h1,k1];const f=b-a;if(f<1e-12)break;b=1/f}
  return k1<=maxD&&Math.abs(x-h1/k1)<=1e-11*Math.max(1,x)?[s*h1,k1]:null}
const fracT=(p,q)=>q===1?String(p):`${p<0?'-':''}\\frac{${Math.abs(p)}}{${q}}`;
function surd(v){if(v<=0)return null;const r=ratApprox(v*v,9999);if(!r)return null;const N=r[0]*r[1];if(N>1e9)return null;
  let k=1,m=N;for(let i=Math.floor(Math.sqrt(N));i>1;i--)if(N%(i*i)===0){k=i;m=N/(i*i);break}if(m===1)return null;const g=gcd(k,r[1]);return{k:k/g,m,q:r[1]/g}}
const SQF=[];for(let m=2;m<=150;m++){let ok=true;for(let i=2;i*i<=m;i++)if(m%(i*i)===0){ok=false;break}if(ok)SQF.push(m)}
function surdSum(v){if(!isFinite(v)||Math.abs(v)>1e6)return null;
  for(const m of SQF){const r=Math.sqrt(m);for(let q=1;q<=12;q++)for(let k=1;k<=40;k++){if(gcd(k,q)!==1)continue;for(const sg of[1,-1]){const d=v-sg*k*r/q,a=ratApprox(d,12);if(a&&a[0]!==0&&Math.abs(d-a[0]/a[1])<1e-12*Math.max(1,Math.abs(v)))return{a,k:sg*k,q,m}}}}return null}
function surdSumT(o){const[p1,q1]=o.a,D=q1*o.q/gcd(q1,o.q),A=p1*(D/q1),K=o.k*(D/o.q),kk=Math.abs(K),rt=`${kk===1?'':kk}\\sqrt{${o.m}}`;
  let num=A>0||A<0?`${A}${K<0?'-':'+'}${rt}`:'';if(D===1)return num;
  if(A<0&&K<0)return`-\\frac{${-A}+${rt}}{${D}}`;return`\\frac{${num}}{${D}}`}
const surdT=s=>{const top=`${s.k===1?'':s.k}\\sqrt{${s.m}}`;return s.q===1?top:`\\frac{${top}}{${s.q}}`};
function sci(v,digits){const e=Math.floor(Math.log10(Math.abs(v))),m=(v/10**e).toFixed(Math.max(0,digits-1));return`${m}\\times10^{${e}}`}
function dec(v,f){f=f||{t:'Norm',n:1};if(v===0)return f.t==='Fix'?(0).toFixed(f.n):'0';const a=Math.abs(v);
  if(f.t==='Fix'&&a<1e10)return v.toFixed(f.n);if(f.t==='Sci')return sci(v,f.n);
  const lo=f.n===2?1e-9:1e-2;if(a>=1e10||a<lo){const e=Math.floor(Math.log10(a)),m=+(v/10**e).toPrecision(10);return`${m}\\times10^{${e}}`}return String(+v.toPrecision(10))}
function eng(v,shift){if(v===0)return'0';let e=Math.floor(Math.log10(Math.abs(v))/3)*3+shift*3;const m=+(v/10**e).toPrecision(10);return e?`${m}\\times10^{${e}}`:String(m)}
function exact(v){if(Math.abs(v)<1e-13)return{tex:'0',exact:true};
  if(Math.abs(v-Math.round(v))<1e-10*Math.max(1,Math.abs(v))&&Math.abs(v)<1e10)return{tex:String(Math.round(v)),exact:true,int:true};
  const r=ratApprox(v,9999);if(r)return{tex:fracT(r[0],r[1]),exact:true};
  const s=surd(Math.abs(v));if(s)return{tex:(v<0?'-':'')+surdT(s),exact:true};
  const pq=ratApprox(v/Math.PI,100);if(pq){const [p,q]=pq,a=Math.abs(p),top=`${a===1?'':a}\\pi`;return{tex:(p<0?'-':'')+(q===1?top:`\\frac{${top}}{${q}}`),exact:true}}
  const ss=surdSum(v);if(ss)return{tex:surdSumT(ss),exact:true};
  return{tex:dec(v),exact:false}}
/* ---- TeX of the input (natural display) ---- */
const FT={sin:'\\sin',cos:'\\cos',tan:'\\tan',sinh:'\\sinh',cosh:'\\cosh',tanh:'\\tanh',ln:'\\ln','sin⁻¹':'\\sin^{-1}','cos⁻¹':'\\cos^{-1}','tan⁻¹':'\\tan^{-1}','sinh⁻¹':'\\sinh^{-1}','cosh⁻¹':'\\cosh^{-1}','tanh⁻¹':'\\tanh^{-1}',Pol:'\\mathrm{Pol}',Rec:'\\mathrm{Rec}',Rnd:'\\mathrm{Rnd}'};
const atomic=t=>['n','c','v','p','f'].includes(t[0])&&!(t[0]==='n'&&t[3]!==undefined);
const wrapAdd=t=>t[0]==='b'&&(t[1]==='+'||t[1]==='-')||t[0]==='neg'?`\\left(${tex(t)}\\right)`:tex(t);
function tex(t){if(!t)return'';switch(t[0]){
  case'n':return t[3]!==undefined?`${t[2]}\\times10^{${t[3].replace('−','-')}}`:t[2];
  case'c':if(t[1]==='▮')return'\\color{#d62d20}{\\vert}';if(t[1]==='▢')return'\\square';return t[1]==='π'?'\\pi':t[1]==='e'?'e':t[1]==='Ran#'?'\\mathrm{Ran\\#}':'\\mathrm{Ans}';
  case'v':return t[1];
  case'p':return`\\left(${tex(t[1])}\\right)`;
  case'neg':return'-'+wrapAdd(t[1]);
  case'frac':return`\\frac{${tex(t[1])}}{${tex(t[2])}}`;
  case'eq':return`${tex(t[1])}=${tex(t[2])}`;
  case'pow':return`{${atomic(t[1])?tex(t[1]):'\\left('+tex(t[1])+'\\right)'}}^{${tex(t[2][0]==='p'?t[2][1]:t[2])}}`;
  case'post':{const a=atomic(t[2])?tex(t[2]):`\\left(${tex(t[2])}\\right)`;return{'!':a+'!','%':a+'\\%','²':`{${a}}^{2}`,'³':`{${a}}^{3}`,'⁻¹':`{${a}}^{-1}`,'°':`{${a}}^{\\circ}`}[t[1]]}
  case'b':{const [,o,a,b]=t;
    if(o==='+')return`${tex(a)}+${tex(b)}`;if(o==='-')return`${tex(a)}-${wrapAdd(b)}`;
    if(o==='×')return`${wrapAdd(a)}\\times ${wrapAdd(b)}`;if(o==='÷')return`${wrapAdd(a)}\\div ${wrapAdd(b)}`;if(o==='·')return`${wrapAdd(a)}${wrapAdd(b)}`;
    return`${wrapAdd(a)}\\,\\mathrm{${o==='Ｃ'?'C':'P'}}\\,${wrapAdd(b)}`}
  case'f':{const [,f,a]=t,x=tex(a[0]),y=a[1]?tex(a[1]):'',z=a[2]?tex(a[2]):'';
    if(f==='frac')return`\\frac{${x}}{${y}}`;
    if(f==='√')return`\\sqrt{${x}}`;if(f==='∛')return`\\sqrt[3]{${x}}`;if(f==='root')return`\\sqrt[${x}]{${y}}`;
    if(f==='Abs')return`\\left|${x}\\right|`;if(f==='log')return a.length>1?`\\log_{${x}}\\left(${y}\\right)`:`\\log\\left(${x}\\right)`;
    if(f==='∫')return`\\int_{${y}}^{${z}}${x}\\,dX`;if(f==='d/dx')return`\\frac{d}{dX}\\left(${x}\\right)\\Big|_{X=${y}}`;if(f==='Σ')return`\\sum_{X=${y}}^{${z}}\\left(${x}\\right)`;
    return`${FT[f]||'\\mathrm{'+f+'}'}\\left(${a.map(tex).join(',')}\\right)`}}
  return''}
/* ---- equation solvers ---- */
function cxT(re,im){const R=exact(re),I=exact(Math.abs(im));if(Math.abs(im)<1e-12)return R.tex;const it=I.tex==='1'?'i':I.tex+'i';return(Math.abs(re)<1e-12?'':R.tex)+(im<0?'-':Math.abs(re)<1e-12?'':'+')+it}
function quad(a,b,c){if(Math.abs(a)<1e-15)throw Error('Math ERROR');const D=b*b-4*a*c,p=-b/(2*a),q=Math.sqrt(Math.abs(D))/(2*Math.abs(a));
  if(Math.abs(D)<1e-12)return[['X',exact(p).tex]];
  if(D>0){const r1=p+q,r2=p-q,e1=exact(r1),e2=exact(r2);if(e1.exact&&e2.exact&&!/sqrt|pi/.test(e1.tex+e2.tex))return[['X_1',e1.tex],['X_2',e2.tex]];
    const pT=Math.abs(p)<1e-12?'':exact(p).tex;return[['X_1',pT+'+'+exact(q).tex],['X_2',pT+'-'+exact(q).tex]]}
  return[['X_1',cxT(p,q)],['X_2',cxT(p,-q)]]}
function cubic(a,b,c,d){if(Math.abs(a)<1e-15)throw Error('Math ERROR');b/=a;c/=a;d/=a;const f=x=>((x+b)*x+c)*x+d,df=x=>(3*x+2*b)*x+c;
  let best=null;const B=1+Math.max(Math.abs(b),Math.abs(c),Math.abs(d));
  for(let s=-B;s<=B&&best===null;s+=B/50){let y=s;for(let i=0;i<80;i++){const g=df(y);if(Math.abs(g)<1e-14)break;y-=f(y)/g}if(Math.abs(f(y))<1e-9)best=y}
  if(best===null){let lo=-B,hi=B;for(let i=0;i<200;i++){const m=(lo+hi)/2;(f(lo)*f(m)<=0)?hi=m:lo=m}best=(lo+hi)/2}
  const r=ratApprox(best,999);if(r&&Math.abs(f(r[0]/r[1]))<1e-12)best=r[0]/r[1];
  const qb=b+best,qc=c+best*qb,rest=quad(1,qb,qc);if(rest.length===1)rest.push(rest[0]);
  return[['X_1',exact(best).tex],['X_2',rest[0][1]],['X_3',rest[1][1]]]}
function lin(M){const n=M.length,A=M.map(r=>r.slice());
  for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;if(Math.abs(A[p][i])<1e-12)throw Error('No unique solution');[A[i],A[p]]=[A[p],A[i]];
    for(let r=0;r<n;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let c=i;c<=n;c++)A[r][c]-=f*A[i][c]}}
  return A.map((r,i)=>['XYZ'[i],exact(r[n]/r[i]).tex])}
function solveFor(tree,env,v0){const f=x=>ev(tree,{...env,vars:{...env.vars,X:x}});let x=v0||0,ok=false;
  for(const start of[x,1,-1,10,-10,100,0.5]){let y=start;for(let i=0;i<100;i++){const fy=f(y),h=1e-6*Math.max(1,Math.abs(y)),d=(f(y+h)-f(y-h))/(2*h);if(!isFinite(fy)||!isFinite(d)||d===0)break;const ny=y-fy/d;if(Math.abs(ny-y)<1e-12*Math.max(1,Math.abs(y))){y=ny;break}y=ny}
    try{if(Math.abs(f(y))<1e-9){x=y;ok=true;break}}catch(e){}}
  if(!ok)throw Error("Can't Solve");return{x:Math.abs(x)<1e-12?0:x,lr:f(x)}}
/* ---- statistics ---- */
function stats(rows,type){const xs=rows.map(r=>r[0]),n=xs.length;if(!n)throw Error('No data');const ys=rows.map(r=>r[1]);
  const sum=a=>a.reduce((s,v)=>s+v,0),mean=a=>sum(a)/a.length,o=[];
  const sx=sum(xs),sx2=sum(xs.map(v=>v*v)),mx=sx/n,sdp=Math.sqrt(Math.max(0,sx2/n-mx*mx)),sds=n>1?Math.sqrt(Math.max(0,(sx2-n*mx*mx)/(n-1))):NaN;
  const srt=xs.slice().sort((a,b)=>a-b),med=n%2?srt[(n-1)/2]:(srt[n/2-1]+srt[n/2])/2,half=a=>{const m=a.length;return m%2?a[(m-1)/2]:(a[m/2-1]+a[m/2])/2};
  o.push(['n',n],['\\bar{x}',mx],['\\Sigma x',sx],['\\Sigma x^2',sx2],['\\sigma_x',sdp],['s_x',sds],['\\min(x)',srt[0]],['Q_1',n>1?half(srt.slice(0,Math.floor(n/2))):srt[0]],['\\mathrm{med}',med],['Q_3',n>1?half(srt.slice(Math.ceil(n/2))):srt[0]],['\\max(x)',srt[n-1]]);
  if(type!=='1-VAR'){const sy=sum(ys),sy2=sum(ys.map(v=>v*v)),sxy=sum(xs.map((v,i)=>v*ys[i])),my=sy/n;
    o.push(['\\bar{y}',my],['\\Sigma y',sy],['\\Sigma y^2',sy2],['\\Sigma xy',sxy],['\\sigma_y',Math.sqrt(Math.max(0,sy2/n-my*my))]);
    if(type==='A+BX'){const Sxx=sx2-sx*sx/n,Sxy=sxy-sx*sy/n,Syy=sy2-sy*sy/n,B=Sxy/Sxx,A=my-B*mx,r=Sxy/Math.sqrt(Sxx*Syy);o.push(['A',A],['B',B],['r',r])}
    if(type==='_+CX²'){const M=[[n,sx,sx2,sy],[sx,sx2,sum(xs.map(v=>v**3)),sxy],[sx2,sum(xs.map(v=>v**3)),sum(xs.map(v=>v**4)),sum(xs.map((v,i)=>v*v*ys[i]))]];
      const s=lin(M.map(r=>r.slice()));const solve=(()=>{const A=M.map(r=>r.slice());for(let i=0;i<3;i++){let p=i;for(let r=i+1;r<3;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];for(let r=0;r<3;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let c=i;c<=3;c++)A[r][c]-=f*A[i][c]}}return A.map((r,i)=>r[3]/r[i])})();
      o.push(['A',solve[0]],['B',solve[1]],['C',solve[2]]);void s}}
  return o}
window.MBCalcEngine={parse,ev,tex,exact,dec,quad,cubic,lin,stats,solveFor};

/* ================= interface ================= */
const st={mode:'COMP',angle:'Deg',io:'Math',fmt:{t:'Norm',n:1},shift:false,alpha:false,hyp:false,pend:null,
  inp:'',cur:0,res:null,showDec:false,engS:0,ans:0,vars:{A:0,B:0,C:0,D:0,E:0,F:0,X:0,Y:0,M:0},hist:[],hi:-1,
  menu:null,msg:null,list:null,grid:null,base:'DEC',prompt:null,tbl:null,statType:null,statRows:[[null,null]],eqType:null,eqRows:null};
const MODES=[['1','COMP'],['2','CMPLX'],['3','STAT'],['4','BASE-N'],['5','EQN'],['6','MATRIX'],['7','TABLE'],['8','VECTOR']];
const VARKEY={neg:'A',dms:'B',hyp:'C',sin:'D',cos:'E',tan:'F',rp:'X',sd:'Y',mplus:'M'};
/* key table: id, main label, shift label, alpha label */
const KEYS={shift:['SHIFT'],alpha:['ALPHA'],calc:['CALC','SOLVE','='],int:['∫□','d/dx',':'],mode:['MODE','SETUP'],on:['ON'],inv:['x⁻¹','x!'],logab:['logₐb','Σ'],
  frac:['□⁄□','a b/c'],sqrt:['√□','∛□'],sq:['x²','x³'],pow:['x□','ˣ√□'],log:['log','10ˣ'],ln:['ln','eˣ'],
  neg:['(−)','∠','A'],dms:['°′″','←','B'],hyp:['hyp','Abs','C'],sin:['sin','sin⁻¹','D'],cos:['cos','cos⁻¹','E'],tan:['tan','tan⁻¹','F'],
  rcl:['RCL','STO'],eng:['ENG','←'],lp:['(','%'],rp:[')',',','X'],sd:['S⇔D','ab/c⇔d/c','Y'],mplus:['M+','M−','M'],
  n7:['7','CONST'],n8:['8','CONV'],n9:['9','CLR'],del:['DEL','INS'],ac:['AC','OFF'],
  n4:['4','MATRIX'],n5:['5','VECTOR'],n6:['6'],mul:['×','nPr'],div:['÷','nCr'],
  n1:['1','STAT'],n2:['2','CMPLX'],n3:['3','BASE'],add:['+','Pol'],sub:['−','Rec'],
  n0:['0','Rnd'],dot:['.','Ran#'],exp:['×10ˣ','π','e'],ans:['Ans','DRG▶'],eq:['=','%']};
const BASEL={sq:'DEC',pow:'HEX',log:'BIN',ln:'OCT'};
const root=document.createElement('div');root.id='calc';root.hidden=true;root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-label','Scientific calculator');
const keyBtn=(id,cls='')=>{const k=KEYS[id];return`<div class="ck ${cls}" data-k="${id}"><span class="ckl">${k[1]?`<b class="s">${k[1]}</b>`:''}${k[2]?`<b class="a">${k[2]}</b>`:''}</span><button data-ck="${id}" aria-label="${k[0]}">${k[0]}</button></div>`};
root.innerHTML=`<div class="cbar" id="cbar"><i class="grip" aria-hidden="true"></i><b>Calculator</b><em>Drag to move</em><span></span><button data-cact="copy" title="Copy this calculation onto the board">Copy to board</button><button data-cact="close" aria-label="Close calculator">×</button></div>
<div class="cbody"><div class="lcd"><div class="ind" id="cind"></div><div class="scr" id="cscr"></div></div>
<div class="ctop"><div class="cside">${keyBtn('shift','sh')}${keyBtn('alpha','al')}${keyBtn('calc')}${keyBtn('int')}</div>
<div class="dpad"><button data-ck="up" aria-label="Up">▲</button><button data-ck="left" aria-label="Left">◀</button><button data-ck="right" aria-label="Right">▶</button><button data-ck="down" aria-label="Down">▼</button><span>REPLAY</span></div>
<div class="cside">${keyBtn('mode')}${keyBtn('on')}${keyBtn('inv')}${keyBtn('logab')}</div></div>
<div class="cfun">${['frac','sqrt','sq','pow','log','ln','neg','dms','hyp','sin','cos','tan','rcl','eng','lp','rp','sd','mplus'].map(k=>keyBtn(k)).join('')}</div>
<div class="cnum">${['n7','n8','n9','del','ac','n4','n5','n6','mul','div','n1','n2','n3','add','sub','n0','dot','exp','ans','eq'].map(k=>keyBtn(k,{del:'org',ac:'org',eq:'blu'}[k]||(/^n\d|dot|exp|ans/.test(k)?'num':'num'))).join('')}</div></div>`;
const style=document.createElement('style');style.textContent=`
#calc{position:absolute;right:16px;top:10px;width:384px;transform-origin:top right;z-index:9;background:linear-gradient(#2e3540,#20262e);color:#e8edf3;border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.08);font-family:Lexend,system-ui,sans-serif;outline:none;scrollbar-width:none}
#calc[hidden]{display:none}
.ctabs{display:flex;gap:2px;padding:3px;border-radius:11px;background:rgba(0,0,0,.35)}.ctabs button{min-height:28px!important;padding:0 12px!important;border-radius:8px!important;border:0;font-size:12.5px!important;font-weight:700!important;color:#aab4c0!important;background:transparent!important;white-space:nowrap;cursor:pointer}.ctabs button[aria-selected=true]{background:#2f6bff!important;color:#fff!important;box-shadow:0 1px 3px rgba(0,0,0,.4)}.ctabs button:not([aria-selected=true]):hover{color:#fff!important;background:rgba(255,255,255,.1)!important}
.cbar{display:flex;align-items:center;gap:4px;padding:8px 8px 6px 12px;touch-action:none}
#calc .lcd,#calc .cbody{touch-action:none}
.cbar b{font-size:13px;font-weight:600;color:#e8edf3}.cbar em{font-style:normal;font-size:11px;color:#8d99a6;margin-left:6px}.cbar span{flex:1}
.grip{width:14px;height:18px;background:radial-gradient(circle,#8d99a6 1.4px,transparent 1.6px) 0 0/7px 6px;margin-right:4px;flex:none}
#calc{cursor:move}#calc button{cursor:pointer}
#calc.drag{box-shadow:0 24px 60px rgba(0,0,0,.5),0 0 0 3px #ffd24a}
.cbar button{min-height:32px;min-width:32px;border-radius:9px;color:#e8edf3;font-size:12px;font-weight:600;padding:0 9px;background:rgba(255,255,255,.08)}
.cbar button:hover{background:rgba(255,255,255,.16)}
.cbody{padding:4px 18px 20px}
.lcd{background:linear-gradient(#cfd8c6,#bfcab6);color:#15201a;border-radius:10px;padding:6px 12px 10px;box-shadow:inset 0 2px 6px rgba(0,0,0,.35);min-height:136px;margin-bottom:14px;border:3px solid #141a20}
.ind{display:flex;gap:7px;font-size:10px;font-weight:700;letter-spacing:.03em;min-height:14px;color:#26342b}
.ind .on{background:#26342b;color:#cfd8c6;padding:0 3px;border-radius:2px}
.scr{min-height:92px;display:flex;flex-direction:column;justify-content:space-between;gap:4px;font-size:17px}
.scr .lin{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;word-break:break-all;opacity:.75;min-height:18px}
.scr .cur{display:inline-block;width:2px;height:1.05em;background:#15201a;vertical-align:-2px;animation:cb 1s steps(2) infinite}
@keyframes cb{50%{opacity:0}}
.scr .nat{min-height:30px;overflow-x:auto;overflow-y:hidden;color:#15201a}.scr .nat.big{font-size:24px;min-height:58px;display:flex;align-items:center}
.scr .res{text-align:right;font-size:25px;min-height:30px;overflow-x:auto;overflow-y:hidden}
.scr mjx-assistive-mml{display:none!important}
.scr .err{text-align:center;margin:auto;font-weight:700;font-size:17px}.scr .err small{display:block;font-weight:500;font-size:11.5px;margin-top:4px}
.scr .menu{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;font-size:14px;font-weight:600}
.scr .menu.one{grid-template-columns:1fr}
.scr .lst{font-size:15px;display:grid;gap:2px}.scr .lst div{display:flex;justify-content:space-between;gap:8px;align-items:center}
.scr table{border-collapse:collapse;font-size:13px;width:100%;font-variant-numeric:tabular-nums}
.scr th{font-size:11px;text-align:center;border-bottom:1px solid #26342b;padding:1px 3px}
.scr td{text-align:right;padding:1px 4px;border-right:1px dotted #8c9a86;height:19px}.scr td:last-child{border-right:0}
.scr td.on{background:#26342b;color:#cfd8c6}
.scr .hint{font-size:11px;opacity:.75}
.ctop{display:grid;grid-template-columns:1fr 124px 1fr;gap:10px;align-items:center;margin-bottom:12px}
.cside{display:grid;grid-template-columns:1fr 1fr;gap:6px 7px}
.dpad{position:relative;width:124px;height:104px;border-radius:50%;background:radial-gradient(circle at 50% 45%,#4a5462,#2a313b);box-shadow:0 3px 0 #11161b,inset 0 1px 0 rgba(255,255,255,.15)}
.dpad button{position:absolute;min-width:36px;min-height:30px;color:#dfe6ee;font-size:12px;border-radius:10px}.dpad button:hover{background:rgba(255,255,255,.1)}
.dpad [data-ck=up]{left:44px;top:3px}.dpad [data-ck=down]{left:44px;bottom:3px}.dpad [data-ck=left]{left:3px;top:37px}.dpad [data-ck=right]{right:3px;top:37px}
.dpad span{position:absolute;left:0;right:0;top:46px;text-align:center;font-size:8.5px;letter-spacing:.06em;color:#9aa6b2;pointer-events:none}
.cfun{display:grid;grid-template-columns:repeat(6,1fr);gap:8px 7px;margin-bottom:14px}
.cnum{display:grid;grid-template-columns:repeat(5,1fr);gap:9px 9px}
.ck{display:flex;flex-direction:column;align-items:stretch;min-width:0}
.ckl{display:flex;justify-content:space-between;align-items:flex-end;gap:2px;height:16px;font-size:10px;line-height:14px;white-space:nowrap;overflow:hidden;padding:0 1px}
.ckl .s{color:#ffc940;font-weight:600;min-width:0;overflow:hidden}.ckl .a{color:#ff6b4a;font-weight:700;margin-left:auto;flex:none}
.ck button{font-family:Lexend,'Segoe UI Symbol',system-ui,sans-serif;min-height:36px;min-width:0;border-radius:9px;background:linear-gradient(#4b5563,#3a424d);color:#f1f4f8;font-size:13px;font-weight:600;box-shadow:0 2px 0 #151a20,inset 0 1px 0 rgba(255,255,255,.12);padding:0 2px;white-space:nowrap}
.ck button:active{transform:translateY(1px);box-shadow:0 1px 0 #151a20}
.cnum .ck button{min-height:48px;font-size:20px;background:linear-gradient(#f4f6f9,#dde2e9);color:#1d2633;box-shadow:0 2px 0 #8d96a3,inset 0 1px 0 #fff}
.cnum .ck.org button{background:linear-gradient(#ff9a3c,#ec7a12);color:#fff;box-shadow:0 2px 0 #9e4d05;font-size:15px}
.cnum .ck.blu button{background:linear-gradient(#3b7bff,#1d4ed8);color:#fff;box-shadow:0 2px 0 #13307f}
.cnum [data-k=ans] button{font-size:16px}
.cnum [data-k=mul] button,.cnum [data-k=div] button,.cnum [data-k=add] button,.cnum [data-k=sub] button,.cnum [data-k=eq] button{font-size:24px;font-weight:700}
.ck button.tx{font-size:16px;line-height:1;padding:0 3px;overflow:hidden}
.ck button.tx svg{max-width:100%;max-height:28px}
.cnum .ck button.tx{font-size:19px}
.ckl .tx{font-size:10.5px}.ckl .tx svg{max-width:100%;max-height:13px;vertical-align:-1px}
.ckl .s.tx,.ckl .a.tx{display:inline-flex;align-items:center}
.ctop .ck button{font-size:11.5px;letter-spacing:-.02em;padding:0 1px}
.ck.sh button{background:linear-gradient(#ffd45c,#f1ae12);color:#2b1d00;box-shadow:0 2px 0 #9a6c00,inset 0 1px 0 rgba(255,255,255,.4)}
.ck.al button{background:linear-gradient(#f05a4a,#cc3526);color:#fff;box-shadow:0 2px 0 #7c1d14,inset 0 1px 0 rgba(255,255,255,.25)}
#calc.shift .ck.sh button,#calc.alpha .ck.al button{box-shadow:0 0 0 3px #fff,0 2px 0 rgba(0,0,0,.4);transform:translateY(1px)}
@media (prefers-reduced-motion:reduce){.scr .cur{animation:none}}`;
document.head.appendChild(style);
(document.getElementById('stage')||document.body).appendChild(root);
const $=s=>root.querySelector(s);
/* ---------- input editing ---------- */
const TOKS=['frac(','sinh⁻¹(','cosh⁻¹(','tanh⁻¹(','sin⁻¹(','cos⁻¹(','tan⁻¹(','sinh(','cosh(','tanh(','sin(','cos(','tan(','log(','ln(','√(','∛(','root(','Abs(','∫(','d/dx(','Σ(','Pol(','Rec(','Rnd(','Ans','Ran#','⁻¹','10^(','e^('];
function tokBounds(s){const b=[0];let i=0;while(i<s.length){const t=TOKS.find(t=>s.startsWith(t,i));i+=t?t.length:1;b.push(i)}return b}
const BINOPS=['+','-','×','÷','^(','²','³','⁻¹','!','%','Ｃ','Ｐ','⁄','°'];
function ins(str,tail=''){st.msg=null;
  if(st.res!==null&&!st.prompt){if(BINOPS.some(o=>str.startsWith(o))&&st.mode==='COMP'){st.inp='Ans';st.cur=3}else{st.inp='';st.cur=0}st.res=null}
  if(st.grid){const g=st.grid;g.edit=(g.edit||'')+str;render();return}
  st.inp=st.inp.slice(0,st.cur)+str+tail+st.inp.slice(st.cur);st.cur+=str.length;st.hi=-1;render()}
function del(){if(st.grid){const g=st.grid;g.edit=(g.edit||'').slice(0,-1);render();return}
  if(st.res!==null){st.res=null}const b=tokBounds(st.inp),i=b.indexOf(st.cur);if(i>0){st.inp=st.inp.slice(0,b[i-1])+st.inp.slice(st.cur);st.cur=b[i-1]}render()}
function move(d){if(st.res!==null){st.res=null;st.cur=d<0?st.inp.length:0;render();return}const b=tokBounds(st.inp);let i=b.indexOf(st.cur);if(i<0)i=b.length-1;i=Math.max(0,Math.min(b.length-1,i+d));st.cur=b[i];render()}
const env=()=>({angle:st.angle,ans:st.ans,vars:st.vars});
function evalStr(s){const t=parse(s);if(!t)throw Error('Syntax ERROR');return ev(t,env())}
/* ---------- BASE-N ---------- */
const BR={DEC:10,HEX:16,BIN:2,OCT:8};
function baseEval(){const r=BR[st.base],dig=r===16?'[0-9A-F]':r===10?'[0-9]':r===8?'[0-7]':'[01]';
  const s=st.inp.replace(new RegExp(dig+'+','g'),m=>String(parseInt(m,r)));if(/[A-F]/.test(s)&&r!==16)throw Error('Syntax ERROR');
  let v=Math.trunc(ev(parse(s.replace(/[A-F]/g,'')),env()));if(Math.abs(v)>2**31)throw Error('Math ERROR');return v}
const baseStr=v=>{const r=BR[st.base];if(r===10)return String(v);const u=v<0?(v>>>0):v;return u.toString(r).toUpperCase()};
/* ---------- calculation ---------- */
function equals(){
  if(st.prompt)return promptOK();
  if(st.grid)return gridEq();
  if(st.mode==='TABLE')return tableStart();
  if(!st.inp.trim()&&st.res===null)return;
  try{if(st.mode==='BASE-N'){const v=baseEval();st.ans=v;st.res={v,base:true}}
    else{const e=env(),t=parse(st.inp);if(!t)return;if(t[0]==='eq')throw Error('Syntax ERROR');const v=ev(t,e);st.ans=v;st.res={v,out:e.out};st.showDec=st.io!=='Math';st.engS=0}
    st.hist.push({inp:st.inp,res:st.res});if(st.hist.length>30)st.hist.shift();st.hi=-1}
  catch(err){st.msg=err.message}render()}
function resTeX(){const r=st.res;if(!r)return'';if(r.base)return`\\mathrm{${baseStr(r.v)}}`;
  if(r.out&&r.out.kind==='Pol')return`r=${fmtV(r.out.r)},\\ \\theta=${fmtV(r.out.th)}`;
  if(r.out&&r.out.kind==='Rec')return`X=${fmtV(r.out.x)},\\ Y=${fmtV(r.out.y)}`;
  if(st.engS)return eng(r.v,st.engS-1);return fmtV(r.v)}
function fmtV(v){if(!st.showDec&&st.io==='Math'&&st.fmt.t==='Norm'){const e=exact(v);if(e.exact)return e.tex}return dec(v,st.fmt)}
/* ---------- grids (STAT data, EQN coefficients) ---------- */
function gridRender(){const g=st.grid,[r0,c0]=g.cell;const start=Math.max(0,Math.min(r0-1,g.rows.length-3));
  let h='<table><tr><th></th>'+g.head.map(x=>`<th>${x}</th>`).join('')+'</tr>';
  for(let r=start;r<Math.min(g.rows.length,start+3);r++){h+=`<tr><th>${r+1}</th>`+g.head.map((_,c)=>{const on=r===r0&&c===c0,v=g.rows[r][c];return`<td class="${on?'on':''}">${on&&g.edit?esc(g.edit):v==null?'':esc(String(+v.toPrecision(6)))}</td>`}).join('')+'</tr>'}
  return h+'</table>'+`<div class="hint">${g.kind==='eqn'?'Type each number, press =. Press = again on a full table to solve.':'Type a value, press =. Press AC for the results.'}</div>`}
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
function gridEq(){const g=st.grid,[r,c]=g.cell;
  if(g.edit){try{g.rows[r][c]=evalStr(g.edit)}catch(e){st.msg=e.message;render();return}g.edit='';
    if(c<g.head.length-1)g.cell=[r,c+1];else if(r<g.rows.length-1||g.kind==='stat'){if(r===g.rows.length-1)g.rows.push(g.head.map(()=>null));g.cell=[r+1,0]}render();return}
  if(g.kind==='eqn'&&g.rows.every(row=>row.every(v=>v!=null)))return eqnSolve();
  if(g.kind==='stat'){if(r<g.rows.length-1)g.cell=[r+1,c];render()}}
function gridMove(dr,dc){const g=st.grid;g.edit='';let [r,c]=g.cell;r=Math.max(0,Math.min(g.rows.length-1,r+dr));c=Math.max(0,Math.min(g.head.length-1,c+dc));g.cell=[r,c];render()}
/* ---------- EQN ---------- */
const EQT={'1':['anX+bnY=cn',['a','b','c'],2],'2':['anX+bnY+cnZ=dn',['a','b','c','d'],3],'3':['aX²+bX+c=0',['a','b','c'],1],'4':['aX³+bX²+cX+d=0',['a','b','c','d'],1]};
function eqnStart(k){const [name,head,n]=EQT[k];st.mode='EQN';st.eqType=k;st.grid={kind:'eqn',head,rows:Array.from({length:n},()=>head.map(()=>null)),cell:[0,0],edit:''};st.list=null;render()}
function eqnSolve(){const g=st.grid,k=st.eqType;try{let sol;const R=g.rows;
    if(k==='1')sol=lin(R.map(r=>r.slice()));else if(k==='2')sol=lin(R.map(r=>r.slice()));else if(k==='3')sol=quad(...R[0]);else sol=cubic(...R[0]);
    st.list={title:EQT[k][0],plain:1,items:sol.map(([l,t])=>[l,t]),back:'grid'};st.grid=null;st.saved=g}catch(e){st.msg=e.message==='No unique solution'?'No Solution':e.message}render()}
/* ---------- STAT ---------- */
const STT=[['1','1-VAR'],['2','A+BX'],['3','_+CX²']];
function statStart(type){st.mode='STAT';st.statType=type;st.grid={kind:'stat',head:type==='1-VAR'?['x']:['x','y'],rows:[type==='1-VAR'?[null]:[null,null]],cell:[0,0],edit:''};st.list=null;render()}
function statResults(){const g=st.grid||st.saved;const rows=g.rows.filter(r=>r.every(v=>v!=null));try{const o=stats(rows.map(r=>[r[0],r[1]]),st.statType);
    st.saved=g;st.grid=null;st.list={title:st.statType+' results',plain:1,items:o.map(([l,v])=>[l,isNaN(v)?'\\text{—}':fmtV(v)]),back:'grid',top:0}}catch(e){st.msg=e.message==='No data'?'Enter some data first':e.message}render()}
/* ---------- TABLE ---------- */
function tableStart(){if(!st.tbl)st.tbl={stage:'f',f:'',start:1,end:5,step:1};const t=st.tbl;
  if(t.stage==='f'){if(!st.inp.trim())return;try{parse(st.inp)}catch(e){st.msg=e.message;render();return}t.f=st.inp;t.stage='start';st.prompt={label:'Start?',key:'start',def:t.start};st.inp='';st.cur=0;render()}}
function tableBuild(){const t=st.tbl;try{const tr=parse(t.f),n=Math.floor((t.end-t.start)/t.step+1e-9)+1;if(!(n>0)||n>45)throw Error('Range ERROR');
    const rows=[];for(let i=0;i<n;i++){const x=t.start+i*t.step;let y;try{y=ev(tr,{...env(),vars:{...st.vars,X:x}});y=+y.toPrecision(10)}catch(e){y='ERROR'}rows.push([+x.toPrecision(10),y])}
    st.list={title:'f(X)='+t.f,table:rows,back:'tablef',top:0};t.stage='f'}catch(e){st.msg=e.message}render()}
/* ---------- prompts (CALC, SOLVE, TABLE ranges, Fix/Sci digits) ---------- */
function promptOK(){const p=st.prompt;let v=null;
  if(st.inp.trim()){try{v=evalStr(st.inp)}catch(e){st.msg=e.message;render();return}}
  if(p.key==='fix'||p.key==='sci'){const n=Math.round(v??(p.key==='fix'?2:10));st.fmt={t:p.key==='fix'?'Fix':'Sci',n:p.key==='fix'?Math.max(0,Math.min(9,n)):Math.max(1,Math.min(10,n))};st.prompt=null;st.inp=st.lastInp||'';st.cur=st.inp.length;render();return}
  if(st.mode==='TABLE'&&st.tbl&&['start','end','step'].includes(p.key)){st.tbl[p.key]=v??p.def;const nxt={start:['end','End?'],end:['step','Step?']}[p.key];
    st.inp='';st.cur=0;if(nxt){st.prompt={label:nxt[1],key:nxt[0],def:st.tbl[nxt[0]]};render()}else{st.prompt=null;st.inp=st.tbl.f;st.cur=st.inp.length;tableBuild()}return}
  if(p.vars){st.vars[p.vars[p.i]]=v??st.vars[p.vars[p.i]];p.i++;st.inp='';st.cur=0;
    if(p.i<p.vars.length){render();return}
    st.prompt=null;st.inp=p.expr;st.cur=st.inp.length;
    if(p.solve){try{const t=parse(p.expr),r=solveFor(t,env(),st.vars.X);st.vars.X=r.x;st.ans=r.x;st.list={title:tex(t),items:[['X',fmtV(r.x)],['L-R',fmtV(Math.abs(r.lr)<1e-9?0:r.lr)]],back:'inp'}}catch(e){st.msg=e.message}render();return}
    equals();return}}
function varsIn(s){const t=tokens(s),seen=[];t.forEach(x=>{if(x.v&&!seen.includes(x.v))seen.push(x.v)});return seen}
function startCalc(solve){if(!st.inp.trim()||st.mode!=='COMP')return;const vs=varsIn(st.inp);let v=vs.slice();
  if(solve){try{const t=parse(st.inp);void t}catch(e){st.msg=e.message;render();return}v=vs.filter(x=>x!=='X');v.push('X')}
  if(!v.length){equals();return}st.prompt={vars:v,i:0,expr:st.inp,solve};st.res=null;st.inp='';st.cur=0;render()}
/* ---------- menus ---------- */
function showMenu(m){st.menu=m;render()}
function modeMenu(){showMenu({items:MODES.map(([n,l])=>[n,l]),pick:n=>{const l=MODES.find(m=>m[0]===n)[1];st.menu=null;resetScreen();
  if(l==='COMP'){st.mode='COMP';render()}else if(l==='STAT')showMenu({one:true,items:STT.map(([n,t])=>[n,t]),pick:k=>{st.menu=null;statStart(STT.find(s=>s[0]===k)[1])}});
  else if(l==='EQN')showMenu({one:true,items:Object.entries(EQT).map(([k,v])=>[k,v[0]]),pick:k=>{st.menu=null;eqnStart(k)}});
  else if(l==='TABLE'){st.mode='TABLE';st.tbl={stage:'f',f:'',start:1,end:5,step:1};render()}
  else if(l==='BASE-N'){st.mode='BASE-N';st.base='DEC';render()}
  else{st.mode='COMP';st.msg=l+' mode isn’t available yet';render()}}})}
function setupMenu(){showMenu({items:[['1','MthIO'],['2','LineIO'],['3','Deg'],['4','Rad'],['5','Gra'],['6','Fix'],['7','Sci'],['8','Norm']],pick:n=>{st.menu=null;
  if(n==='1')st.io='Math';else if(n==='2')st.io='Line';else if(n==='3')st.angle='Deg';else if(n==='4')st.angle='Rad';else if(n==='5')st.angle='Gra';
  else if(n==='6'||n==='7'){st.lastInp=st.inp;st.prompt={label:n==='6'?'Fix 0~9?':'Sci 0~9?',key:n==='6'?'fix':'sci'};st.inp='';st.cur=0}
  else if(n==='8')st.fmt={t:'Norm',n:st.fmt.t==='Norm'&&st.fmt.n===1?2:1};render()}})}
function clrMenu(){showMenu({one:true,items:[['1','Setup'],['2','Memory'],['3','All']],pick:n=>{st.menu=null;if(n!=='2'){st.angle='Deg';st.io='Math';st.fmt={t:'Norm',n:1}}if(n!=='1'){for(const k in st.vars)st.vars[k]=0;st.ans=0}if(n==='3'){st.mode='COMP';st.hist=[];resetScreen()}st.msg='Clear '+(n==='1'?'Setup':n==='2'?'Memory':'All')+' done';render()}})}
function resetScreen(){st.inp='';st.cur=0;st.res=null;st.list=null;st.grid=null;st.prompt=null;st.msg=null;st.tbl=null}
/* ---------- key dispatch ---------- */
function press(id){
  if(id==='shift'){st.shift=!st.shift;st.alpha=false;render();return}
  if(id==='alpha'){st.alpha=!st.alpha;st.shift=false;render();return}
  const S=st.shift,A=st.alpha;st.shift=false;st.alpha=false;
  if(id==='on'){resetScreen();st.menu=null;render();return}
  if(st.msg&&id!=='left'&&id!=='right'){st.msg=null;if(id==='ac'){if(!st.grid){st.inp='';st.cur=0;st.res=null}render();return}}
  else if(st.msg){st.msg=null;render();return}
  if(st.menu){if(/^n\d$/.test(id)){const n=id[1];if(st.menu.items.some(i=>i[0]===n))st.menu.pick(n)}else if(id==='ac'||id==='mode'){st.menu=null;render()}return}
  if(st.pend){const v=VARKEY[id];const p=st.pend;st.pend=null;if(v){if(p==='sto'){st.vars[v]=st.ans;st.msg=null;st.list={title:'',items:[[`\\mathrm{Ans}\\to ${v}`,fmtV(st.ans)]],back:'inp'}}else{st.list={title:'',items:[[v,fmtV(st.vars[v])]],back:'inp'}}}render();return}
  if(st.list){if(id==='up'||id==='down'){st.list.top=Math.max(0,(st.list.top||0)+(id==='up'?-1:1));render();return}
    if(id==='ac'||id==='eq'){const b=st.list.back;st.list=null;if(b==='grid'&&st.saved){st.grid=st.saved}if(b==='tablef'){st.inp=st.tbl?st.tbl.f:'';st.cur=st.inp.length}render();return}
    if(id!=='mode'&&!(S&&id==='mode'))return}
  if(st.mode==='STAT'&&S&&id==='n1'){statResults();return}
  // shifted layer
  if(S){switch(id){
    case'mode':return setupMenu();case'n9':return clrMenu();case'calc':return startCalc(true);
    case'rcl':st.pend='sto';render();return;
    case'inv':return ins('!');case'logab':return ins('Σ(',',,)');case'int':return ins('d/dx(',',)');
    case'frac':return ins('frac(',',)');case'sqrt':return ins('∛(',')');case'sq':return ins('³');case'pow':return ins('root(',',)');case'log':return ins('10^(',')');case'ln':return ins('e^(',')');
    case'hyp':return ins('Abs(',')');case'sin':case'cos':case'tan':{const h=st.hyp;st.hyp=false;return ins((h?id+'h':id)+'⁻¹(',')')}
    case'lp':return ins('%');case'rp':return ins(',');
    case'sd':return toggleDec();
    case'mplus':return memAdd(-1);
    case'mul':return ins('Ｐ');case'div':return ins('Ｃ');case'add':return ins('Pol(',',)');case'sub':return ins('Rec(',',)');
    case'n0':return ins('Rnd(',')');case'dot':return ins('Ran#');case'exp':return ins('π');case'eq':return ins('%');
    case'eng':st.engS=st.res?(st.engS||1)+1:0;render();return;
    case'ac':root.hidden=true;H.onClose&&H.onClose();return;
    case'n1':case'n2':case'n3':case'n4':case'n5':case'n7':case'n8':case'ans':case'del':st.msg='Not available yet';render();return}}
  if(A){if(VARKEY[id])return ins(VARKEY[id]);if(id==='exp')return ins('e');if(id==='calc')return ins('=');if(id==='int')return ins(':');}
  if(st.mode==='BASE-N'){if(BASEL[id]){if(st.res&&st.res.base){st.base=BASEL[id];render();return}st.base=BASEL[id];render();return}
    if(VARKEY[id]&&'ABCDEF'.includes(VARKEY[id])&&st.base==='HEX')return ins(VARKEY[id])}
  if(st.grid){if(id==='up')return gridMove(-1,0);if(id==='down')return gridMove(1,0);if(id==='left')return gridMove(0,-1);if(id==='right')return gridMove(0,1);
    if(id==='ac'){if(st.grid.kind==='stat'){if(st.grid.edit){st.grid.edit='';render();return}return statResults()}st.grid.edit='';render();return}}
  switch(id){
    case'mode':return modeMenu();
    case'calc':return startCalc(false);
    case'int':return ins('∫(',',,)');
    case'inv':return ins('⁻¹');case'logab':return ins('log(',',)');
    case'frac':return ins('frac(',',)');case'sqrt':return ins('√(',')');case'sq':return ins('²');case'pow':return ins('^(',')');case'log':return ins('log(',')');case'ln':return ins('ln(',')');
    case'neg':return ins('-');case'dms':return ins('°');case'hyp':st.hyp=!st.hyp;render();return;
    case'sin':case'cos':case'tan':{const h=st.hyp;st.hyp=false;return ins(id+(h?'h':'')+'(',')')}
    case'rcl':st.pend='rcl';render();return;
    case'eng':if(st.res){st.engS=(st.engS||1)+1;if(st.engS>4)st.engS=1}render();return;
    case'lp':return ins('(');case'rp':return ins(')');
    case'sd':return toggleDec();
    case'mplus':return memAdd(1);
    case'del':return del();
    case'ac':if(st.prompt){st.prompt=null;st.inp='';st.cur=0}else{st.inp='';st.cur=0;st.res=null}if(st.mode==='TABLE')st.tbl={stage:'f',f:'',start:1,end:5,step:1};render();return;
    case'mul':return ins('×');case'div':return ins('÷');case'add':return ins('+');case'sub':return ins('-');
    case'dot':return ins('.');case'exp':return ins('E');case'ans':return ins('Ans');case'eq':return equals();
    case'left':return move(-1);case'right':return move(1);
    case'up':case'down':{if(!st.hist.length)return;st.hi=st.hi<0?st.hist.length-1:Math.max(0,Math.min(st.hist.length-1,st.hi+(id==='up'?-1:1)));const h=st.hist[st.hi];st.inp=h.inp;st.cur=h.inp.length;st.res=h.res;render();return}
    default:if(/^n\d$/.test(id))return ins(id[1])}}
function toggleDec(){if(st.res&&!st.res.base){st.showDec=!st.showDec;render()}}
function memAdd(sign){try{const v=st.res?st.res.v:evalStr(st.inp);st.vars.M+=sign*v;st.ans=v;if(!st.res){st.res={v};st.showDec=st.io!=='Math'}}catch(e){st.msg=e.message}render()}
/* ---------- rendering ---------- */
/* key faces drawn as maths (MathJax), falling back to the plain labels */
const KTEX={int:'\\int_{\\square}^{\\square}',inv:'x^{-1}',logab:'\\log_{\\square}\\square',frac:'\\frac{\\square}{\\square}',sqrt:'\\sqrt{\\square}',sq:'x^{2}',pow:'x^{\\square}',
  log:'\\log',ln:'\\ln',neg:'(-)',dms:'{}^{\\circ}\\,{}^{\\prime}\\,{}^{\\prime\\prime}',sin:'\\sin',cos:'\\cos',tan:'\\tan',sd:'S\\Leftrightarrow D',
  exp:'\\times10^{x}',lp:'(',rp:')'};
const STEX={int:'\\frac{d}{dx}\\square',inv:'x!',logab:'\\Sigma',sqrt:'\\sqrt[3]{\\square}',sq:'x^{3}',pow:'\\sqrt[\\square]{\\square}',log:'10^{\\square}',ln:'e^{\\square}',
  hyp:'\\left|\\square\\right|',sin:'\\sin^{-1}',cos:'\\cos^{-1}',tan:'\\tan^{-1}',exp:'\\pi',mul:'{}_{n}P_{r}',div:'{}_{n}C_{r}',lp:'\\%',eq:'\\%',sd:'a\\tfrac{b}{c}\\Leftrightarrow\\tfrac{d}{c}'};
const ATEX={exp:'e'};
const KFACE={};
function texSvg(t){try{const n=MathJax.tex2svg(t,{display:false}),s=n.querySelector('svg');if(!s)return null;s.removeAttribute('role');s.setAttribute('aria-hidden','true');s.style.verticalAlign='middle';return s}catch(e){return null}}
function setFace(k){const b=root.querySelector(`[data-ck=${k}]`);if(!b)return;if(KFACE[k])b.replaceChildren(KFACE[k].cloneNode(true));else b.textContent=KEYS[k][0]}
function applyTexLabels(){if(!window.MathJax||!MathJax.tex2svg)return;
  for(const k in KTEX){const s=texSvg(KTEX[k]);if(s){KFACE[k]=s;if(!(st.mode==='BASE-N'&&BASEL[k]))setFace(k);root.querySelector(`[data-ck=${k}]`).classList.add('tx')}}
  for(const k in STEX){const el=root.querySelector(`[data-k=${k}] .ckl .s`),s=texSvg(STEX[k]);if(el&&s){el.replaceChildren(s);el.classList.add('tx')}}
  for(const k in ATEX){const el=root.querySelector(`[data-k=${k}] .ckl .a`),s=texSvg(ATEX[k]);if(el&&s){el.replaceChildren(s);el.classList.add('tx')}}}
let mjOK=false,mj=null;const MJ=()=>mj||(mj=(H.loadMJ?H.loadMJ():Promise.reject()).then(m=>{mjOK=true;applyTexLabels();render();return m}).catch(()=>null));
function texNode(t){if(mjOK&&window.MathJax&&MathJax.tex2svg){try{const n=MathJax.tex2svg(t,{display:false});const s=n.querySelector('svg');if(s){s.style.maxWidth='none';return n}}catch(e){}}const d=document.createElement('span');d.textContent=plainTex(t);return d}
function plainTex(t){return t.replace(/\\color\{[^}]*\}/g,'').replace(/\\vert/g,'|').replace(/\\square|\\Box/g,'▢').replace(/\\sqrt/g,'√').replace(/\\times/g,'×').replace(/\\div/g,'÷').replace(/\\pi/g,'π').replace(/\\theta/g,'θ').replace(/\\pm/g,'±').replace(/\\cdot/g,'·').replace(/\\int/g,'∫').replace(/\\sum/g,'Σ').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,'($1)/($2)').replace(/\\[a-zA-Z]+/g,'').replace(/\\[,;! ]/g,'').replace(/[{}]/g,'')}
function naturalTeX(){const s=st.res===null?st.inp.slice(0,st.cur)+'▮'+st.inp.slice(st.cur):st.inp;if(!s)return null;
  const fill=x=>x.replace(/\(\)/g,'(▢)').replace(/\(,/g,'(▢,').replace(/,(?=[,)])/g,',▢').replace(/,$/,',▢');
  const tries=[s,s+'▢',s+'▢)'].map(fill);for(const t of tries){try{const tr=parse(t);if(tr)return tex(tr)}catch(e){}}return null}
function render(){root.classList.toggle('shift',st.shift);root.classList.toggle('alpha',st.alpha);
  const ind=[['S',st.shift],['A',st.alpha],['M',st.vars.M!==0],[st.pend==='sto'?'STO':st.pend==='rcl'?'RCL':'',!!st.pend],['hyp',st.hyp],[st.angle==='Deg'?'D':st.angle==='Rad'?'R':'G',true],[st.io==='Math'?'Math':'',st.io==='Math'],[st.fmt.t==='Norm'?'':st.fmt.t.toUpperCase(),st.fmt.t!=='Norm'],[st.mode==='COMP'?'':st.mode==='BASE-N'?st.base:st.mode,st.mode!=='COMP']];
  $('#cind').innerHTML=ind.map(([l,on])=>l&&on?`<span class="${['S','A','STO','RCL','hyp'].includes(l)?'on':''}">${l}</span>`:'').join('');
  if(st.mode==='BASE-N')['sq','pow','log','ln'].forEach(k=>{root.querySelector(`[data-ck=${k}]`).textContent=BASEL[k]});else{for(const k of['sq','pow','log','ln'])setFace(k)}
  const scr=$('#cscr');scr.replaceChildren();
  if(st.msg){scr.innerHTML=`<div class="err">${esc(st.msg)}<small>[AC] : Cancel</small></div>`;return}
  if(st.menu){scr.innerHTML=`<div class="menu ${st.menu.one?'one':''}">${st.menu.items.map(([n,l])=>`<span>${n}:${esc(l)}</span>`).join('')}</div>`;return}
  if(st.list){const L=st.list,box=document.createElement('div');box.className='lst';
    if(L.table){const top=L.top||0;box.innerHTML=`<table><tr><th></th><th>X</th><th>F(X)</th></tr>${L.table.slice(top,top+4).map((r,i)=>`<tr><th>${top+i+1}</th><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><div class="hint">▲▼ scroll · AC back</div>`;scr.appendChild(box);return}
    if(L.title){const t=document.createElement('div');t.className='hint';if(L.plain)t.textContent=L.title;else t.appendChild(texNode(L.title));box.appendChild(t)}
    const top=L.top||0;L.items.slice(top,top+3).forEach(([l,v])=>{const r=document.createElement('div');r.appendChild(texNode(l+'='));r.appendChild(texNode(v));box.appendChild(r)});
    if(L.items.length>3){const h=document.createElement('div');h.className='hint';h.textContent=`▲▼ ${top+1}–${Math.min(L.items.length,top+3)} of ${L.items.length}`;box.appendChild(h)}
    scr.appendChild(box);return}
  if(st.grid){scr.innerHTML=gridRender();return}
  const natural=st.io==='Math'&&st.mode!=='BASE-N'&&!st.prompt;
  const lin=document.createElement('div');lin.className='lin';
  const pre=st.prompt?(st.prompt.vars?st.prompt.vars[st.prompt.i]+'?  ':st.prompt.label+'  '):st.mode==='TABLE'?'f(X)=':'';
  const shown=st.inp.replace(/Ｃ/g,'C').replace(/Ｐ/g,'P');const curPos=shown.length-(st.inp.length-st.cur);
  lin.append(pre+shown.slice(0,curPos));if(st.res===null){const c=document.createElement('span');c.className='cur';lin.append(c)}lin.append(shown.slice(curPos));
  const nat=document.createElement('div');nat.className='nat';
  let shownNat=false;
  if(natural){const d=naturalTeX();if(d!=null){nat.appendChild(texNode((st.mode==='TABLE'?'f(X)=':'')+d));shownNat=mjOK}}
  if(shownNat){lin.style.display='none';nat.classList.add('big')}
  if(st.prompt&&!st.prompt.vars&&st.prompt.def!=null){const d=document.createElement('div');d.className='hint';d.textContent='Press = to keep '+st.prompt.def;nat.appendChild(d)}
  if(st.prompt&&st.prompt.vars){const d=document.createElement('div');d.className='hint';d.textContent=`${st.prompt.vars[st.prompt.i]} = ${+st.vars[st.prompt.vars[st.prompt.i]].toPrecision(10)}  (type a value or press =)`;nat.appendChild(d)}
  if(st.mode==='TABLE'&&!st.prompt&&!st.inp){const d=document.createElement('div');d.className='hint';d.textContent='Type f(X) using ALPHA ) for X, then press =';nat.appendChild(d)}
  const res=document.createElement('div');res.className='res';if(st.res)res.appendChild(texNode(resTeX()));
  scr.append(lin,nat,res)}
/* ---------- events ---------- */
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ck){press(b.dataset.ck);root.focus({preventScroll:true})}
  if(b.dataset.cact==='close'){root.hidden=true;H.onClose&&H.onClose()}
  if(b.dataset.cact==='copy')copyToBoard()});
root.addEventListener('pointerdown',e=>e.stopPropagation());
root.addEventListener('keydown',e=>{e.stopPropagation();const k=e.key,m={'Enter':'eq','=':'eq','Backspace':'del','Delete':'del','Escape':'ac','ArrowLeft':'left','ArrowRight':'right','ArrowUp':'up','ArrowDown':'down','+':'add','-':'sub','*':'mul','/':'div','(':'lp',')':'rp','.':'dot',',':null}[k];
  if(e.ctrlKey||e.metaKey)return;
  if(m){e.preventDefault();press(m);return}if(k===','){e.preventDefault();ins(',');return}if(k==='^'){e.preventDefault();ins('^(');return}if(k==='!'){e.preventDefault();ins('!');return}if(k==='%'){e.preventDefault();ins('%');return}
  if(/^[0-9]$/.test(k)){e.preventDefault();press('n'+k);return}
  if(/^[a-fxym]$/i.test(k)&&k.length===1){e.preventDefault();ins(k.toUpperCase());return}});
{const bar=root;let d=null;bar.addEventListener('pointerdown',e=>{if(e.target.closest('button,input'))return;e.preventDefault();bar.setPointerCapture(e.pointerId);root.classList.add('drag');const r=root.getBoundingClientRect(),p=root.offsetParent.getBoundingClientRect();root.style.transformOrigin='top left';d={x:e.clientX,y:e.clientY,l:r.left-p.left,t:r.top-p.top,w:r.width,h:r.height}});
  bar.addEventListener('pointermove',e=>{if(!d)return;const p=root.offsetParent;root.style.right='auto';root.style.left=Math.max(0,Math.min(p.clientWidth-d.w,d.l+e.clientX-d.x))+'px';root.style.top=Math.max(0,Math.min(p.clientHeight-d.h,d.t+e.clientY-d.y))+'px'});
  const up=()=>{d=null;root.classList.remove('drag')};bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up)}
function copyToBoard(){let t='';
  if(st.list&&!st.list.table)t=(st.list.title?st.list.title+'\\quad ':'')+st.list.items.map(([l,v])=>`${l}=${v}`).join(',\\ ');
  else if(st.res&&st.inp){try{t=tex(parse(st.inp))+'='+resTeX()}catch(e){t=resTeX()}}
  else if(st.inp){try{t=tex(parse(st.inp))}catch(e){}}
  if(!t){H.toast&&H.toast('Do a calculation first');return}H.addEq&&H.addEq(t)}
/* scale the whole calculator to fit the board area, as large as it comfortably fits */
function fit(){if(root.hidden)return;const p=root.offsetParent;if(!p)return;root.style.transform='none';
  const nh=root.offsetHeight,nw=root.offsetWidth,ph=p.clientHeight,pw=p.clientWidth;
  const s=Math.max(.45,Math.min(1.6,(ph-20)/nh,(pw-20)/nw));root.style.transform=`scale(${s})`;
  root.style.transformOrigin=root.style.left?'top left':'top right';
  if(root.style.left){const l=parseFloat(root.style.left);root.style.left=Math.max(0,Math.min(pw-nw*s-6,l))+'px'}
  const t=parseFloat(root.style.top)||10;root.style.top=Math.max(6,Math.min(ph-nh*s-6,t))+'px'}
{const ro=new ResizeObserver(()=>fit());ro.observe(root.offsetParent||document.body)}
window.MBCalc={toggle(){root.hidden=!root.hidden;if(!root.hidden){Object.assign(st,{inp:'',cur:0,res:null,showDec:false,engS:0,shift:false,alpha:false,hyp:false,pend:null,menu:null,msg:null,list:null,prompt:null,hi:-1});MJ();render();root.style.top='10px';fit();root.focus({preventScroll:true})}return!root.hidden},fit,isOpen:()=>!root.hidden,press,state:st};
render();
})();
