import test from 'node:test';
import assert from 'node:assert/strict';
import {sketchEffect,assertSketchVisible,SKETCH_MINIMUM_SHARE} from '../../../../tooling/website/sketch-effect.mjs';
const plain='<svg><path d="M0,0H10"/><rect x="1" y="1" width="5" height="5"/><circle cx="3" cy="3" r="2"/></svg>';
const wobbled='<svg><path d="M0.2,0.1L10.3,-0.2" stroke-linecap="round"/><path d="M1.1,1L6,1.2L6,6Z" stroke-linecap="round"/><circle cx="3" cy="3" r="2"/></svg>';
test('a sketch picture counts as hand drawn by its wobbled, round-ended shapes',()=>{
 assert.deepEqual(sketchEffect(plain,wobbled),{shapes:3,wobbled:2,share:2/3});
 assert.equal(sketchEffect(plain,plain).share,0);
 assert.equal(sketchEffect('','').share,0);
});
test('a card that declares Sketch but whose sketch picture is not hand drawn fails',()=>{
 assert.throws(()=>assertSketchVisible('x@1',plain,plain,plain),/standard picture/);
 const recoloured=plain.replace('<svg>','<svg fill="#000">');
 assert.throws(()=>assertSketchVisible('x@1',plain,recoloured,plain),/only 0 of its 3 shapes are hand drawn.*use "forest"/);
 const slight='<svg><path d="M0,0H10" stroke-linecap="round"/><rect x="1" y="1" width="5" height="5"/><circle cx="3" cy="3" r="2"/><path d="M0,9H9"/></svg>';
 assert.throws(()=>assertSketchVisible('x@1',plain,slight,plain),/1 of its 4/);
});
test('a mostly wobbled sketch picture passes',()=>{
 assert.ok(2/3>=SKETCH_MINIMUM_SHARE);
 assert.equal(assertSketchVisible('x@1',plain,wobbled,plain).wobbled,2);
});
