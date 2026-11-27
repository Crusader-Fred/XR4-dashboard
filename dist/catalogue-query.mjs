import {matchesTrack} from './catalogue-ui.mjs';
import {nearbyTracks} from './nearby.mjs';

// Location and text narrow the same catalogue, independently of the filter panel.
export function queryTracks(tracks,{query='',origin=null}={}){
  const base=origin?nearbyTracks(tracks,origin):tracks;
  return base.filter(track=>matchesTrack(track,query));
}
