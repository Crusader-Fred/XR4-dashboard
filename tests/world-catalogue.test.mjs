import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateTrack} from '../dist/catalogue.mjs';
import {matchesTrack} from '../dist/catalogue-ui.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../dist/catalogue-world.json',import.meta.url)));
if(data.files)data.tracks=data.files.flatMap(file=>JSON.parse(fs.readFileSync(new URL('../dist/'+file,import.meta.url))));
test('worldwide bundle is substantial, unique and has valid geographic data',()=>{assert.ok(data.tracks.length>1000);const ids=new Set();for(const raw of data.tracks){assert.ok(!ids.has(raw.id),'duplicate '+raw.id);ids.add(raw.id);const t=validateTrack(raw);assert.ok(t.name);assert.ok(Number.isFinite(t.latitude)&&Number.isFinite(t.longitude));assert.equal(t.start,null);for(const path of t.paths)for(const p of path)assert.ok(Math.abs(p[0])<=90&&Math.abs(p[1])<=180);}assert.equal(data.metadata.count,data.tracks.length);});
test('major circuits on six continents can be found with plausible coordinates',()=>{for(const [query,lat,lon] of [['Silverstone',52.07,-1.02],['Monza',45.62,9.28],['Bathurst',-33.44,149.56],['Indianapolis',39.79,-86.23],['Interlagos',-23.70,-46.70],['Kyalami',-25.99,28.08],['Sepang',2.76,101.74]]){const matches=data.tracks.filter(t=>matchesTrack(t,query));assert.ok(matches.some(t=>Math.abs(t.latitude-lat)<.15&&Math.abs(t.longitude-lon)<.15),query+' missing or misplaced');}});
