// Slots persistentes por modelo; principal mantém a chave V1.
export function chaveEstado(id,lugar='principal'){
  if(typeof id!=='string'||!/^[a-z0-9_]{1,80}$/.test(id)||Object.hasOwn(Object.prototype,id))throw Error('Identificador inválido');
  if(lugar==='principal')return id;
  if(lugar==='secundario')return 'secundario:'+id;
  throw Error('Lugar inválido');
}
export const copiarEstado=v=>JSON.parse(JSON.stringify(v));
export function guardarAtor(estados,a){
  const chave=chaveEstado(a.R.id,a.lugarPersistente||'principal');
  estados[chave]=copiarEstado({emocao:a.emocao.exportar(),conversa:a.conversa.exportar(),estado:a.estado});
  return chave;
}
export function lerAtor(estados,id,lugar){
  const chave=chaveEstado(id,lugar);
  return Object.hasOwn(estados,chave)?copiarEstado(estados[chave]):null;
}
export function importarEstados(entrada){
  const res=Object.create(null);
  if(entrada==null)return res;
  if(typeof entrada!=='object'||Array.isArray(entrada))throw Error('Estados inválidos');
  for(const [k,v] of Object.entries(entrada)){
    const m=/^(?:(secundario):)?([a-z0-9_]{1,80})$/.exec(k);
    if(!m||Object.hasOwn(Object.prototype,m[2]))continue;
    if(!v||typeof v!=='object'||Array.isArray(v))continue;
    res[chaveEstado(m[2],m[1]||'principal')]=copiarEstado(v);
  }
  return res;
}
// Serializa e coalesce pedidos. A UI informa falhas do serviço.
export function gravadorSerial(enviar){
  let ativo=null,pendente=null;
  return function gravar(dados){
    pendente=copiarEstado(dados);
    if(!ativo){
      ativo=Promise.resolve().then(async()=>{
        while(pendente!==null){
          const snapshot=pendente;pendente=null;
          await enviar(snapshot);
        }
      }).finally(()=>{ativo=null;});
    }
    return ativo;
  };
}
