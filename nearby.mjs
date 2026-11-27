import {distance} from './engine.mjs';

export class LocationError extends Error {
  constructor(code,message){super(message);this.name='LocationError';this.code=code;}
}
function validPoint(p){return p&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)&&Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180;}

// A circuit lookup can use a coarser fix than lap timing, but never stale GPS.
export function lookupSample(sample,ageMs){
  return ageMs>=0&&ageMs<3500&&sample?.validPosition&&validPoint(sample)&&Number.isFinite(sample.horizontalAccuracy)&&sample.horizontalAccuracy>=0&&sample.horizontalAccuracy<=10000?{latitude:sample.latitude,longitude:sample.longitude,accuracy:sample.horizontalAccuracy}:null;
}

export function requestDeviceLocation({geolocation,signal,timeoutMs=15000}={}){
  return new Promise((resolve,reject)=>{
    let settled=false,timer;
    const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);error?reject(error):resolve(value);};
    const abort=()=>finish(new LocationError('cancelled','Location request cancelled.'));
    if(signal?.aborted){abort();return;}
    if(!geolocation?.getCurrentPosition){finish(new LocationError('unsupported','This browser does not provide location. Use a connected RaceBox with a GPS fix, or search by circuit name.'));return;}
    signal?.addEventListener('abort',abort,{once:true});
    // Browser timeouts may exclude time spent waiting on a permission prompt.
    timer=setTimeout(()=>finish(new LocationError('timeout','No location arrived within 15 seconds. Allow location if prompted, check device Location Services, or use RaceBox GPS.')),timeoutMs);
    try{geolocation.getCurrentPosition(position=>{
      const c=position?.coords,p={latitude:c?.latitude,longitude:c?.longitude,accuracy:c?.accuracy};
      if(!validPoint(p)||!Number.isFinite(p.accuracy)||p.accuracy<0||p.accuracy>10000){finish(new LocationError('approximate','Your location is too approximate for this search. Enable precise location or use RaceBox GPS.'));return;}
      finish(null,p);
    },error=>{
      const messages={1:['denied','Location access is blocked. Allow location for this site in your browser and device settings, then try again. You can also use RaceBox GPS.'],2:['unavailable','Your device could not determine its location. Check Location Services, try your phone, or connect a RaceBox with a GPS fix.'],3:['timeout','Your device could not find a location in time. Check Location Services or use RaceBox GPS.']};
      const [code,message]=messages[error?.code]??['unavailable','Your device could not provide a location. Use RaceBox GPS or search by circuit name.'];finish(new LocationError(code,message));
    },{enableHighAccuracy:false,timeout:12000,maximumAge:60000});}catch{finish(new LocationError('unavailable','Location could not be requested in this browser. Use RaceBox GPS or search by circuit name.'));}
  });
}

export function nearbyTracks(tracks,origin,radiusM=50000){
  if(!validPoint(origin))throw new LocationError('invalid','A valid location is needed for nearby search.');
  return tracks.map(t=>({...t,distanceAway:distance(origin,t)})).filter(t=>Number.isFinite(t.distanceAway)&&t.distanceAway<=radiusM).sort((a,b)=>a.distanceAway-b.distanceAway||a.name.localeCompare(b.name));
}
