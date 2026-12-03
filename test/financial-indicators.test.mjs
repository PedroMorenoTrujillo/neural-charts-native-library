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
