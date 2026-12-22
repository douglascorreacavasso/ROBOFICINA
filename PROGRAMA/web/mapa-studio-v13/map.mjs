import {projectSummary} from '../inspecao-v1/project.mjs';
export const reference='0b708874da616b63367a359574e5dc11ab1af4ec';
export const inventory=Object.freeze([
 ['capacidades','Capacidades','Parcial','Visão Geral mostra proveniência e lacunas, sem executar a bateria original.','overview'],
 ['conversa','Conversa','Somente no clássico','O backend original participa da conversa, da voz e do aprendizado; sem ponte automática.'],
 ['emocoes','Emoções','Fixture','Arena lê e muda expressão do LCD; sem conversa ou emoção do corpo completo.','arena'],
 ['pecas','Peças','Parcial','M1 inspeciona a casca BMO onde disponível, sem modificar arquivos.','m1'],
 ['montagem','Montagem','Fixture','M2 mostra esquema de demonstração. Montagem original completa não ligada.','m2'],
 ['juntas','Juntas','Fixture','M2 oferece esquema; não liga o manipulador original nem hardware.','m2'],
 ['mesa','Mesa com vários','Somente no clássico','A Arena nova isola um único LCD por sessão e não promete múltiplos atores.'],
 ['doxodo','Do XODÓ','Somente no clássico','Importação e gravação de identidades não entram em inspeção.'],
 ['criar','Criar robô','Parcial','Remix versiona nome, notas e BOM própria; não é a criação de corpos.','state'],
 ['circuito','Circuito','Fixture','M4 abre circuito didático virtual, não circuito do catálogo nem placa real.','m4'],
 ['oficinas','Oficinas','Parcial','M1–M6 são visitas seguras e E-Lab didático. O menu e os motores originais não foram movidos integralmente.','overview'],
 ['imprimir','Impressão 3D','Fixture','Fabricação permite exportar apenas uma malha autoral sintética.','fab'],
 ['aprendizado','Aprendizado','Somente no clássico','A trilha não lê nem grava o grafo nativo. Recibos não equivalem a treino.'],
 ['ajuda','Ajuda','Parcial','Mapa descreve limites; não carrega o tour ou a ajuda original.'],
 ['visores','Vista / câmera','Parcial','Giro da casca BMO e câmera do espectador na Arena; não substitui as vistas montada, explodida ou raio-X.','overview'],
 ['interacoes','Mexer / voz / foto / feedback','Somente no clássico','Nenhuma dessas ações é enviada ao original a partir da inspeção.'],
].map(r=>Object.freeze(r)));
const targets=Object.freeze({overview:['inspecao-v1'],arena:['arena-studio-v11'],m1:['inspecao-mesas-v1',1],m2:['inspecao-mesas-v1',2],m4:['elab-v1',4],fab:['fabricacao-v11',7],state:['estado-studio-v12']});
export function studioLink(k,id){
 if(!Object.hasOwn(targets,k)||!projectSummary(id))return null;
 if(k==='arena'&&!['bmo','bmo_brux'].includes(id))return null;
 const [path,mesa]=targets[k],query=new URLSearchParams({id});if(mesa)query.set('mesa',String(mesa));
 return '../'+path+'/index.html?'+query;
}
