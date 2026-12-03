import assert from 'node:assert/strict';
import test from 'node:test';
import {financialFamilies, planChart} from '@neural-charts/core/plan';
import {NativeChartSession} from '../dist/library/index.js';
import {isNativeFinancialIndicator} from '../dist/library/financial-families.js';
import {ownScene, sceneSvg} from '../dist/library/scene.js';
import {planChartData} from '../dist/native/data-planning.js';
import {directionalDetails, observationValue} from '../dist/native/observation-format.js';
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
