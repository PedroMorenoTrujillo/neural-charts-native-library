import assert from 'node:assert/strict';
import test from 'node:test';
import {planChart} from '@neural-charts/core/plan';
import {NativeChartSession} from '../dist/library/index.js';
import {ownScene,sceneSvg} from '../dist/library/scene.js';
import {planChartData} from '../dist/native/data-planning.js';
import {optionsDiagnostic} from '../dist/native/options-validation.js';
import {observationValue} from '../dist/native/observation-format.js';

import {createDataChartHarness} from './data-chart-harness.mjs';

const start=Date.UTC(2026,11,1);
const day=86_400_000;
const size={width:360,height:260};
const data={
  type:'gantt',
  axes:{x:{type:'time'}},
  tasks:[
    {id:'phase',label:'Phase',summary:'children'},
    {id:'prepare',label:'Prepare',parentId:'phase',start,end:start+day,completed:.25},
    {id:'deliver',label:'Deliver',parentId:'phase',start:start+day,end:start+3*day,dependencies:[
      {from:'prepare',color:'#0066AA',dash:'dashed',width:2},
    ]},
    {id:'launch',label:'Launch',milestone:true,start:start+3*day,dependencies:['deliver']},
    {id:'unknown',label:'Unknown',start:null,end:null},
  ],
};

test('Gantt preserves Core task rows, milestones, dependencies and hit targets',()=>{
  const native=planChartData(data,[],size,{gantt:{rowHeight:24},viewport:{axes:'x',value:{}}});
  assert.equal(native.status,'ok',JSON.stringify(native.diagnostic));
  const {type,...definition}=data;
  const core=planChart({...definition,family:type,title:'Chart'},{...size,gantt:{rowHeight:24},viewport:{axes:'x',value:{}}});
  assert.equal(core.status,'ok');
  assert.deepEqual(native.scene.yLabels,core.frame.yLabels);
  assert.deepEqual(native.scene.gantt.tasks,core.frame.ganttTasks);
  assert.deepEqual(native.scene.gantt.rows,core.frame.ganttRows);
  assert.deepEqual(native.scene.gantt.dependencies.map(link=>[link.fromId,link.toId]),[['prepare','deliver'],['deliver','launch']]);
  assert.deepEqual(native.scene.series[0].bars,core.frame.series[0].bars);
  assert.ok(native.scene.series[0].nodePath);
  assert.match(sceneSvg(native.scene,'#DFE5ED'),/stroke="#0066aa" stroke-width="2"[^>]+stroke-dasharray/);
  const milestone=native.scene.observations.find(point=>point.id.pointId==='launch');
  const session=new NativeChartSession(native.scene,{request:()=>1,cancel:()=>{}},{allowed:()=>false,selection:()=>{}},()=>{});
  session.tap(milestone.x,milestone.y);
  assert.deepEqual(session.snapshot.selected,milestone.id);
  assert.equal(observationValue(milestone,'gantt',String,'en'),'0 ms');
  assert.equal(native.scene.gantt.tasks.find(task=>task.id==='unknown').missing,true);
  assert.ok(!native.scene.observations.some(point=>point.id.pointId==='unknown'));
});

test('Gantt uses controlled row windows and horizontal time zoom',()=>{
  const result=planChartData(data,[],{width:360,height:80},{gantt:{rowHeight:24,firstRow:2},viewport:{axes:'x',value:{}}});
  assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
  assert.equal(result.scene.gantt.rows.first,2);
  assert.equal(result.scene.gantt.rows.count,1);
  assert.deepEqual(result.scene.observations.map(point=>point.id.pointId),['deliver']);
  const zoom=planChartData(data,[],size,{gantt:{rowHeight:24},viewport:{axes:'x',value:{x:[start+2*day,start+3*day]}}});
  assert.equal(zoom.status,'ok',JSON.stringify(zoom.diagnostic));
  assert.ok(!zoom.scene.observations.some(point=>point.id.pointId==='prepare'));
  assert.ok(!zoom.scene.gantt.dependencies.some(link=>link.fromId==='prepare'));
  assert.deepEqual(zoom.viewport.value.x,[start+2*day,start+3*day]);
});

test('Gantt rejects invalid layout or unsafe connector geometry',()=>{
  assert.equal(optionsDiagnostic(data,{layout:{rowHeight:24,connectors:{routing:'straight'}},viewport:{axes:'x'}}),null);
  assert.ok(optionsDiagnostic(data,{viewport:{axes:'y'}}));
  assert.ok(optionsDiagnostic(data,{layout:{orientation:'vertical'}}));
  assert.equal(planChartData(data,[],size,{gantt:{rowHeight:1}}).status,'invalid');
  const result=planChartData(data,[],size);
  assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
  const {scene}=result;
  const [first,...rest]=scene.gantt.dependencies;
  assert.throws(()=>ownScene({...scene,gantt:{...scene.gantt,dependencies:[{...first,path:'<svg>'},...rest]}}));
});

test('NativeDataChart applies Gantt layout before and after a chart family change',t=>{
  const harness=createDataChartHarness(data,{layout:{rowHeight:24,firstRow:1}});
  t.after(harness.destroy);
  harness.chart.viewport.set({width:360,height:80});
  harness.flush();
  assert.equal(harness.chart.diagnostic(),null);
  assert.equal(harness.chart.scene().gantt.rows.first,1);
  harness.apply(data,{layout:{rowHeight:24,firstRow:2}});
  assert.equal(harness.chart.scene().gantt.rows.first,2);
  harness.apply({type:'line',axes:{x:{type:'linear'},y:{type:'linear'}},series:[{id:'one',name:'One',data:[{id:'a',x:0,y:0},{id:'b',x:1,y:1}]}]},{});
  assert.equal(harness.chart.diagnostic(),null);
  assert.equal(harness.chart.scene().family,'line');
});
