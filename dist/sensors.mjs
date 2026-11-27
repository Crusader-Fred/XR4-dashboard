import{UART_SERVICE,UART_TX,PacketStream,decodeLive}from'./protocol.mjs';
import{DEVICE_REQUEST,describeBluetoothError}from'./bluetooth.mjs';
export class Sensors{
 constructor(onSample,onStatus){this.onSample=onSample;this.onStatus=onStatus;this.kind='racebox';this.generation=0;this.samplesAt=[];this.connected=false;}
 async connect(kind){this.disconnect();this.kind=kind;const generation=++this.generation;this.onStatus('connecting');try{
  if(kind==='phone'){if(!navigator.geolocation)throw new Error('This browser does not provide GPS location.');this.watch=navigator.geolocation.watchPosition(p=>{if(generation!==this.generation)return;const c=p.coords;this.connected=true;this.onStatus('connected','Phone GPS');this.emit({timestamp:p.timestamp,latitude:c.latitude,longitude:c.longitude,validPosition:true,horizontalAccuracy:c.accuracy,speedKph:c.speed===null?null:c.speed*3.6,speedEstimated:c.speed===null,altitude:c.altitude,heading:c.heading,satellites:null,batteryPercent:null,source:'phone'});},e=>{if(generation===this.generation){this.disconnect();this.onStatus('error',e.code===1?'Location permission was denied. Allow location for this site in your browser settings.':e.message);}}, {enableHighAccuracy:true,maximumAge:0,timeout:20000});return;}
  if(!navigator.bluetooth?.requestDevice||!isSecureContext)throw new Error('Open this page in Bluefy on iPhone, or Chrome/Edge on Windows or Android.');
  let stage='Selecting a RaceBox';
  try{
   this.device=await navigator.bluetooth.requestDevice(DEVICE_REQUEST);if(generation!==this.generation)return;if(this.device.name&&!this.device.name.startsWith('RaceBox Mini S'))throw new Error('Select a RaceBox Mini S from the list.');
   this.device.addEventListener('gattserverdisconnected',()=>{if(generation!==this.generation)return;this.connected=false;this.onStatus('disconnected','RaceBox connection lost. Reconnect to continue.');});
   stage='Connecting';const server=await this.device.gatt.connect();if(generation!==this.generation)return;
   stage='Opening data service';const service=await server.getPrimaryService(UART_SERVICE);this.tx=await service.getCharacteristic(UART_TX);if(generation!==this.generation)return;
   let lastTow=null,clock=null;
   this.stream=new PacketStream(packet=>{const d=decodeLive(packet);if(!d||generation!==this.generation)return;let dt=lastTow===null?0:d.iTOW-lastTow;if(dt< -300000000)dt+=604800000;if(lastTow!==null&&dt===0)return;const jump=lastTow!==null&&(dt<=0||dt>5000);clock=clock===null||jump?Date.now():clock+dt;lastTow=d.iTOW;this.emit({...d,timestamp:clock,timeDiscontinuity:jump,source:'racebox'});});
   this.receive=e=>this.stream.push(e.target.value);this.tx.addEventListener('characteristicvaluechanged',this.receive);stage='Enabling live data';await this.tx.startNotifications();if(generation!==this.generation)return;this.connected=true;this.onStatus('connected',this.device.name??'RaceBox Mini S');
  }catch(e){if(e?.name==='NotFoundError')throw new Error('No RaceBox selected. Turn it on, keep it nearby, then try again.');if(e?.name==='NotAllowedError'||e?.name==='SecurityError')throw new Error('Bluetooth access was not allowed. Open in Bluefy on iPhone or Chrome/Edge on Windows, and allow Bluetooth.');throw new Error(`${stage}: ${describeBluetoothError(e).text}`);}
 }catch(e){this.disconnect();this.onStatus('error',e.message);}}
 emit(s){const now=performance.now();this.lastArrival=now;this.samplesAt.push(now);while(this.samplesAt.length&&this.samplesAt[0]<now-2000)this.samplesAt.shift();s.updateHz=this.samplesAt.length>2?(this.samplesAt.length-1)/((now-this.samplesAt[0])/1000):null;this.onSample(s);}
 disconnect(){this.generation++;if(this.watch!==undefined){navigator.geolocation.clearWatch(this.watch);this.watch=undefined;}if(this.tx&&this.receive)this.tx.removeEventListener('characteristicvaluechanged',this.receive);try{this.device?.gatt?.disconnect();}catch{}this.tx=null;this.device=null;this.connected=false;this.samplesAt=[];this.onStatus('disconnected');}
}
