import type {PlanBar, PlanCommand, PlanObservation, PlanSeries, PlanViewportState} from '@neural-charts/core/plan';
import type {NativeAnnotation, Observation} from '../library/contracts.js';
import {identityKey} from '../library/contracts.js';
import type {PlanFinancialPoint, PlanFinancialSpec} from '@neural-charts/core/financial';

type Plot = NonNullable<PlanViewportState['plot']>;
type FlagInput = Pick<PlanFinancialSpec, 'series'>;
type FlagObservation = PlanObservation & Readonly<{financial?:Observation['financial']}>;

/** Place the Core's badges within the visible plot, without changing price anchors. */
export function layoutFinancialFlags(input: FlagInput, source: readonly PlanSeries[], points: readonly PlanObservation[], plot: Plot): Readonly<{
  series:readonly PlanSeries[];
  labels:readonly NativeAnnotation[];
  observations:readonly FlagObservation[];
}> {
  const sourcePoints = new Map<string,PlanFinancialPoint>();
  for (const series of input.series) {
    for (const point of series.data) {
      sourcePoints.set(identityKey({seriesId:series.id,pointId:point.id}), point);
    }
  }
  const positions = new Map(points.map(point => [identityKey(point.id), point]));
  const observations = new Map<string, FlagObservation>();
  const labels: NativeAnnotation[] = [];
  const occupied: PlanBar[] = [];
  const right = plot.x + plot.width, bottom = plot.y + plot.height;
  const series = source.map(item => {
    const bars: PlanBar[] = [], circles: NonNullable<PlanSeries['circles']>[number][] = [], commands: PlanCommand[] = [];
    for (const shape of item.bars ?? []) {
      if (!shape.pointId) continue;
      const key = identityKey({seriesId:item.id,pointId:shape.pointId});
      const point = positions.get(key);
      if (!point) continue;
      const sourcePoint = sourcePoints.get(key);
      const title = Array.from(point.label), shortTitle = Array.from(sourcePoint?.title || '•');
      const text = shortTitle.length <= 8 ? shortTitle.join('') : shortTitle.slice(0, 7).join('') + '…';
      const width = Math.min(shape.width,plot.width), height = Math.min(20,plot.height);
      const x = Math.max(plot.x, Math.min(right - width, point.x + 5));
      const candidates = [
        {x, y:point.y - height - 8}, {x, y:point.y + 8},
        {x:Math.max(plot.x,point.x - width - 5),y:point.y - height - 8},
        {x:Math.max(plot.x,point.x - width - 5),y:point.y + 8},
      ];
      const badge = labels.length < 64 ? candidates.find(rect => rect.y >= plot.y && rect.y + height <= bottom
        && rect.x + width <= right && occupied.every(bar => rect.x >= bar.x + bar.width + 3 || rect.x + width + 3 <= bar.x
          || rect.y >= bar.y + bar.height + 3 || rect.y + height + 3 <= bar.y)) : undefined;
      const flagText = sourcePoint?.text;
      const detail = {...point, label:title.slice(0, 100).join(''), ...(flagText && point.financial ? {financial:{...point.financial,flagText}} : {})};
      if (!badge) {
        circles.push({pointId:point.id.pointId,cx:point.x,cy:point.y,radius:2});
        observations.set(key,{...detail,hit:{type:'circle',cx:point.x,cy:point.y,radius:8}});
        continue;
      }
      const {x:bx,y:by} = badge;
      const rect = {...badge,width,height,pointId:point.id.pointId};
      bars.push(rect);
      occupied.push(rect);
      commands.push({type:'M',x:point.x,y:point.y},{type:'L',x:Math.max(bx,Math.min(bx+width,point.x)),y:by < point.y ? by+height : by});
      labels.push({x:bx+width/2,y:by+height/2,text,role:'label',box:{width,height,seriesId:item.id}});
      observations.set(key,{...detail,hit:{type:'polygon',vertices:[{x:bx,y:by},{x:bx+width,y:by},{x:bx+width,y:by+height},{x:bx,y:by+height}]}});
    }
    return {...item,bars,circles,commands};
  });
  return {series, labels, observations:points.map(point => observations.get(identityKey(point.id)) ?? point)};
}
