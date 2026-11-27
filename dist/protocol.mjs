// RaceBox BLE Protocol rev 9, pp. 2-8. Offsets are relative to the payload.
export const UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
export const UART_TX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

export function checksum(bytes) {
  let a = 0, b = 0;
  for (const byte of bytes) { a = (a + byte) & 255; b = (b + a) & 255; }
  return [a, b];
}

export class PacketStream {
  constructor(onPacket) { this.onPacket = onPacket; this.reset(); }
  reset() { this.buffer = new Uint8Array(); this.valid = 0; this.badChecksums = 0; this.discarded = 0; }
  push(input) {
    const chunk = input instanceof DataView
      ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
      : new Uint8Array(input.buffer ?? input, input.byteOffset ?? 0, input.byteLength);
    const joined = new Uint8Array(this.buffer.length + chunk.length);
    joined.set(this.buffer); joined.set(chunk, this.buffer.length);
    this.buffer = joined;
    while (this.buffer.length >= 2) {
      if (this.buffer[0] !== 0xb5 || this.buffer[1] !== 0x62) {
        this.discarded++; this.buffer = this.buffer.slice(1); continue;
      }
      if (this.buffer.length < 6) return;
      const length = this.buffer[4] | this.buffer[5] << 8;
      if (length > 504) { this.discarded++; this.buffer = this.buffer.slice(1); continue; }
      const total = length + 8;
      if (this.buffer.length < total) return;
      const packet = this.buffer.slice(0, total);
      const [a, b] = checksum(packet.subarray(2, total - 2));
      if (a !== packet[total - 2] || b !== packet[total - 1]) {
        this.badChecksums++; this.buffer = this.buffer.slice(1); continue;
      }
      this.buffer = this.buffer.slice(total); this.valid++;
      this.onPacket(packet);
    }
  }
}

export function decodeLive(packet) {
  if (packet.length !== 88 || packet[2] !== 0xff || packet[3] !== 1 || packet[4] !== 80 || packet[5] !== 0) return null;
  const v = new DataView(packet.buffer, packet.byteOffset + 6, 80);
  const u16 = o => v.getUint16(o, true), i16 = o => v.getInt16(o, true);
  const u32 = o => v.getUint32(o, true), i32 = o => v.getInt32(o, true);
  const fix = v.getUint8(20), fixFlags = v.getUint8(21), coordFlags = v.getUint8(66);
  const longitude = i32(24) / 1e7, latitude = i32(28) / 1e7;
  const validPosition = fix === 3 && !!(fixFlags & 1) && !(coordFlags & 1)
    && Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90;
  const year = u16(4), month = v.getUint8(6), day = v.getUint8(7);
  const hour = v.getUint8(8), minute = v.getUint8(9), second = v.getUint8(10);
  const validTime = (v.getUint8(11) & 3) === 3 && year >= 1980 && year <= 2200
    && month >= 1 && month <= 12 && day >= 1 && day <= 31 && hour < 24 && minute < 60 && second <= 60;
  const battery = v.getUint8(67);
  return {
    iTOW: u32(0), year, month, day, hour, minute, second, validTime,
    fix, fixFlags, validPosition, satellites: v.getUint8(23), longitude, latitude,
    altitude: i32(36) / 1000, horizontalAccuracy: u32(40) / 1000,
    speedKph: i32(48) * 0.0036, heading: i32(52) / 1e5,
    headingValid: !!(fixFlags & 32), speedAccuracyKph: u32(56) * 0.0036,
    batteryPercent: (battery & 127) <= 100 ? battery & 127 : null, charging: !!(battery & 128),
    acceleration: [i16(68), i16(70), i16(72)].map(x => x / 1000),
    rotation: [i16(74), i16(76), i16(78)].map(x => x / 100),
  };
}
