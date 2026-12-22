import raw from './catalog.mjs';
export const revision='0b708874da616b63367a359574e5dc11ab1af4ec';
export const catalog=Object.freeze(raw.map(Object.freeze));
export const domains=Object.freeze(['Malha','Mecânica','Sensores','Eletrônica','Comportamento','Licença']);
export function projectSummary(id){
 const item=catalog.find(it=>it.id===id);
 if(!item)return null;
 return {...item,origin:'catalogo',revision,status:'nao-verificado',mesh:id==='bmo'?'../modelos/bmo_oficial/corpo.visor.json':null,
 gates:domains.map(name=>({name,status:'Não verificado'})),parts:null,bom:null,licence:id==='bmo'?'Personagem de terceiros; licença de malha requer revisão.':'Não verificada'};
}
export function remixOf(id,nome,uuid){
 const parent=projectSummary(id);
 if(!parent||typeof nome!=='string'||nome.length>80||!nome.trim()||!(/^[a-f0-9-]{36}$/).test(uuid))throw new TypeError('Remix inválido');
 return {schema:'roboficina.remix.v1',id:uuid,nome:nome.trim(),source:{id,revision},edition:'local-metadata-only'};
}
