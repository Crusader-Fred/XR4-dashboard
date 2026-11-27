// Practice/qualifying order is based on valid laps. Race order is an approximate
// checkpoint classification; it never invents an interval from GPS speed.
export const bestLap=s=>Math.min(...(s.laps??[]).filter(l=>l.valid&&Number.isFinite(l.duration)&&l.duration>0).map(l=>l.duration));
export const lapCount=s=>Math.max(Number.isSafeInteger(s.lapCount)?s.lapCount:0,s.laps?.at(-1)?.number??0);
const sectors=s=>Number.isInteger(s.currentSector)&&s.currentSector>=0?Math.min(s.currentSector,2):0;
const checkpoint=s=>Number.isFinite(s.checkpointTime)?s.checkpointTime:null;
const validRace=s=>!!(s.recording&&s.trackId&&s.timingStarted===true&&s.timingValid===true);
export function classify(sources,mode='qualifying'){
 const list=[...sources];
 list.sort((a,b)=>{
  if(mode==='race'){
   const valid=Number(validRace(b))-Number(validRace(a));if(valid)return valid;
   if(validRace(a)&&validRace(b))return lapCount(b)-lapCount(a)||sectors(b)-sectors(a)||(checkpoint(a)??Infinity)-(checkpoint(b)??Infinity)||String(a.id).localeCompare(String(b.id));
  }
  return bestLap(a)-bestLap(b)||String(a.id).localeCompare(String(b.id));
 });
 let lastPosition=0,lastRanked=null;
 return list.map((s,i)=>{
  const ranked=mode==='race'?!!validRace(s):Number.isFinite(bestLap(s));
  let position=null,gap=null,interval=null;
  if(ranked){const previous=lastRanked;const leader=list[0];if(mode==='qualifying'){
    position=previous&&bestLap(previous)===bestLap(s)?lastPosition:i+1;
    if(i>0){gap={seconds:(bestLap(s)-bestLap(leader))/1000};interval={seconds:(bestLap(s)-bestLap(previous))/1000};}
   }else{
    position=previous&&lapCount(previous)===lapCount(s)&&sectors(previous)===sectors(s)&&checkpoint(previous)===checkpoint(s)?lastPosition:i+1;
    const compare=(other)=>{if(!other)return null;const ld=lapCount(other)-lapCount(s);if(ld>0)return{laps:ld};if(ld!==0||sectors(other)!==sectors(s)||checkpoint(other)===null||checkpoint(s)===null)return null;const delta=checkpoint(s)-checkpoint(other);return delta>=0?{seconds:delta/1000,estimated:true}:null;};
    if(i>0){gap=compare(leader);interval=compare(previous);}
   }lastPosition=position;lastRanked=s;
  }
  return {source:s,position,gap,interval};
 });
}
export function gapText(gap){return gap?.laps?`+${gap.laps}L`:Number.isFinite(gap?.seconds)?`${gap.estimated?'≈':''}+${gap.seconds.toFixed(3)}`:'—';}
