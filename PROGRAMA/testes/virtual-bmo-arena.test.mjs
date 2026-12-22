
import assert from "node:assert/strict";
import {REFS,parseScenario,runVirtualScenario,parseObservation,toArenaReport} from "../web/virtual-bmo-arena.mjs";
let checks=0;
const ok=(cond)=>{assert.ok(cond);checks++}, bad=(fn)=>{assert.throws(fn);checks++};
const plan={
 schema:"hip.bmo.scenario.v1",scenario_id:"bmo-lcd-handoff",seed:861,
 budget:{ticks:12,wall_ms:500},stop:"completed_or_budget",avatar:"bmo",
 world_ref:{repo:REFS.repo,commit:REFS.commit,path:REFS.path},
 steps:[{at_tick:0,op:"set_visual_expression",arg:"curioso"},{at_tick:2,op:"show_scripted_caption",arg:"oi"},{at_tick:4,op:"observe_visual_state"}]
};
const json=JSON.stringify(plan);
const edit=f=>{const k=structuredClone(plan);f(k);return JSON.stringify(k)};
ok(parseScenario(json).steps.length===3);
bad(()=>parseScenario(edit(k=>k.steps[0].op="exec")));
bad(()=>parseScenario(edit(k=>k.steps[0].arg="file:///secret")));
bad(()=>parseScenario(edit(k=>k.steps[1].arg="<script>")));
bad(()=>parseScenario(edit(k=>k.steps[1].at_tick=0)));
bad(()=>parseScenario(edit(k=>k.steps[2].at_tick=12)));
bad(()=>parseScenario(edit(k=>k.budget.wall_ms=30001)));
bad(()=>parseScenario(edit(k=>k.world_ref.path="../mundo")));
bad(()=>parseScenario(edit(k=>k.script="process")));
bad(()=>parseScenario(edit(k=>k.seed=-1)));
bad(()=>parseScenario(edit(k=>k.steps[0]={at_tick:0,op:"walk_virtual",arg:{x:5000,z:0}})));
bad(()=>parseScenario("x".repeat(33000)));
let ms=0,expr="neutro",captions=[];
const host={realm:"isolated-robo-world",worldCommit:REFS.commit,proofKind:"instrumented-host-fixture",now:()=>ms,
 setVisualExpression(x){expr=x},readVisualExpression:()=>expr,showCaption:x=>{captions.push(x)},frame(){ms+=1;return true}};
const blocked=await runVirtualScenario(json,host);
ok(blocked.status==="unsupported"&&blocked.ticks===0&&parseObservation(JSON.stringify(blocked)).observations.length===0);
const observed=await runVirtualScenario(json,host,{optIn:true});
ok(observed.status==="completed"&&observed.ticks===5&&observed.observations.length===3);
ok(observed.observations.every(x=>x.expression==="curioso")&&captions.length===1);
const judge=r=>({ok:r.fim&&r.provas.every(p=>p.ok),tests:r.provas.length});
ok(!toArenaReport(JSON.stringify(observed),judge,json).ok);
const mismatched=JSON.stringify({...observed,seed:9});
bad(()=>toArenaReport(mismatched,judge,json));
const walked=await runVirtualScenario(edit(k=>{k.steps[0]={at_tick:0,op:"walk_virtual",arg:{x:8,z:4}}}),host,{optIn:true});
ok(walked.status==="unsupported"&&walked.metrics.steps===0);
const budget=await runVirtualScenario(edit(k=>{k.budget.wall_ms=50}),{...host,frame(){ms+=20;return true}},{optIn:true});
ok(budget.status==="budget_exhausted"&&budget.metrics.elapsed_ms===50&&budget.ticks<12);
const aborter=new AbortController();aborter.abort();
const cancelled=await runVirtualScenario(json,host,{optIn:true,signal:aborter.signal});
ok(cancelled.status==="cancelled"&&cancelled.ticks===0);
const noPromise=await runVirtualScenario(json,{...host,frame:async()=>true},{optIn:true});
ok(noPromise.status==="contract_error");
bad(()=>parseObservation(JSON.stringify({...observed,script:"foo"})));
console.log(JSON.stringify({checks,webgl:false,commandRunner:false,physicalControl:false}));
