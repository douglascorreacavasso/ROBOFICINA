import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {bindExistingBmo} from '../../web/bind-existing-bmo-v11.mjs';
import {REFS,parseObservation,parseScenario,toArenaReport} from '../../web/virtual-bmo-arena-v11.mjs';
const makePlan=(steps,avatar='bmo_brux')=>JSON.stringify({schema:'hip.bmo.scenario.v1.1',scenario_id:'independent-channels',seed:7,budget:{ticks:10,wall_ms:100},stop:'completed_or_budget',avatar,world_ref:{repo:REFS.repo,commit:REFS.commit,path:REFS.path},steps:steps.map(([op,arg],at_tick)=>({op,at_tick,...(arg===undefined?{}:{arg})}))});
function fixture(occluded=false){
 const cena={},state={camera:0,gaze:47,frames:0,occluded},target={copy(v){state.camera=v},clone(){return 0}};
 const actor={R:{id:'bmo_brux',grupo:{parent:cena},rostos:[{nome:'neutro',passo(){}}]},expr(e){this.exprAtual=e}};
 const world={cena,camera:{},controles:{target,update(){}},renderer:{getContext:()=>({isContextLost:()=>false}),render(){state.frames++},info:{render:{calls:1}}},objetos:{vaso:{obj:{getWorldPosition:()=>13}}}};
 return {state,api:bindExistingBmo({world,actor,optIn:true,isolatedSession:true,now:()=>0})};
}
test('camera only; mounted Brux identity survives capture',async()=>{const h=fixture();const p=makePlan([['spectator_camera','vaso'],['set_visual_expression','feliz'],['observe_visual_state']]);const r=await h.api.execute(p);assert.equal(h.state.camera,13);assert.equal(h.state.gaze,47);assert.equal(r.avatar,'bmo_brux');assert.equal(r.expected_avatar,'bmo_brux');assert.equal(r.observations[2].expression,'feliz');assert.equal(parseObservation(JSON.stringify(r)).observations[0].op,'spectator_camera');assert.equal(r.provenance.fixture_kind,"instrumented-host-fixture");console.log("fixture_observation_sha256="+createHash("sha256").update(JSON.stringify(r)).digest("hex"));assert.equal(toArenaReport(JSON.stringify(r),x=>x,p).provas.length,5)});
test('wrong expected variant refuses before camera/render',async()=>{const h=fixture(); const r=await h.api.execute(makePlan([['spectator_camera','vaso']],'bmo'));assert.equal(r.status,'unsupported'); assert.equal(r.avatar,'bmo_brux');assert.equal(r.expected_avatar,'bmo');assert.equal(h.state.frames,0);assert.equal(h.state.camera,0);parseObservation(JSON.stringify(r));});
for(const op of ['actor_gaze','actor_visibility']) test(op+' unsupported with or without synthetic obstruction',async()=>{for(const mask of [false,true]){const h=fixture(mask); const r=await h.api.execute(makePlan([['spectator_camera','vaso'],[op,'vaso']]));assert.equal(r.status,'unsupported');assert.deepEqual(r.observations,[]);assert.equal(h.state.camera,0);assert.equal(h.state.frames,0);}});
test('legacy op is rejected rather than relabeled',()=>assert.throws(()=>parseScenario(makePlan([['look_at_decor','vaso']]))));
test('forged gaze and observation avatar rejected',async()=>{const h=fixture();const r=await h.api.execute(makePlan([['spectator_camera','vaso']])); const bad=structuredClone(r);bad.observations[0].op='actor_gaze'; assert.throws(()=>parseObservation(JSON.stringify(bad)));r.observations[0].avatar='bmo';assert.throws(()=>parseObservation(JSON.stringify(r)))});
