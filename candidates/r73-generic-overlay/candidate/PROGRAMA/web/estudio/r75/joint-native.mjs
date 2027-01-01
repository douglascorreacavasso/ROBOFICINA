// Native ENCAIXE geometric review; no firmware, motor actuation or hardware.
const check=(p,msg)=>{if(!p)throw Error(msg)}, hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/i.test(s);
const finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const triplets=a=>Array.from({length:a.length/3},(_,i)=>[a[3*i],a[3*i+1],a[3*i+2]]);
export async function reviewJointNative({api,verifyPart},request){
 check(typeof api==='function'&&typeof verifyPart==='function','Motor/recibo nativo indisponível');
 check(request?.unit==='mm'&&request.explicitReview===true&&hex(request.revisionHash),'Escala/revisão não confirmada');
 const j=request.joint;
 check(j&&j.id&&j.pinId&&j.holeId&&j.pinId!==j.holeId&&finite3(j.point)&&finite3(j.axis)&&Math.abs(Math.hypot(...j.axis)-1)<1e-7&&Number.isFinite(j.min)&&Number.isFinite(j.max)&&j.min<j.max&&j.min<=0&&j.max>=0&&Math.abs(j.min)<=180&&Math.abs(j.max)<=180,'Junta/cursos/pino/furo não confirmados');
 check(Array.isArray(request.parts)&&request.parts.length>=2&&request.parts.length<=24,'Selecione as peças nativas da revisão');
 check(new Set(request.parts.map(p=>p.id)).size===request.parts.length,'Peça duplicada');
 check(request.parts.some(p=>p.id===j.pinId&&p.movable)&&request.parts.some(p=>p.id===j.holeId&&!p.movable),'Pino móvel/furo fixo da junta não vinculados');
 let faces=0;
 for(const p of request.parts){
  check(p.id&&p.sourceRole!=='doador'&&p.revisionHash===request.revisionHash&&await verifyPart(p),'Origem da peça não comprovada');
  check(p.vertices instanceof Float32Array&&p.faces instanceof Uint32Array&&p.vertices.length%3===0&&p.faces.length%3===0&&p.vertices.length>=12&&p.faces.length>=12&&p.vertices.every(Number.isFinite)&&p.faces.every(i=>i<p.vertices.length/3),'Geometria inválida');
  faces+=p.faces.length/3;
 }
 check(faces<=120000,'Revisão interativa excede limite; não reduzir geometria silenciosamente');
 // Intentionally do NOT pass motor names: native ENCAIXE has a por_motor shortcut with zero support.
 const payload={nome:'encaixe',entrada:{pecas:request.parts.map(p=>({nome:p.id,classe:'mecanismo',junta:p.movable?j.id:null,vertices:triplets(p.vertices),faces:triplets(p.faces)})),juntas:[{nome:j.id,ponto:j.point,eixo:j.axis,min:j.min,max:j.max}]},parametros:{angulos:60,tolerancia_mm:.2,passo_mm:.5,folga_maxima_mm:1.2,encosto_mm:.5}};
 const r=await api('/api/motor',payload);
 check(!r?.erro&&Array.isArray(r.juntas)&&Array.isArray(r.problemas)&&r.total,'Resposta ENCAIXE inválida');
 const q=r.juntas.find(z=>z.nome===j.id);
 const holds=[];
 if(r.aprovado!==true||r.problemas.length||Object.values(r.total).some(n=>n!==0))holds.push('ENCAIXE identificou interferência, ausência de eixo ou peça solta');
 if(!q||q.gira!==true||q.por_motor===true||q.pino!==j.pinId||q.furo!==j.holeId||!(q.diametro_mm>0)||!(q.apoio_mm>0)||!(q.folga_diametral_mm>=0)||!Array.isArray(q.livre_graus)||q.livre_graus[0]>j.min||q.livre_graus[1]<j.max)holds.push('Pino/furo, apoio ou curso não demonstrados');
 return {schema:'roboficina.scanner.joint-review/1',status:holds.length?'HOLD':'GEOMETRY_REVIEW_REQUIRED',revisionHash:request.revisionHash,joint:j.id,holds,measurements:q||null,geometryOnly:true,physicalValidated:false,mechanicsValidated:false,manufacture_allowed:false,power_allowed:false,gif_allowed:false};
}
