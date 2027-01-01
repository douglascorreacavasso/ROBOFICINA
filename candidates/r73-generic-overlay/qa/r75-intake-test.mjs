import assert from 'node:assert/strict';import {catIntake,duckIntake} from '../candidate/PROGRAMA/web/estudio/r75/intake.mjs';
const h='a'.repeat(64),ids=['shoulder_left','shoulder_right','front_elbow_left','front_elbow_right','hip_left','hip_right','rear_knee_left','rear_knee_right','neck_pitch_centre','head_yaw_centre','tail_base_centre'];
const C=()=>({schema:'roboficina.robocat-adapted-review/1',active_variant:'seated',power_allowed:false,manufacture_allowed:false,mechanics_validated:false,evidence:{seated:{project_id:'fixture-base',meshes:[{sha256:h}]},extended:{project_id:'fixture-donor',meshes:[{sha256:h}]}},map:ids.map(id=>({id,axis_inferred:id==='head_yaw_centre'?'Z':'X',seated:{center_raw:[0,0,0]},extended:{center_raw:[1,1,1]}}))});
const D=()=>({schema:'roboficina.analise-mecanica-estudo/1',mechanics_validated:false,parts:['Chassis.stl','Corps.stl','Cou.stl','Tete haut.stl'].map(name=>({name})),review:{regions:[{region:'Padrao de montagem no pescoco',parts:['Cou.stl'],status:'mount_pattern',axis:'X',motor_model:null}]}});
let n=0;const t=(s,f)=>{f();console.log('PASS '+s);n++};
t('11 candidate landmarks retained',()=>{const x=catIntake(C());assert.equal(x.observations.filter(o=>o.state==='candidato_sem_curso').length,11);assert.equal(x.observations.filter(o=>o.state==='faltante').length,13);assert.equal(x.gif_allowed,false)});
t('seated only',()=>assert.throws(()=>catIntake({...C(),active_variant:'extended'})));
t('donor preserved distinct',()=>{const c=C();c.evidence.extended.project_id=c.evidence.seated.project_id;assert.throws(()=>catIntake(c))});
t('unknown landmark rejected',()=>{const c=C();c.map[0].id='unknown';assert.throws(()=>catIntake(c))});
t('invalid coord rejected',()=>{const c=C();c.map[0].seated.center_raw=[0,0,NaN];assert.throws(()=>catIntake(c))});
t('missing role remains explicit',()=>{const c=C();c.map.pop();assert.equal(catIntake(c).observations.find(x=>x.role==='base_cauda').state,'faltante')});
t('duck held independent rotations',()=>{const d=duckIntake(D());assert.equal(d.observations.filter(x=>x.state==='faltante').length,2);assert.equal(d.gif_allowed,false)});
t('duck unknown source blocked',()=>{const d=D();d.review.regions[0].parts=['not-mesh.stl'];assert.throws(()=>duckIntake(d))});
t('duck motor fabricated blocked',()=>{const d=D();d.review.regions[0].motor_model='imaginary';assert.throws(()=>duckIntake(d))});
console.log(n+' intake tests passed')
