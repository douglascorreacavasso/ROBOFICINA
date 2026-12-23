// Candidate lower-limb support. Takes transformed robot foot vertices in WORLD mm;
// returns a correction to robot root only. Never modifies fixed skateboard.
import {boundsFromPositions} from './validacao_juntas.mjs';
export function apoioPeNoPlano({pes,planoY=0,tolerancia=0.0001}) {
 if(!Array.isArray(pes)||pes.length!==2||!Number.isFinite(planoY)||!Number.isFinite(tolerancia)||tolerancia<0)throw new TypeError('invalid feet/plane');
 const minY=Math.min(...pes.map(v=>boundsFromPositions(v).min[1]));
 return {minY,ajusteRoboY:Math.max(0,planoY-minY),contato:minY<=planoY+tolerancia,
  aviso:'Correção de penetração geométrica; não garante equilíbrio, tração, contato físico ou aderência.'};
}
