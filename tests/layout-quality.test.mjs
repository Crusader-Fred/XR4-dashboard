import test from 'node:test';
import assert from 'node:assert/strict';
import {outlineKind,outlineLabel,applyLayoutCorrections,isInfrastructure} from '../dist/layout-quality.mjs';
import {outlineSvg} from '../dist/catalogue-ui.mjs';
const ring=Array.from({length:17},(_,i)=>[43.735+.002*Math.sin(i*Math.PI/8),7.425+.002*Math.cos(i*Math.PI/8)]);
const complete={id:'layout-monaco',name:'Circuit de Monaco',aliases:['Monaco'],latitude:43.735,longitude:7.425,country:'Monaco',geometry:ring,layoutStatus:'published-layout'};
const fragment={id:'old-fragment',name:'Circuit de Monaco',latitude:43.734,longitude:7.425,geometry:[[43.734,7.425],[43.735,7.426]]};
test('open fragments never receive a complete circuit thumbnail',()=>{assert.equal(outlineKind(fragment),'partial');assert.equal(outlineLabel(fragment),'Partial map data');assert.match(outlineSvg(fragment),/PARTIAL/);assert.ok(!outlineSvg(fragment).includes('polyline'));});
test('complete closed published source gets a full outline',()=>{assert.equal(outlineKind(complete),'published');assert.match(outlineSvg(complete),/polyline/);assert.equal(outlineKind({...complete,geometry:ring.slice(0,8)}),'partial');});
test('published Monaco replaces nearby same-name fragments, preserves other venues',()=>{const brazil={...fragment,id:'kart-br',name:'Kart Mônaco',latitude:-3.82,longitude:-38.52};const result=applyLayoutCorrections([fragment,brazil], [complete]);assert.deepEqual(result.map(t=>t.id),['layout-monaco','kart-br']);});
test('pit lane infrastructure is excluded, not a similarly named real circuit',()=>{assert.ok(isInfrastructure({name:'Pit Lane'}));assert.ok(isInfrastructure({name:'Sortie des stands'}));assert.equal(isInfrastructure({name:'PittRace International Race Complex'}),false);assert.equal(applyLayoutCorrections([{name:'Pit Lane'}],[]).length,0);});
test('user-created timing setups are retained',()=>{const saved={...fragment,custom:true};assert.ok(applyLayoutCorrections([saved],[complete]).some(t=>t.id===saved.id));assert.equal(isInfrastructure({name:'Pit Lane',custom:true}),false);});

test('translated pit lane names are infrastructure too',()=>{for(const name of ['Voie des stands','Boxengasse','Pit Out','Pit In','Calle de boxes','Corsia box'])assert.ok(isInfrastructure({name}),name);});
