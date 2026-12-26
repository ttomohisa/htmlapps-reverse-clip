import test from 'node:test';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const html=read('src/index.template.html');
const builder=read('build-standalone.ps1');
const lock=JSON.parse(read('reverse-runtime.lock.json'));
const cfg=JSON.parse(read('app.config.json'));

test('v1 retains pinned AAC support with safe disabled initial selection',()=>{
  assert.equal(cfg.build.blockRuntimeNetwork, true);
  assert.ok(html.includes('id="audioInput" disabled'));
  assert.ok(html.includes('id="audioReverseOption" value="reverse"'));
  assert.ok(html.includes("const AUDIO_MUX_ENABLED = __AUDIO_MUX_ENABLED__"));
  assert.ok(builder.includes("$audioMuxEnabled = $reverseFeatures -contains 'audio-mux'"));
  assert.ok(builder.includes('"__AUDIO_MUX_ENABLED__"'));
  assert.equal(Array.isArray(lock.features)&&lock.features.includes('audio-mux'),
    Boolean(lock.features?.includes('audio-mux')),'audio capability must be explicitly locked');
});
test('audio selection never silently changes silent-only output or retains stale output',()=>{
  assert.ok(html.includes("$('#audioInput').value='none'"));
  assert.ok(html.includes("$('#audioInput').addEventListener('change',onAudioModeChanged)"));
  assert.ok(html.includes('function onAudioModeChanged()'));
  assert.ok(html.includes('state.audioPresent=null'));
  assert.ok(html.includes('state.audioChecked=false'));
  assert.ok(html.includes("showToast(translate('audioUnavailable'));return;"));
  assert.ok(html.includes("fps:OUTPUT_FPS,audio:wantsAudio?'reverse':'none'"));
  assert.ok(html.includes("'--audio-segment'"));
  assert.ok(html.includes("'--mux-audio'"));
  assert.ok(html.includes('function inspectSourceAudio()'));
});
test('bilingual audio status text avoids falsely promising final functionality',()=>{
  for(const s of ['音声なし（既定）','音声も逆再生','音声トラックを確認しています',
    'No audio (default)','Reverse audio too','Checking the source audio track'])
    assert.ok(html.includes(s),s);
});

async function inspectFixture({size=8,failure,replace=false,cancel=false}={}){
  let reads=0,disposed=0;
  const file={size,type:'video/mp4',async arrayBuffer(){
    reads++;
    if(replace)state.generation++;
    if(cancel)state.audioInspectController.abort();
    return new ArrayBuffer(8);
  }};
  const state={ready:true,generation:1,file};
  const input=[];
  const runner={
    async run({files}){
      input.push(files[0]);
      if(files[0].workerfs)throw failure||new DOMException('The I/O read operation failed.','NotReadableError');
      const data=new TextEncoder().encode('{"audio":{"codec":"aac","channels":2}}');
      return {exitCode:0,files:[{data}]};
    },
    dispose(){disposed++;}
  };
  const section=(from,to)=>{
    const first=html.indexOf(from),last=html.indexOf(to,first);
    assert.ok(first>0&&last>first);
    return html.slice(first,last);
  };
  const inspect=runInNewContext([
    section('async function copySelectedFile(', 'function plausibleVideoContainer('),
    section('function isWorkerFileReadError(', 'function hasPreviousResult('),
    section('async function inspectAudioTrack(', "video.addEventListener('loadedmetadata'"),
    'inspectSourceAudio'
  ].join('\n'),{
    AbortController,Blob,TextDecoder,state,AUDIO_MUX_ENABLED:true,RUNTIME_VARIANT:'single-thread',
    INPUT_MEMORY_LIMIT:64*1024*1024,
    window:{BrowserFFmpeg:{loadEmbedded:async()=>runner},StandaloneAssets:{textAsync:()=>'',bytesAsync:()=>new Uint8Array()}},
    sourceIsCurrent:(f,n)=>state.file===f&&state.generation===n,updateModeUi(){},rangeInfo(){}
  });
  await inspect();
  return {state,input,reads,disposed};
}

test('offline audio inspection retries a Worker read failure once using the bounded local copy',async()=>{
  const {state,input,reads,disposed}=await inspectFixture();
  assert.equal(reads,1);
  assert.equal(disposed,1);
  assert.deepEqual(input.map(f=>f.workerfs),[true,false]);
  assert.equal(state.copiedInput,input[1].data);
  assert.equal(state.copiedInput.size,8);
  assert.equal(state.audioPresent,true);
  assert.equal(state.audioCodec,'aac');
  assert.equal(state.inputTransport,'memory');
});

test('do not copy large inputs or retry an unrelated audio failure',async()=>{
  for(const opts of [{size:64*1024*1024+1},{failure:new Error('Codec unavailable')}]){
    const {state,input,reads,disposed}=await inspectFixture(opts);
    assert.equal(reads,0);
    assert.equal(input.length,1);
    assert.equal(state.audioPresent,false);
    assert.equal(disposed,1);
  }
});

test('a replacement or cancellation while copying cannot revive the old audio selection',async()=>{
  for(const opts of [{replace:true},{cancel:true}]){
    const {state,input,reads,disposed}=await inspectFixture(opts);
    assert.equal(reads,1);
    assert.equal(input.length,1);
    assert.equal(state.copiedInput,undefined);
    assert.equal(state.audioPresent,null);
    assert.equal(disposed,1);
  }
});
