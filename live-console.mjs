// Display helpers for the Live timing console. Pure functions, no DOM.
export const CAR_COLOURS=['#1689c6','#e4572e','#17a673','#8e44ad','#d99a1e','#2d3a8c','#d63384','#0f9fa8'];

export function carColour(key){let h=0;for(const c of String(key??''))h=(h*31+c.charCodeAt(0))>>>0;return CAR_COLOURS[h%CAR_COLOURS.length];}

export function updatedText(at,now=Date.now()){
 if(!Number.isFinite(at))return 'No data yet';
 const s=Math.max(0,Math.round((now-at)/1000));
 return s<2?'updated just now':s<60?`updated ${s}s ago`:`updated ${Math.round(s/60)}m ago`;
}

// Session-best (purple) and personal-best (green) marks, like official timing screens.
export function bestMarks(sources){
 const min=a=>a.length?Math.min(...a):Infinity;
 const personal=new Map();
 for(const s of sources){
  const laps=(s.laps??[]).filter(l=>l.valid&&Number.isFinite(l.duration)&&l.duration>0);
  personal.set(s.id,{lap:min(laps.map(l=>l.duration)),sectors:[0,1,2].map(i=>min(laps.map(l=>l.sectors?.[i]).filter(v=>Number.isFinite(v)&&v>0)))});
 }
 const all=[...personal.values()];
 return {personal,overall:{lap:min(all.map(p=>p.lap)),sectors:[0,1,2].map(i=>min(all.map(p=>p.sectors[i])))}};
}

export function markClass(value,personalBest,overallBest){
 if(!Number.isFinite(value)||value<=0)return '';
 // Compare at the displayed precision (ms) so equal-looking times get equal colours.
 const v=Math.round(value);
 if(v<=Math.round(overallBest))return 'is-overall';
 if(v<=Math.round(personalBest))return 'is-personal';
 return '';
}

export function sourceLabel(s){return s?.source==='racebox'?'RaceBox Mini S':s?.source==='phone'?'Phone GPS':s?.source==='demo'?'Simulated':'—';}

// Fictional demo circuit (not a real venue) so the demo looks like a race track, not an oval.
export function demoTrack(n=240,lat=2.76,lon=101.73){
 return Array.from({length:n+1},(_,k)=>{const t=k/n*2*Math.PI;const r=1+.3*Math.sin(2*t)+.2*Math.cos(3*t+.6)+.1*Math.sin(5*t+1.2);return [lat+r*.0042*Math.sin(t),lon+r*.0062*Math.cos(t)];});
}
export function demoPosition(path,phase){const i=Math.min(path.length-1,Math.max(0,Math.round(((phase%1)+1)%1*(path.length-1))));return path[i];}
export function demoLap(duration,lap,car){
 const sectors=[.31,.34,.35].map((f,k)=>Math.round(duration*f+((((lap+1)*(k+3)*7+car*11)%9)-4)*55));
 return {number:lap+1,duration:sectors.reduce((a,b)=>a+b,0),valid:true,sectors};
}
