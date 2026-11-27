import {distance} from './engine.mjs';
import {normalise} from './catalogue-ui.mjs';

export function isFormulaTrack(track){return !!track.f1||!!track.formula;}
export function applyFormulaCatalogue(tracks,venues){
 const replacements=new Set(venues.flatMap(t=>[t.id,...(t.replacesIds??[])]));
 const curated=venues.map(venue=>{const original=tracks.find(t=>t.id===venue.id);return original?.f1?{...original,formula:venue.formula}:venue;});
 return [...curated,...tracks.filter(t=>!replacements.has(t.id))];
}

// Exact aliases plus geographic proximity keep kart tracks and unrelated names separate.
export function sameFormulaVenue(a,b){
 if(a.id===b.id||a.formula?.venueId&&a.formula.venueId===b.formula?.venueId)return true;
 if(distance(a,b)>3000||/kart/i.test(a.name+' '+(a.layout??'')))return false;
 const aliases=new Set([b.name,...(b.aliases??[])].map(normalise));
 return [a.name,...(a.aliases??[])].some(s=>aliases.has(normalise(s)));
}
