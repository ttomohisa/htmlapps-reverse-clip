import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
const read = p=>fs.readFileSync(p,'utf8');
const lock=JSON.parse(read('reverse-runtime.lock.json'));
function extractJson(html,name) {
  const marker='const '+name+' = ';
  const pos=html.indexOf(marker);
  assert.ok(pos>=0,name+' must be embedded');
  assert.equal(html.indexOf(marker,pos+marker.length),-1,name+' duplicated');
  const start=html.indexOf('{',pos+marker.length);
  let inString=false,escape=false,depth=0;
  for(let i=start;i<html.length;i++){
    const c=html[i];
    if(inString){
      if(escape)escape=false;
      else if(c==='\\')escape=true;
      else if(c==='"')inString=false;
      continue;
    }
    if(c==='"'){inString=true;continue;}
    if(c==='{')depth++;
    else if(c==='}'&&--depth===0)return JSON.parse(html.slice(start,i+1));
  }
  throw new Error('Unterminated '+name);
}
function hash(buf){return crypto.createHash('sha256').update(buf).digest('hex');}
for(const [threading,path] of [['single-thread','dist/index.html'],['multi-thread','dist/index.mt.html']]){
  test(threading+' self-extract manifest identifies the matching build, gzip and restored HTML',()=>{
    const suffix=threading==='multi-thread'?'.mt':'';
    const source=fs.readFileSync(path);
    const build=extractJson(source.toString('utf8'),'BUILD_MANIFEST');
    const packedName='index'+suffix+'.self-extract.html';
    const packed=fs.readFileSync('dist/'+packedName);
    const metadata=JSON.parse(read('dist/self-extract-manifest'+suffix+'.json'));
    assert.equal(metadata.source.path,'index'+suffix+'.html');
    assert.equal(metadata.output.path,packedName);
    assert.equal(metadata.app.version,JSON.parse(read('app.config.json')).version);
    assert.equal(metadata.app.version,build.app.version);
    assert.equal(metadata.runtime.threading,threading);
    assert.equal(metadata.runtime.requiresCrossOriginIsolation,threading==='multi-thread');
    assert.equal(metadata.generatedAtUtc,build.generatedAtUtc);
    const sizes=JSON.parse(read('dist/build-size-report'+suffix+'.json'));
    assert.equal(sizes.generatedAtUtc,build.generatedAtUtc);
    if(process.env.SOURCE_DATE_EPOCH){
      assert.equal(Date.parse(build.generatedAtUtc),Number(process.env.SOURCE_DATE_EPOCH)*1000);
    }

    const payload=packed.toString('utf8').match(/<script id="self-extract-payload"[^>]*>([^<]+)<\/script>/);
    assert.ok(payload,'Missing self-extract payload in '+packedName);
    const gzip=Buffer.from(payload[1],'base64');
    assert.ok(zlib.gunzipSync(gzip).equals(source),'Restored bytes differ from '+path);
    for(const [key,bytes] of [['source',source],['compressedPayload',gzip],['output',packed]]){
      assert.equal(metadata[key].bytes,bytes.length,key+' size');
      assert.equal(metadata[key].sha256,hash(bytes),key+' SHA-256');
    }
  });
  test('actual '+threading+' HTML contains only a verified dedicated WASM',()=>{
    const html=read(path);
    assert.ok(html.includes('const RUNTIME_VARIANT = "'+threading+'";'));
    const manifest=extractJson(html,'BUILD_MANIFEST');
    assert.equal(manifest.runtime.threading,threading);
    assert.equal(manifest.runtime.profile,'video-reverse');
    const enabled=Array.isArray(lock.features)&&lock.features.includes('pingpong');
    assert.equal(manifest.runtime.pingpongEnabled,enabled);
    const audioEnabled=Array.isArray(lock.features)&&lock.features.includes('audio-mux');
    assert.equal(manifest.runtime.audioMuxEnabled,audioEnabled);
    assert.ok(html.includes('const AUDIO_MUX_ENABLED = '+String(audioEnabled)+';'));
    assert.ok(html.includes('const PINGPONG_ENABLED = '+String(enabled)+';'));
    assert.equal(manifest.runtime.requiresCrossOriginIsolation,threading==='multi-thread');
    const embedded=extractJson(html,'assetBundle');
    const assets=embedded.dependencies['reverse-wasm'].assets;
    const p=lock.variants[threading];
    for(const [name,key] of [['ffmpeg.js','coreJs'],['ffmpeg.wasm','coreWasm'],['browser-ffmpeg.js','runtimeJs']]){
      const asset=assets[key];
      assert.ok(asset?.base64);
      assert.ok(asset.storedBytes>0&&asset.originalBytes>0);
      const stored=Buffer.from(asset.base64,'base64');
      assert.equal(stored.length,asset.storedBytes);
      const actual=asset.compression==='gzip'?zlib.gunzipSync(stored):stored;
      assert.equal(actual.length,asset.originalBytes);
      assert.equal(hash(actual),name==='browser-ffmpeg.js'?lock.browserRuntimeSha256:p.assets[name]);
    }
    assert.ok(html.includes("connect-src 'none'"));
    assert.ok(html.includes("worker-src 'self' blob:"));
    assert.ok(!html.includes('coi-serviceworker.js'));
    assert.ok(!html.includes('__RUNTIME_VARIANT__'));
  });
}
test('both variants require the same Builder commit but distinct binaries',()=>{
  assert.equal(lock.schemaVersion,2);
  assert.equal(lock.profile,'video-reverse');
  assert.match(lock.builderCommit,/^[a-f0-9]{40}$/);
  assert.notEqual(lock.variants['single-thread'].assets['ffmpeg.wasm'],
    lock.variants['multi-thread'].assets['ffmpeg.wasm']);
});

test('public Builder Release import is SHA-pinned and fail-closed',()=>{
  const importer=read('scripts/prepare-video-reverse-runtime.ps1');
  assert.equal(lock.kind,'github-release-st-mt');
  assert.equal(lock.builderTag,'video-reverse-v1.10.6');
  assert.ok(importer.includes("'github-release-st-mt'"));
  for(const token of [
    'releaseArchiveSha256','correspondingSourceSha256',
    'Get-Hash $zip','Assert-Manifest $manifest',
    "Assert-File 'browser-ffmpeg.js' $variantDir",
    'LICENSES/FFmpeg-COPYING.GPLv2',
    'LICENSES/x264-COPYING',
    'LICENSES/Emscripten-LICENSE'
  ]) assert.ok(importer.includes(token),'Release import guard missing '+token);
  assert.ok(importer.includes('if (-not $isRelease) {'));
  assert.ok(importer.includes('Builder Release archive SHA-256 mismatch.'));
  assert.ok(importer.includes("lock.status -cne 'release-approved'"));
  assert.ok(importer.includes('Public Builder Release import requires explicit release-approved status.'));
  // A distinct video-reverse-v1.10.6 release must not collide with the
  // existing Builder-wide v1.10.6 Release. The lock now uses the public profile Release.
  assert.ok(importer.includes('video-reverse-v$version'));
  assert.ok(importer.includes('Verified-SourceRelease'));
  assert.ok(importer.includes('Verified-ReleaseNotice'));
  assert.ok(importer.includes('supplementalNoticeAsset'));
  assert.ok(importer.includes('supplementalNoticeSha256'));
  assert.ok(importer.includes('VIDEO_REVERSE_LICENSE_ADDENDUM.md'));
  assert.ok(importer.includes('Supplemental GPL video-reverse notice SHA-256 mismatch'));
  assert.ok(importer.includes('noticeSha256=$noticeSha'));
  assert.ok(importer.includes('Verified-ReleaseNotice) -or'));
  // A pre-existing temp-asset cache must not masquerade as a public release.
  assert.ok(importer.includes('Verified-ReleaseArchive'));
  assert.ok(importer.includes('verified-release-archive.json'));
  assert.ok(importer.includes('Invalid pinned Builder Release version, profile tag, hashes, GPL notice or source metadata.'));
  assert.match(importer, /if\s*\(-not\s*\(Verified-SourceRelease\)\s*-or\s*-not\s*\(Verified-ReleaseNotice\)\s*-or\s*-not\s*\(Verified-ReleaseArchive\)\)/);
  assert.ok(importer.includes('WriteAllText($releaseArchiveProof'));
  assert.ok(importer.includes('Get-Hash $releaseSourceProof'));
  assert.ok(importer.includes('Invoke-WebRequest -Uri "$releaseBase/$sourceAsset"'));
  assert.ok(importer.includes('Corresponding GPL source archive SHA-256 mismatch.'));
  assert.equal(lock.status,'release-approved');
});
