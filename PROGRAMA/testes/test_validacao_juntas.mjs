import assert from 'node:assert/strict';
import {boundsFromPositions,auditarPino,auditarServos,minYRodado,auditarApoio,varrerRetangulos} from '../web/estudio/validacao_juntas.mjs';
let n=0;function test(name,f){f();n++;console.log('PASS:',name);}
const pin={centro:[0,12,-2.1],eixo:'x',comprimento:22,diametro:3};
const fixtureBox={min:[-3,10,-4],max:[3,16,0]};
const bore={centro:[0,12,-2.1],eixo:'x',diametro:3.2,comprimento:6};
test('separação radial 5mm reproduz a falha nominal da placa antiga',()=>{
 const r=auditarPino({pino:pin,apoios:[{id:'placa',bounds:{min:[-6,18.5,-19.6],max:[6,46.2,15.4]}},{id:'pe',bounds:fixtureBox}]});
 assert.equal(r.estado,'reprovado');assert.equal(r.partes[0].gapRadialMm,5);
});
test('AABB sobreposta sem furo conhecido não aprova encaixe',()=>{
 const r=auditarPino({pino:pin,apoios:[{id:'placa',bounds:fixtureBox},{id:'pe',bounds:fixtureBox}]});
 assert.equal(r.estado,'pendente');
});
test('fixture furo declarado eixo/folga corretos',()=>{
 const r=auditarPino({pino:pin,apoios:[{id:'placa',bounds:fixtureBox,furo:bore},{id:'pe',bounds:fixtureBox,furo:bore}]});
 assert.equal(r.estado,'compativel_geometria_declarada');
});
test('furo com eixo incompatível ou interferência reprova',()=>{
 const bad={...bore,eixo:'y',diametro:2.9};
 const r=auditarPino({pino:pin,apoios:[{id:'placa',bounds:fixtureBox,furo:bad},{id:'pe',bounds:fixtureBox,furo:bore}]});assert.equal(r.estado,'reprovado');
});
test('pino afastado ao longo do eixo pode não alcançar o apoio',()=>{
 const r=auditarPino({pino:pin,apoios:[{id:'placa',bounds:{min:[20,10,-4],max:[24,16,0]}},{id:'pe',bounds:fixtureBox}]});assert.equal(r.partes[0].gapAxialMm,9);
});
const joints=['quadril_e','quadril_d','tornozelo_e','tornozelo_d'].map((id,i)=>({id,pivo:[i,12,0],eixo:i<2?'y':'x',servoId:'servo_'+i}));
const motors=joints.map(j=>({id:j.servoId,juntaId:j.id}));
test('quatro servos e uma junta visual sem servo',()=>assert.equal(auditarServos({juntas:[...joints,{id:'cabeca',visual:true}],servos:motors}).estado,'representacao_coerente'));
test('servo duplicado/cabeça visual não vira quinta junta física',()=>{
 const r=auditarServos({juntas:[...joints,{id:'cabeca',visual:true,servoId:'servo_0'}],servos:motors});assert.equal(r.estado,'reprovado');
});
test('servo mais próximo sem vínculo explícito rejeitado',()=>{
 const r=auditarServos({juntas:joints,servos:motors.map((m,i)=>i===0?{...m,juntaId:'tornozelo_d'}:m)});assert.equal(r.estado,'reprovado');
});
const verts=[-2,0,-4, 2,0,-4, -2,0,4, 2,0,4, -2,1,-4, 2,1,4];
test('bounds e neutro da sola simples',()=>{assert.deepEqual(boundsFromPositions(verts),{min:[-2,0,-4],max:[2,1,4]});assert.equal(minYRodado(verts,[0,3,0],'x',0),0);});
test('curso de pé penetra plano apesar do repouso correto',()=>{
 const r=auditarApoio({positions:verts,pivo:[0,3,0],eixo:'x',minGraus:-30,maxGraus:30});
 assert.equal(r.estado,'interferencia_amostrada');assert(r.penetracaoMm>1.5);
});
test('varredura flag colisão no meio que só extremos ignorariam',()=>{
 const r=varrerRetangulos({movel:{centro:[5,0],half:[.4,.4]},fixo:{centro:[5,0],half:[.4,.4]},pivo:[0,0],minGraus:-60,maxGraus:60,passoGraus:2});
 assert.equal(r.extremosColidem,false);assert(r.colisoes.includes(0));
});
test('nega NaN e amostragem desproporcional',()=>{
 assert.throws(()=>boundsFromPositions([NaN,0,0]));assert.throws(()=>auditarApoio({positions:verts,pivo:[0,3,0],eixo:'x',minGraus:0,maxGraus:360,passoGraus:.01}));
});
console.log(n+'/12 casos aprovados em fixture autoral (sem hardware ou malha EMO modificada).');

