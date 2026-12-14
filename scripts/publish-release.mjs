// Publication is invoked only by a version increase on the trusted main branch.
import assert from 'node:assert/strict';
import {notes, tag, verify} from './release-assets.mjs';

export async function publish(dir, digest, env, request = fetch) {
  const {GITHUB_REPOSITORY:repo, GITHUB_SHA:sha, GH_TOKEN:token} = env;
  assert.equal(repo,'ttomohisa/htmlapps-reverse-clip');
  assert.equal(env.GITHUB_EVENT_NAME,'push');
  assert.equal(env.GITHUB_REF,'refs/heads/main');
  assert.match(sha,/^[0-9a-f]{40}$/);
  assert.ok(token,'Missing release credential');
  const files = verify(dir,digest);

  async function api(path,method='GET',data=null,{missing=false,download=false}={}) {
    const upload = Buffer.isBuffer(data);
    const origin = upload ? 'https://uploads.github.com' : 'https://api.github.com';
    const headers = {Authorization:'Bearer '+token,
      Accept:download?'application/octet-stream':'application/vnd.github+json'};
    if (data) headers['Content-Type'] = upload?'application/octet-stream':'application/json';
    const response = await request(origin+'/repos/'+repo+path,{
      headers,method,body:upload ? data : data ? JSON.stringify(data) : undefined,
      redirect:download?'follow':'error'
    });
    if (missing && response.status===404) return null;
    if (!response.ok) throw Error(method+' '+path+' failed: HTTP '+response.status);
    if (method === 'DELETE') { assert.equal(response.status,204); return; }
    return download ? Buffer.from(await response.arrayBuffer()) : response.json();
  }

  async function checkTag(missing=false) {
    const ref = await api('/git/ref/tags/'+tag,'GET',null,{missing});
    if (!ref) {
      assert.ok(missing,'Missing release tag');
      return false;
    }
    assert.equal(ref.ref,'refs/tags/'+tag);
    let object = ref.object;
    if (object.type==='tag') object = (await api('/git/tags/'+object.sha)).object;
    assert.equal(object.type,'commit');
    assert.equal(object.sha,sha,'Refusing to move an existing tag');
    return true;
  }

  // GET by tag omits drafts. List with the write token so a retry cannot
  // accidentally create a second release or overwrite an unrelated draft.
  const matches = [];
  for (let page=1;;page++) {
    const releases = await api('/releases?per_page=100&page='+page);
    matches.push(...releases.filter(r=>r.tag_name===tag));
    if (releases.length<100) break;
  }
  assert.ok(matches.length<=1,'Ambiguous release identity');
  const name = 'Reverse Clip '+tag;
  const body = files.get(notes).toString().trim()+'\n\nSource: https://github.com/'+repo+'/commit/'+sha;
  let release = matches[0];
  if (!await checkTag(true)) {
    assert.ok(!release,'Release exists without its original tag');
    await api('/git/refs','POST',{ref:'refs/tags/'+tag,sha});
    await checkTag();
  }
  if (!release) {
    release = await api('/releases','POST',{
      tag_name:tag,target_commitish:sha,name,body,draft:true,make_latest:'false'
    });
  }

  const id = release.id;
  function checkIdentity(current) {
    assert.equal(current.id,id);
    assert.equal(current.tag_name,tag);
    assert.equal(current.name,name,'Unexpected release title');
    assert.equal(current.body.replaceAll('\r\n','\n').trim(),body,'Unexpected release notes or commit');
    assert.equal(typeof current.draft,'boolean');
    assert.ok(!current.prerelease);
  }
  async function validate(current) {
    checkIdentity(current);
    const missing = new Set(files.keys()), interrupted = [];
    for (const asset of current.assets) {
      assert.ok(missing.delete(asset.name),'Unexpected or duplicate asset '+asset.name);
      if (current.draft && asset.state==='starter' && asset.size===0) {
        interrupted.push(asset);
        continue;
      }
      assert.equal(asset.state,'uploaded');
      const data = await api('/releases/assets/'+asset.id,'GET',null,{download:true});
      assert.ok(data.equals(files.get(asset.name)),'Remote asset differs: '+asset.name);
    }
    for (const stub of interrupted) missing.add(stub.name);
    return {missing,interrupted};
  }

  const path = '/releases/'+id;
  const {missing,interrupted} = await validate(release);
  // Upload HTTP 502 can leave an empty starter. Recheck the exact draft
  // and placeholder immediately before removal, never an uploaded asset.
  for (const stub of interrupted) {
    await checkTag();
    const latest = await api(path);
    checkIdentity(latest);
    assert.ok(latest.draft && Number.isSafeInteger(stub.id) && stub.id>0);
    const asset = latest.assets.find(item=>item.id===stub.id);
    assert.ok(asset && asset.name===stub.name && asset.state==='starter' && asset.size===0,
      'Aborted upload changed, refusing to remove it');
    await api('/releases/assets/'+stub.id,'DELETE');
  }
  if (missing.size) {
    assert.ok(release.draft,'An existing public release is incomplete; never modify it');
    for (const file of missing)
      await api(path+'/assets?name='+encodeURIComponent(file),'POST',files.get(file));
    release = await api(path);
    assert.equal((await validate(release)).missing.size,0,'Missing upload');
  }
  if (release.draft) {
    await checkTag();
    release = await api(path,'PATCH',{draft:false,make_latest:'legacy'});
  }
  assert.equal(release.draft,false);
  await checkTag();
  console.log('Verified '+tag+' at '+sha+' ('+files.size+' files)');
}

if (import.meta.main) await publish('release-dist',process.env.RELEASE_DIGEST,process.env);
