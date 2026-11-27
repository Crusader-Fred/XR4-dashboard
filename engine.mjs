// Timing calculations use measurement timestamps, not Bluetooth arrival times.
export const EARTH=6371008.8;
const rad=x=>x*Math.PI/180;
export function distance(a,b){const p=rad(b.latitude-a.latitude),q=rad(b.longitude-a.longitude),v=Math.sin(p/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(q/2)**2;return 2*EARTH*Math.asin(Math.min(1,Math.sqrt(v)));}
export function xy(p,origin){return{x:rad(p.longitude-origin.longitude)*EARTH*Math.cos(rad(origin.latitude)),y:rad(p.latitude-origin.latitude)*EARTH};}
export function point(x,y,origin){return{latitude:origin.latitude+y/EARTH*180/Math.PI,longitude:origin.longitude+x/(EARTH*Math.cos(rad(origin.latitude)))*180/Math.PI};}
export function gateCrossing(a,b,gate){
 if(!gate?.a||!gate?.b)return null;
 const p=xy(a,gate.a),q=xy(b,gate.a),g=xy(gate.b,gate.a),dx=q.x-p.x,dy=q.y-p.y;
 const cross=(x,y)=>x.x*y.y-x.y*y.x;
 const s0=cross(g,p),s1=cross(g,q),direction=gate.direction??1;
 if(direction*(s1-s0)<=1e-7||!(s0<=0&&s1>0||s0>=0&&s1<0))return null;
 const den=dx*g.y-dy*g.x;if(Math.abs(den)<1e-9)return null;
 const u=(-p.x*g.y+p.y*g.x)/den,v=(-p.x*dy+p.y*dx)/den;
 if(u<0||u>1||v<0||v>1)return null;
 return{fraction:u,timestamp:a.timestamp+(b.timestamp-a.timestamp)*u};
}
export function timeText(ms,decimals=2){if(!Number.isFinite(ms))return '—';const n=Math.max(0,ms)/1000;return `${Math.floor(n/60)}:${(n%60).toFixed(decimals).padStart(3+decimals,'0')}`;}
export function deltaText(ms){return Number.isFinite(ms)?`${ms>=0?'+':'−'}${(Math.abs(ms)/1000).toFixed(2)}`:'—';}
export function usable(s,maxAccuracy=20){return !!s?.validPosition&&s.timingValid!==false&&Number.isFinite(s.timestamp)&&Number.isFinite(s.latitude)&&Number.isFinite(s.longitude)&&Math.abs(s.latitude)<=90&&Math.abs(s.longitude)<=180&&Number.isFinite(s.horizontalAccuracy)&&s.horizontalAccuracy<=maxAccuracy;}
export function interpolateSpeed(a,b,target){if(!a||b.speedKph===a.speedKph)return b.timestamp;return a.timestamp+(b.timestamp-a.timestamp)*Math.max(0,Math.min(1,(target-a.speedKph)/(b.speedKph-a.speedKph)));}
export function makeTrace(samples,start,end){
 const accepted=s=>usable(s,s.timingValid===true?Infinity:20),valid=samples.filter(accepted);
 const boundary=t=>{for(let i=1;i<valid.length;i++){const a=valid[i-1],b=valid[i];if(a.timestamp<=t&&b.timestamp>=t&&b.timestamp-a.timestamp<=2000){const f=(t-a.timestamp)/(b.timestamp-a.timestamp||1),mix=k=>Number.isFinite(a[k])&&Number.isFinite(b[k])?a[k]+(b[k]-a[k])*f:null;return{...a,timestamp:t,latitude:mix('latitude'),longitude:mix('longitude'),speedKph:mix('speedKph'),altitude:mix('altitude')};}}return null;};
 const pts=valid.filter(s=>s.timestamp>=start&&s.timestamp<=end),first=boundary(start),last=boundary(end);if(first&&pts[0]?.timestamp!==start)pts.unshift(first);if(last&&pts.at(-1)?.timestamp!==end)pts.push(last);if(pts.length<2)return[];
 let d=0;return pts.map((s,i)=>{if(i)d+=distance(pts[i-1],s);return{...s,distance:d,elapsed:s.timestamp-start};});
}
export function compareAtDistance(trace,d){if(!trace?.length||!Number.isFinite(d)||d<trace[0].distance||d>trace.at(-1).distance)return null;let lo=0,hi=trace.length-1;while(lo<hi){const m=Math.floor((lo+hi)/2);if(trace[m].distance<d)lo=m+1;else hi=m;}const b=trace[lo],a=trace[Math.max(0,lo-1)],f=b.distance===a.distance?0:Math.max(0,Math.min(1,(d-a.distance)/(b.distance-a.distance)));return{elapsed:a.elapsed+(b.elapsed-a.elapsed)*f,speedKph:Number.isFinite(a.speedKph)&&Number.isFinite(b.speedKph)?a.speedKph+(b.speedKph-a.speedKph)*f:null,latitude:a.latitude+(b.latitude-a.latitude)*f,longitude:a.longitude+(b.longitude-a.longitude)*f};}
export function referenceDelta(trace,s,elapsed,lastProgress=0){
 if(trace.length<2)return null;let best=null;
 for(let i=1;i<trace.length;i++){const a=trace[i-1],b=trace[i];if(b.distance<lastProgress-40||a.distance>lastProgress+300)continue;const v=xy(b,a),p=xy(s,a),len=v.x*v.x+v.y*v.y;if(!len)continue;const f=Math.max(0,Math.min(1,(p.x*v.x+p.y*v.y)/len)),off=Math.hypot(p.x-f*v.x,p.y-f*v.y);if(off<35&&(!best||off<best.off))best={off,progress:a.distance+(b.distance-a.distance)*f,delta:elapsed-(a.elapsed+(b.elapsed-a.elapsed)*f)};}
 return best;
}
export class TimingEngine{
 constructor(config){this.config={mode:'circuit',minLapSeconds:15,maxAccuracy:20,fromSpeed:0,toSpeed:100,distanceTarget:402.336,...config};this.samples=[];this.laps=[];this.runs=[];this.events=[];this.status='armed';this.prev=null;this.firstTimestamp=null;this.lastTimestamp=null;this.started=null;this.nextSector=0;this.sectorTimes=[];this.issues=[];this.totalDistance=0;this.maxSpeed=0;this.reference=config.reference??[];this.progress=0;this.delta=null;this.runStart=null;this.runDistance=0;this.runStartAltitude=null;this.standingReady=false;this.restSince=null;this.leftStart=false;this.lastCross=-Infinity;this.complete=false;}
 issue(reason){if(!this.issues.includes(reason))this.issues.push(reason);if(this.prev)this.events.push({type:'gap',timestamp:this.lastTimestamp,reason});if(this.runStart!==null&&this.lastTimestamp>this.runStart)this.runs.push({number:this.runs.length+1,start:this.runStart,end:this.lastTimestamp,duration:this.lastTimestamp-this.runStart,distance:this.runDistance,valid:false,issues:[reason]});this.prev=null;this.runStart=null;this.runDistance=0;this.restSince=null;this.standingReady=false;this.delta=null;this.progress=0;}
 ingest(sample){
  const s={...sample};this.samples.push(s);if(this.samples.length>200000){this.complete=true;this.status='limit';return;}
  if(this.complete)return;
  if(!usable(s,this.config.maxAccuracy)){s.timingValid=false;this.issue(s.validPosition?'GPS accuracy exceeded the session limit':'GPS position unavailable');return;}
  if(this.lastTimestamp!==null&&s.timestamp<=this.lastTimestamp){s.timingValid=false;this.issue('GPS clock moved backwards');return;}
  this.firstTimestamp??=s.timestamp;
  let a=this.prev;const dt=a?(s.timestamp-a.timestamp)/1000:0;
  if(a&&(dt>2||s.timeDiscontinuity)){this.issue('Gap in GPS measurements');a=null;}
  if(a&&distance(a,s)>Math.max(35,(Math.max(a.speedKph,s.speedKph)/3.6*dt)*2+this.config.maxAccuracy*2)){s.timingValid=false;this.issue('Position jump');this.lastTimestamp=s.timestamp;return;}
  s.timingValid=true;
  if(a)this.totalDistance+=(Math.max(0,a.speedKph)+Math.max(0,s.speedKph))/7.2*dt;
  this.maxSpeed=Math.max(this.maxSpeed,Math.max(0,s.speedKph));this.lastTimestamp=s.timestamp;
  if(this.config.mode==='circuit'||this.config.mode==='route')this.timing(a,s);
  else if(this.config.mode==='acceleration'||this.config.mode==='braking'||this.config.mode==='distance'){if(Number.isFinite(s.speedKph))this.performance(a,s,dt);else this.issue('GPS speed unavailable');}
  else this.status='recording';
  this.prev=s;
 }
 timing(a,s){
  const c=this.config;
  if(this.started!==null&&c.start&&distance(s,c.start.a)>30)this.leftStart=true;
  if(a&&this.started!==null){
   const sectors=c.sectors??[];
   for(let i=0;i<sectors.length;i++){const cross=gateCrossing(a,s,sectors[i]);if(cross){if(i===this.nextSector){this.sectorTimes.push(cross.timestamp);this.nextSector++;}else if(i>this.nextSector&&!this.issues.includes('A sector gate was missed'))this.issues.push('A sector gate was missed');}}
  }
  const gate=this.started===null?c.start:(c.mode==='route'?c.finish:c.start);
  const cross=a?gateCrossing(a,s,gate):null;
  if(cross&&cross.timestamp-this.lastCross>3000){
   if(this.started===null){this.beginLap(cross.timestamp);this.status='timing';this.events.push({type:'start',timestamp:cross.timestamp});}
   else if((c.mode==='route'||this.leftStart)&&cross.timestamp-this.started>=c.minLapSeconds*1000){
    const issues=[...this.issues];if(this.nextSector<(c.sectors??[]).length)issues.push('Incomplete sector sequence');
    const all=[this.started,...this.sectorTimes,cross.timestamp],lap={number:this.laps.length+1,start:this.started,end:cross.timestamp,duration:cross.timestamp-this.started,valid:issues.length===0,issues,sectors:all.slice(1).map((t,i)=>t-all[i])};
    this.laps.push(lap);this.events.push({type:'lap',timestamp:cross.timestamp,lap});
    if(lap.valid&&(!this.bestLap||lap.duration<this.bestLap.duration)){this.bestLap=lap;this.reference=makeTrace(this.samples,lap.start,lap.end);}
    if(c.mode==='route'){this.status='complete';this.complete=true;}else this.beginLap(cross.timestamp);
   }
   this.lastCross=cross.timestamp;
  }
  if(this.started!==null&&this.reference.length){const match=referenceDelta(this.reference,s,s.timestamp-this.started,this.progress);if(match){this.progress=Math.max(this.progress,match.progress);this.delta=match.delta;}else this.delta=null;}
 }
 beginLap(t){this.started=t;this.nextSector=0;this.sectorTimes=[];this.issues=[];this.leftStart=false;this.progress=0;this.delta=null;}
 performance(a,s,dt){
  const c=this.config,brake=c.mode==='braking',from=Number(c.fromSpeed),to=Number(c.toSpeed);
  if(!a){this.standingReady=s.speedKph<1.5;return;}
  if(s.speedKph<1.5)this.standingReady=true;
  let begin=a.timestamp,beginSpeed=Math.max(0,a.speedKph);
  if(this.runStart===null){
   const trigger=brake?a.speedKph>=from&&s.speedKph<from:from>0?a.speedKph<from&&s.speedKph>=from:this.standingReady&&a.speedKph<=1.5&&s.speedKph>1.5;
   if(!trigger){this.status=brake?`Reach ${from} km/h, then brake`:from?`Cross ${from} km/h to start`:'Stop, then accelerate';return;}
   beginSpeed=from>0?from:1.5;begin=interpolateSpeed(a,s,beginSpeed);this.runStart=begin;this.runDistance=0;this.runStartAltitude=s.altitude;this.status='measuring';this.issues=[];
  }
  const seconds=(s.timestamp-begin)/1000,v0=beginSpeed/3.6,v1=Math.max(0,s.speedKph)/3.6,acc=seconds>0?(v1-v0)/seconds:0,prevDistance=this.runDistance,part=t=>v0*t+.5*acc*t*t;
  this.runDistance+=part(seconds);let end=null,finishDistance=this.runDistance,trapSpeed=s.speedKph;
  if(c.mode==='distance'&&this.runDistance>=c.distanceTarget){const remaining=c.distanceTarget-prevDistance;let sec=Math.abs(acc)<1e-9?remaining/Math.max(v0,1e-9):(-v0+Math.sqrt(Math.max(0,v0*v0+2*acc*remaining)))/acc;sec=Math.max(0,Math.min(seconds,sec));end=begin+sec*1000;finishDistance=c.distanceTarget;trapSpeed=(v0+acc*sec)*3.6;}
  else if(!brake&&c.mode!=='distance'&&a.speedKph<to&&s.speedKph>=to||brake&&to>0&&a.speedKph>to&&s.speedKph<=to){end=interpolateSpeed(a,s,to);finishDistance=prevDistance+part((end-begin)/1000);trapSpeed=to;}
  else if(brake&&to===0){if(s.speedKph<=1.5){if(this.restSince===null){this.restSince=interpolateSpeed(a,s,1.5);this.restDistance=prevDistance+part((this.restSince-begin)/1000);}if(s.timestamp-this.restSince>=800){end=this.restSince;finishDistance=this.restDistance;trapSpeed=1.5;}}else this.restSince=null;}
  if(end!==null){const rise=Number.isFinite(s.altitude)&&Number.isFinite(this.runStartAltitude)?s.altitude-this.runStartAltitude:null;this.runs.push({number:this.runs.length+1,start:this.runStart,end,duration:end-this.runStart,distance:finishDistance,trapSpeed,valid:true,estimatedSlope:rise!==null&&finishDistance>30?rise/finishDistance*100:null,standingThreshold:from===0?1.5:null,stopThreshold:brake&&to===0?1.5:null});this.events.push({type:'run',timestamp:end});this.runStart=null;this.runDistance=0;this.standingReady=false;this.restSince=null;this.status='ready for next run';}
 }
 snapshot(){return{config:this.config,samples:this.samples,laps:this.laps,runs:this.runs,events:this.events,status:this.status,firstTimestamp:this.firstTimestamp,lastTimestamp:this.lastTimestamp,totalDistance:this.totalDistance,maxSpeed:this.maxSpeed};}
}
