// Convierte el arreglo literal `destinos` a JSON analizando el AST (no ejecuta el código).
const fs = require('fs');
const acorn = require('acorn');
const src = fs.readFileSync(process.argv[2], 'utf8');
const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
const unsupported = new Set();
function val(n) {
  switch (n.type) {
    case 'Literal': return n.value;
    case 'TemplateLiteral': return n.quasis.map((q) => q.value.cooked).join('');
    case 'ArrayExpression': return n.elements.map((e) => (e ? val(e) : null));
    case 'ObjectExpression': {
      const o = {};
      for (const p of n.properties) {
        if (p.type !== 'Property') { unsupported.add(p.type); continue; }
        const k = p.key.type === 'Identifier' ? p.key.name : p.key.value;
        o[k] = val(p.value);
      }
      return o;
    }
    case 'UnaryExpression': if (n.operator === '-') return -val(n.argument); break;
    case 'BinaryExpression': if (n.operator === '+') return val(n.left) + val(n.right); break;
  }
  unsupported.add(n.type);
  return null;
}
let decls = {};
for (const st of ast.body) {
  if (st.type === 'VariableDeclaration') for (const d of st.declarations) if (d.init) decls[d.id.name] = d.init;
}
const out = val(decls.destinos);
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log('vars:', Object.keys(decls).join(','), '| no soportado:', [...unsupported].join(',') || 'ninguno');
