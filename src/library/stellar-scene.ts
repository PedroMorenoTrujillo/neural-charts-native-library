import type {PlanColorAxisFrame,PlanStellarFrame,PlanStellarValue} from '@neural-charts/core/plan';
import type {ChartFamily,NativeScene,Observation} from './contracts.js';
import {ownColorAxis} from './tilemap-scene.js';
import {validateNativePath} from './path-validation.js';

export interface NativeStellarGeometry {
  readonly domain:PlanStellarFrame['domain'];
  readonly colorAxis?:PlanColorAxisFrame;
  readonly center:Omit<PlanStellarFrame['center'],'slices'>&Readonly<{
    slices:readonly Readonly<{pointId:string;path:string}>[];
  }>;
}

export function ownStellarValue(point:Observation,family:ChartFamily):PlanStellarValue {
  const value=point.stellar;
  if(family!=='stellar'||!value)throw Error('Stellar metadata requires a Stellar scene');
  if(value.type==='slice'&&point.hit?.type==='sector'&&Number.isFinite(value.share)&&value.share>0&&value.share<=1)return {type:'slice',share:value.share};
  if(value.type==='bubble'&&point.hit?.type==='circle'&&Number.isFinite(value.angle)&&point.sizeValue!==undefined&&point.sizeValue>0&&(value.colorValue==null||Number.isFinite(value.colorValue)))return {type:'bubble',angle:value.angle,...(value.colorValue===undefined?{}:{colorValue:value.colorValue})};
  throw Error('Invalid Stellar observation');
}

export function ownStellar(scene:NativeScene):NativeStellarGeometry {
  const geometry=scene.stellar;
  if(!geometry)throw Error('Missing Stellar geometry');
  const {center,domain,colorAxis}=geometry;
  if(domain.length!==2||!domain.every(Number.isFinite)||domain[0]<0||domain[1]<=domain[0]||
    ![center.x,center.y,center.holeRadius].every(Number.isFinite)||center.holeRadius<0||
    center.x-center.holeRadius<0||center.x+center.holeRadius>scene.width||
    center.y-center.holeRadius<0||center.y+center.holeRadius>scene.height||
    [center.label,center.detail].some(text=>text!==undefined&&(typeof text!=='string'||text.length>48))||
    (center.seriesId!==undefined&&typeof center.seriesId!=='string')||
    !Array.isArray(center.slices)||center.slices.length>64)throw Error('Invalid Stellar geometry');
  const points=new Map(scene.observations.filter(point=>point.stellar?.type==='slice'&&point.id.seriesId===center.seriesId).map(point=>[point.id.pointId,point]));
  const slices=center.slices.map(({pointId,path})=>{
    if(!points.delete(pointId))throw Error('Unknown or repeated Stellar slice');
    validateNativePath(path,scene.width,scene.height);
    return {pointId,path};
  });
  if(points.size||scene.observations.some(point=>!point.stellar))throw Error('Missing Stellar geometry roles');
  const {x,y,holeRadius,label,detail,seriesId}=center;
  return {domain:[domain[0],domain[1]],center:{x,y,holeRadius,label,detail,seriesId,slices},...(colorAxis?{colorAxis:ownColorAxis(colorAxis)}:{})};
}

export function stellarRingSvg(scene:NativeScene,observations:readonly Observation[],surface:string):string {
  const center=scene.stellar?.center;
  if(!center?.slices.length)return '';
  const colors=new Map(observations.filter(point=>point.id.seriesId===center.seriesId).map(point=>[point.id.pointId,point.color]));
  return center.slices.map(slice=>{
    const fill=colors.get(slice.pointId);
    return fill?`<path d="${slice.path}" fill="${fill}" stroke="${surface}" stroke-width="1"/>`:'';
  }).join('');
}
