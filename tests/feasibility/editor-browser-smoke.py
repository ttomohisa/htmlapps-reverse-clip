"""Real ST/MT editor, draft and 30fps integration. Synthetic media only."""
import json, os, subprocess, tempfile, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT),**k)
 def log_message(self,*a):pass
 def end_headers(self):
  self.send_header('Cross-Origin-Opener-Policy','same-origin');self.send_header('Cross-Origin-Embedder-Policy','require-corp');super().end_headers()
def probe(path):
 return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))['streams']
def check_early_cancel(page, source):
    """Control only the initial audio check; the normal edit flow uses real WASM."""
    page.evaluate("""() => {
      window.probes = 0;
      window.BrowserFFmpeg = {
        loadEmbedded: async () => ({
          dispose() {},
          async run({args, signal}) {
            if (args[0] !== '--inspect-audio') throw Error('unexpected render');
            if (++window.probes === 1)
              await new Promise(resolve => signal.addEventListener('abort', resolve, {once:true}));
            return {exitCode:0, files:[{data:new TextEncoder().encode(
              JSON.stringify({audio:{codec:'aac', channels:2}}))}]};
          }
        })
      };
    }""")
    page.locator('#sourceInput').set_input_files(source)
    page.wait_for_function('() => window.probes === 1')
    # Start and cancel a silent render in one tick, before WASM is ready.
    def cancel():
        return page.evaluate("""() => {
          const byId = id => document.getElementById(id);
          byId('reverseButton').click();
          const locked = ['pickButton','captureButton','fileFallbackButton'].every(id => byId(id).disabled);
          for (const count of [1, 2]) {
            const transfer = new DataTransfer();
            for (let i=0; i<count; i++)
              transfer.items.add(new File(['bad'], 'drop.mp4', {type:'video/mp4'}));
            byId('dropZone').dispatchEvent(new DragEvent('drop', {dataTransfer:transfer, cancelable:true}));
          }
          const running = !byId('cancelReverseButton').hidden;
          byId('cancelReverseButton').click();
          return {locked, running, source:byId('sourceName').textContent};
        }""")
    expected = {'locked':True, 'running':True, 'source':source.name}
    first = cancel()
    assert first == expected, first
    page.wait_for_function("() => window.probes === 2 && !document.querySelector('#audioInput').disabled", timeout=5000)
    assert page.locator('#audioInput').input_value() == 'none'
    assert page.locator('#audioInput').get_attribute('aria-describedby') == 'audioNotice'
    assert page.locator('#cancelReverseButton').is_hidden() and page.locator('#resultArea').is_hidden()
    assert '中止' in page.locator('#reverseStatus').inner_text()
    assert page.locator('#pickButton').is_enabled()
    assert cancel() == expected
    assert page.evaluate("() => window.probes === 2 && !document.querySelector('#audioInput').disabled")
    print('[PASS] Mid-encode controls and drops protected; early cancel restores audio detection once', flush=True)

def check_restore(page, source, tmp):
    """Only the last complete MP4 is recoverable, with its own original settings."""
    loc = page.locator
    page.set_viewport_size({'width':320, 'height':640})
    page.reload()
    loc('#sourceInput').set_input_files(source)
    page.wait_for_function("() => !document.querySelector('#audioInput').disabled", timeout=60000)
    restore = loc('#restoreResultButton')
    assert restore.is_hidden()
    loc('#rangeStart').fill('0.1')
    loc('#rangeEnd').fill('1.3')
    loc('#modePingpongButton').click()
    loc('#qualityInput').select_option('720')
    loc('#fpsInput').select_option('15')
    loc('#audioInput').select_option('reverse')
    loc('#reverseButton').click()
    loc('#saveReverseButton').wait_for(timeout=120000)
    loc('#loopResultInput').check()
    loc('#reverseFilename').fill('前の動画')
    with page.expect_download() as before:
        loc('#saveReverseButton').click()
    original = before.value.path().read_bytes()
    assert before.value.suggested_filename == '前の動画.mp4'
    assert 'AAC' in loc('#resultInfo').inner_text()
    page.evaluate("""() => {
        const runtime = window.BrowserFFmpeg;
        window.loads = 0;
        window.BrowserFFmpeg = {...runtime, loadEmbedded(...args) {
            ++window.loads;
            if (window.failNext) throw new Error('Simulated runtime failure');
            return runtime.loadEmbedded(...args);
        }};
        window.released = [];
        const revoke = URL.revokeObjectURL;
        URL.revokeObjectURL = url => { window.released.push(url); revoke.call(URL, url); };
    }""")
    loc('#flowBackToEditButton').click()
    loc('#rangeEnd').fill('1.2')
    assert restore.is_visible(), 'a 0.1s edit lost the last completed video'
    assert before.value.url in page.evaluate('window.released')
    assert not loc('#resultVideo').get_attribute('src')
    assert loc('#flowResultButton').is_disabled() and loc('#saveReverseButton').is_disabled()
    assert loc('#shareResultButton').is_disabled()
    assert all(term in restore.inner_text() for term in ['1.3', '往復', '640×360', '15fps', '音声あり'])
    assert restore.bounding_box()['height'] >= 44
    loc('#modeReverseButton').click()
    loc('#rangeStart').fill('0')
    loc('#fpsInput').select_option('30')
    loc('#audioInput').select_option('none')
    loc('#qualityInput').select_option('360')
    # Neither an interrupted render nor a failure replaces the verified MP4.
    page.evaluate("""() => {
        document.querySelector('#reverseButton').click();
        if (!document.querySelector('#restoreResultButton').hidden) throw Error('restore during render');
        document.querySelector('#cancelReverseButton').click();
    }""")
    assert restore.is_visible() and loc('#resultArea').is_hidden()
    page.evaluate('window.failNext = true')
    loc('#reverseButton').click()
    loc('#reverseErrorDetails').wait_for()
    assert restore.is_visible() and loc('#flowResultButton').is_disabled()
    loads = page.evaluate('window.loads')
    loc('#languageButton').click()
    assert 'Restore' in restore.inner_text() and 'Ping-pong' in restore.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    restore.press('Enter')
    loc('#saveReverseButton').wait_for()
    page.wait_for_function("() => document.querySelector('#resultVideo').readyState >= 1")
    assert loc('#workspaceTitle').evaluate("e => document.activeElement === e")
    assert page.evaluate('window.loads') == loads
    assert loc('#reverseErrorDetails').is_hidden() and loc('#draftNotice').is_hidden()
    assert loc('#resultVideo').evaluate('v => v.videoWidth === 640 && v.loop && v.paused')
    assert loc('#modePingpongButton').get_attribute('aria-pressed') == 'true'
    assert loc('#loopResultInput').is_checked()
    assert 'AAC' in loc('#resultInfo').inner_text() and '15fps' in loc('#resultDimensions').inner_text()
    assert loc('#shareResultButton').is_enabled()
    for field, value in [('rangeStart','0.1'), ('rangeEnd','1.3'), ('qualityInput','720'),
                         ('fpsInput','15'), ('audioInput','reverse'), ('reverseFilename','前の動画')]:
        assert loc('#'+field).input_value() == value, field
    with page.expect_download() as restored:
        loc('#saveReverseButton').click()
    assert restored.value.suggested_filename == before.value.suggested_filename
    assert restored.value.path().read_bytes() == original
    page.evaluate('window.failNext = false')
    # A different draft cannot replace the final or become saveable.
    loc('#flowBackToEditButton').click()
    loc('#rangeEnd').fill('1.2')
    loc('#draftButton').click()
    loc('#createFinalButton').wait_for(timeout=120000)
    assert loc('#saveReverseButton').is_hidden() and loc('#shareResultButton').is_hidden()
    loc('#flowBackToEditButton').click()
    page.set_viewport_size({'width':1360, 'height':900})
    assert restore.is_visible()
    restore.click()
    assert loc('#resultTitle').evaluate("e => document.activeElement === e")
    assert loc('#rangeEnd').input_value() == '1.3'
    assert restored.value.url in page.evaluate('window.released')
    # The next verified final supersedes the old one, even before download.
    loc('#modeReverseButton').click()
    loc('#rangeEnd').fill('1.1')
    loc('#audioInput').select_option('none')
    loc('#reverseButton').click()
    loc('#saveReverseButton').wait_for(timeout=120000)
    loc('#reverseFilename').fill('new-result')
    loc('#rangeEnd').fill('')
    assert restore.is_visible() and loc('#reverseButton').is_disabled()
    loc('#sourceInput').set_input_files(source)
    loc('#appConfirmCancel').click()
    assert restore.is_visible() and loc('#rangeEnd').input_value() == ''
    restore.click()
    assert loc('#rangeEnd').input_value() == '1.1'
    assert loc('#reverseFilename').input_value() == 'new-result'
    assert loc('#audioInput').input_value() == 'none'
    with page.expect_download() as latest:
        loc('#saveReverseButton').click()
    assert latest.value.suggested_filename == 'new-result.mp4'
    latest_file = tmp/'new-result.mp4'
    latest.value.save_as(latest_file)
    latest_streams = probe(latest_file)
    assert len(latest_streams) == 1 and int(latest_streams[0]['nb_frames']) == 15
    loc('#rangeEnd').fill('1.2')
    # Even a replacement with identical name, size and bytes is a new source.
    loc('#sourceInput').set_input_files(source)
    page.wait_for_function("() => !document.querySelector('#audioInput').disabled", timeout=60000)
    assert restore.is_hidden() and loc('#resultArea').is_hidden() and loc('#saveReverseButton').is_disabled()
    assert latest.value.url in page.evaluate('window.released')
    print('[PASS] Restore after edits, cancel, failure and draft; identical MP4, no reload of encoder; source reset', flush=True)


def check_source_keyboard(page, source):
    """Exercise browser focus scrolling after a real load, before any pointer click."""
    page.set_viewport_size({'width':1360, 'height':900})
    page.emulate_media(reduced_motion='reduce')
    page.evaluate("""() => {
        const audio = document.querySelector('#audioInput');
        const observer = new MutationObserver(() => {
            if (audio.disabled) return;
            window.firstEnabledOpacity = getComputedStyle(audio).opacity;
            observer.disconnect();
        });
        observer.observe(audio, {attributes:true, attributeFilter:['disabled']});
    }""")
    page.locator('#sourceInput').set_input_files(source)
    page.wait_for_function("() => document.activeElement.id === 'sourcePreviewHeading'")
    picker = page.locator('#dropZone').get_by_role('heading', level=3)
    expected_action = '動画を変更' if page.locator('html').get_attribute('lang') == 'ja' else 'Change video'
    assert picker.all_inner_texts() == [expected_action]
    for expected in ('captureButton', 'pickButton'):
        page.keyboard.press('Shift+Tab')
        geometry = page.evaluate("""async () => {
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const el = document.activeElement, r = el.getBoundingClientRect();
            return {id:el.id, top:r.top, bottom:r.bottom, height:innerHeight,
                    visible:el.matches(':focus-visible'),
                    header:document.querySelector('header').getBoundingClientRect().bottom,
                    center:el.contains(document.elementFromPoint(r.left+r.width/2, r.top+r.height/2))};
        }""")
        assert geometry['id'] == expected and geometry['visible'] and geometry['center'], geometry
        assert geometry['header'] + 5 <= geometry['top'] < geometry['bottom'] <= geometry['height'] - 5, geometry
    page.wait_for_function("() => window.firstEnabledOpacity !== undefined", timeout=60000)
    assert page.evaluate("window.firstEnabledOpacity") == '1'
    page.emulate_media(reduced_motion='no-preference')
    page.set_viewport_size({'width':390, 'height':844})
    page.reload()


def main():
 with tempfile.TemporaryDirectory() as tmp:
  tmp=Path(tmp); source=tmp/'input.mp4'
  subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','testsrc2=size=640x360:rate=30','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','12','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac',str(source)],check=True)
  server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
  try:
   with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXE','/usr/bin/chromium'),args=['--no-sandbox'])
    for variant in os.getenv('EDITOR_VARIANTS','index.html,index.mt.html').split(','):
     context=browser.new_context(accept_downloads=True,locale='ja-JP',viewport={'width':390,'height':844})
     context.add_init_script("""window.shareCalls=[];window.shareOutcome='cancel';
      Object.defineProperty(navigator,'canShare',{value:({files})=>files?.[0] instanceof File,configurable:true});
      Object.defineProperty(navigator,'share',{value:async ({files})=>{window.shareCalls.push({name:files[0].name,size:files[0].size,type:files[0].type});
       if(window.shareOutcome==='cancel')throw new DOMException('Cancelled','AbortError');
       if(window.shareOutcome==='fail')throw new Error('Test failure');},configurable:true});""")
     page=context.new_page();errors=[];remote=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     page.on('request',lambda r:remote.append(r.url) if r.url.startswith('http') and not r.url.startswith('http://127.0.0.1:') else None)
     page.goto(f'http://127.0.0.1:{server.server_port}/dist/{variant}')
     check_source_keyboard(page, source)
     check_early_cancel(page, source)
     page.reload()
     page.locator('#sourceInput').set_input_files(source)
     page.wait_for_function("() => document.querySelector('#loadStatus').dataset.phase==='ready'")
     page.wait_for_function("() => document.querySelectorAll('#timelineFilmstrip img').length===8",timeout=30000)
     assert not page.locator('#modeInput').is_visible(),'internal select must stay hidden'
     # A failed zoom thumbnail decode must not retain imagery from another scale.
     page.evaluate("""() => { window.originalMediaLoad=HTMLMediaElement.prototype.load;
      HTMLMediaElement.prototype.load=function(){if(this.tagName==='VIDEO' && !this.id){queueMicrotask(()=>this.dispatchEvent(new Event('error')));}else window.originalMediaLoad.call(this);}; }""")
     page.locator('#timelineZoomButton').click()
     page.wait_for_function("() => document.querySelector('#trimPreviewNotice').textContent.includes('サムネイル')")
     assert page.locator('#timelineFilmstrip img').count()==0,'stale thumbnails must be cleared on zoom failure'
     # The selection group and thumbnail status follow language changes in place.
     selection = page.get_by_role('group', name='選択区間', exact=True)
     assert selection.get_by_role('slider', name='開始ハンドル', exact=True).count() == 1
     assert selection.get_by_role('slider', name='終了ハンドル', exact=True).count() == 1
     page.locator('#languageButton').click()
     assert page.get_by_role('group', name='Selection', exact=True).get_by_role('slider').count() == 2
     assert 'Thumbnails unavailable' in page.locator('#trimPreviewNotice').inner_text()
     assert page.locator('#timelineFilmstrip').get_attribute('data-placeholder')=='No thumbnails'
     page.locator('#languageButton').click()
     assert selection.get_by_role('slider').count() == 2
     assert 'サムネイル' in page.locator('#trimPreviewNotice').inner_text()
     assert page.locator('#rangeStart').is_enabled()
     page.evaluate('() => {HTMLMediaElement.prototype.load=window.originalMediaLoad;}')
     assert page.locator('#timelineZoomButton').get_attribute('aria-pressed')=='true'
     page.locator('#rangeStart').fill('2');page.locator('#rangeEnd').fill('4')
     view=page.locator('#trimStartSlider').evaluate('(v)=>[v.min,v.max]')
     page.locator('#trimStartSlider').focus();page.locator('#trimStartSlider').press('ArrowRight')
     assert page.locator('#rangeStart').input_value()=='2.1'
     assert page.locator('#trimStartSlider').evaluate('(v)=>[v.min,v.max]')==view,'zoom scale jumps while dragging'
     page.wait_for_function("() => Math.abs(document.querySelector('#sourceVideo').currentTime-2.1)<.02")
     page.locator('#markStartButton').click();assert page.locator('#rangeStart').input_value()=='2.1'
     page.locator('#rangeStart').fill('2')
     page.locator('#fpsInput').select_option('30')
     page.locator('#qualityInput').select_option('720')
     page.locator('#modePingpongButton').click()
     assert page.locator('#modePingpongButton').get_attribute('aria-pressed')=='true'
     # A short ping-pong output can exceed 5s even when its selected source does not.
     page.locator('#rangeEnd').fill('5')
     assert '5秒を超える変換' not in page.locator('#rangeNotice').inner_text()
     # 0.7 - 0.2 is slightly below 0.5 in binary floating point.
     page.locator('#rangeStart').fill('0.2')
     page.locator('#rangeEnd').fill('0.7')
     assert page.locator('#reverseButton').is_enabled()
     page.locator('#rangeEnd').fill('0.3')
     assert page.locator('#trimSelectedTrack').evaluate('(e)=>e.style.width')=='0%','invalid trim retained a previous highlight'
     assert page.locator('#reverseButton').is_disabled()
     page.locator('#rangeEnd').fill('0.7')
     assert page.locator('#reverseButton').is_enabled()
     page.locator('#reverseButton').click()
     page.wait_for_function("() => !document.querySelector('#cancelReverseButton').hidden",timeout=30000)
     for field in ['rangeStart','rangeEnd','trimStartSlider','trimEndSlider',
                   'qualityInput','fpsInput','modeInput','audioInput','audioReverseOption',
                   'modeReverseButton','modePingpongButton','markStartButton','markEndButton','timelineZoomButton']:
      assert page.locator('#'+field).is_disabled(),field+' was editable while converting'
     assert page.locator('#cancelReverseButton').is_enabled()
     page.wait_for_function("() => !document.querySelector('#resultArea').hidden",timeout=120000)
     assert page.locator('#rangeStart').is_enabled()
     assert page.locator('#qualityInput').is_enabled()
     with page.expect_download() as short_download:
         page.locator('#saveReverseButton').click()
     short_out=tmp/f'short-{variant}.mp4'
     short_download.value.save_as(short_out)
     short_video=next(s for s in probe(short_out) if s['codec_type']=='video')
     assert short_video['r_frame_rate']=='30/1' and int(short_video['nb_frames'])==28,short_video
     page.locator('#flowBackToEditButton').click()
     page.locator('#rangeStart').fill('2')
     page.locator('#rangeEnd').fill('4')
     page.wait_for_function("() => !document.querySelector('#audioInput').disabled",timeout=60000)
     assert '往復' in page.locator('#audioReverseOption').text_content()
     page.locator('#audioInput').select_option('reverse')
     page.locator('#reverseButton').click()
     page.wait_for_function("() => !document.querySelector('#resultArea').hidden",timeout=120000)
     page.locator('#reverseFilename').fill('my-edited-result')
     with page.expect_download() as download:page.locator('#saveReverseButton').click()
     assert download.value.suggested_filename=='my-edited-result.mp4'
     out=tmp/f'{variant}.mp4';download.value.save_as(out)
     streams=probe(out);video=next(s for s in streams if s['codec_type']=='video')
     assert video['r_frame_rate']=='30/1' and int(video['nb_frames'])==118,video
     assert any(s['codec_type']=='audio' for s in streams)
     audio=next(s for s in streams if s['codec_type']=='audio')
     assert abs(float(audio['duration'])-float(video['duration']))<.15
     assert page.locator('#shareResultButton').is_visible()
     page.locator('#reverseFilename').fill('shared/name')
     page.locator('#shareResultButton').click()
     page.wait_for_function("() => !document.querySelector('#shareResultButton').disabled")
     call=page.evaluate('() => window.shareCalls[0]')
     assert call['name']=='shared-name.mp4' and call['type']=='video/mp4' and call['size']>500
     assert page.locator('#resultArea').is_visible(),'cancelled share discarded output'
     page.evaluate("() => {window.shareOutcome='fail';}");page.locator('#shareResultButton').click()
     page.wait_for_function("() => !document.querySelector('#shareResultButton').disabled")
     assert page.locator('#saveReverseButton').is_visible(),'failed share discarded output'
     page.locator('#loopResultInput').check();assert page.locator('#resultVideo').evaluate('(v)=>v.loop')
     page.locator('#flowBackToEditButton').click()
     previous_url=page.locator('#resultVideo').get_attribute('src')
     page.locator('#modePingpongButton').click()
     assert previous_url and page.locator('#resultVideo').get_attribute('src')==previous_url
     page.locator('#draftButton').click()
     page.wait_for_function("() => !document.querySelector('#resultArea').hidden",timeout=120000)
     assert page.locator('#draftNotice').is_visible()
     assert not page.locator('#saveReverseButton').is_visible()
     with page.expect_download() as download:
      page.locator('#resultVideo').evaluate("v=>{const a=document.createElement('a');a.href=v.src;a.download='draft.mp4';a.click();}")
     draft=tmp/f'draft-{variant}.mp4';download.value.save_as(draft);draft_streams=probe(draft)
     dv=next(s for s in draft_streams if s['codec_type']=='video')
     assert dv['r_frame_rate']=='15/1' and max(int(dv['width']),int(dv['height']))<=360
     assert not any(s['codec_type']=='audio' for s in draft_streams)
     assert not page.locator('#shareResultButton').is_visible()
     page.locator('#createFinalButton').click()
     assert page.evaluate("""() => {
       const cancel=document.querySelector('#cancelReverseButton');
       const progress=document.querySelector('#reverseProgress');
       return cancel===document.activeElement &&
         cancel.getBoundingClientRect().top>=document.querySelector('#rcFlowNav').getBoundingClientRect().bottom &&
         progress.getBoundingClientRect().bottom<=innerHeight;
     }"""), 'Rendering from a draft must bring progress and Cancel into view'
     page.wait_for_function("() => !document.querySelector('#resultArea').hidden",timeout=120000)
     assert not page.locator('#draftNotice').is_visible() and page.locator('#saveReverseButton').is_visible()
     page.locator('#flowBackToEditButton').click();page.locator('#modeReverseButton').click()
     assert '逆再生' in page.locator('#audioReverseOption').text_content()
     page.locator('#reverseButton').click()
     # Cancellation leaves no stale draft/final or thumbnail output.
     page.locator('#cancelReverseButton').click()
     assert not page.locator('#resultArea').is_visible()
     page.locator('#reverseButton').click()
     page.wait_for_function("() => !document.querySelector('#resultArea').hidden",timeout=120000)
     with page.expect_download() as download:page.locator('#saveReverseButton').click()
     reverse=tmp/f'reverse-{variant}.mp4';download.value.save_as(reverse)
     rv=next(s for s in probe(reverse) if s['codec_type']=='video')
     assert rv['r_frame_rate']=='30/1' and int(rv['nb_frames'])==60,rv
     # Compare the actual decoded frame content against source order.
     def pixels(path,filters):
      data=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-vf',filters,'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
      return [data[i:i+43200] for i in range(0,len(data),43200)]
     original=pixels(source,'trim=start=2:end=4,setpts=PTS-STARTPTS,scale=160:90')
     for path,sequence in [(reverse,list(range(59,-1,-1))),(out,list(range(60))+list(range(58,0,-1)))]:
      actual=pixels(path,'scale=160:90')
      expected=[original[i] for i in sequence]
      assert len(actual)==len(expected)
      error=sum(sum(abs(a-b) for a,b in zip(frame,ref)) for frame,ref in zip(actual,expected))/(len(actual)*43200)
      assert error<8,('30fps frame sequence differs from selected source',error)
     # Return to edit and verify forbidden settings never silently change.
     page.locator('#flowBackToEditButton').click();page.locator('#qualityInput').select_option('1280')
     assert page.locator('#reverseButton').is_disabled()
     assert page.locator('#qualityInput').input_value()=='1280'
     assert page.locator('#previewSelectionButton').is_enabled()
     page.locator('#previewSelectionButton').click()
     page.wait_for_function("() => document.querySelector('#sourceVideo').currentTime>2.1 && !document.querySelector('#sourceVideo').paused")
     page.locator('#restoreFpsButton').click()
     assert page.locator('#fpsInput').input_value()=='15' and page.locator('#reverseButton').is_enabled()
     assert page.locator('#qualityInput').input_value()=='1280' and page.locator('#rangeStart').input_value()=='2'
     page.locator('#fpsInput').select_option('30')
     page.locator('#qualityInput').select_option('720');page.locator('#rangeEnd').fill('8')
     assert page.locator('#reverseButton').is_disabled()
     page.locator('#rangeEnd').fill('4')
     page.locator('#timelineZoomButton').click();page.locator('#timelineZoomButton').click()
     page.wait_for_function("() => document.querySelectorAll('#timelineFilmstrip img').length===8")
     page.wait_for_function("() => !document.querySelector('#appToast').classList.contains('show')")
     for language in ['en','ja']:
      if page.locator('html').get_attribute('lang')!=language:page.locator('#languageButton').click()
      for width in [320,390,1360]:
       page.set_viewport_size({'width':width,'height':900 if width==1360 else 700})
       assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(variant,language,width)
       clipped=page.evaluate('''() => {
         const ctx=document.createElement('canvas').getContext('2d');
         return [...document.querySelectorAll('.rc-settings label:not([hidden]) select')].flatMap(select=>{
           const style=getComputedStyle(select);
           ctx.font=style.font;
           const space=select.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-20;
           return [...select.options].filter(o=>ctx.measureText(o.text).width>space+1).map(o=>o.text);
         });
       }''')
       assert not clipped,(variant,language,width,clipped)
       # Keep the three timeline actions in one row without shrinking their touch targets.
       actions=page.locator('.rc-transport button').evaluate_all("""buttons=>buttons.map(button=>{
         const {top,height}=button.getBoundingClientRect();
         return {top,height,fits:button.scrollWidth<=button.clientWidth+1};
       })""")
       assert len(actions)==3 and all(a['height']>=44 and a['fits'] and abs(a['top']-actions[0]['top'])<1
                                      for a in actions),(variant,language,width,actions)
       # Read both rectangles in one frame; scrolling can move them between API calls.
       strip,handles=page.evaluate("""() => ['#timelineFilmstrip','.rc-trim-sliders'].map(
        selector=>document.querySelector(selector).getBoundingClientRect().toJSON())""")
       assert abs(strip['y']-handles['y'])<2 and abs(strip['height']-handles['height'])<2,(width,strip,handles)
       if width==1360:
        source_box=page.locator('#sourceVideo').bounding_box()
        export_box=page.locator('#reverseButton').bounding_box()
        assert export_box['x']>=source_box['x']+source_box['width']
       else:
        page.locator('#jumpToSettings').press('Enter')
        assert page.locator('#settingsHeading').evaluate("el => el===document.activeElement && el.getBoundingClientRect().top>=document.querySelector('#rcFlowNav').getBoundingClientRect().bottom-1")
        page.locator('#flowEditButton').click()
       if width in [390,1360] and variant=='index.html':
        folder=ROOT/'rc-evidence/editor';folder.mkdir(parents=True,exist_ok=True)
        page.evaluate('() => window.scrollTo(0,0)')
        page.screenshot(path=str(folder/f'{language}-{width}.png'),full_page=True)
     # Replace the source while a new thumbnail batch is queued, then fail import.
     page.locator('#timelineZoomButton').click()
     page.locator('#sourceInput').set_input_files({'name':'broken.mp4','mimeType':'video/mp4','buffer':b'not a movie'})
     page.wait_for_function("() => document.querySelector('#loadStatus').dataset.phase==='error'")
     assert page.locator('#timelineFilmstrip img').count()==0
     assert not page.locator('#resultArea').is_visible()
     page.locator('#sourceInput').set_input_files(source)
     page.wait_for_function("() => document.querySelector('#loadStatus').dataset.phase==='ready'")
     page.wait_for_function("() => document.querySelectorAll('#timelineFilmstrip img').length===8")
     # Exercise a fresh source after the legacy zoom and media checks.
     page.set_viewport_size({'width':390,'height':844})
     page.locator('#modeReverseButton').click()
     page.locator('#fpsInput').select_option('15')
     page.locator('#qualityInput').select_option('360')
     def seek(seconds):
      page.locator('#sourceVideo').evaluate("""(v,t)=>new Promise(done=>{
       v.addEventListener('seeked',done,{once:true});v.currentTime=t;})""",seconds)
     for position, expected in [(6,(6,11)),(11,(11,12)),(12,(11.5,12))]:
      seek(position)
      page.locator('#selectFiveButton').press('Enter')
      assert tuple(float(page.locator('#'+key).input_value()) for key in ['rangeStart','rangeEnd'])==expected
     page.locator('#rangeStart').fill('0')
     page.locator('#rangeEnd').fill('1')
     page.locator('#draftButton').click()
     page.locator('#saveReverseButton').wait_for(state='visible',timeout=120000)
     assert not page.locator('#createFinalButton').is_visible()
     draft_url=page.locator('#resultVideo').get_attribute('src')
     page.locator('#reverseFilename').fill('verified-draft')
     with page.expect_download() as ready_draft:page.locator('#saveReverseButton').click()
     assert ready_draft.value.url==draft_url and ready_draft.value.suggested_filename=='verified-draft.mp4'
     page.locator('#flowBackToEditButton').click()
     page.locator('#modeReverseButton').click()
     assert page.locator('#resultVideo').get_attribute('src')==draft_url
     check_restore(page,source,tmp)
     assert not errors,errors
     assert not remote,remote
     print(json.dumps({'variant':variant,'30fpsFrames':video['nb_frames'],'draftWidth':dv['width'],'errors':errors,'external':remote}))
     context.close()
    browser.close()
  finally:server.shutdown()
if __name__=='__main__':main()
