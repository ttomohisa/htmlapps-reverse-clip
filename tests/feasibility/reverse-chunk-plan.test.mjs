import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Test the SAME pure planner that the standalone HTML executes.
const html = readFileSync(new URL('../../src/index.template.html',import.meta.url),'utf8');
const lo=html.indexOf('function planReverseFrames(');
const hi=html.indexOf('function outputDimensions(',lo);
assert.ok(lo>0 && hi>lo,'Missing app timeline planner');
const plan=runInNewContext(html.slice(lo,hi)+'\nplanReverseFrames',{},{timeout:1000});

function validate(start,end,fps=15,cap=2*fps){
  const p=plan(start,end,fps,cap);
  let count=0,cursor=p.selectedEnd;
  for(const segment of p.segments){
    assert.ok(segment.frames>=3 && segment.frames<=cap,
      'unsafe join: '+p.segments.map(s=>s.frames).join(', '));
    assert.ok(Math.abs(segment.start+segment.duration-cursor)<0.00001);
    cursor=segment.start;
    count+=segment.frames;
  }
  assert.ok(Math.abs(cursor-p.selectedStart)<0.00001);
  assert.equal(count,p.frameCount);
  assert.ok(Math.abs(p.expectedDuration-count/fps)<1e-10);
  assert.ok(Math.abs(p.selectedStart-start)<=.5/fps+.00001);
  assert.ok(Math.abs(p.selectedEnd-end)<=.5/fps+.00001);
  return p;
}
test('Android picker stage and Worker read recovery remain part of the app',()=>{
  assert.ok(html.includes('function prepareMobileInput(file)'));
  assert.ok(html.includes('function attachSourcePreview(blob)'));
  assert.ok(html.includes('function copySelectedFile(file, generation)'));
  assert.ok(html.includes('function isWorkerFileReadError(error)'));
});
test('single 1s segment remains supported',()=>{
  const p=validate(0,1);
  assert.equal(p.segments.length,1);
  assert.equal(p.frameCount,15);
});
test('5s splits at 2s boundaries, in reverse chronology',()=>{
  const p=validate(0,5);
  assert.equal(p.frameCount,75);
  assert.equal(p.segments.length,3);
  assert.deepEqual(Array.from(p.segments,s=>s.frames),[15,30,30]);
  assert.ok(p.segments[0].start>p.segments[1].start);
});
test('reverse keeps both rounded 2.1s windows and longer tails safe for H.264 joins',()=>{
  for(const [start,end,count] of [[0,2.1,32],[.1,2.2,31],[.1,4.2,61],[0,6.1,92],[0,8.1,122]]){
    const p=validate(start,end);
    assert.equal(p.frameCount,count);
    assert.equal(p.segments.length,Math.ceil(count/30));
  }
});
test('all reverse frame counts fit the same number of memory-bounded chunks',()=>{
  // 15fps: 16..29 frames for large 1080p-class outputs, otherwise 30.
  // 30fps: the allowed <=720px preset fits the full 60-frame cap.
  for(const fps of [15,30]){
    for(let cap=fps===15?16:60;cap<=2*fps;cap++){
      const maxSeconds=cap<30 || fps===30 ? 5 : 10;
      for(let n=Math.ceil(fps/2);n<=maxSeconds*fps;n++){
        const p=validate(0,n/fps,fps,cap);
        assert.equal(p.frameCount,n);
        assert.equal(p.segments.length,Math.ceil(n/cap));
      }
    }
  }
});
test('10s uses exactly five 2-second reverse-chronological segments',()=>{
  const p=validate(0,10);
  assert.equal(p.frameCount,150);
  assert.equal(p.segments.length,5);
  assert.deepEqual(Array.from(p.segments,s=>s.frames),[30,30,30,30,30]);
  assert.equal(p.segments[0].start,8);
});
test('9.9s snaps to 149 encoded frames across five segments',()=>{
  const p=validate(0,9.9);
  assert.equal(p.frameCount,149);
  assert.deepEqual(Array.from(p.segments,s=>s.frames),[29,30,30,30,30]);
});
test('non-zero starting time can reverse a ten-second window',()=>{
  const p=validate(2.5,12.5);
  assert.equal(p.frameCount,150);
  assert.ok(Math.abs(p.segments[0].start - 10.533333) < 0.00001); // 2.5s snaps up to frame 38/15
});
test('every tenths-of-a-second duration yields contiguous safe boundaries',()=>{
  for(let i=5;i<=100;i++){
    const duration=i/10;
    const p=validate(.1,.1+duration);
    assert.ok(p.segments.length<=8);
  }
});
test('app passes expected frame counts to segment and join runners',()=>{
  assert.ok(html.includes("'--frames',String(chunk.frames)"));
  assert.ok(html.includes("'--expected-frames',String(plan.frameCount)"));
});
test('non-frame aligned bounds remain contiguous after rounding',()=>{
  const p=validate(.1,4.93);
  assert.ok(p.segments.length>=2&&p.segments.length<=3);
});
test('minimum 0.5-second range is accepted',()=>validate(0,.5));
test('invalid bounds are rejected',()=>{
  for(const [a,b] of [[-.1,.9],[0,.3],[0,10.1],[NaN,1],[0,Infinity]])
    assert.throws(()=>plan(a,b,15),/Select 0\.5/);
});


// The actual generated UI must not let stale jobs keep a newly initialized
// runner alive after abort/source switch, or dispose the subsequent job.
test('a late WASM runner belongs to its original conversion and is always disposed',()=>{
  assert.ok(html.includes('const isCurrentJob=()=>job===conversionEpoch'));
  assert.ok(html.includes('jobRunner=runner;'));
  assert.ok(html.includes('if(!isCurrentJob())return;\n          conversionRunner=runner;'));
  assert.ok(html.includes('if(conversionRunner===jobRunner)conversionRunner=null;'));
  assert.ok(html.includes("controller.signal.addEventListener('abort',onAbort,{once:true})"));
});

test('v0.6 720p and 1080p limits have independent explicit settings',()=>{
  for(const marker of ['value="1280" data-i18n="qualityHdPilot"',
    'value="1920" data-i18n="qualityFullHdPilot"',
    'const highTooLong=fullHd && duration>5',
    'rangeFullHdPilotTooLong',
    'chunkFrameLimit(dims.width,dims.height,OUTPUT_FPS)',
    'mib <= 48',
    'shortEdge=edge===1280?720:edge===1920?1080:edge'])
    assert.ok(html.includes(marker),marker);
});

test('an output owns only its immutable MP4 bytes, not mutable WASM views',async()=>{
  const from=html.indexOf('function mp4Blob('),to=html.indexOf('async function checkVideoPreview(',from);
  assert.ok(from>0 && to>from);
  const wrap=runInNewContext(html.slice(from,to)+'\nmp4Blob',{Blob});
  const storage=new Uint8Array(1024);
  const bytes=storage.subarray(32,800);
  assert.throws(()=>wrap(bytes),/MP4/);
  bytes.set([102,116,121,112],4); // ftyp
  assert.throws(()=>wrap(bytes.subarray(0,16)),/MP4/);
  const blob=wrap(bytes);
  storage.fill(0);
  assert.equal(blob.size,768);
  assert.equal(await blob.slice(4,8).text(),'ftyp');
});

test('only the same source generation and snapped video plan have the same key',()=>{
  const from=html.indexOf('function videoPlanKey('),to=html.indexOf('function mp4Blob(',from);
  assert.ok(from>0 && to>from);
  const key=runInNewContext(html.slice(from,to)+'\nvideoPlanKey');
  const capture=({generation=3,start=0,end=1,mode='reverse',width=360,height=202,fps=15,quality='360'}={})=>
    key(generation,{...plan(start,end,fps),mode},{width,height},fps,quality);
  assert.equal(capture(),capture({start:.01,end:1.01}));
  for(const changed of [{generation:4},{start:.1},{end:1.1},{start:.2,end:1.2},
    {mode:'pingpong'},{width:358},{height:200},{fps:30},{quality:'720'}]){
    assert.notEqual(capture(),capture(changed),JSON.stringify(changed));
  }
});

// Run the production segment retry policy with the same errors the embedded
// runtime sends across the worker boundary. Its message includes recent logs.
function segmentHarness({variant='single-thread',failures=[],duration=15,invalidate=false}={}){
  const start=html.indexOf('let segmentRetried=false;');
  const stop=html.indexOf('async function encodeVideo()',start);
  assert.ok(start>=0&&stop>start,'Missing bounded segment recovery');
  const calls=[],status={textContent:''},pending=[...failures];
  let ms=0,current=true;
  const run=runInNewContext(html.slice(start,stop)+'\nrunEncodedSegment',{
    RUNTIME_VARIANT:variant,performance:{now:()=>ms},isCurrentJob:()=>current,
    $:id=>{assert.equal(id,'#reverseStatus');return status;},translate:key=>key,
    runFromSource:async command=>{
      calls.push(command);
      ms+=duration;
      if(invalidate)current=false;
      const fault=pending.shift();
      if(fault)throw fault;
      return command;
    }
  });
  return {calls,status,run};
}
function segmentTrap(){
  return Object.assign(new Error("access to a null reference (evaluating 'entryFunction(argc,argv)')\nRecent FFmpeg log:\n[stderr] Duration: 00:00:02.00"),{name:'RuntimeError'});
}
test('retries just the failed ST segment once without repeating earlier work',async()=>{
  const env=segmentHarness({failures:[null,segmentTrap(),null,segmentTrap()]});
  const a={index:1},b={index:2},c={index:3};
  assert.equal(await env.run(a),a);
  assert.equal(await env.run(b),b);
  assert.equal(env.status.textContent,'reverseSegmentRetry');
  await assert.rejects(env.run(c),/null reference/);
  assert.deepEqual(env.calls,[a,b,b,c]);
  assert.equal(env.calls[1],env.calls[2]);
  assert.equal((html.match(/await runEncodedSegment\(/g)||[]).length,2);
  assert.ok(html.includes('const part=await runEncodedSegment('));
});
test('one early ST audio interruption repeats only the requested audio with its own status',async()=>{
  const env=segmentHarness({failures:[null,segmentTrap(),null]});
  const video={index:0},audio={args:['--audio-segment','--direction','reverse']};
  assert.equal(await env.run(video),video);
  assert.equal(await env.run(audio,'reverseAudioRetry'),audio);
  assert.equal(env.status.textContent,'reverseAudioRetry');
  assert.deepEqual(env.calls,[video,audio,audio]);
  assert.equal(env.calls[1],env.calls[2]);
});
test('video and audio share a single automatic restart for the export',async()=>{
  const env=segmentHarness({failures:[segmentTrap(),null,segmentTrap()]});
  assert.equal(await env.run('video'),'video');
  await assert.rejects(env.run('audio','reverseAudioRetry'),/null reference/);
  assert.deepEqual(env.calls,['video','video','audio']);
});
test('a failed audio retry propagates the failure instead of returning a silent substitute',async()=>{
  const env=segmentHarness({failures:[segmentTrap(),segmentTrap()]});
  await assert.rejects(env.run('audio','reverseAudioRetry'),/null reference/);
  assert.deepEqual(env.calls,['audio','audio']);
});
test('only segment encoding uses the bounded retry, never joining or track verification',()=>{
  assert.ok(html.includes('const encoded=await runEncodedSegment('));
  assert.match(html,/onProgress:p=>setJobProgress\(videoStages,p,'audioEncoding',\{\}\)\s+\}\),'reverseAudioRetry'\)/);
  assert.ok(html.includes('const mixed=await runner.run('));
  assert.ok(html.includes('const track=await inspectAudioTrack('));
});
test('a repeated trap fails, without publishing an incomplete MP4',async()=>{
  const env=segmentHarness({failures:[segmentTrap(),segmentTrap()]});
  await assert.rejects(env.run('one'),/null reference/);
  assert.deepEqual(env.calls,['one','one']);
});
for(const [name,options]of[
  ['retired job',{invalidate:true}],
  ['MT job',{variant:'multi-thread'}],
  ['late failure',{duration:10001}],
  ['matching text in an ordinary error',{failures:[new Error('access to a null reference')]}],
  ['message only in the log',{failures:[Object.assign(new Error('decode failed\nRecent FFmpeg log:\naccess to a null reference'),{name:'RuntimeError'})]}],
  ['other Wasm failure',{failures:[new WebAssembly.RuntimeError('unrelated failure')]}],
  ['abort',{failures:[Object.assign(new Error('cancelled'),{name:'AbortError'})]}],
  ['read error',{failures:[Object.assign(new Error('read failed'),{name:'NotReadableError'})]}]
])test('no segment restart for '+name,async()=>{
  const env=segmentHarness({failures:[segmentTrap()],...options});
  await assert.rejects(env.run('segment'));
  assert.equal(env.status.textContent,'');
  assert.equal(env.calls.length,1);
  const audio=segmentHarness({failures:[segmentTrap()],...options});
  await assert.rejects(audio.run('audio','reverseAudioRetry'));
  assert.equal(audio.status.textContent,'');
  assert.equal(audio.calls.length,1);
});
