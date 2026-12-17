import assert from 'node:assert/strict';
import { conferirFicha } from '../web/ponte_xodo.js';
const casos = [["Olá","mamãe","coração","CAFE","café","constructor","olá"],["robo","robo","__proto__"],["ÁRVORE","árvore","  açúcar  "]];
const esperado = [["olá","mamãe","coração","cafe","café"],["robo"],["árvore","açúcar"]];
for (let i=0;i<casos.length;i++) assert.deepEqual(conferirFicha({ponte:'xodo_para_roboficina_v1',vocabulario:casos[i]},['eilik']).palavras,esperado[i]);
console.log('Ponte XODÓ: 3/3 casos de normalização aprovados');
