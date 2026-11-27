import {usable,interpolateSpeed} from './engine.mjs';
export const MOVEMENT_KPH=1.5;
const valid=(s,maxAccuracy)=>usable(s,maxAccuracy)&&Number.isFinite(s.speedKph)&&s.speedKph>=0&&!s.speedEstimated;
// GPS-speed timing is independent of rendering cadence. Reaction time is an
// estimate because the light and external receiver are not hardware synchronized.
export class LaunchMeasurement {
 constructor({target=100,maxAccuracy=20,maxGap=2000}={}){this.target=target;this.maxAccuracy=maxAccuracy;this.maxGap=maxGap;this.reset();}
 reset(){this.previous=null;this.history=[];this.goAt=null;this.moveAt=null;this.reaction=null;this.peak=null;this.acceleration=null;this.status='idle';}
 arm(sample){this.reset();if(!valid(sample,this.maxAccuracy)||sample.speedKph>MOVEMENT_KPH)return false;this.previous=sample;this.status='armed';return true;}
 go(epoch){if(this.status==='armed'&&Number.isFinite(epoch)){this.goAt=epoch;this.status='go';}}
 finish(status,acceleration=null){this.status=status;this.acceleration=acceleration;return this.result();}
 result(){return {status:this.status,reaction:this.reaction,acceleration:this.acceleration,peak:this.peak};}
 ingest(sample){
  if(!['armed','go','moving'].includes(this.status))return null;
  if(!valid(sample,this.maxAccuracy)||sample.timeDiscontinuity)return this.finish('GPS lost');
  const a=this.previous;this.previous=sample;if(!a)return null;const dt=sample.timestamp-a.timestamp;
  if(dt===0){this.previous=a;return null;}if(dt<0||dt>this.maxGap)return this.finish('GPS data gap');
  if(this.moveAt===null&&a.speedKph<=MOVEMENT_KPH&&sample.speedKph>MOVEMENT_KPH){
   this.moveAt=interpolateSpeed(a,sample,MOVEMENT_KPH);
   if(this.goAt===null||this.moveAt<this.goAt)return this.finish('False start');
   this.reaction=this.moveAt-this.goAt;this.status='moving';this.history=[{timestamp:this.moveAt,speedKph:MOVEMENT_KPH}];
  }
  if(this.status!=='moving')return null;
  if(sample.speedKph<MOVEMENT_KPH&&sample.timestamp-this.moveAt>350)return this.finish('Launch aborted');
  const h=this.history;h.push({timestamp:sample.timestamp,speedKph:sample.speedKph});while(h.length>2&&sample.timestamp-h[1].timestamp>=200)h.shift();const base=h[0],span=(sample.timestamp-base.timestamp)/1000;
  if(span>=.15){const g=(sample.speedKph-base.speedKph)/3.6/span/9.80665;if(Number.isFinite(g)&&g>=0&&g<=5)this.peak=Math.max(this.peak??0,g);}
  if(a.speedKph<this.target&&sample.speedKph>=this.target){const end=interpolateSpeed(a,sample,this.target);return this.finish('Complete',end-this.moveAt);}
  return null;
 }
}
