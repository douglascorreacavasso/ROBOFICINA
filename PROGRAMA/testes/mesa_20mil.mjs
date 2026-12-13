// Mesa adversarial determinística (Node.js), sem browser ou hardware.
import { readFileSync } from 'node:fs';
function bateria(fontes) {
  const load=(name, keys)=>new Function(fontes[name].replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn {'+keys.join(',')+'};')();
  const b=load('bmo_agente',['normalizarAcao','DivisorSentencas','indicesVizinhoMaisProximo','detectarSilencio','BotaoPTT','Estados']);
  const x=load('ponte_xodo',['conferirFicha','personalidadeDaFicha','aplicarFicha']);
  const c=load('circuitos',['CIRCUITOS','conferirPinos','svgCircuito','textoCircuito']);
  const d=load('criador',['PADRAO','aplicarPedido']);
  const mesas=['voz_reamostragem','agente_comandos','ponte_xodo','circuitos','criador'];
  const res=Object.fromEntries(mesas.map(m=>[m,{ok:0,falhas:0,exemplos:{}}]));
  const assert=(v, msg)=>{if(!v)throw Error(msg)};
  let seed=0xdec2026;
  const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
  for(let i=0;i<20000;i++){
    const mesa=mesas[i%5], caso=Math.floor(i/5), grupo=caso%4;
    try{
      if(mesa==='voz_reamostragem'){
        if(grupo===0){const n=1+rnd(400),m=1+rnd(500),a=b.indicesVizinhoMaisProximo(n,m);assert(a.length===m&&a.every((v,k)=>Number.isInteger(v)&&v>=0&&v<n&&(!k||v>=a[k-1])),'reamostragem: cardinalidade/faixa');}
        if(grupo===1){assert(b.indicesVizinhoMaisProximo(0,1+rnd(100)).length===0,'entrada vazia');}
        if(grupo===2){const v=['é','ç','你','ñ'][rnd(4)];assert(new b.DivisorSentencas().empurrar(v+'!').length===1,'sentença Unicode perdida');}
        if(grupo===3){const n=10+rnd(100),a=b.detectarSilencio([...Array(n).fill(.2),...Array(30).fill(0)]);assert(a.parouEm===n+30&&a.motivo==='silencio','silêncio');}
      }else if(mesa==='agente_comandos'){
        if(grupo===0){const a=['constructor','__proto__','toString'.toLowerCase()][rnd(3)];const r=b.normalizarAcao({action:a});assert(r.acao===a&&r.resultado==='INVALID_ACTION','alias herdado');}
        if(grupo===1){assert(b.normalizarAcao({action:' GOOGLE ',value:'robô '+rnd(1000)}).acao==='search_web','alias legítimo');}
        if(grupo===2){const a=new b.BotaoPTT();assert(a.alternar(100,b.Estados.IDLE)==='ligou'&&a.alternar(100.1,b.Estados.IDLE)==='ignorado'&&a.alternar(101,b.Estados.LISTENING)==='desligou','PTT');}
        if(grupo===3){assert(b.normalizarAcao({action:'desconhecida',value:'texto '+rnd(100)}).resultado.startsWith('CHAT_FALLBACK::'),'fallback');}
      }else if(mesa==='ponte_xodo'){
        const ids=['emo','bmo'],f={ponte:'xodo_para_roboficina_v1',nome:'Robô '+rnd(1000),robo_base:'emo',personalidade:{carinho:3}};
        if(grupo===0){f.robo_base='ausente';assert(ids.includes(x.conferirFicha(f,ids).robo),'fallback fora do catálogo');}
        if(grupo===1){f.personalidade={carinho:-100,treino:5,conversa:0};assert(x.personalidadeDaFicha(f)==='marrento','contagem negativa distorce personalidade');}
        if(grupo===2){f.vocabulario=['constructor','robo','robo'];const v=x.conferirFicha(f,ids);assert(v.palavras.length===1&&v.palavras[0]==='robo','vocabulário reservado/duplicado');}
        if(grupo===3){assert(x.conferirFicha(f,ids).pers==='carinhoso','personalidade legítima');}
      }else if(mesa==='circuitos'){
        if(grupo===0){const id=['constructor','__proto__','toString'][rnd(3)];assert(c.conferirPinos(id).length===0&&c.textoCircuito(id)===''&&c.svgCircuito(id).includes('Sem circuito'),'chave herdada');}
        if(grupo===1){const ids=Object.keys(c.CIRCUITOS),id=ids[rnd(ids.length)];assert(Array.isArray(c.conferirPinos(id))&&c.svgCircuito(id).startsWith('<svg')&&c.textoCircuito(id).includes('MCU:'),'circuito cadastrado');}
        if(grupo===2){const id='inexistente_'+rnd(100000);assert(c.conferirPinos(id).length===0&&c.textoCircuito(id)==='','ausente');}
        if(grupo===3){const id='__teste_conflito';c.CIRCUITOS[id]={mcu:'ESP32-S3',blocos:[{peca:'A',bus:'gpio',fios:[['GPIO'+(26+rnd(12)),'OUT']]}],logica:[]};try{assert(c.conferirPinos(id).some(p=>p.includes('reservado')),'pino reservado');}finally{delete c.CIRCUITOS[id]}}
      }else{
        const p={...d.PADRAO};
        if(grupo===0){p.orelhas='orelhas';d.aplicarPedido(p,'sem orelhas');assert(p.orelhas==='nenhuma','negação orelhas');}
        if(grupo===1){p.orelhas='fones';d.aplicarPedido(p,'sem fones');assert(p.orelhas==='nenhuma','negação fones');}
        if(grupo===2){p.largura=20+rnd(281);p.alturaCabeca=20+rnd(281);d.aplicarPedido(p,'cabeça maior');assert(p.largura>=20&&p.largura<=300&&p.alturaCabeca>=20&&p.alturaCabeca<=300,'limites dimensão');}
        if(grupo===3){d.aplicarPedido(p,'quero rodas e sem braços');assert(p.locomocao==='rodas'&&!p.bracos,'pedido composto');}
      }
      res[mesa].ok++;
    }catch(e){res[mesa].falhas++;const key=String(e.message);res[mesa].exemplos[key]=(res[mesa].exemplos[key]||0)+1;}
  }
  return res;
}
const fontes = Object.fromEntries(["bmo_agente","ponte_xodo","circuitos","criador"].map(n=>[n,readFileSync(new URL('../web/'+n+'.js',import.meta.url),'utf8')]));
const r=bateria(fontes); console.log(JSON.stringify(r,null,2)); if(Object.values(r).some(x=>x.falhas)) process.exitCode=1;
