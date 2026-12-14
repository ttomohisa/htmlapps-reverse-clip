import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {isBump, stage, verify} from '../../scripts/release-assets.mjs';
import {publish} from '../../scripts/publish-release.mjs';

const read = name => readFileSync(name, 'utf8');
const {version} = JSON.parse(read('app.config.json'));
const tag = 'v' + version, sha = 'a'.repeat(40);
const repo = 'ttomohisa/htmlapps-reverse-clip';
const env = {GITHUB_REPOSITORY:repo, GITHUB_SHA:sha, GITHUB_EVENT_NAME:'push',
  GITHUB_REF:'refs/heads/main', GH_TOKEN:'dummy'};
const hash = data => createHash('sha256').update(data).digest('hex');

test('only a stable version increase on main can publish; PRs verify the same assets read-only', () => {
  assert.ok(isBump('1.1.1', '1.2.0'));
  assert.ok(isBump('1.9.9', '1.10.0'));
  assert.equal(isBump(version, version), false);
  for (const invalid of ['1.1.0', '1.02.0', '1.2.0-beta', 'foo', '1.2.0/..'])
    assert.throws(() => isBump('1.1.1', invalid));
  const release = read('.github/workflows/release.yml');
  assert.match(release,/push:\s+branches: \[main\]\s+paths: \[app\.config\.json\]/);
  assert.doesNotMatch(release,/workflow_dispatch|pull_request_target/);
  assert.match(release,/github\.event\.before/);
  assert.match(release,/github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/);
  assert.match(release,/needs\.prepare\.outputs\.changed == 'true'/);
  assert.match(release,/SOURCE_DATE_EPOCH/);
  assert.equal(release.match(/contents: write/g)?.length, 1);
  assert.ok(release.indexOf('contents: write') > release.indexOf('\n  publish:'));
  assert.match(release,/artifact-ids: \$\{\{ needs\.prepare\.outputs\.artifact/);
  assert.match(release,/node scripts\/publish-release\.mjs/);
  const pr = read('.github/workflows/build-standalone.yml');
  assert.match(pr,/release-publication\.test\.mjs/);
  assert.doesNotMatch(pr,/contents: write/);
  for (const file of ['build-standalone','deploy-pages']) {
    assert.match(read('.github/workflows/'+file+'.yml'), /dist\/self-extract-manifest\.mt\.json/);
  }
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'reverse-clip-release-'));
  t.after(() => rmSync(dir, {force:true,recursive:true}));
  const digest = stage(dir);
  return {dir, digest};
}

test('the actual release contains both pairs of HTMLs and manifests, notices, notes and exact checksums', t => {
  const {dir,digest} = fixture(t);
  const files = verify(dir,digest);
  assert.equal(files.size, 12);
  for (const variant of ['', '.mt']) {
    const manifest = JSON.parse(files.get('self-extract-manifest'+variant+'.json'));
    for (const [suffix, name] of [['','source'],['.self-extract','output']]) {
      const data = files.get('reverse-clip-'+tag+variant+suffix+'.html');
      assert.equal(hash(data), manifest[name].sha256);
    }
    assert.equal(JSON.parse(files.get('dependency-manifest'+variant+'.json')).app.version, version);
  }
  assert.throws(()=>verify(dir,'b'.repeat(64)));
  const html = 'reverse-clip-'+tag+'.html';
  writeFileSync(join(dir,html), 'corrupted');
  assert.throws(()=>verify(dir,digest));
  writeFileSync(join(dir,html), files.get(html));
  writeFileSync(join(dir,'extra.html'), 'extra');
  assert.throws(()=>verify(dir,digest));
});

// All HTTP goes to this in-memory implementation, including authenticated byte downloads.
function github() {
  const state = {writes:[], assets:new Map()};
  const api = 'https://api.github.com/repos/' + repo;
  const uploads = 'https://uploads.github.com/repos/' + repo;
  const json = (data,status=200) => Response.json(data,{status});
  const getRelease = () => ({...state.release,assets:[...state.assets].map(([name,b],i) =>
    ({id:i+1,name,state:'uploaded',size:b.length})).concat(state.stub?[state.stub]:[])});
  state.request = async (url, options) => {
    const {method='GET',headers,body} = options;
    assert.equal(headers.Authorization, 'Bearer dummy');
    if (method !== 'GET') state.writes.push(method+' '+url);
    if (url === api+'/git/ref/tags/'+tag) {
      if (state.forbidden) return json({},403);
      return state.tag ? json({ref:'refs/tags/'+tag,object:state.tag}) : json({},404);
    }
    if (url === api+'/git/tags/'+sha) return json({object:{type:'commit',sha}});
    if (url === api+'/git/refs') {
      assert.equal(method,'POST');
      assert.deepEqual(JSON.parse(body),{ref:'refs/tags/'+tag,sha});
      state.tag = {type:'commit',sha};
      return json({},201);
    }
    if (url.startsWith(api+'/releases?')) return json(state.release?[getRelease()]:[]);
    if (url === api+'/releases') {
      assert.equal(method,'POST');
      state.release = {id:42,...JSON.parse(body)};
      assert.equal(state.release.target_commitish,sha);
      assert.equal(state.release.tag_name,tag);
      assert.equal(state.release.draft,true);
      return json(getRelease(),201);
    }
    if (url.startsWith(uploads+'/releases/42/assets?')) {
      assert.equal(method,'POST');
      const name = new URL(url).searchParams.get('name');
      if (state.failAt === state.assets.size) {
        if (!state.leaveStub) return json({},503);
        state.stub = {id:99,name,state:'starter',size:0};
        return json({},502);
      }
      assert.notEqual(name,state.stub?.name);
      assert.ok(state.release.draft && !state.assets.has(name));
      state.assets.set(name,Buffer.from(body));
      return json({},201);
    }
    if (method==='DELETE') {
      assert.equal(url,api+'/releases/assets/99');
      assert.ok(state.release.draft && state.stub?.state==='starter' && !state.stub.size);
      state.stub=null;
      return new Response(null,{status:204});
    }
    if (url.startsWith(api+'/releases/assets/')) {
      assert.equal(headers.Accept,'application/octet-stream');
      const index = Number(url.split('/').at(-1))-1;
      state.downloads = (state.downloads||0)+1;
      return new Response(state.corrupt?'bad':[...state.assets.values()][index]);
    }
    if (url === api+'/releases/42') {
      if (state.stub && state.uploadFinished) state.stub.state = 'uploaded';
      if (method === 'PATCH') {
        assert.equal(state.release.draft,true);
        assert.equal(JSON.parse(body).draft,false);
        assert.ok(state.downloads >= 12);
        assert.equal(state.assets.size,12);
        state.release.draft = false;
      }
      return json(getRelease());
    }
    throw Error('Unexpected route '+method+' '+url);
  };
  return state;
}

test('partial draft resumes without clobber and a published rerun changes nothing', async t => {
  const {dir,digest} = fixture(t), mock = github();
  const run = () => publish(dir,digest,env,mock.request);
  mock.failAt = 3;
  await assert.rejects(run,/503/);
  assert.equal(mock.assets.size,3);
  assert.ok(mock.release.draft);
  mock.failAt = null;
  await run();
  assert.equal(mock.release.draft,false);
  const writes = mock.writes.length;
  await run();
  assert.equal(mock.writes.length,writes);
  mock.assets.set('LICENSE',Buffer.from('tampered'));
  await assert.rejects(run);
  assert.equal(mock.writes.length,writes);
});

test('foreign targets, unauthorised events, API errors and broken bytes never publish', async t => {
  const {dir,digest} = fixture(t);
  for (const changes of [{GITHUB_REF:'refs/heads/other'},{GITHUB_EVENT_NAME:'pull_request'},
                         {GITHUB_REPOSITORY:'someone/fork'},{GH_TOKEN:''}]) {
    const mock=github();
    await assert.rejects(()=>publish(dir,digest,{...env,...changes},mock.request));
    assert.deepEqual(mock.writes,[]);
  }
  for (const state of [{forbidden:true},{tag:{type:'commit',sha:'b'.repeat(40)}},
                       {release:{id:42,draft:true,tag_name:tag,name:'foreign'}},
                       {tag:{type:'commit',sha},release:{id:42,draft:true,tag_name:tag,name:'foreign'}}]) {
    const mock=Object.assign(github(),state);
    await assert.rejects(()=>publish(dir,digest,env,mock.request));
    assert.deepEqual(mock.writes,[]);
  }
  const mock=github();
  mock.tag={type:'tag',sha};
  mock.corrupt=true;
  await assert.rejects(()=>publish(dir,digest,env,mock.request));
  assert.ok(mock.release.draft);
  assert.ok(!mock.writes.some(s=>s.startsWith('PATCH')));
});

test('HTTP 502: recover only a rechecked empty starter on the matching unpublished draft', async t => {
  const {dir,digest} = fixture(t), mock = github();
  const run = () => publish(dir,digest,env,mock.request);
  Object.assign(mock,{failAt:2,leaveStub:true});
  await assert.rejects(run,/502/);
  mock.failAt = null;
  const writes = mock.writes.length;
  const stub = {...mock.stub};
  for (const changed of [{name:'unrelated'},{size:1},{state:'uploaded'}]) {
    mock.stub = {...stub,...changed};
    await assert.rejects(run);
  }
  mock.stub = {...stub};
  mock.release.draft=false;
  await assert.rejects(run);
  mock.release.draft=true;
  mock.corrupt=true;
  await assert.rejects(run);
  mock.corrupt=false;
  mock.uploadFinished=true;
  await assert.rejects(run);
  assert.equal(mock.writes.length,writes);
  mock.uploadFinished=false;
  mock.stub = {...stub};
  await run();
  assert.equal(mock.release.draft,false);
  assert.equal(mock.writes.filter(s=>s.startsWith('DELETE')).length,1);
});
