const fs = require('fs');
const path = require('path');

const dir = __dirname;
const read = p => fs.readFileSync(path.join(dir, p), 'utf-8').replace(/\r/g, '');
const names = [
  'signature', 'choreo', 'phoenix', 'forest', 'crystal', 'night',
  'soft', 'gpu', 'music', 'logo', 'prologue', 'player', 'start'
];
const js = names.map(name => read(name + '.js')).join('\n');
new Function(js); // Syntax validation gate before emitting HTML
const pack = '<script>\n(() => {\n"use strict";\n' + js + '\n})();\n</script>';

function build(tpl, file) {
  const styles = read('gate.css') + (tpl === 'standalone.tpl' ? read('entry.css') : '');
  const html = read(tpl)
    .replace('/*GATE*/', () => styles)
    .replace('<!--ENTRY-->', () => read('gate.tpl'))
    .replace('<!--BUNDLE-->', () => pack);
  const outPath = path.resolve(dir, file);
  fs.writeFileSync(outPath, html);
  console.log(file, Buffer.byteLength(html), 'bytes');
}

build('standalone.tpl', '../Aurora-Christmas.html');
build('standalone.tpl', '../index.html');
if (process.argv[2]) build('inline.tpl', process.argv[2]);
