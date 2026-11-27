// Small XR4 line-icon set (own drawings, stroke = currentColor).
const paths={
 timing:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 live:'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
 analysis:'<path d="M3 20h18M6 20v-6M11 20V8M16 20v-9M21 20V5"/>',
 flag:'<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
 gauge:'<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',
 stopwatch:'<circle cx="12" cy="14" r="7"/><path d="M12 14v-4M10 3h4M12 3v4M18 7l1.5-1.5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 play:'<path d="M7 5l12 7-12 7z"/>',
 map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
 signal:'<path d="M4 20v-3M9 20v-7M14 20V9M19 20V4"/>',
 car:'<path d="M3 14h18l-2-5H5z"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/>'
};
export function icon(name,size=18){return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]??''}</svg>`;}
