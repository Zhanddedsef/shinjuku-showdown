'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {zipSync, unzipSync} = require('fflate');

process.chdir(path.resolve(__dirname, '..'));
fs.mkdirSync('dist', {recursive: true});
fs.mkdirSync('preview', {recursive: true});
const game = '新宿决战.html';
const sha256 = data => createHash('sha256').update(data).digest('hex');
const entries = (dir, pattern) => fs.readdirSync(dir).filter(n => pattern.test(n)).sort().map(n => dir + '/' + n);
const images = entries('assets', /^[a-z0-9]+\.webp$/);
const voices = entries('voices', /^[a-zA-Z]+\.wav$/);
if (images.length !== 19 || voices.length !== 14) throw Error('Expected 19 images and 14 voice clips');
const player = [game, 'docs/guide.md', '语音来源.md'];
const source = [...player, 'README.md', '美术制作记录.md', 'package.json', 'package-lock.json',
  '.gitignore', '.gitattributes', ...entries('src', /^[a-z]+\.(?:html|css|js)$/),
  ...entries('tools', /^[a-z]+\.cjs$/), ...entries('tests', /^[a-z]+\.cjs$/),
  ...entries('docs/images', /^[a-z-]+\.png$/), ...images, ...voices,
  ...images.map(name => 'art/' + path.basename(name, '.webp') + '.png')];

function archive(file, paths, extract) {
  const files = {};
  for (const name of paths) {
    if (!fs.lstatSync(name).isFile()) throw Error('Not a regular file: ' + name);
    const level = /\.(png|webp)$/.test(name) ? 0 : 6;
    files['Shinjuku/' + name] = [fs.readFileSync(name), {level}];
  }
  const bytes = zipSync(files, {mtime: new Date(2000, 0, 1)});
  const decoded = unzipSync(bytes);
  if (Object.keys(decoded).length !== paths.length) throw Error('Incomplete archive');
  for (const [name, original] of Object.entries(files)) {
    if (!original[0].equals(decoded[name])) throw Error('ZIP verification failed: ' + name);
    if (extract) {
      const target = path.resolve(extract, name);
      if (!target.startsWith(extract + path.sep)) throw Error(name);
      fs.mkdirSync(path.dirname(target), {recursive: true});
      fs.writeFileSync(target, decoded[name]);
    }
  }
  fs.writeFileSync('dist/' + file, bytes);
  console.log(file, paths.length, 'files,', bytes.length, 'bytes');
  return sha256(bytes) + '  ' + file;
}

const scratch = fs.mkdtempSync(path.resolve('preview', 'verify-'));
const sums = [archive('shinjuku-showdown.zip', player), archive('shinjuku-showdown-source.zip', source, scratch)];
const cwd = path.join(scratch, 'Shinjuku');
for (const script of ['tools/build.cjs', 'tests/engine.cjs', 'tests/general.cjs', 'tests/rules.cjs']) {
  execFileSync(process.execPath, [script], {cwd, stdio: 'inherit'});
}
const original = fs.readFileSync(game);
if (!original.equals(fs.readFileSync(path.join(cwd, game)))) throw Error('Rebuild differs');
fs.writeFileSync('dist/SHA256SUMS.txt', sums.join('\n') + '\n');
console.log('Verified HTML SHA-256:', sha256(original));
