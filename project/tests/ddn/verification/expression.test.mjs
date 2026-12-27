import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.DDN_BUILD_ROOT??resolve('.work/builds/ddn');
const x=await import(pathToFileURL(resolve(output,'ddn/packages/profiles/src/expression.js')));
const {parseExpression,evaluate,freeSymbols,dependencyOrder,formatNumber}=x;

const ast=t=>{const r=parseExpression(t);assert.equal(r.ok,true,t+' '+JSON.stringify(r.error));return r.ast;};
const val=(t,env={})=>{const r=evaluate(ast(t),env);assert.equal(r.ok,true,t+' '+JSON.stringify(r.error));return r.value;};
const perr=t=>{const r=parseExpression(t);assert.equal(r.ok,false,t+' should not parse');return r.error;};
const eerr=(t,env={})=>{const r=evaluate(ast(t),env);assert.equal(r.ok,false,t+' should not evaluate');return r.error;};

// ---- an independent reference: a lexer plus the shunting-yard algorithm and a stack machine (a different algorithm from the recursive-descent parser)
const ARITY={min:[2,64],max:[2,64],abs:[1,1],sqrt:[1,1],exp:[1,1],ln:[1,1],floor:[1,1],ceil:[1,1],round:[1,1],pow:[2,2]};
const TOKEN=/\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(.))/y;
function lex(text){
 text=text.trimEnd();
 const out=[];let m;
 let pos=0;
 while(pos<text.length&&(m=(TOKEN.lastIndex=pos,TOKEN.exec(text)))){pos=TOKEN.lastIndex;
  if(m[1]!==undefined){out.push({t:'n',v:Number(m[1])});const next=text[pos];if(next!==undefined&&/[A-Za-z_]/.test(next))throw new Error('number runs into name');}
  else if(m[2]!==undefined)out.push({t:'w',v:m[2]});else if(m[3]!==undefined)out.push({t:'p',v:m[3]});else break;
 }
 if(!/^\s*$/.test(text.slice(pos)))throw new Error('trailing');
 return out;
}
const PREC={'+':1,'-':1,'*':2,'/':2,'neg':3,'^':4},RIGHT=new Set(['^','neg']);
function toRpn(text){
 const toks=lex(text),out=[],ops=[],argc=[];let operand=true;
 const popTo=op=>{while(ops.length){const top=ops[ops.length-1];if(top.k==='fn'||top.k==='('||!(PREC[top.k]>PREC[op]||(PREC[top.k]===PREC[op]&&!RIGHT.has(op))))break;out.push(ops.pop());}};
 if(!toks.length)throw new Error('empty');
 for(let i=0;i<toks.length;i++){
  const k=toks[i];
  if(k.t==='n'){if(!operand)throw new Error('operator expected');out.push({k:'n',v:k.v});operand=false;}
  else if(k.t==='w'){
   if(!operand)throw new Error('operator expected');
   const nextIsParen=toks[i+1]?.t==='p'&&toks[i+1].v==='(';
   if(nextIsParen){if(!Object.hasOwn(ARITY,k.v))throw new Error('unknown function');ops.push({k:'fn',v:k.v});argc.push(1);ops.push({k:'('});i++;
    if(toks[i+1]?.t==='p'&&toks[i+1].v===')')throw new Error('no args');}
   else{out.push({k:'s',v:k.v});operand=false;}
  }
  else{
   const p=k.v;
   if(p==='('){if(!operand)throw new Error('operator expected');ops.push({k:'('});}
   else if(p===')'){
    if(operand)throw new Error('operand expected');
    while(ops.length&&ops[ops.length-1].k!=='(')out.push(ops.pop());
    if(!ops.length)throw new Error('unbalanced');ops.pop();
    if(ops.length&&ops[ops.length-1].k==='fn'){const f=ops.pop(),n=argc.pop();const[lo,hi]=ARITY[f.v];if(n<lo||n>hi)throw new Error('arity');out.push({k:'call',v:f.v,n});}
    operand=false;
   }
   else if(p===','){
    if(operand)throw new Error('operand expected');
    while(ops.length&&ops[ops.length-1].k!=='(')out.push(ops.pop());
    if(!ops.length||ops.length<2||ops[ops.length-2].k!=='fn')throw new Error('comma outside call');
    argc[argc.length-1]++;operand=true;
   }
   else if(p==='-'&&operand){ops.push({k:'neg'});}
   else if('+-*/^'.includes(p)){if(operand)throw new Error('operand expected');popTo(p);ops.push({k:p});operand=true;}
   else throw new Error('bad character');
  }
 }
 if(operand)throw new Error('operand expected');
 while(ops.length){const o=ops.pop();if(o.k==='('||o.k==='fn')throw new Error('unbalanced');out.push(o);}
 return out;
}
function refEval(rpn,env){
 const st=[];const E=(code)=>{throw {code};};const fin=v=>Number.isFinite(v)?v:E('not-finite');
 for(const o of rpn){
  if(o.k==='n')st.push(o.v);
  else if(o.k==='s'){if(!Object.hasOwn(env,o.v))E('unbound');st.push(fin(env[o.v]));}
  else if(o.k==='neg')st.push(fin(-st.pop()));
  else if(o.k==='call'){
   const a=st.splice(st.length-o.n,o.n);
   switch(o.v){
    case'min':st.push(a.reduce((p,c)=>c<p?c:p));break;
    case'max':st.push(a.reduce((p,c)=>c>p?c:p));break;
    case'abs':st.push(a[0]<0?-a[0]:a[0]);break;
    case'sqrt':if(a[0]<0)E('sqrt-domain');st.push(fin(Math.sqrt(a[0])));break;
    case'exp':st.push(fin(Math.exp(a[0])));break;
    case'ln':if(!(a[0]>0))E('ln-domain');st.push(fin(Math.log(a[0])));break;
    case'floor':st.push(fin(Math.floor(a[0])));break;
    case'ceil':st.push(fin(Math.ceil(a[0])));break;
    case'round':{const m=Math.abs(a[0]);st.push(fin(Math.sign(a[0])*Math.floor(m+0.5)));break;}
    case'pow':if(a[0]===0&&a[1]<0)E('divide-by-zero');st.push(fin(a[0]**a[1]));break;
   }
  } else {
   const b=st.pop(),a=st.pop();
   if(o.k==='+')st.push(fin(a+b));else if(o.k==='-')st.push(fin(a-b));else if(o.k==='*')st.push(fin(a*b));
   else if(o.k==='/'){if(b===0)E('divide-by-zero');st.push(fin(a/b));}
   else{if(a===0&&b<0)E('divide-by-zero');st.push(fin(a**b));}
  }
 }
 return st[0];
}
function reference(text,env){
 let rpn;try{rpn=toRpn(text);}catch(e){return{ok:false,parse:true};}
 try{const v=refEval(rpn,env);return{ok:true,value:v===0?0:v};}catch(e){if(e&&e.code)return{ok:false,code:e.code};throw e;}
}

// ---- a seeded generator
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const SYMS=['a','b','c','rate_1','Stock','_x'];
const ENV={a:3,b:-2.5,c:0,rate_1:0.125,Stock:1200,_x:7};
function gen(r,d){
 const pick=l=>l[Math.floor(r()*l.length)];
 const pad=()=>r()<0.3?' ':'';
 if(d<=0||r()<0.2){
  const k=r();
  if(k<0.5)return pick(['0','1','2','3','10','0.5','2.25','100','1e3','.5','4.','7','1.5e-2']);
  if(k<0.95)return pick(SYMS);
  return pick(['zz','q']); // unbound
 }
 const k=r();
 if(k<0.5)return gen(r,d-1)+pad()+pick(['+','-','*','/','^','+','-','*'])+pad()+gen(r,d-1);
 if(k<0.62)return '-'+pad()+gen(r,d-1);
 if(k<0.8)return '('+pad()+gen(r,d-1)+pad()+')';
 const f=pick(Object.keys(ARITY));const [lo,hi]=ARITY[f];const n=lo===hi?lo:lo+Math.floor(r()*3);
 return f+pad()+'('+Array.from({length:n},()=>gen(r,d-1)).join(','+pad())+')';
}
function mutate(r,s){
 const k=r(),i=Math.floor(r()*(s.length+1));
 if(k<0.34)return s.slice(0,i)+s.slice(i+1);
 if(k<0.67)return s.slice(0,i)+['(',')',',','+','*','^','-','$','1','x',' '][Math.floor(r()*11)]+s.slice(i);
 return s.slice(0,i)+s.slice(Math.min(s.length,i+2));
}
function agree(text){
 const ref=reference(text,ENV),p=parseExpression(text);
 assert.equal(p.ok,ref.ok||!ref.parse,`parse disagreement on ${JSON.stringify(text)}: ${JSON.stringify(p)} vs ${JSON.stringify(ref)}`);
 if(ref.parse){assert.equal(p.ok,false,`should not parse: ${JSON.stringify(text)}`);return 'parse-error';}
 assert.equal(p.ok,true,`should parse: ${JSON.stringify(text)} ${JSON.stringify(p.error)}`);
 const e=evaluate(p.ast,ENV);
 assert.equal(e.ok,ref.ok,`eval disagreement on ${JSON.stringify(text)}: ${JSON.stringify(e)} vs ${JSON.stringify(ref)}`);
 if(ref.ok){assert.equal(e.value,ref.value,`value disagreement on ${JSON.stringify(text)}`);assert.ok(Number.isFinite(e.value));assert.ok(!Object.is(e.value,-0));return 'value';}
 assert.equal(e.error.code,ref.code,`error code disagreement on ${JSON.stringify(text)}`);return 'eval-error';
}
test('600 random valid expressions agree with the shunting-yard reference (value or error class)',()=>{
 const r=rng(20261227),seen={};
 for(let i=0;i<600;i++){const t=gen(r,1+(i%5));if(t.length>500)continue;const k=agree(t);seen[k]=(seen[k]??0)+1;}
 assert.ok(seen.value>=300,JSON.stringify(seen));assert.ok(seen['eval-error']>=20,JSON.stringify(seen));
});
test('600 random damaged expressions agree on whether they parse, and on the result when they do',()=>{
 const r=rng(777),seen={};
 for(let i=0;i<600;i++){const t=mutate(r,gen(r,1+(i%4)));if(t.length>500)continue;const k=agree(t);seen[k]=(seen[k]??0)+1;}
 assert.ok(seen['parse-error']>=100,JSON.stringify(seen));assert.ok(seen.value>=50,JSON.stringify(seen));
});

// ---- hand-worked cases
test('hand-worked values',()=>{
 const cases=[['1+2*3',7],['(1+2)*3',9],['10-4-3',3],['100/10/5',2],['2^3^2',512],['(2^3)^2',64],['-2^2',-4],['(-2)^2',4],['2^-1',0.5],['--3',3],['-(-3)',3],['2*-3',-6],['-2*3',-6],['1 - -1',2],
  ['min(3,1,2)',1],['max(3,1,2)',3],['abs(-4.5)',4.5],['sqrt(16)',4],['exp(0)',1],['ln(1)',0],['floor(-1.5)',-2],['ceil(-1.5)',-1],['round(2.5)',3],['round(-2.5)',-3],['round(2.4)',2],['pow(2,10)',1024],['pow(9,0.5)',3],
  ['1e3+1',1001],['.5*4',2],['2.',2],['1.5E1',15],['0*5',0],['a*b+c',-7.5],['rate_1*Stock',150],['min(a,b)',-2.5],['pow(a,2)-_x',2],['  1 +\t2\n',3]];
 for(const [t,v] of cases)assert.equal(val(t,ENV),v,t);
 assert.equal(val('0*-1'),0);assert.ok(!Object.is(val('0*-1'),-0));assert.ok(!Object.is(val('-0'),-0));assert.ok(!Object.is(val('round(-0.4)'),-0));assert.ok(!Object.is(val('ceil(-0.5)'),-0));
});
test('a name that is a function name is a plain symbol when it is not called',()=>{assert.equal(val('min+1',{min:4}),5);assert.deepEqual(freeSymbols(ast('min+max(min,2)')),['min']);});
test('the tree has the documented shape',()=>{
 assert.deepEqual(ast('-a^2'),{kind:'neg',arg:{kind:'bin',op:'^',left:{kind:'sym',name:'a'},right:{kind:'num',value:2}}});
 assert.deepEqual(ast('1-2-3'),{kind:'bin',op:'-',left:{kind:'bin',op:'-',left:{kind:'num',value:1},right:{kind:'num',value:2}},right:{kind:'num',value:3}});
 assert.deepEqual(ast('2^3^2').right,{kind:'bin',op:'^',left:{kind:'num',value:3},right:{kind:'num',value:2}});
 assert.deepEqual(ast('pow(1,x)'),{kind:'call',name:'pow',args:[{kind:'num',value:1},{kind:'sym',name:'x'}]});
});

// ---- errors
test('parse error classes and positions',()=>{
 const cases=[['','empty',0],['   ','empty',0],['1 +','unexpected',3],['*2','unexpected',0],['+2','unexpected',0],['2 3','unexpected',2],['(1+2','unclosed',0],['1+2)','unexpected',3],['()','unexpected',1],
  ['1 $ 2','bad-character',2],['a = 1','bad-character',2],['"s"','bad-character',0],['1e','bad-number',1],['1e+','bad-number',1],['.','bad-number',0],['2x','bad-number',0],['1e999','bad-number',0],
  ['foo(1)','unknown-function',0],['min(1)','arity',0],['min(1,2','unclosed',0],['abs()','arity',0],['abs(1,2)','arity',0],['pow(1)','arity',0],['pow(1,2,3)','arity',0],['sqrt(1,)','unexpected',7],['1,2','unexpected',1],['min(,1)','unexpected',4]];
 for(const [t,code,pos] of cases){const e=perr(t);assert.equal(e.code,code,t);assert.equal(e.position,pos,t+' position');assert.ok(e.message.length>0);}
});
test('evaluation error classes',()=>{
 assert.equal(eerr('1/0').code,'divide-by-zero');assert.equal(eerr('1/(a-a)',{a:2}).code,'divide-by-zero');assert.equal(eerr('pow(0,-1)').code,'divide-by-zero');assert.equal(eerr('0^-2').code,'divide-by-zero');
 assert.equal(eerr('ln(0)').code,'ln-domain');assert.equal(eerr('ln(-1)').code,'ln-domain');assert.equal(eerr('sqrt(-1)').code,'sqrt-domain');
 assert.equal(eerr('exp(1000)').code,'not-finite');assert.equal(eerr('pow(10,400)').code,'not-finite');assert.equal(eerr('pow(-8,0.5)').code,'not-finite');assert.equal(eerr('1e308*10').code,'not-finite');
 const u=eerr('a+b',{a:1});assert.equal(u.code,'unbound');assert.equal(u.symbol,'b');
 assert.equal(eerr('a',{a:NaN}).code,'not-finite');assert.equal(eerr('a',{a:Infinity}).code,'not-finite');
 assert.equal(eerr('toString',{}).code,'unbound');assert.equal(eerr('__proto__',{}).code,'unbound');
 assert.equal(val('a',new Map([['a',4]])),4);assert.equal(eerr('a',new Map()).code,'unbound');
 assert.equal(eerr('1/0 + b').code,'divide-by-zero','the first error in evaluation order wins');
});
test('an error is never a number: sweeps of awkward inputs give finite numbers or errors only',()=>{
 for(const t of ['1/0','0/0','ln(0)','sqrt(-4)','exp(710)','pow(0,-1)','pow(-1,0.5)','1e308+1e308','-1e308-1e308','1e200*1e200']){
  const r=evaluate(ast(t),{});assert.equal(r.ok,false,t);assert.equal('value' in r,false);
 }
});

// ---- limits
test('the length limit is 500 characters',()=>{
 const ok='1'+'+1'.repeat(249);assert.equal(ok.length,499);assert.equal(val(ok),250);
 const exact='1'+'+1'.repeat(249)+' ';assert.equal(exact.length,500);assert.equal(parseExpression(exact).ok,true);
 const e=perr(exact+' ');assert.equal(e.code,'too-long');assert.equal(e.position,500);
 assert.equal(perr('x'.repeat(5000)).code,'too-long');
});
test('the depth limit is 64 for parentheses, calls, signs and powers',()=>{
 const par=n=>'('.repeat(n)+'1'+')'.repeat(n);
 assert.equal(val(par(64)),1);assert.equal(perr(par(65)).code,'too-deep');
 const call=n=>'abs('.repeat(n)+'1'+')'.repeat(n);
 assert.equal(val(call(64)),1);assert.equal(perr(call(65)).code,'too-deep');
 assert.equal(val('-'.repeat(64)+'1'),1);assert.equal(perr('-'.repeat(65)+'1').code,'too-deep');
 assert.equal(val('1'+'^1'.repeat(64)),1);assert.equal(perr('1'+'^1'.repeat(65)).code,'too-deep');
 assert.equal(val('('.repeat(32)+'-'.repeat(32)+'1'+')'.repeat(32)),1);
 assert.equal(perr('('.repeat(33)+'-'.repeat(32)+'1'+')'.repeat(33)).code,'too-deep');
 assert.equal(val('1+'.repeat(200)+'1'),201,'a long flat chain is not nesting');
});

// ---- free symbols and dependency order
test('freeSymbols lists each symbol once in order of first appearance and never a function name',()=>{
 assert.deepEqual(freeSymbols(ast('b*a+max(a,c,b)-pow(d,2)')),['b','a','c','d']);
 assert.deepEqual(freeSymbols(ast('1+2')),[]);assert.deepEqual(freeSymbols(ast('-x^y')),['x','y']);
});
test('dependencyOrder puts each definition after what it reads, deterministically, and ignores inputs',()=>{
 const defs=[['total',ast('subtotal+tax')],['tax',ast('subtotal*rate')],['subtotal',ast('price*qty')],['unrelated',ast('7')]];
 const r=dependencyOrder(defs);assert.deepEqual(r,{ok:true,order:['subtotal','tax','total','unrelated']});
 assert.deepEqual(dependencyOrder(defs),r);
 assert.deepEqual(dependencyOrder(new Map(defs)),r);
 assert.deepEqual(dependencyOrder([]),{ok:true,order:[]});
 assert.deepEqual(dependencyOrder([['a',ast('b+b')],['b',ast('1')]]),{ok:true,order:['b','a']});
 assert.deepEqual(dependencyOrder(Object.entries({x:ast('1'),y:ast('x')})),{ok:true,order:['x','y']});
});
test('dependencyOrder reports a cycle as the names along it, closed by the first',()=>{
 assert.deepEqual(dependencyOrder([['a',ast('a+1')]]),{ok:false,cycle:['a','a']});
 assert.deepEqual(dependencyOrder([['a',ast('b')],['b',ast('a')]]),{ok:false,cycle:['a','b','a']});
 assert.deepEqual(dependencyOrder([['z',ast('1')],['a',ast('b')],['b',ast('c')],['c',ast('b+1')]]),{ok:false,cycle:['b','c','b']});
 assert.deepEqual(dependencyOrder([['a',ast('b')],['b',ast('c')],['c',ast('a')]]),{ok:false,cycle:['a','b','c','a']});
});
test('definitions evaluate in the order returned',()=>{
 const defs=[['c',ast('b*2')],['b',ast('a+1')]],o=dependencyOrder(defs);assert.equal(o.ok,true);
 const env={a:4},m=new Map(defs);
 for(const n of o.order){const r=evaluate(m.get(n),env);assert.equal(r.ok,true);env[n]=r.value;}
 assert.equal(env.c,10);
});

// ---- number formatting
test('formatNumber: six significant digits, no exponent in ordinary ranges, plain minus, no -0',()=>{
 const cases=[[0,'0'],[-0,'0'],[1,'1'],[-1,'-1'],[0.5,'0.5'],[1/3,'0.333333'],[2/3,'0.666667'],[100,'100'],[1234567,'1234570'],[123456,'123456'],[12345.67,'12345.7'],[1.5,'1.5'],[0.1+0.2,'0.3'],
  [1e-6,'0.000001'],[0.0000012345678,'0.00000123457'],[999999.5,'1000000'],[0.999999,'0.999999'],[0.9999996,'1'],[-1234.5678,'-1234.57'],[1e14,'100000000000000'],[123456789012345,'123457000000000'],
  [1e15,'1e+15'],[1.5e20,'1.5e+20'],[-2.5e30,'-2.5e+30'],[9.99999e-7,'9.99999e-7'],[1e-7,'1e-7'],[-1.25e-9,'-1.25e-9'],[Number.MAX_VALUE,'1.79769e+308'],[5e-324,'4.94066e-324'],[7,'7'],[70,'70'],[1000000,'1000000'],[-0.0000004,'-4e-7']];
 for(const [n,s] of cases)assert.equal(formatNumber(n),s,String(n));
 for(const bad of [NaN,Infinity,-Infinity])assert.equal(formatNumber(bad),'?');
 for(const n of [0.1,123.456,-98765.4321,1e-3,2.5e10]){assert.equal(formatNumber(n),formatNumber(n));assert.ok(!/[−–]/.test(formatNumber(n)));}
});
test('formatNumber agrees with an independent digit count on 400 random numbers',()=>{
 const r=rng(99);
 for(let i=0;i<400;i++){
  const n=(r()-0.5)*Math.pow(10,Math.floor(r()*24)-9),s=formatNumber(n);
  assert.ok(!/NaN|Infinity/.test(s));assert.ok(s!=='-0',s);
  const sig=s.replace(/e.*$/,'').replace('-','').replace('.','').replace(/^0+/,'').replace(/0+$/,'');
  assert.ok(sig.length<=6,s);
  const back=Number(s);assert.ok(Math.abs(back-n)<=Math.abs(n)*5.1e-6,`${n} -> ${s}`);
 }
});
