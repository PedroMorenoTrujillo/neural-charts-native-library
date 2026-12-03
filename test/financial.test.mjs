import assert from 'node:assert/strict';
import test from 'node:test';
import {NativeChartSession} from '../dist/library/index.js';
import {sceneSvg} from '../dist/library/scene.js';
import {planChartData} from '../dist/native/data-planning.js';
import {directionalDetails,observationValue} from '../dist/native/observation-format.js';

const prices=[
  {id:'a',x:1,open:11,high:16,low:10,close:15,volume:400},
  {id:'b',x:2,open:15,high:17,low:12,close:13},
  {id:'c',x:3,open:13,high:18,low:12,close:17},
  {id:'d',x:4,open:17,high:19,low:9,close:12},
];
const size={width:390,height:260};
const input=type=>({type,axes:{x:{type:'linear'},y:{type:'linear'}},series:[{id:'quote',name:'Quote',data:prices}]});

for(const type of ['candlestick','ohlc']){
  test(`${type} renders the Core price geometry and exposes the selected OHLC values`,()=>{
    const result=planChartData(input(type),[],size);
    assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
    const {scene}=result;
    const svg=sceneSvg(scene,'#DFE5ED');
    assert.ok(scene.series[0].path);
    assert.equal(scene.series[0].bars?.length,type==='candlestick'?4:undefined);
    if(type==='candlestick'){
      assert.match(svg,/fill="#15803D"/);
      assert.match(svg,/fill="#BE123C"/);
    }
    const day=scene.observations[0];
    const session=new NativeChartSession(scene,{request:()=>1,cancel:()=>{}},{allowed:()=>false,selection:()=>{}},()=>{});
    session.tap(day.x,day.y);
    assert.deepEqual(session.snapshot.selected,day.id);
    assert.deepEqual(day.financial,{open:11,high:16,low:10,close:15,volume:400});
    assert.equal(observationValue(day,type,String,'es'),'Cierre: 15');
    assert.deepEqual(directionalDetails(day,String,'es','',type),['Apertura: 11','Máximo: 16','Mínimo: 10','Volumen: 400']);
  });

  test(`${type} keeps only visible price geometry while the viewport changes`,()=>{
    const data=input(type);
    data.series.push({id:'comparison',name:'Comparison',data:prices});
    const result=planChartData(data,[],size,{viewport:{axes:'xy',value:{x:[2,3],y:[12,17]}}});
    assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
    assert.deepEqual(result.viewport.value,{x:[2,3],y:[12,17]});
    assert.ok(result.scene.observations.length);
    assert.ok(result.scene.observations.every(p=>p.xValue===2||p.xValue===3));
    assert.ok(result.scene.series.every(s=>s.path));
    assert.doesNotThrow(()=>sceneSvg(result.scene,'#DFE5ED'));
  });
}

test('a UTC price series retains the source timestamp and a gap in its original data',()=>{
  const day=86400000,start=Date.UTC(2026,10,30);
  const data=input('candlestick');
  data.axes.x={type:'time'};
  data.series[0].data=prices.map((point,index)=>index===1
    ?{...point,x:start+index*day,open:null,high:null,low:null,close:null}
    :{...point,x:start+index*day});
  const result=planChartData(data,[],size);
  assert.equal(result.status,'ok',JSON.stringify(result.diagnostic));
  assert.deepEqual(result.scene.observations.map(p=>p.xValue),[start,start+2*day,start+3*day]);
  assert.equal(result.scene.observations[0].label,'2026-11-30T00:00:00.000Z');
  assert.equal(result.scene.series[0].bars.length,3);
});
