import {distance} from './engine.mjs';
import {normalise} from './catalogue-ui.mjs';

export function sameF1Venue(track,venue){
  if(venue.formula?.venueId&&track.formula?.venueId===venue.formula.venueId)return true;
  if(venue.f1?.venueId&&track.f1?.venueId===venue.f1.venueId)return true;
  if(venue.replacesIds?.includes(track.id)||track.id===venue.id)return true;
  if(/kart|\bclub\b|\bnorth\b|\bsouth\b|\beast\b|\bwest\b|oval/i.test(track.layout??''))return false;
  if(distance(track,venue)>3000)return false;
  const names=new Set([venue.name,...(venue.aliases??[])].map(normalise));
  return [track.name,...(track.aliases??[])].some(name=>names.has(normalise(name)));
}

// Curated membership and documented reference diagrams are independent of GPS geometry.
export function applyF1Catalogue(tracks,venues){
  return [...venues,...tracks.filter(t=>!venues.some(v=>sameF1Venue(t,v)))];
}

export function mergeSavedSetups(base,saved){
  const used=new Set();
  const out=base.map(track=>{
    const matches=saved.filter(s=>s.id===track.id||(track.f1||track.formula)&&!s.custom&&sameF1Venue(s,track));
    matches.forEach(s=>used.add(s.id));
    const own=matches.at(-1);if(!own)return track;
    // Keep current source/layout metadata while preserving the user's timing setup.
    if((track.f1||track.formula)&&!own.custom)return {...track,start:own.start,finish:own.finish,sectors:own.sectors??[],timingOrigin:own.timingOrigin??'user'};
    return own;
  });
  return [...out,...saved.filter(s=>!used.has(s.id))];
}

export function sameGate(a,b){return !a&&!b||!!a&&!!b&&a.direction===b.direction&&distance(a.a,b.a)<.05&&distance(a.b,b.b)<.05;}
export function usesPreset(track){return !!track?.presetStart&&sameGate(track.start,track.presetStart);}
