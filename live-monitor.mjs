import {timeText,deltaText} from './engine.mjs';
export function liveReadings(source,now=Date.now()){
 const current=!!source&&now-source.at<3000&&source.fresh!==false, s=current?source.sample:null, valid=!!s?.validPosition;
 const fmt=v=>timeText(v,3);const real=source?.source!=='demo'&&!source?.id?.startsWith('demo-');
 return {status:!source?'OFFLINE':!current?'STALE':!s?'WAITING FOR DATA':valid?'GPS READY':'NO FIX',
  speed:valid&&Number.isFinite(s.speedKph)?Math.max(0,s.speedKph).toFixed(1):'—',
  lap:source?.timingStarted?String((source.lapCount??source.laps?.length??0)+1):'—',
  currentLap:current&&source?.timingStarted?fmt(source.currentLapMs):'—',delta:current&&Number.isFinite(source?.delta)?deltaText(source.delta)+' s':'—',
  last:fmt(source?.laps?.at(-1)?.duration),best:fmt(Math.min(...(source?.laps??[]).filter(l=>l.valid&&Number.isFinite(l.duration)).map(l=>l.duration))),
  predicted:current&&source?.timingStarted&&Number.isFinite(source?.predictedLapMs)&&source.predictedLapMs>0?fmt(source.predictedLapMs):'—',
  battery:Number.isFinite(s?.batteryPercent)?`${s.batteryPercent}%${s.charging?' +':''}`:'—',satellites:Number.isFinite(s?.satellites)?String(s.satellites):'—',accuracy:valid&&Number.isFinite(s?.horizontalAccuracy)?`${s.horizontalAccuracy.toFixed(1)} m`:'—',
  frequency:Number.isFinite(s?.updateHz)?`${s.updateHz.toFixed(1)} Hz`:'—',distance:Number.isFinite(source?.distance)?`${(source.distance/1000).toFixed(2)} km`:'—',
  source:!source?'—':real?source.source==='phone'?'Phone GPS':'RaceBox Mini S':'SIMULATED GPS',position:valid?[s.latitude,s.longitude]:null};
}
const geometryCache=new WeakMap();
export function displayGeometry(track){if(!track||typeof track!=='object')return [];if(geometryCache.has(track))return geometryCache.get(track);const paths=track.paths?.length?track.paths:track.geometry?.length?[track.geometry]:[];const result=paths.filter(p=>Array.isArray(p)&&p.length>1).slice(0,40).map(p=>{const step=Math.ceil(p.length/450);const points=p.filter((_,i)=>i%step===0);if(points.at(-1)!==p.at(-1))points.push(p.at(-1));return points;});geometryCache.set(track,result);return result;}
