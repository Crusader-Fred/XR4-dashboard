import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesTrack,filterTracks,outlineSvg} from '../dist/catalogue-ui.mjs';
const sample={name:'Autódromo José Carlos Pace',country:'Brazil',layout:'Grand Prix',aliases:['Interlagos'],geometry:[[-23.7,-46.7],[-23.701,-46.702]],start:null};
test('catalogue search matches aliases, accents and unordered tokens',()=>{assert.ok(matchesTrack(sample,'interlagos brazil'));assert.ok(matchesTrack(sample,'jose autodromo'));assert.equal(matchesTrack(sample,'silverstone'),false);});
test('country and setup filters do not confuse coordinates with timing readiness',()=>{assert.equal(filterTracks([sample],{country:'Brazil',setup:'outline'}).length,1);assert.equal(filterTracks([sample],{setup:'ready'}).length,0);assert.equal(filterTracks([sample],{country:'Malaysia'}).length,0);});
test('preview uses separate paths without joining unrelated segments',()=>{const svg=outlineSvg({...sample,custom:true,paths:[[[2,100],[2.01,100]],[[2,101],[2.01,101]]]});assert.equal((svg.match(/<polyline /g)??[]).length,2);assert.ok(!svg.includes('NaN'));assert.match(outlineSvg({geometry:[]}),/MAP/);});

test('unnamed venue filter is explicit and country abbreviations are searchable',()=>{assert.equal(filterTracks([{...sample,named:false}],{namedOnly:true}).length,0);assert.equal(filterTracks([{...sample,named:false}]).length,1);assert.ok(matchesTrack({name:'Example',country:'United States of America'},'USA'));});
