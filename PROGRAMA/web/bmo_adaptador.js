// Calculadora de envelope para um adaptador independente dos quadris BMO.
// Limite conservador: separar todo o volume da perna por um plano horizontal.
// Não dimensiona material, fixação, torque, nem o adaptador físico.
import { PERFIS } from './bmo_apoio.js';
export function extremoVertical(perfil, minRad, maxRad) {
  if(!Number.isFinite(minRad)||!Number.isFinite(maxRad)||minRad>maxRad||maxRad-minRad>2*Math.PI)throw Error('Intervalo inválido');
  const [y0,z0]=perfil.pivot;
  let min=Infinity,max=-Infinity;
  for(const [y,z] of perfil.h){
    const a=y-y0,b=-(z-z0),phi=Math.atan2(b,a);
    const valor=t=>y0+a*Math.cos(t)+b*Math.sin(t);
    const t0=valor(minRad),t1=valor(maxRad);
    min=Math.min(min,t0,t1);max=Math.max(max,t0,t1);
    // Extremos internos da combinação senoidal, sem depender de passo angular.
    for(const [fase,sinal] of [[phi,1],[phi+Math.PI,-1]]){
      const k=Math.ceil((minRad-fase)/(2*Math.PI)),t=fase+k*2*Math.PI;
      if(t<=maxRad+1e-12){
        const v=y0+sinal*Math.hypot(a,b);
        min=Math.min(min,v);max=Math.max(max,v);
      }
    }
  }
  return {min,max};
}
export function calcularAdaptador(amplitude=25,folga=.5){
  if(!Number.isFinite(amplitude)||amplitude<0||amplitude>40||!Number.isFinite(folga)||folga<0||folga>5)throw Error('Amplitude 0–40° e folga 0–5 mm');
  const ang=amplitude*Math.PI/180,plano=9;
  const membros=['perna_e','perna_d'].map(nome=>({nome,...extremoVertical(PERFIS[nome],-ang,ang)}));
  const superior=Math.max(...membros.map(m=>m.max)),inferior=Math.min(...membros.map(m=>m.min));
  const deslocamento=Math.max(0,superior-plano+folga);
  return {amplitude,folga,plano,membros,deslocamento,menorY:inferior-deslocamento,maiorY:superior-deslocamento,escopo:'Somente separação vertical das pernas em relação ao plano inferior da carcaça. Não é comprimento final de adaptador nem montagem validada.'};
}
