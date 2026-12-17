import * as m from '../web/fisica_mesa_v5.js';
function testar(m){
 const mesa={l:1100,p:640},o={id:'outro',x:0,z:0,r:50};
 let ok=0,fail=0;const casos=[],t=(n,v)=>{v?ok++:fail++;casos.push({n,ok:!!v});};
 t('trajeto livre',m.limitarMovimento({x:-300,z:100},{x:300,z:100},40,mesa,[o]).ok);
 const c=m.limitarMovimento({x:-300,z:0},{x:300,z:0},40,mesa,[o]);t('contato contínuo sem atravessar',!c.ok&&c.motivo==='outro'&&Math.abs(c.x+90)<.01);
 const b=m.limitarMovimento({x:0,z:200},{x:1000,z:200},40,mesa,[]);t('borda',!b.ok&&b.x<=510&&b.x>509.9);
 t('sobreposição pode sair',m.limitarMovimento({x:-20,z:0},{x:-100,z:0},40,mesa,[o]).ok);
 t('sobreposição não aprofunda',m.limitarMovimento({x:-20,z:0},{x:100,z:0},40,mesa,[o]).t===0);
 const p=m.encontrarLugar({x:0,z:0},40,mesa,[o]);t('spawn sem sobreposição',p&&m.posicaoLivre(p,40,mesa,[o]));
 t('robô grande não cabe',m.encontrarLugar({x:0,z:0},400,mesa,[])===null);
 t('dimensão real envelope',m.raioRobo({medidas:{l:2,p:2},envelope:{l:60,p:80}})===53);
 const f=m.passoBola({x:529,z:0,vx:100,vz:0},.1,mesa);t('bola quica com perda',f.x===530&&f.vx<0&&Math.abs(f.vx)<100);
 const a=m.passoBola({x:0,z:0,vx:100,vz:100},.1,mesa);t('atrito',a.vx<100&&a.vx>0&&a.x===10);
 let seed=123456,stress=0,stressFail=0;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<10000;i++){const r=10+rnd()*50,ob={id:'ob',x:0,z:0,r:30+rnd()*50},ini={x:-400,z:-200+rnd()*400},fim={x:400,z:-200+rnd()*400},p=m.limitarMovimento(ini,fim,r,mesa,[ob]);if(!Number.isFinite(p.x)||!m.posicaoLivre(p,r,mesa,[ob]))stressFail++;else stress++;}
 return {ok,fail,casos,stress,stressFail};
}
const r=testar(m);console.log(JSON.stringify(r,null,2));if(r.fail||r.stressFail)process.exitCode=1;
