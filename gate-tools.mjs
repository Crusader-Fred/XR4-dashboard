import {point,xy,distance} from './engine.mjs';
export const normalAngle=value=>((Number(value)%360)+360)%360;
export function gateFromControls({center,width,bearing,direction=1}){
  if(!Number.isFinite(center?.latitude)||Math.abs(center.latitude)>85||!Number.isFinite(center?.longitude)||Math.abs(center.longitude)>180)throw new Error('Choose a valid place on the map.');
  width=Number(width);bearing=Number(bearing);
  if(!Number.isFinite(width)||width<2||width>500)throw new Error('Line width must be between 2 and 500 metres.');
  if(!Number.isFinite(bearing))throw new Error('Choose a valid line angle.');
  const angle=bearing*Math.PI/180,x=Math.sin(angle)*width/2,y=Math.cos(angle)*width/2;
  return {a:point(-x,-y,center),b:point(x,y,center),direction:direction===-1?-1:1};
}
export function controlsFromGate(gate){
  const center={latitude:(gate.a.latitude+gate.b.latitude)/2,longitude:(gate.a.longitude+gate.b.longitude)/2},v=xy(gate.b,gate.a);
  return {center,width:distance(gate.a,gate.b),bearing:normalAngle(Math.atan2(v.x,v.y)*180/Math.PI),direction:gate.direction===-1?-1:1};
}
