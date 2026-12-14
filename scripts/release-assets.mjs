// Run from the repo root. The CI artifact contains files, never executable tooling.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, mkdirSync, writeFileSync, appendFileSync} from 'node:fs';
import {join} from 'node:path';

const read = path => readFileSync(path, 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function parts(version) {
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  return version.split('.').map(BigInt);
}

export function isBump(previous, current) {
  const before = parts(previous), after = parts(current);
  const n = after.findIndex((v,i) => v !== before[i]);
  if (n === -1) return false;
  assert.ok(after[n] > before[n], 'Refusing to publish a version downgrade');
  return true;
}

const {version} = JSON.parse(read('app.config.json'));
parts(version);
export const tag = 'v'+version;
export const notes = 'V'+version.replaceAll('.','')+'_RELEASE_NOTES.md';
const inputs = new Map([
  ['LICENSE','LICENSE'], ['THIRD_PARTY_NOTICES.md','THIRD_PARTY_NOTICES.md'],
  [notes,'docs/release/'+notes]
]);
for (const suffix of ['', '.mt']) {
  for (const ext of ['.html','.self-extract.html'])
    inputs.set('reverse-clip-'+tag+suffix+ext, 'dist/index'+suffix+ext);
  for (const prefix of ['dependency-manifest','self-extract-manifest']) {
    const filename = prefix+suffix+'.json';
    inputs.set(filename, 'dist/'+filename);
  }
}

const checksums = files => [...inputs.keys()].map(name =>
  hash(files.get(name))+'  '+name+'\n').join('');

export function stage(dir) {
  const files = new Map();
  for (const [name,path] of inputs) files.set(name, readFileSync(path));
  const sums = checksums(files);
  mkdirSync(dir,{recursive:true});
  for (const [name,data] of files) writeFileSync(join(dir,name),data);
  writeFileSync(join(dir,'SHA256SUMS.txt'),sums);
  verify(dir,hash(sums));
  return hash(sums);
}

export function verify(dir,digest) {
  const files = new Map();
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    assert.ok(entry.isFile() && (inputs.has(entry.name) || entry.name === 'SHA256SUMS.txt'),
      'Unexpected release entry: '+entry.name);
    files.set(entry.name,readFileSync(join(dir,entry.name)));
  }
  assert.equal(files.size,inputs.size+1,'Missing release files');
  const sums = files.get('SHA256SUMS.txt');
  assert.equal(hash(sums),digest,'Release checksum list changed');
  assert.equal(sums.toString(),checksums(files),'Release assets changed');

  const lock = JSON.parse(read('reverse-runtime.lock.json'));
  assert.ok(files.get(notes).toString().startsWith('# Reverse Clip '+tag+'\n'));
  assert.ok(files.get('LICENSE').includes('MIT License'));
  for (const file of [notes,'THIRD_PARTY_NOTICES.md']) {
    const text = files.get(file).toString();
    assert.ok(text.includes(lock.wasmLicense));
    for (const name of [lock.correspondingSourceAsset, lock.supplementalNoticeAsset])
      assert.ok(text.includes('https://github.com/'+lock.builderRepository+
        '/releases/download/'+lock.builderTag+'/'+name),file+' is missing '+name);
  }
  for (const suffix of ['', '.mt']) {
    const base = 'reverse-clip-'+tag+suffix;
    const html = files.get(base+'.html').toString();
    const manifest = JSON.parse(files.get('dependency-manifest'+suffix+'.json'));
    const wrapper = JSON.parse(files.get('self-extract-manifest'+suffix+'.json'));
    const threading = suffix ? 'multi-thread' : 'single-thread';
    assert.deepEqual(JSON.parse(html.match(/const BUILD_MANIFEST = (.+);/)[1]),manifest);
    assert.equal(JSON.parse(html.match(/const APP_CONFIG = (.+);/)[1]).version,version);
    for (const metadata of [manifest,wrapper]) {
      assert.equal(metadata.app.version,version);
      assert.equal(metadata.runtime.threading,threading);
    }
    assert.equal(manifest.runtime.builderCommit,lock.builderCommit);
    assert.ok(html.includes("connect-src 'none'") && html.includes('const RUNTIME_VARIANT = "'+threading+'";'));
    assert.ok(html.includes('const PINGPONG_ENABLED = true;') && html.includes('const AUDIO_MUX_ENABLED = true;'));
    for (const [key,ext] of [['source','.html'],['output','.self-extract.html']]) {
      const name = base+ext, data = files.get(name);
      assert.ok(data.length > 100000 && files.get(notes).includes(name));
      assert.equal(wrapper[key].sha256,hash(data),name);
    }
  }
  return files;
}

if (import.meta.main) {
  const output = line => appendFileSync(process.env.GITHUB_OUTPUT,line+'\n');
  if (process.argv[2] === 'plan') {
    const before = process.env.BEFORE;
    assert.match(before,/^[0-9a-f]{40}$/);
    const previous = execFileSync('git',['show',before+':app.config.json']);
    output('changed='+isBump(JSON.parse(previous).version,version));
    output('tag='+tag);
  } else {
    assert.equal(process.argv[2],'stage');
    const digest = stage('release-dist');
    if (process.env.GITHUB_OUTPUT) output('digest='+digest);
    console.log('Verified '+tag+' standalone assets. SHA256SUMS.txt: '+digest);
  }
}
