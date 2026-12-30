// Expressão inicial, resposta, junta, amplitude em graus, ciclos, tempo de meio ciclo (ms).
export const perfis = {
  emo:['curioso','muito_feliz','tornozelo_e',10,2,320],
  emo_original:['surpreso','feliz','quadril_d',18,3,260],
  loona:['curioso','muito_feliz','orelha_e',38,3,260],
  looi:['surpreso','curioso','prato',6,2,450],
  aibi:['curioso','apaixonado','pescoco_giro',34,2,460],
  eilik:['feliz','apaixonado','braco_d',42,3,260],
  eilik_dq:['determinado','muito_feliz','braco_e',50,2,350],
  ortomi_umi:['surpreso','feliz','orelha_d',16,3,230],
  bmo:['curioso','feliz','braco_e',35,2,420],
  linkiki:['curioso','apaixonado',null,0,2,520],
  moflin:['feliz','apaixonado','cabeca_inclina',5,3,550],
  pophie:['surpreso','feliz','cabeca_giro',28,2,450],
  kata:['curioso','muito_feliz','braco_d',14,3,310],
  walle:['curioso','feliz',null,0,2,480],
  aranha_azul:['surpreso','feliz','braco_e',22,3,320],
  aranha_azul_plus:['curioso','determinado','cotovelo_d',18,3,290],
  aranha_hexapode:['determinado','feliz','coxa_1',12,2,380],
  aranha_metal:['curioso','feliz','cabeca',12,2,460],
  aranha_meped:['surpreso','curioso','coxa_2',12,2,420]
};
export async function reagir(a){
  const p=perfis[a.R.id]; if(!p)return;
  a.cancelar();const token=a.token;
  if(a.estado.carregando||a.estado.bateria<.15){a.expr(a.estado.carregando?'carregando':'preocupado',3);return}
  const [e,f,j,g,n,ms]=p;
  a.ocupado=true;
  try{
    for(let i=0;i<n;i++){
      a.expr(i?f:e,ms/500);
      if(j)a.j(j,g);
      if(a.R.id==='aranha_azul')a.j('braco_d',g);
      await a.esperar(ms,token);
      if(j)a.j(j,-g);
      if(a.R.id==='aranha_azul')a.j('braco_d',-g);
      await a.esperar(ms,token);
    }
  }finally{if(a.token===token){a.zerar();a.ocupado=false}}
}
