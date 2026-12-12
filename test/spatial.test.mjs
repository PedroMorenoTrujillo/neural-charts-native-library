import assert from 'node:assert/strict';
import test from 'node:test';
import {NativeChartSession,sceneSvg,updateScenePresentation} from '../dist/library/index.js';
import {planNativeChart} from '../dist/native/plan.js';

const spec={
  family:'scatter',title:'Measurements',
  axes:{x:{type:'linear',domain:[0,10]},y:{type:'linear',domain:[0,10]}},
  series:[{id:'s',name:'Run',data:[{id:'a',x:3,y:7,z:12},{id:'b',x:8,y:4,z:16}]}],
};
const size={width:320,height:240};

test('3D scatter changes camera without changing source identity or depth',()=>{
  const initial=planNativeChart(spec,size);
  assert.equal(initial.status,'ok');
  assert.equal(initial.scene.space,undefined);
  const first=planNativeChart(spec,{...size,space:{mode:'volume',camera:{rotation:-28}}});
  const rotated=planNativeChart(spec,{...size,space:{mode:'volume',camera:{rotation:30}}});
  assert.equal(first.status,'ok');
  assert.equal(rotated.status,'ok');
  assert.notDeepEqual(first.scene.space.marks,rotated.scene.space.marks);
  const mark=rotated.scene.space.marks.find(({id})=>id.pointId==='a');
  const session=new NativeChartSession(rotated.scene,{request:()=>1,cancel:()=>{}},{allowed:()=>false,selection:()=>{}},()=>{});
  try{
    session.tap(mark.x,mark.y);
    assert.deepEqual(session.snapshot.active?.id,{seriesId:'s',pointId:'a'});
    assert.equal(session.snapshot.active?.zValue,12);
  }finally{session.destroy();}
  const styled=updateScenePresentation(rotated.scene,{points:[{seriesId:'s',pointId:'a',color:'#D02156'}]});
  assert.match(sceneSvg(styled,'#CCD5E0'),/#D02156/);
  assert.equal(planNativeChart(spec,{...size,space:{mode:'matrix'}}).status,'invalid');
});
