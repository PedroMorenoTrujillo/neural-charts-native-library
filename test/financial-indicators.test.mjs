import assert from 'node:assert/strict';
import test from 'node:test';
import {financialFamilies, planChart} from '@neural-charts/core/plan';
import {NativeChartSession} from '../dist/library/index.js';
import {chartEmptyState} from '../dist/library/empty-state.js';
import {isNativeFinancialIndicator, nativeFinancialFamilies} from '../dist/library/financial-families.js';
import {ownScene, sceneSvg} from '../dist/library/scene.js';
import {planChartData} from '../dist/native/data-planning.js';
import {directionalDetails, observationValue} from '../dist/native/observation-format.js';
import {viewportCanvas} from '../dist/native/viewport-gestures.js';
import {createDataChartHarness} from './data-chart-harness.mjs';

const start = Date.UTC(2026, 0, 1);
const day = 86_400_000;
const size = {width:380,height:240};
const prices = Array.from({length:160}, (_, i) => {
  const close = 100 + Math.cos(i / 6) * 9 + i * 0.07;
  return {id:String(i), x:start+i*day, open:close+Math.sin(i), high:close+2, low:close-2, close, volume:1500+i};
});

function fixture(type) {
  return {type, axes:{x:{type:'time'},y:{type:'linear'}},series:[{id:'p',name:'Prices',data:prices}]};
}

test('Native recognizes each financial family published by Core 0.1.7', () => {
  assert.deepEqual([...nativeFinancialFamilies].sort(), [...financialFamilies].sort());
});

for (const family of financialFamilies.filter(isNativeFinancialIndicator)) {
  test(`${family} keeps Core indicator components and geometry through Native and its X viewport`, () => {
    const data = fixture(family);
    const {type, ...definition} = data;
    for (const viewport of [{axes:'x',value:{}}, {axes:'x',value:{x:[start+55*day,start+105*day]}}]) {
      const planned = planChart({...definition,family:type,title:'Chart'},{...size,viewport});
      const native = planChartData(data,[],size,{viewport});
      assert.equal(planned.status,'ok');
      assert.equal(native.status,'ok',JSON.stringify(native.diagnostic));
      const series = native.scene.series[0];
      assert.deepEqual(series.financialParts.map(({key}) => key), planned.frame.series[0].parts.map(({key}) => key));
      assert.ok(series.financialParts.some(part => part.path || part.bars?.length) || series.circles.length);
      assert.equal(chartEmptyState(native.scene,'en'),undefined);
      assert.equal(chartEmptyState(native.scene,'es'),undefined);
      assert.deepEqual(native.scene.observations.map(({id,value,financial}) => ({id,value,financial})),
        planned.frame.observations.map(({id,value,financial}) => ({id,value,financial})));
      const svg = sceneSvg(native.scene, '#DFE5ED',undefined,false,{layer:'series'});
      assert.match(svg, /<clipPath\b/);
      assert.match(svg, /clip-path="url\(#nc-plot-/);
      assert.match(svg, /(?:<path d="M|<circle cx=")/);
    }
  });
}

test('MACD shows computed values and preserves them during indicator selection and viewport changes', t => {
  const data = fixture('macd');
  const f = createDataChartHarness({...data,parameters:{shortPeriod:8,longPeriod:20,signalPeriod:4}},{
    title:'MACD',viewport:{axes:'x'},tooltip:{content:'shared'},
  });
  t.after(f.destroy);
  assert.equal(f.chart.diagnostic(),null);
  assert.equal(f.chart.setViewport({x:[start+55*day,start+105*day]}),true);
  const scene = f.chart.scene();
  const series = scene.series[0];
  assert.ok(series.financialParts.find(part => part.key==='histogram').bars.length > 10);
  assert.equal(series.financialParts.find(part => part.key==='signal').dash,'dashed');
  const point = scene.observations[10];
  const session = new NativeChartSession(scene,{request:()=>1,cancel:()=>{}},{allowed:()=>false,selection:()=>{}},()=>{},null,'shared');
  session.tap(point.x,point.y);
  assert.deepEqual(session.snapshot.selected,point.id);
  assert.equal(observationValue(point,'macd',String,'en'),String(point.value));
  assert.notEqual(point.value,point.financial.close);
  assert.ok(directionalDetails(point,String,'es','', 'macd').some(value => value.startsWith('Señal: ')));
  assert.ok(directionalDetails(point,String,'en','', 'macd').some(value => value.startsWith('Histogram: ')));
  assert.throws(() => ownScene({...scene,series:[{...series,financialParts:[{key:'invalid',path:'M 0 0 L 1e99 1'}]}]}), /native path geometry/);
  assert.throws(() => ownScene({...scene,series:[{...series,financialParts:[{key:'invalid',opacity:2}]}]}), /Invalid financial part/);
});

for (const family of ['hlc', 'heikinashi', 'hollowcandlestick', 'renko', 'pointandfigure']) {
  test(`${family} keeps price geometry and source readings separate from derived observations`, () => {
    const data = fixture(family);
    const {type, ...definition} = data;
    const planned = planChart({...definition,family:type,title:'Chart'},size);
    const native = planChartData(data,[],size,{});
    assert.equal(planned.status,'ok');
    assert.equal(native.status,'ok',JSON.stringify(native.diagnostic));
    const visible = native.scene.observations;
    assert.deepEqual(visible.map(({id,value,financial}) => ({id,value,financial})),
      planned.frame.observations.map(({id,value,financial}) => ({id,value,financial})));
    assert.match(native.scene.series[0].path, /^M/);
    const svg = sceneSvg(native.scene,'#DFE5ED',undefined,false,{layer:'series'});
    if (family==='hlc') {
      assert.equal(native.scene.series[0].bars,undefined);
      assert.ok(directionalDetails(visible[0],String,'en','','hlc').every(value => !value.startsWith('Open:')));
    }
    if (family==='hollowcandlestick') {
      assert.ok(native.scene.series[0].bars.some(bar => bar.direction==='rising'&&bar.hollow));
      assert.ok(native.scene.series[0].bars.some(bar => bar.direction==='falling'&&!bar.hollow));
      assert.match(svg,/fill="none" stroke="#15803D"/);
    }
    if (family==='renko'||family==='pointandfigure') {
      assert.ok(visible.every(point => point.financial.originalId&&point.group===undefined));
      assert.ok(native.scene.labels.every(label => label.type!=='time'));
    }
    if (family==='pointandfigure') {
      assert.match(native.scene.series[0].path,/A/);
      assert.match(svg,/<clipPath\b/);
    }
  });
}

test('Volume by Price shows Core volume bins and zooms horizontally on its numeric data axis', t => {
  const data = {...fixture('vbp'),parameters:{period:8}};
  const {type,...definition} = data;
  const core = planChart({...definition,family:type,title:'Chart'},size);
  const native = planChartData(data,[],size,{});
  assert.equal(core.status,'ok');
  assert.equal(native.status,'ok',JSON.stringify(native.diagnostic));
  assert.deepEqual(native.scene.yLabels,core.frame.yLabels);
  assert.equal(native.scene.observations.reduce((total, point) => total + point.value, 0), prices.reduce((total, point) => total + point.volume, 0));
  const harness = createDataChartHarness(data,{viewport:{}});
  t.after(harness.destroy);
  assert.equal(harness.chart.diagnostic(),null);
  const viewport = harness.chart.viewportState();
  assert.equal(viewport.axes,'y');
  const motion = viewportCanvas(harness.chart.scene(),{model:viewport},size);
  assert.equal(motion.horizontal,true);
  assert.equal(motion.vertical,false);
  assert.equal(harness.chart.setViewport({y:[0,10000]}),true);
  const scene = harness.chart.scene();
  const bar = scene.series[0].bars.find(item => item.width>0 && item.pointId);
  assert.ok(bar);
  const session = new NativeChartSession(scene,{request:()=>1,cancel:()=>{}},{allowed:()=>false,selection:()=>{}},()=>{});
  session.tap(bar.x+bar.width/2,bar.y+bar.height/2);
  assert.deepEqual(session.snapshot.selected,{seriesId:'p',pointId:bar.pointId});
});

test('Flags fit their badge and hit region while preserving source text and price anchors', () => {
  const data = fixture('flags');
  data.series[0].data = prices.slice(0,40).map((price,i) => ({...price,title:`Event ${i+1}`,text:`Original note ${i+1}`}));
  const native = planChartData(data,[],{width:240,height:160},{});
  assert.equal(native.status,'ok',JSON.stringify(native.diagnostic));
  const {scene} = native, badges = scene.annotations;
  assert.equal(scene.observations.length,40);
  assert.ok(badges.length>1&&badges.length<40);
  for (const [i,a] of badges.entries()) {
    assert.ok(a.x-a.box.width/2>=0&&a.x+a.box.width/2<=scene.width);
    assert.ok(a.y-a.box.height/2>=0&&a.y+a.box.height/2<=scene.height);
    assert.ok(badges.slice(0,i).every(b => Math.abs(a.x-b.x)>=(a.box.width+b.box.width)/2
      || Math.abs(a.y-b.y)>=(a.box.height+b.box.height)/2));
  }
  const bar = scene.series[0].bars[0];
  const session = new NativeChartSession(scene,{request:()=>1,cancel:()=>{}},{allowed:()=>false,selection:()=>{}},()=>{});
  session.tap(bar.x+bar.width/2,bar.y+bar.height/2);
  assert.deepEqual(session.snapshot.selected,{seriesId:'p',pointId:bar.pointId});
  const point = scene.observations.find(point => point.id.pointId===bar.pointId);
  assert.equal(point.value,prices[Number(bar.pointId)].close);
  assert.ok(directionalDetails(point,String,'en','','flags').includes(`Original note ${Number(bar.pointId)+1}`));
});
