import assert from 'node:assert/strict';
import test from 'node:test';
import {planChartData} from '../dist/native/data-planning.js';
import {NativeChartSession} from '../dist/library/interaction.js';
import {sceneSvg,updateScenePresentation} from '../dist/library/scene.js';
import {directionalDetails} from '../dist/native/observation-format.js';

const dimensions={width:320,height:300};
const data={
  type:'stellar',
  radialDomain:[0,50],
  series:[
    {type:'bubbles',id:'beacons',name:'Beacons',data:[
      {id:'north',label:'North',angle:0,distance:36,size:20,colorValue:8},
      {id:'zero',label:'Zero',angle:50,distance:30,size:0},
      {id:'outside',label:'Outside',angle:90,distance:60,size:40},
    ]},
    {type:'ring',id:'status',name:'Status',data:[{id:'active',label:'Active',value:1},{id:'rest',label:'Rest',value:3}]},
  ],
};
const settings={stellar:{stellarLayout:{centerLabel:'4',holeRatio:.7},colorAxis:{type:'continuous',domain:[0,10],stops:[{at:0,color:'#111111'},{at:1,color:'#EEEEEE'}],missingColor:'#808080'}}};

test('Stellar preserves Core geometry and supports direct selection for bubbles and ring slices',()=>{
  const result=planChartData(data,[],dimensions,settings);
  assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
  const {scene}=result;
  assert.equal(scene.stellar.center.label,'4');
  assert.equal(scene.stellar.center.slices.length,2);
  assert.equal(scene.polarGrid.rings.length,5);
  assert.deepEqual(scene.observations.map(p=>p.id.pointId),['north','active','rest']);
  const session=new NativeChartSession(scene,{request:()=>1,cancel(){}},{allowed:()=>false,selection(){}});
  for(const point of scene.observations){
    session.tap(point.x,point.y);
    assert.deepEqual(session.snapshot.active?.id,point.id);
  }
  session.tap(scene.stellar.center.x,scene.stellar.center.y);
  assert.equal(session.snapshot.active,null);
  assert.deepEqual(directionalDetails(scene.observations[0],String,'es'),['Ángulo: 0°','Valor del color: 8']);
  assert.deepEqual(directionalDetails(scene.observations[1],String,'en'),['Share: 25%']);
  const svg=sceneSvg(updateScenePresentation(scene,{title:'Beacons'}),'#CCCCCC');
  for(const point of scene.observations)assert.ok(svg.includes('fill="'+point.color+'"'));
});

test('Stellar bounds are stable if a layer is hidden and when there is no ring',()=>{
  const hidden=planChartData(data,['status'],dimensions,settings);
  const open=planChartData({...data,series:[data.series[0]]},[],dimensions,{});
  assert.equal(hidden.status,'ok');
  assert.equal(open.status,'ok');
  assert.deepEqual(hidden.scene.stellar.domain,open.scene.stellar.domain);
  assert.equal(hidden.scene.stellar.center.slices.length,0);
  assert.equal(open.scene.stellar.center.holeRadius,0);
  assert.equal(planChartData({...data,radialDomain:[50,0]},[],dimensions,settings).status,'invalid');
});

test('advanced radar paints Core radial intervals and hit-tests the original readings',()=>{
  const values=['n','e','s','w'].map(id=>({id,label:id.toUpperCase()}));
  const radar={type:'radar',axes:{x:{type:'category',values},y:{type:'linear',domain:[0,100]}},series:[
    {id:'range',name:'Range',mark:'range',data:values.map(({id})=>({id,x:id,low:30,high:55}))},
    {id:'samples',name:'Sample size',mark:'bubble',data:values.map(({id})=>({id,x:id,y:80,size:12}))},
  ]};
  const result=planChartData(radar,[],dimensions,{radar:{polarGrid:'circle',gapRatio:.1,polarBubbleRadii:[4,9]}});
  assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
  const {scene}=result;
  assert.equal(scene.series[0].polarColumns.length,4);
  assert.ok(scene.polarGrid.rings.every(ring=>!ring.path));
  assert.ok(sceneSvg(scene,'#CCCCCC').includes(scene.series[0].polarColumns[0].path));
  const session=new NativeChartSession(scene,{request:()=>1,cancel(){}},{allowed:()=>false,selection(){}});
  for(const p of [scene.observations[0],scene.observations.at(-1)]){
    session.tap(p.x,p.y);
    assert.deepEqual(session.snapshot.active?.id,p.id);
  }
  assert.equal(scene.observations[0].lowValue,30);
});
