import assert from 'node:assert/strict';
import test from 'node:test';
import {planChart} from '@neural-charts/core/plan';
import {NativeChartSession} from '../dist/library/index.js';
import {ownScene,sceneSvg} from '../dist/library/scene.js';
import {planChartData} from '../dist/native/data-planning.js';
import {optionsDiagnostic} from '../dist/native/options-validation.js';
import {observationValue} from '../dist/native/observation-format.js';
import {viewportCanvas} from '../dist/native/viewport-gestures.js';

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
  assert.ok(optionsDiagnostic(data,{layout:{orientation:'sideways'}}));
  assert.equal(planChartData(data,[],size,{gantt:{rowHeight:1}}).status,'invalid');
  const result=planChartData(data,[],size);
  assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
  const {scene}=result;
  const [first,...rest]=scene.gantt.dependencies;
  assert.throws(()=>ownScene({...scene,gantt:{...scene.gantt,dependencies:[{...first,path:'<svg>'},...rest]}}));
});

test('Gantt preserves vertical task columns, time ticks, hit targets and physical zoom direction', t => {
  const {type,...definition}=data;
  const layout={orientation:'vertical',rowHeight:24};
  const viewport={axes:'x',value:{}};
  const references=[{id:'review',axis:'x',value:start+2*day}];
  const core=planChart({...definition,family:type,title:'Chart'},{...size,gantt:layout,viewport,references});
  const native=planChartData(data,[],size,{gantt:layout,viewport,references});
  assert.equal(core.status,'ok');
  assert.equal(native.status,'ok',JSON.stringify(native.diagnostic));
  const {scene}=native;
  assert.equal(scene.gantt.rows.orientation,'vertical');
  assert.deepEqual(scene.labels,core.frame.labels);
  assert.deepEqual(scene.grid,core.frame.grid);
  assert.equal(scene.references[0].line.y1,scene.references[0].line.y2);
  assert.ok(scene.gantt.dependencies.length>0);
  const target=scene.observations.find(point=>point.id.pointId==='launch');
  const session=new NativeChartSession(scene,{request:()=>1,cancel:()=>{}},{allowed:()=>false,selection:()=>{}},()=>{});
  session.tap(target.x,target.y);
  assert.deepEqual(session.snapshot.selected,target.id);
  const canvas=viewportCanvas(scene,{model:native.viewport},size);
  assert.equal(canvas.horizontal,false);
  assert.equal(canvas.vertical,true);
  assert.equal(canvas.positiveY,true);

  const harness=createDataChartHarness(data,{layout,viewport:{axes:'x'},axes:{x:{title:'Schedule dates'}}});
  t.after(harness.destroy);
  assert.equal(harness.chart.diagnostic(),null);
  assert.equal(harness.chart.physicalAxes().y.title,'Schedule dates');
  assert.equal(harness.chart.setViewport({x:[start+day,start+3*day]}),true);
  assert.deepEqual(harness.chart.viewportState().value.x,[start+day,start+3*day]);
});

test('Gantt preserves resource grouping and collapsed summaries from source data', () => {
  const resources=[{id:'design',label:'Design'},{id:'delivery',label:'Delivery'}];
  const grouped={...data,resources,tasks:data.tasks.filter(task=>task.id==='prepare'||task.id==='deliver').map(({parentId,...task})=>({...task,resourceId:task.id==='prepare'?'design':'delivery'}))};
  const byResource=planChartData(grouped,[],size,{gantt:{groupBy:'resource'}});
  assert.equal(byResource.status,'ok',JSON.stringify(byResource.diagnostic));
  assert.equal(byResource.scene.gantt.rows.groupBy,'resource');
  assert.ok(byResource.scene.yLabels.some(label=>label.label==='Design'));
  assert.ok(byResource.scene.yLabels.some(label=>label.label==='Delivery'));
  const collapsed={...data,tasks:data.tasks.map(task=>task.id==='phase'?{...task,collapsed:true}:task)};
  const byTask=planChartData(collapsed,[],size,{gantt:{groupBy:'task'}});
  assert.equal(byTask.status,'ok',JSON.stringify(byTask.diagnostic));
  assert.ok(byTask.scene.observations.some(point=>point.id.pointId==='phase'));
  assert.ok(byTask.scene.observations.every(point=>point.id.pointId!=='prepare'&&point.id.pointId!=='deliver'));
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
