import { E } from './nucleo.js';
import { $, api, esc } from './base.js';
const call=d=>api('/api/scanner/portatil',d);
async function bytes(file){if(!file||file.size>8*1024*1024)throw Error('Fonte ausente ou grande demais');const a=new Uint8Array(await file.arrayBuffer());let raw='';for(let i=0;i<a.length;i+=8192)raw+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(raw);}
function download(o,name){const u=URL.createObjectURL(new Blob([JSON.stringify(o,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
export async function abrir(el) {
    // A separately installed R62 provider can expose the full inference bench.
    try{const mod=await import('../scanner-ui.js');if(typeof mod.abrir==='function')return await mod.abrir(el);}catch(e){/* portable fallback, never pretend inference */}
    el.innerHTML='<div class="hub"><h1>Escaneamento</h1><p>Hub / Clone por Imagem / Escaneamento</p><p>Modo portátil: importar prova externa e associar fontes. O motor de inferência R62 não está disponível neste pacote; nenhuma análise de imagem ou fabricação é alegada.</p><button class="btn s" id="scanBack">Voltar ao Hub</button><div class="pn" style="padding:18px"><h2>Evidência e referência original</h2><label>Recibo JSON <input id="scanReport" type="file" accept=".json"></label><label>Imagem original <input id="scanSource" type="file" accept="image/*"></label><button class="btn" id="scanImport">Verificar e importar</button><button class="btn s" id="scanContract">Exportar contrato para MOTRIZ</button><div role="status" id="scanStatus"></div><h2>Memória de vistas</h2><input id="scanName" placeholder="Nome do grupo"><label><input id="scanSame" type="checkbox">Vistas declaradas do mesmo item</label><button id="scanCreate" class="btn">Criar grupo</button><select id="scanGroups"></select><button id="scanLoad" class="btn s">Reabrir</button><input id="scanLabel" placeholder="Rótulo da vista"><button id="scanAdd" class="btn">Associar recibo</button><pre id="scanMemory" style="white-space:pre-wrap;max-height:260px;overflow:auto"></pre></div></div>';
    let current=null, group=null;
    const status=(x)=>$('#scanStatus',el).textContent=x;
    const safe=fn=>async()=>{try{await fn()}catch(e){status(e.message)}};
    const list=async()=>{const r=await call({action:'memory',request:{action:'list'}});const select=$('#scanGroups',el);select.replaceChildren();for(const row of r.groups||[]){let o=document.createElement('option');o.value=row.group_id;o.textContent=row.name;select.append(o);}if(group)select.value=group.group_id;};
    const display=g=>{group=g;$('#scanMemory',el).textContent=JSON.stringify({revision:g.sequence,vistas:g.views.length,contexto:g.context},null,2);};
    $('#scanBack',el).onclick=()=>E.ir('hub');
    $('#scanImport',el).onclick=safe(async()=>{let f=$('#scanReport',el).files[0];if(!f||f.size>4_000_000)throw Error('Recibo ausente ou grande demais');const r=await call({action:'import',report:JSON.parse(await f.text()),source_base64:await bytes($('#scanSource',el).files[0])});current=r.analysis_id;status('Recibo importado: '+r.state+'; inferência não executada.');});
    $('#scanContract',el).onclick=safe(async()=>{if(!current)throw Error('Importe um recibo antes.');download(await call({action:'contract',analysis_id:current}),'scanner-contrato-motriz.json');status('Contrato consultivo; nenhuma ativação ou duplicação.');});
    $('#scanCreate',el).onclick=safe(async()=>{const same=$('#scanSame',el).checked;display(await call({action:'memory',request:{action:'create',name:$('#scanName',el).value,purpose:same?'mesmo_item_declarado':'referencias_conceituais',declared_same_item:same}}));await list();});
    $('#scanLoad',el).onclick=safe(async()=>display(await call({action:'memory',request:{action:'load',group_id:$('#scanGroups',el).value}})));
    $('#scanAdd',el).onclick=safe(async()=>{if(!group||!current)throw Error('Reabra o grupo e importe a prova antes.');display(await call({action:'memory',request:{action:'add',group_id:group.group_id,expected_revision:group.revision,analysis_id:current,label:$('#scanLabel',el).value}}));});
    await list().catch(e=>status(e.message));
}
