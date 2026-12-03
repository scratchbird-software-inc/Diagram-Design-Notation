import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dataProfileFixture} from './data-profile-fixtures.mjs';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const output=process.env.DDN_BUILD_ROOT??resolve(root,'.work/builds/typescript');
const module=path=>import(pathToFileURL(join(output,`ddn/packages/presentation/src/${path}.js`)));
const {projectDataProfile}=await module('data-profiles');
const {projectCoordinate,splitLineAntimeridian}=await module('data-geo');

function draw(profile,geometry,options={}){
 const f=dataProfileFixture(profile);
 f.document.assets[0].bytes=JSON.stringify(geometry);
 Object.assign(f.view.record.projection.options,options);
 return projectDataProfile(f.snapshot,f.view,f.bounds,f.effective,{projectChild(view,bounds){return projectDataProfile(f.snapshot,view,bounds,view.record);}});
}
const feature=(id,geometry)=>({type:'Feature',id,properties:{},geometry});
const collection=(...features)=>({type:'FeatureCollection',features});
const primitives=result=>result.entries.flatMap(e=>e.item.primitives);
const errors=result=>(result.diagnostics??[]).filter(d=>d.severity==='error').map(d=>d.message);
const unfilledPaths=result=>primitives(result).filter(p=>p.kind==='path'&&p.paint.fill==='none'&&!(p.paint['stroke-opacity']<1));

test('cartesian draws plain x/y outside longitude/latitude range, with y up',()=>{
 const geometry=collection(feature('Low',{type:'Point',coordinates:[500,-300]}),feature('High',{type:'Point',coordinates:[500,900]}));
 assert.ok(errors(draw('geo.outline@1',geometry)).some(m=>/longitude\/latitude/.test(m)),'mercator still range-checks');
 const result=draw('geo.outline@1',geometry,{method:'cartesian'});
 assert.deepEqual(errors(result),[]);
 const dots=primitives(result).filter(p=>p.kind==='ellipse').map(p=>p.bounds.y);
 assert.equal(dots.length,2);assert.ok(dots[1]<dots[0],'a larger y is drawn higher on the page');
 assert.deepEqual(projectCoordinate(3,4,'cartesian'),[3,-4]);
});

test('cartesian keeps one scale for both axes and draws no graticule',()=>{
 const square=feature('Square',{type:'Polygon',coordinates:[[[0,0],[10,0],[10,10],[0,10],[0,0]]]});
 const result=draw('geo.outline@1',collection(square),{method:'cartesian',graticule:true});
 assert.deepEqual(errors(result),[]);
 assert.ok(!result.entries.some(e=>e.item.accessible.label==='Graticule'));
 const d=primitives(result).find(p=>p.kind==='path'&&p.paint['fill-rule']==='evenodd').d,nums=d.match(/-?[\d.]+/g).map(Number);
 const xs=nums.filter((_,i)=>i%2===0),ys=nums.filter((_,i)=>i%2===1);
 assert.ok(Math.abs((Math.max(...xs)-Math.min(...xs))-(Math.max(...ys)-Math.min(...ys)))<1e-6,'a square stays square');
});

test('very large cartesian coordinates stay finite',()=>{
 const result=draw('geo.outline@1',collection(feature('Far',{type:'LineString',coordinates:[[-1e307,-1e307],[1e307,1e307]]})),{method:'cartesian'});
 assert.deepEqual(errors(result),[]);
 assert.ok(primitives(result).every(p=>p.kind!=='path'||!/NaN|Infinity/.test(p.d)));
});

test('lines and collections draw under geographic and cartesian methods',()=>{
 const geometry=collection(
  feature('Road',{type:'LineString',coordinates:[[-10,0],[0,5],[10,0]]}),
  feature('Rivers',{type:'MultiLineString',coordinates:[[[-15,-5],[-5,-5]],[[5,5],[15,5]]]}),
  feature('Mixed',{type:'GeometryCollection',geometries:[{type:'Point',coordinates:[0,0]},{type:'LineString',coordinates:[[0,-8],[8,-8]]}]}));
 for(const method of ['mercator','equalEarth','cartesian']){
  const result=draw('geo.outline@1',geometry,{method});
  assert.deepEqual(errors(result),[],method);
  assert.equal(unfilledPaths(result).length,4,method+': four stroked lines without fill');
  assert.equal(primitives(result).filter(p=>p.kind==='ellipse').length,1,method);
 }
});

test('a line needs two points and collections nest at most 32 levels',()=>{
 assert.ok(errors(draw('geo.outline@1',collection(feature('Stub',{type:'LineString',coordinates:[[0,0]]})))).some(m=>/at least two/.test(m)));
 let nested={type:'Point',coordinates:[0,0]};
 for(let i=0;i<40;i++)nested={type:'GeometryCollection',geometries:[nested]};
 assert.ok(errors(draw('geo.outline@1',collection(feature('Deep',nested)))).some(m=>/32 levels/.test(m)));
});

test('geographic lines split at the antimeridian',()=>{
 const parts=splitLineAntimeridian([[170,0],[-170,10]]);
 assert.equal(parts.length,2);
 assert.deepEqual(parts[0],[[170,0],[180,5]]);assert.deepEqual(parts[1],[[-180,5],[-170,10]]);
 assert.equal(splitLineAntimeridian([[10,0],[20,0]]).length,1);
});

test('cartesian symbols read x and y by default',()=>{
 const f=dataProfileFixture('geo.symbols@1');
 f.document.data[0].columns=[{id:'x'},{id:'y'},{id:'weight'}];f.document.data[0].rows=[[1000,2000,4],[3000,500,9]];
 f.document.assets[0].bytes=JSON.stringify(collection(feature('Site',{type:'Polygon',coordinates:[[[0,0],[4000,0],[4000,3000],[0,3000],[0,0]]]})));
 const options=f.view.record.projection.options;delete options.x;delete options.y;Object.assign(options,{method:'cartesian',size:'weight'});
 const result=projectDataProfile(f.snapshot,f.view,f.bounds,f.effective,{});
 assert.deepEqual(errors(result),[]);
 assert.ok(result.entries.some(e=>e.item.accessible.label==='1000, 2000'));
});

test('exported geography keeps polygon holes and declares the SVG namespace once',()=>{
 const svg=readFileSync(join(root,'website/gallery/profiles/geo-outline-1.svg'),'utf8');
 assert.match(svg,/fill-rule="evenodd"/);
 assert.equal(svg.match(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g).length,1);
 const plan=readFileSync(join(root,'website/gallery/views/examples-basics-115-cartesian-floor-plan.ddn--floor-plan.svg'),'utf8');
 assert.match(plan,/cartesian; 6 x\/y features \(y up\)/);
});
