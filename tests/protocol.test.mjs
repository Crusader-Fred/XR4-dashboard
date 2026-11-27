import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PacketStream, decodeLive} from '../dist/protocol.mjs';

// Published rev 9 example, pp. 7-8. Expected values come from the document.
const sample = Uint8Array.from(Buffer.from(`B562FF015000A0E70C07E607010A08330837190000002AAD4D0E0301EA0BC693E10D3B376F19618C09000F0109009C0300002C0700002300000000000000D000000088A9DD002C010059FDFF7100CE032FFF5600FCFF06DB`, 'hex'));
assert.equal(sample.length,88);
const received=[]; const parser=new PacketStream(p=>received.push(p));
parser.push(sample);
assert.equal(parser.valid,1); assert.equal(parser.badChecksums,0);
const d=decodeLive(received[0]);
assert.equal(d.iTOW,118286240); assert.equal(d.year,2022);
assert.equal(d.longitude,23.2887238); assert.equal(d.latitude,42.6719035);
assert.equal(d.speedKph,0.126); assert.equal(d.batteryPercent,89); assert.equal(d.charging,false);
assert.equal(d.validPosition,true); assert.equal(d.validTime,true);
assert.equal(d.acceleration[0],-.003); assert.equal(d.rotation[0],-2.09);
assert.equal(d.horizontalAccuracy,.924); assert.equal(d.altitude,590.095);

// Notifications may be split at every possible boundary, including in the header/checksum.
for(let split=1;split<sample.length;split++){
  const frames=[]; const p=new PacketStream(f=>frames.push(f));
  p.push(sample.subarray(0,split)); assert.equal(frames.length,0);
  const offsetBuffer=new Uint8Array(sample.length-split+11); offsetBuffer.set(sample.subarray(split),7);
  p.push(new DataView(offsetBuffer.buffer,7,sample.length-split));
  assert.equal(frames.length,1); assert.deepEqual(frames[0],sample);
}
const all=new Uint8Array(sample.length*3); for(let i=0;i<3;i++)all.set(sample,i*sample.length);
parser.reset(); received.length=0; parser.push(all); assert.equal(received.length,3);
const damaged=sample.slice(); damaged[40]^=16;
parser.reset(); received.length=0;
parser.push(new Uint8Array([7,8,0xb5])); parser.push(damaged); parser.push(sample);
assert.equal(received.length,1); assert.ok(parser.badChecksums>=1); assert.deepEqual(received[0],sample);
parser.reset(); received.length=0;
parser.push(new Uint8Array([0xb5,0x62,0xff,1,0xff,0xff])); parser.push(sample);
assert.equal(received.length,1); assert.equal(parser.buffer.length,0);

// Test independent validity flags and signed coordinate handling.
const nofix=sample.slice(); nofix[26]=0; assert.equal(decodeLive(nofix).validPosition,false);
const invalidFlag=sample.slice(); invalidFlag[27]&=~1; assert.equal(decodeLive(invalidFlag).validPosition,false);
const invalidCoords=sample.slice(); invalidCoords[72]=1; assert.equal(decodeLive(invalidCoords).validPosition,false);
const invalidTime=sample.slice(); invalidTime[17]&=~2; assert.equal(decodeLive(invalidTime).validTime,false);
const southern=sample.slice(); new DataView(southern.buffer).setInt32(34,-123456789,true);
assert.equal(decodeLive(southern).latitude,-12.3456789);
const charging=sample.slice(); charging[73]=0x80|42;
assert.equal(decodeLive(charging).charging,true); assert.equal(decodeLive(charging).batteryPercent,42);
const history=sample.slice(); history[3]=0x21; assert.equal(decodeLive(history),null);
console.log('PASS: official sample, all split boundaries, offset DataViews, coalescing, checksum rejection/recovery, validity and signed fields.');

if(process.argv[2]){
  const text=readFileSync(process.argv[2],'utf8');
  const re=/Updated Value of Characteristic 6E400003-B5A3-F393-E0A9-E50E24DCCA9E to ([0-9a-f ]+)\./gi;
  const chunks=Array.from(text.matchAll(re),m=>Buffer.from(m[1].replace(/\s/g,''),'hex'));
  assert.ok(chunks.length>0,'No raw nRF notification messages found');
  let count=0,validFix=0,firstTow=null,lastTow=null;
  const p=new PacketStream(packet=>{
    const value=decodeLive(packet); if(!value)return;
    count++; if(value.validPosition) validFix++;
    firstTow??=value.iTOW; lastTow=value.iTOW;
    assert.ok(value.batteryPercent===null || (value.batteryPercent>=0 && value.batteryPercent<=100));
  });
  for(const chunk of chunks)p.push(chunk);
  assert.equal(p.badChecksums,0); assert.equal(p.discarded,0); assert.equal(p.buffer.length,0);
  assert.equal(count,chunks.length); assert.ok(validFix>0);
  // Rechunk the entire capture independently from its original BLE boundaries.
  const raw=Buffer.concat(chunks); let replay=0;
  const fragmented=new PacketStream(packet=>{if(decodeLive(packet))replay++;});
  let at=0,seed=7;
  while(at<raw.length){seed=(seed*16807)%2147483647;const n=seed%199+1;fragmented.push(raw.subarray(at,at+n));at+=n;}
  assert.equal(replay,count); assert.equal(fragmented.badChecksums,0); assert.equal(fragmented.buffer.length,0);
  console.log(JSON.stringify({result:'PASS real capture and arbitrarily fragmented replay',notifications:chunks.length,liveMessages:count,validPositionMessages:validFix,badChecksums:p.badChecksums,sourceSpanSeconds:(lastTow-firstTow)/1000}));
}
