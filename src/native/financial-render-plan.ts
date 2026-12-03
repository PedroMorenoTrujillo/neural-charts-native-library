import type {PlanBar,PlanCommand,PlanObservation,PlanSeries,PlanViewportState} from '@neural-charts/core/plan';

type Plot=NonNullable<PlanViewportState['plot']>;

export function financialObservations(points:readonly PlanObservation[], ordinal:boolean):readonly PlanObservation[]{
  // Several derived bricks can share one source timestamp but occupy different
  // columns. Their source IDs stay available on the financial observation.
  if (ordinal) return points.map(({group:_, ...point}) => point);
  const groups=new Map<string,NonNullable<PlanObservation['group']>>();
  return points.map(point=>{
    if(!point.group)return point;
    const group=groups.get(point.group.key);
    if(group)return {...point,group};
    groups.set(point.group.key,point.group);
    return point;
  });
}

export function clipFinancialSeries(series:PlanSeries,plot:Plot,visible:ReadonlySet<string>, usesPlotClip:boolean):PlanSeries{
  const {commands,bars,circles,parts,...rest}=series;
  const right=plot.x+plot.width,bottom=plot.y+plot.height;
  const clippedCommands:PlanCommand[]=[];
  // Core emits each price stem and each OHLC tick as a separate M/L pair.
  for(let i=0;!usesPlotClip&&commands&&i+1<commands.length;i+=2){
    const start=commands[i]!,end=commands[i+1]!;
    if(start.type!=='M'||end.type!=='L')throw Error('Unsupported financial path command');
    if(Math.max(start.x,end.x)<plot.x||Math.min(start.x,end.x)>right||Math.max(start.y,end.y)<plot.y||Math.min(start.y,end.y)>bottom)continue;
    const from={type:'M' as const,x:Math.max(plot.x,Math.min(right,start.x)),y:Math.max(plot.y,Math.min(bottom,start.y))};
    const to={type:'L' as const,x:Math.max(plot.x,Math.min(right,end.x)),y:Math.max(plot.y,Math.min(bottom,end.y))};
    if(from.x!==to.x||from.y!==to.y)clippedCommands.push(from,to);
  }
  const clipBars = (source: readonly PlanBar[]): PlanBar[] => {
    const clipped: PlanBar[] = [];
    for (const {pointId, ...bar} of source) {
      const x = Math.max(plot.x, bar.x), y = Math.max(plot.y, bar.y);
      const width = Math.min(right, bar.x + bar.width) - x, height = Math.min(bottom, bar.y + bar.height) - y;
      if (width > 0 && height > 0) clipped.push({...bar, x, y, width, height, ...(pointId !== undefined && visible.has(pointId) ? {pointId} : {})});
    }
    return clipped;
  };
  const clippedBars = bars ? clipBars(bars) : [];
  const clippedCircles = circles?.filter(({cx, cy}) => cx >= plot.x && cx <= right && cy >= plot.y && cy <= bottom);
  const path = usesPlotClip ? commands : clippedCommands;
  return {...rest,
    ...(path?.length ? {commands:path} : {}),
    ...(clippedBars.length ? {bars:clippedBars} : {}),
    ...(clippedCircles?.length ? {circles:clippedCircles} : {}),
    ...(parts ? {parts:parts.map(part => part.bars ? {...part, bars:clipBars(part.bars)} : part)} : {}),
  };
}
