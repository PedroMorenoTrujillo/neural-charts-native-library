export type NativeSectorPattern='diagonal'|'crosshatch'|'dots';
export interface NativeSectorGradient {
  readonly type:'radial';
  readonly cx:number;
  readonly cy:number;
  readonly radius:number;
  readonly stops:readonly Readonly<{offset:number;color:string}>[];
}

const fraction=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1;
export function isSectorGradient(value:unknown):value is NativeSectorGradient{
  if(!value||typeof value!=='object')return false;
  const {type,cx,cy,radius,stops}=value as NativeSectorGradient;
  return type==='radial'&&fraction(cx)&&fraction(cy)&&fraction(radius)&&radius>0&&Array.isArray(stops)&&stops.length>=2&&stops.length<=8&&
    stops.every((stop,index)=>stop&&fraction(stop.offset)&&/^#[\da-f]{6}$/i.test(stop.color)&&(index===0||stop.offset>stops[index-1]!.offset));
}

export function paintSector(
  path:string,color:string,index:number,width:number,height:number,pattern?:NativeSectorPattern,gradient?:NativeSectorGradient,
):Readonly<{fill:string;definition:string;overlay:string}>{
  const id='nc-sector-'+index+'-'+color.slice(1);
  // Fabric supports clip paths and radial gradients. Use clipped paths instead
  // of SVG Pattern, which is not exposed by the Angular Native icon renderer.
  if(pattern){
    const step=Math.max(width,height)/36;
    const dots=pattern==='dots';
    const paths=dots?Array.from({length:37},(_,y)=>Array.from({length:37},(_,x)=>'M'+(x*step)+' '+(y*step)+'h'+(step*.08)).join('')).join(''):
      Array.from({length:74},(_,i)=>'M'+(i*step-height)+' '+height+'l'+height+' '+(-height)+(pattern==='crosshatch'?'M'+(i*step-height)+' 0l'+height+' '+height:'')).join('');
    return {fill:color,definition:'<clipPath id="'+id+'"><path d="'+path+'"/></clipPath>',
      overlay:'<path clip-path="url(#'+id+')" d="'+paths+'" fill="none" stroke="#FFFFFF" stroke-width="'+(step*(dots?.30:.20))+'" stroke-opacity="0.5" stroke-linecap="round"/>'};
  }
  if(gradient){
    const {cx,cy,radius,stops}=gradient;
    const definition='<radialGradient id="'+id+'" cx="'+cx+'" cy="'+cy+'" r="'+radius+'">'+stops.map(stop=>'<stop offset="'+stop.offset+'" stop-color="'+stop.color+'"/>').join('')+'</radialGradient>';
    return {fill:'url(#'+id+')',definition,overlay:''};
  }
  return {fill:color,definition:'',overlay:''};
}
