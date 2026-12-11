import type {NativeNetworkgraphData,NativePackedBubbleData} from './data-options.js';
import type {DatumId} from '../library/contracts.js';

type Position=Readonly<{x:number;y:number}>;
type EditResult<T>=Readonly<{status:'ok';data:T}>|Readonly<{status:'invalid';reason:string}>;
const invalid=(reason:string)=>({status:'invalid',reason} as const);

/** Pin or release an existing node using normalized plot coordinates. */
export function editNativeNetworkNode(data:NativeNetworkgraphData,id:DatumId,position:Position|null):EditResult<NativeNetworkgraphData>{
  if(data.nodes.some(node=>node.layer!==undefined))return invalid('LAYERED_NETWORK');
  const current=data.nodes.find(node=>node.id===id.pointId&&(node.groupId??'nodes')===id.seriesId);
  if(!current)return invalid('UNKNOWN_NODE');
  if(position&&(!Number.isFinite(position.x)||!Number.isFinite(position.y)||position.x<0||position.x>1||position.y<0||position.y>1))
    return invalid('INVALID_POSITION');
  if(!position&&!current.position||position&&current.position?.x===position.x&&current.position.y===position.y)return {status:'ok',data};
  if(position&&data.nodes.some(node=>node!==current&&node.position?.x===position.x&&node.position.y===position.y))
    return invalid('DUPLICATE_POSITION');
  const {position:_,...node}=current;
  return {status:'ok',data:{...data,nodes:data.nodes.map(item=>item===current?(position?{...node,position:{...position}}:node):item)}};
}

/** Move a point to another group and keep its ID, original measurement and label. */
export function transferNativePackedBubble(data:NativePackedBubbleData,id:DatumId,targetId:string):EditResult<NativePackedBubbleData>{
  const source=data.series.find(series=>series.id===id.seriesId),target=data.series.find(series=>series.id===targetId);
  if(!source||!target||source===target)return invalid('INVALID_GROUP');
  const point=source.data.find(entry=>entry.id===id.pointId);
  if(!point)return invalid('UNKNOWN_POINT');
  if(target.data.some(item=>item.id===point.id))return invalid('DUPLICATE_POINT');
  const series=data.series.map(entry=>entry===source?{...entry,data:entry.data.filter(item=>item!==point)}:
    entry===target?{...entry,data:[...entry.data,point]}:entry);
  return {status:'ok',data:{...data,series}};
}
