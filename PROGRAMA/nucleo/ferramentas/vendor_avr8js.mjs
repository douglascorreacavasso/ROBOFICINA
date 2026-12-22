// vendor_avr8js.mjs — converte o código-fonte TypeScript do avr8js (MIT, wokwi) em JavaScript de navegador.
// Usa só o próprio Node (module.stripTypeScriptTypes); NÃO executa nada do repositório baixado.
// Passos: tira os tipos; põe ".js" nos imports; troca "from '..'" pelo arquivo certo; tira dos imports os nomes que
// eram só de tipo (interfaces) e não existem no JavaScript; move para o construtor os campos de classe que dependiam
// de parâmetro do construtor (no TypeScript rodavam depois dele, no JavaScript rodariam antes).
// Escrito pelo Claude em 18/11/2026 (infraestrutura). Uso: node vendor_avr8js.mjs <pasta_src_avr8js> <pasta_saida>
import fs from 'node:fs'; import path from 'node:path'; import { stripTypeScriptTypes } from 'node:module';
const [,, origem, destino] = process.argv;
if (!origem || !destino) { console.error('uso: node vendor_avr8js.mjs <src> <saida>'); process.exit(2); }

function moverCampos(js) {
  const L = js.split('\n'), saida = [];
  let i = 0;
  while (i < L.length) {
    if (!/^(export\s+)?(abstract\s+)?class\s+\w+/.test(L[i]) || !L[i].includes('{')) { saida.push(L[i++]); continue; }
    const campos = [], corpo = [];
    saida.push(L[i++]);
    let achouCtor = false;
    while (i < L.length) {
      const l = L[i];
      if (/^ {4}constructor\(/.test(l)) { achouCtor = true; break; }
      if (/^}/.test(l)) break;
      const f = /^ {4}(\w+) = (.*)$/.exec(l);
      if (f) {
        const bloco = [l]; let prof = 0;
        const conta = (t) => { for (const c of t) { if ('([{'.includes(c)) prof++; else if (')]}'.includes(c)) prof--; } };
        conta(f[2]);
        while (!(prof <= 0 && bloco[bloco.length - 1].trimEnd().endsWith(';')) && i + 1 < L.length) { i++; bloco.push(L[i]); conta(L[i]); }
        const texto = bloco.join('\n');
        if (texto.includes('this.')) {
          campos.push(texto.replace(/^ {4}(\w+) = /, '        this.$1 = ').replace(/\n {4}/g, '\n        '));
          corpo.push('    ' + f[1] + ';');
        } else corpo.push(...bloco);
        i++; continue;
      }
      corpo.push(l); i++;
    }
    saida.push(...corpo);
    if (achouCtor && campos.length) {
      while (i < L.length) {
        saida.push(L[i]);
        const fim = /\{\s*$/.test(L[i]);
        i++;
        if (fim) break;
      }
      while (i < L.length && /^ {8}this\.\w+ = \w+;\s*$/.test(L[i])) saida.push(L[i++]);
      for (const c of campos) saida.push(c);
    }
  }
  return saida.join('\n');
}

const arquivos = {};
function andar(d, rel = '') {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name), r = path.join(rel, e.name);
    if (e.isDirectory()) { andar(p, r); continue; }
    if (!e.name.endsWith('.ts') || /\.spec\.ts$|test-utils\.ts$|\.d\.ts$/.test(e.name)) continue;
    let js = stripTypeScriptTypes(fs.readFileSync(p, 'utf8'), { mode: 'transform' });
    js = js.replace(/from '\.\.'/g, "from '../peripherals/clock'");
    js = js.replace(/(from\s+['"])(\.{1,2}\/[^'"]+?)(['"])/g, (m, a, b, c) => a + (b.endsWith('.js') ? b : b + '.js') + c);
    arquivos[r.replace(/\.ts$/, '.js').split(path.sep).join('/')] = js;
  }
}
andar(origem);
function exportados(js) {
  const s = new Set();
  for (const m of js.matchAll(/export\s+(?:default\s+)?(?:abstract\s+)?(?:class|function\*?|const|let|var|enum)\s+(\w+)/g)) s.add(m[1]);
  for (const m of js.matchAll(/export\s*\{([^}]*)\}(?!\s*from)/g)) for (const n of m[1].split(',')) { const t = n.trim().split(/\s+as\s+/).pop(); if (t) s.add(t); }
  return s;
}
const exp = {}; for (const [k, v] of Object.entries(arquivos)) exp[k] = exportados(v);
let n = 0, tirados = 0;
function filtrar(rel, nomes, de) {
  const alvo = path.posix.normalize(path.posix.join(path.posix.dirname(rel), de));
  if (!exp[alvo]) return null;
  return nomes.split(',').map(x => x.trim()).filter(Boolean).filter(x => { const ok = exp[alvo].has(x.split(/\s+as\s+/)[0]); if (!ok) tirados++; return ok; });
}
for (const [rel, js0] of Object.entries(arquivos)) {
  let js = js0;
  js = js.replace(/import\s*\{([^}]*)\}\s*from\s*'([^']+)';?/g, (m, nomes, de) => {
    const ficam = filtrar(rel, nomes, de); if (!ficam) return m;
    return ficam.length ? `import { ${ficam.join(', ')} } from '${de}';` : '';
  });
  js = js.replace(/export\s*\{([^}]*)\}\s*from\s*'([^']+)';?/g, (m, nomes, de) => {
    const ficam = filtrar(rel, nomes, de); if (!ficam) return m;
    return ficam.length ? `export { ${ficam.join(', ')} } from '${de}';` : '';
  });
  js = moverCampos(js);
  const out = path.join(destino, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, js); n++;
}
console.log(`${n} arquivos convertidos em ${destino}; ${tirados} nomes só de tipo retirados dos imports`);
