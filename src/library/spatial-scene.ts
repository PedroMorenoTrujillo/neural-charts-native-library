import type {PlanSpaceFrame} from '@neural-charts/core/plan';
import {identityKey,type DatumId,type NativeScene} from './contracts.js';
import {containsPolygon} from './polygon-hit.js';

type Face=PlanSpaceFrame['faces'][number];
type Mark=PlanSpaceFrame['marks'][number];
type Paint={kind:'face'|'wire';value:Face}|{kind:'mark';value:Mark};
const hex=/^#[\da-f]{6}$/i;
const finite=(...values:number[])=>values.every(Number.isFinite);
const draws=new WeakMap<PlanSpaceFrame,readonly Paint[]>();
const horizontalExtents=new WeakMap<PlanSpaceFrame,readonly [number,number,number,number]>();

export function ownSpatialFrame(frame:PlanSpaceFrame):PlanSpaceFrame{
  if(!['volume','surface','wireframe','matrix'].includes(frame.mode)||!Array.isArray(frame.faces)||frame.faces.length>16000||
    !Array.isArray(frame.marks)||frame.marks.length>10000||!Array.isArray(frame.labels)||frame.labels.length>4096)throw Error('Invalid spatial frame');
  let vertices=0;
  const identity=(id:DatumId)=>{if(!id||typeof id.seriesId!=='string'||typeof id.pointId!=='string'||id.seriesId.length>128||id.pointId.length>1024)throw Error('Invalid spatial identity');return {seriesId:id.seriesId,pointId:id.pointId};};
  const point=({x,y}:Readonly<{x:number;y:number}>)=>{if(!finite(x,y))throw Error('Invalid spatial vertex');return {x,y};};
  const faces=frame.faces.map(face=>{
    const wire=face.kind==='wire';
    if((!wire&&face.kind!=='face')||(!hex.test(face.color)&&!(wire&&face.color===''))||!Number.isFinite(face.shade)||Math.abs(face.shade)>1||
      (!Number.isFinite(face.depth)&&!(wire&&face.color===''&&face.depth===Infinity))||!Array.isArray(face.points)||face.points.length<(wire?2:3)||(vertices+=face.points.length)>160000)throw Error('Invalid spatial face');
    return {kind:face.kind,color:face.color,depth:face.depth,shade:face.shade,points:face.points.map(point),...(face.id?{id:identity(face.id)}:{})};
  });
  const marks=frame.marks.map(mark=>{
    if(!hex.test(mark.color)||!finite(mark.depth,mark.radius)||mark.radius<=0)throw Error('Invalid spatial mark');
    return {...point(mark),color:mark.color,depth:mark.depth,radius:mark.radius,id:identity(mark.id)};
  });
  const labels=frame.labels.map(label=>{
    if(!['x','y','z'].includes(label.axis)||typeof label.label!=='string'||label.label.length>512)throw Error('Invalid spatial label');
    return {...point(label),axis:label.axis,label:label.label};
  });
  return {mode:frame.mode,faces,marks,labels};
}

export function spatialOffset(frame:PlanSpaceFrame,width:number,scale:number):number{
  let bounds=horizontalExtents.get(frame);
  if(!bounds){
    let left=Infinity,right=-Infinity,edgeLeft=Infinity,edgeRight=-Infinity;
    const include=(start:number,end:number,datum:boolean)=>{
      edgeLeft=Math.min(edgeLeft,start);edgeRight=Math.max(edgeRight,end);
      if(datum){left=Math.min(left,start);right=Math.max(right,end);}
    };
    for(const face of frame.faces)for(const point of face.points)include(point.x,point.x,!!face.color);
    for(const mark of frame.marks)include(mark.x-mark.radius,mark.x+mark.radius,true);
    bounds=[left,right,edgeLeft,edgeRight];horizontalExtents.set(frame,bounds);
  }
  const [left,right,edgeLeft,edgeRight]=bounds;
  const centered=(width-(left+right)*scale)/2,minimum=8-edgeLeft*scale,maximum=width-8-edgeRight*scale;
  if(!Number.isFinite(centered))return NaN;
  return minimum<=maximum?Math.max(minimum,Math.min(maximum,centered)):NaN;
}

function ordered(frame:PlanSpaceFrame):readonly Paint[]{
  let order=draws.get(frame);
  if(!order){
    const faces=frame.faces.map((value):Paint=>({kind:value.kind,value}));
    const marks=frame.marks.map((value):Paint=>({kind:'mark',value}));
    order=[...faces,...marks].sort((a,b)=>a.value.depth===b.value.depth?0:b.value.depth-a.value.depth);
    draws.set(frame,order);
  }
  return order;
}

function tinted(color:string,shade:number):string{
  const value=Number.parseInt(color.slice(1),16);
  return '#'+[16,8,0].map(shift=>{
    const channel=(value>>shift)&255;
    return Math.round(channel+shade*(shade<0?channel:255-channel)).toString(16).padStart(2,'0');
  }).join('');
}

export function spatialSvg(scene:NativeScene,gridColor:string,showGrid:boolean,layer:string,seriesIds?:readonly string[]):string{
  if(layer==='references')return '';
  const series=new Set(seriesIds);
  const colorByDatum=scene.space!.mode==='volume'?new Map(scene.observations.map(point=>[identityKey(point.id),point.color])):undefined;
  return ordered(scene.space!).map(item=>{
    const value=item.value;
    if(item.kind==='wire'&&!value.color)return showGrid&&layer!=='series'?path(item.value,false,'none',gridColor):'';
    if(layer==='grid'||(seriesIds&&value.id&&!series.has(value.id.seriesId)))return '';
    const color=value.id?colorByDatum?.get(identityKey(value.id))??value.color:value.color;
    if(item.kind==='mark')return '<circle cx="'+item.value.x+'" cy="'+item.value.y+'" r="'+item.value.radius+'" fill="'+color+'"/>';
    return item.kind==='wire'?path(item.value,false,'none',color):path(item.value,true,tinted(color,item.value.shade));
  }).join('');
}

function path(face:Face,closed:boolean,fill:string,stroke='none'):string{
  const geometry=face.points.map((point,index)=>(index?'L':'M')+point.x+' '+point.y).join('')+(closed?'Z':'');
  return '<path d="'+geometry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1"/>';
}

/** Match the frontmost painted datum, then allow a small touch target around marks. */
export function pickSpatialId(frame:PlanSpaceFrame,x:number,y:number,tolerance:number):DatumId|undefined{
  const order=ordered(frame);
  let nearby:DatumId|undefined;
  let distance=Infinity;
  for(let i=order.length-1;i>=0;i--){
    const item=order[i]!;
    if(item.kind==='mark'){
      const {x:cx,y:cy,radius,id}=item.value,d=Math.hypot(x-cx,y-cy);
      if(d<=radius)return id;
      if(d<distance&&d<=Math.max(radius,tolerance)){nearby=id;distance=d;}
    }else if(item.kind==='face'&&item.value.id&&containsPolygon({type:'polygon',vertices:item.value.points},x,y))
      return item.value.id;
  }
  return nearby;
}
