import {UART_SERVICE} from './protocol.mjs';

// The RaceBox advertises this service (confirmed in nRF). Request only the
// service we use, without an unused numeric Device Information UUID.
export const DEVICE_REQUEST = {filters: [{services: [UART_SERVICE]}]};

export function describeBluetoothError(error) {
  const name = typeof error?.name === 'string' ? error.name : '';
  if (typeof error === 'string') return {name, text: error || 'The browser returned an empty error.'};
  if (typeof error?.message === 'string' && error.message) {
    return {name, text: (name ? name + ': ' : '') + error.message};
  }
  let text;
  try { text = JSON.stringify(error); } catch { /* Some native error objects are circular. */ }
  if (!text || text === '{}' || text === 'null') text = name || 'The browser did not provide an error description.';
  return {name, text: String(text).slice(0,1000)};
}
