import {distance} from './engine.mjs';

const nameKey=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const point=p=>({latitude:p[0],longitude:p[1]});
export function outlineKind(track){
  const paths=track.paths?.length?track.paths:[track.geometry??[]];
  if(!paths.some(p=>p.length>1))return 'location';
  if(track.isDemo||track.custom)return 'custom';
  const path=paths[0],closed=paths.length===1&&path.length>=8&&distance(point(path[0]),point(path.at(-1)))<5;
  if(closed&&track.layoutStatus==='published-layout')return 'published';
  return closed?'loop':'partial';
}
export function outlineLabel(track){return{published:'Published circuit layout',loop:'Closed mapped loop',partial:'Partial map data',location:'Location only',custom:'Custom route'}[outlineKind(track)];}
export function isInfrastructure(track){
  if(track.custom)return false;
  return /\bpit\s*(lane|entry|exit)\b|^pits?$|^pitlane$|^pit[ _-]*(in|out)$|^paddock$|^boxengasse$|^voie des stands$|^calle de boxes$|^corsia box$|\b(sortie|entree|entrée)\s+des\s+stands\b|^(entrada|salida)\s+(a\s+)?(boxes|pits)\b/i.test(track.name??'');
}
export function applyLayoutCorrections(tracks,layouts){
  // Only a continuous, closed source layout may replace map fragments.
  const complete=layouts.filter(t=>outlineKind(t)==='published');
  const names=new Map(),replacementIds=new Set();
  for(const t of complete){replacementIds.add(t.id);for(const id of t.replacesIds??[])replacementIds.add(id);for(const name of [t.name,...(t.aliases??[])]){const k=nameKey(name);if(!names.has(k))names.set(k,[]);names.get(k).push(t);}}
  const retained=tracks.filter(t=>{
    if(isInfrastructure(t))return false;
    if(t.custom)return true;
    if(replacementIds.has(t.id))return false;
    return !(names.get(nameKey(t.name))??[]).some(layout=>distance(t,layout)<2500);
  });
  return [...complete,...retained];
}
