import type {PlanGanttRows,PlanGanttTaskSummary} from '@neural-charts/core/plan';
import type {NativeScene} from './contracts.js';
import {validateNativePath} from './path-validation.js';

export interface NativeGanttDependency {
  readonly fromId:string;
  readonly toId:string;
  readonly path:string;
  readonly style?:Readonly<{color?:string;width?:number;dash?:'solid'|'dashed'|'dotted'}>;
}

export interface NativeGanttScene {
  readonly tasks:readonly PlanGanttTaskSummary[];
  readonly rows:PlanGanttRows;
  readonly dependencies:readonly NativeGanttDependency[];
}

const text=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length<=max;
const date=(value:unknown):value is number|null=>value===null||typeof value==='number'&&Number.isFinite(value);
const within=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const strokeColor=/^#[\da-f]{6}$/i;
const pathPattern=/^[MLHVCSQTAZ0-9eE+\-.,\s]+$/i;

export function ownGantt(scene:NativeScene):NativeGanttScene|undefined {
  const gantt=scene.gantt;
  if(scene.family!=='gantt'){
    if(gantt!==undefined)throw Error('Gantt details require a Gantt scene');
    return undefined;
  }
  if(!gantt||!Array.isArray(gantt.tasks)||gantt.tasks.length>10000||!Array.isArray(gantt.dependencies)||gantt.dependencies.length>20000)throw Error('Invalid Gantt scene');
  const {first,count,total,rowHeight,groupBy,orientation}=gantt.rows;
  if(!Number.isInteger(first)||!Number.isInteger(count)||!Number.isInteger(total)||first<0||count<0||total<0||total>10000||first+count>total||!within(rowHeight,16,96)||groupBy!==undefined&&groupBy!=='resource'||orientation!==undefined&&orientation!=='vertical')throw Error('Invalid native Gantt rows');
  const ids=new Map<string,PlanGanttTaskSummary>();
  const tasks=gantt.tasks.map(task=>{
    const {id,label,parentId,resourceId,depth,hasChildren,collapsed,dependencies,visible,missing,start,end,completed,milestone,dateSource}=task;
    if(!text(id,256)||!id||ids.has(id)||!text(label,512)||parentId!==undefined&&!text(parentId,256)||resourceId!==undefined&&!text(resourceId,256)||!Number.isInteger(depth)||!within(depth,0,10000)||[hasChildren,collapsed,visible,missing,milestone].some(value=>typeof value!=='boolean')||!date(start)||!date(end)||start!==null&&end!==null&&end<start||completed!==undefined&&completed!==null&&!within(completed,0,1)||dateSource!==undefined&&dateSource!=='children'||!Array.isArray(dependencies)||dependencies.length>10000||dependencies.some(id=>!text(id,256)||!id))throw Error('Invalid native Gantt task');
    const copy={id,label,depth,hasChildren,collapsed,dependencies:[...dependencies],visible,missing,start,end,milestone,
      ...(parentId===undefined?{}:{parentId}),...(resourceId===undefined?{}:{resourceId}),...(completed===undefined?{}:{completed}),...(dateSource===undefined?{}:{dateSource})};
    ids.set(id,copy);
    return copy;
  });
  const visible=new Set(scene.observations.map(point=>point.id.pointId));
  if(scene.observations.some(point=>!ids.get(point.id.pointId)?.visible||!point.interval))throw Error('Gantt point has no visible source task');
  let length=0;
  const dependencies=gantt.dependencies.map(link=>{
    const {fromId,toId,path,style}=link;
    if(!visible.has(fromId)||!visible.has(toId)||!ids.get(toId)?.dependencies.includes(fromId)||!text(path,1000000)||!pathPattern.test(path)||(length+=path.length)>2000000)throw Error('Invalid native Gantt dependency');
    validateNativePath(path,scene.width,scene.height);
    if(!style)return {fromId,toId,path};
    const {color,width,dash}=style;
    if(color!==undefined&&!strokeColor.test(color)||width!==undefined&&!within(width,0,16)||dash!==undefined&&!['solid','dashed','dotted'].includes(dash))throw Error('Invalid native Gantt connector style');
    return {fromId,toId,path,style:{...(color===undefined?{}:{color}),...(width===undefined?{}:{width}),...(dash===undefined?{}:{dash})}};
  });
  return {tasks,rows:{first,count,total,rowHeight,...(groupBy===undefined?{}:{groupBy}),...(orientation===undefined?{}:{orientation})},dependencies};
}

export function ganttConnectorSvg(dependency:NativeGanttDependency,color:string,scale:number):string{
  const dash=dependency.style?.dash;
  const pattern=dash==='dashed'?' stroke-dasharray="'+4/scale+' '+3/scale+'"':dash==='dotted'?' stroke-dasharray="'+1/scale+' '+3/scale+'"':'';
  return `<path d="${dependency.path}" fill="none" stroke="${dependency.style?.color??color}" stroke-width="${(dependency.style?.width??1.25)/scale}" stroke-linecap="round" stroke-linejoin="round"${pattern}/>`;
}
