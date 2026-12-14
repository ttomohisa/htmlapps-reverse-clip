#!/usr/bin/env python3
"""Real local-only ST/MT audio acceptance, gated by pinned binary capabilities.

When audio-mux is absent this verifies the feature remains inaccessible. Once
SHA-pinned, exercise actual H264+AAC encoding, download, decoded waveform
direction, ping-pong soundtrack, silent-input fallback and cancel/save safety.
Desktop Chrome is NOT proof of real Android/iPhone performance.
"""
from __future__ import annotations
from array import array
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
DIST=ROOT/"dist"
LOCK=json.loads((ROOT/"reverse-runtime.lock.json").read_text())
ENABLED="audio-mux" in LOCK.get("features",[])
SAMPLE_RATE=48000


class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(DIST),**kwargs)

    def end_headers(self):
        if self.path.split("?")[0]=="/index.mt.html":
            self.send_header("Cross-Origin-Opener-Policy","same-origin")
            self.send_header("Cross-Origin-Embedder-Policy","require-corp")
            self.send_header("Cross-Origin-Resource-Policy","same-origin")
        super().end_headers()

    def log_message(self,*args):
        pass


def generate_sources(directory:Path):
    voiced=directory/"audio-input.mp4"
    silent=directory/"silent-input.mp4"
    # The 0–0.5s audio interval is 300Hz; 0.5–1.0s is 990Hz.
    # After reverse, those halves must trade places. Ping-pong is
    # 300→990→990→300 without a duplicated endpoint frame.
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-f","lavfi","-i","testsrc2=size=160x90:rate=15:duration=2.4",
        "-f","lavfi","-i","sine=frequency=300:sample_rate=48000:duration=0.5",
        "-f","lavfi","-i","sine=frequency=990:sample_rate=48000:duration=0.5",
        "-filter_complex","[1:a][2:a]concat=n=2:v=0:a=1[a]",
        "-map","0:v:0","-map","[a]","-c:v","libx264",
        "-preset","ultrafast","-crf","24","-pix_fmt","yuv420p",
        "-c:a","aac","-b:a","96k",str(voiced)],check=True)
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-f","lavfi","-i","testsrc2=size=160x90:rate=15:duration=2.4",
        "-c:v","libx264","-preset","ultrafast","-crf","24",
        "-pix_fmt","yuv420p","-an",str(silent)],check=True)
    stereo=directory/"stereo-long.mp4"
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-f","lavfi","-i","testsrc2=size=160x90:rate=15:duration=12",
        "-f","lavfi","-i","sine=frequency=440:sample_rate=48000:duration=11",
        "-f","lavfi","-i","sine=frequency=660:sample_rate=48000:duration=11",
        "-filter_complex","[1:a][2:a]amerge=inputs=2[stereo]",
        "-map","0:v:0","-map","[stereo]","-c:v","libx264",
        "-preset","ultrafast","-crf","25","-pix_fmt","yuv420p",
        "-c:a","aac","-ac","2","-b:a","128k",str(stereo)],check=True)
    # Input contains two distinct AAC streams, not two channels. The
    # app has no track picker; silent mode must remain deterministic
    # and export precisely one H.264 video with no accidental AAC.
    multiple=directory/"two-audio-tracks.mp4"
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-i",str(voiced),"-f","lavfi",
        "-i","sine=frequency=660:sample_rate=48000:duration=1",
        "-map","0:v:0","-map","0:a:0","-map","1:a:0",
        "-c:v","copy","-c:a","aac","-t","1",str(multiple)],check=True)
    source=json.loads(subprocess.check_output([
        "ffprobe","-v","error","-show_entries",
        "stream=codec_type,codec_name","-of","json",str(multiple)],text=True))
    assert len([s for s in source["streams"] if s["codec_type"]=="audio"])==2,source
    return voiced,silent,stereo,multiple


def mp4_info(path:Path, frames:int, audio:bool, duration:float, channels=None):
    data=json.loads(subprocess.check_output(
       ["ffprobe","-v","error",
        "-show_entries","stream=codec_name,codec_type,nb_frames,duration,channels:format=duration",
        "-of","json",str(path)],text=True))
    videos=[x for x in data["streams"] if x["codec_type"]=="video"]
    audios=[x for x in data["streams"] if x["codec_type"]=="audio"]
    assert len(videos)==1 and videos[0]["codec_name"]=="h264",data
    assert int(videos[0]["nb_frames"])==frames,(frames,data)
    assert len(audios)==(1 if audio else 0),data
    if audios:
        assert audios[0]["codec_name"]=="aac",data
        assert 1<=int(audios[0]["channels"])<=2,data
        if channels is not None:
            assert int(audios[0]["channels"])==channels,data
        if audios[0].get("duration"):
            assert abs(float(audios[0]["duration"])-duration)<.16,data
    assert abs(float(data["format"]["duration"])-duration)<.16,data


def decoded_pcm(path:Path):
    out=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),
        "-map","0:a:0","-ac","1","-ar",str(SAMPLE_RATE),
        "-f","s16le","-acodec","pcm_s16le","pipe:1"])
    samples=array("h")
    samples.frombytes(out)
    if sys.byteorder!="little":samples.byteswap()
    return samples


def crossings(samples,t0,t1):
    begin=round(t0*SAMPLE_RATE)
    end=round(t1*SAMPLE_RATE)
    section=samples[begin:end]
    # A short 100 ms interior window has exactly 4,800 samples at 48kHz.
    # Keep a >=90 ms guard so short-clip tests retain actual signal evidence
    # rather than failing due to a longer-than-window arbitrary constant.
    assert len(section)>=round(.09*SAMPLE_RATE),(len(section),len(samples))
    assert max(section)-min(section)>200,"unexpected silence in audio"
    return sum(1 for a,b in zip(section,section[1:]) if (a<0)!=(b<0))


def verify_audio_direction(path:Path, mode:str):
    samples=decoded_pcm(path)
    assert len(samples)>SAMPLE_RATE*.8,len(samples)
    if mode=="reverse":
        first=crossings(samples,.15,.35)
        last=crossings(samples,.65,.85)
        assert first>last*2,(first,last)
    elif mode=="pingpong":
        low0=crossings(samples,.15,.35)
        high0=crossings(samples,.65,.85)
        high1=crossings(samples,1.05,1.25)
        low1=crossings(samples,1.50,1.70)
        assert high0>low0*2 and high1>low1*2,(low0,high0,high1,low1)
    else:raise ValueError(mode)


def verify_stereo_channels(path:Path, duration:float):
    """Both stereo channels retain distinct pitches through AAC remux.

    Unlike an -ac 2 clone of a mono sine fixture, this source encodes 440 Hz
    LEFT and 660 Hz RIGHT. Validate each channel near the beginning and
    near the end of the created reverse/ping-pong MP4.
    """
    pcm=[]
    for channel in (0,1):
        raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),
            "-map","0:a:0","-af",f"pan=mono|c0=c{channel}",
            "-ar",str(SAMPLE_RATE),"-f","s16le",
            "-acodec","pcm_s16le","pipe:1"])
        samples=array("h")
        samples.frombytes(raw)
        if sys.byteorder!="little":samples.byteswap()
        pcm.append(samples)
    assert abs(len(pcm[0])-len(pcm[1]))<=1024, \
        "Decoded L/R channels have different duration"
    for start,end in ((.25,.45),(duration-.7,duration-.5)):
        left=crossings(pcm[0],start,end)
        right=crossings(pcm[1],start,end)
        ratio=right/max(1,left)
        assert 1.3<ratio<1.7,("Stereo L/R pitch was merged or swapped",
                                start,left,right,ratio)


def export(page,directory:Path,mode:str,with_audio:bool,
           start=0.0,end=1.0,frames=None,check_tones=True,
           channels=None,filename_suffix=""):
    page.locator("#flowEditButton").click()
    page.locator("#rangeStart").fill(str(start))
    page.locator("#rangeStart").dispatch_event("change")
    page.locator("#rangeEnd").fill(str(end))
    page.locator("#rangeEnd").dispatch_event("change")
    page.locator("#modePingpongButton" if mode=="pingpong" else "#modeReverseButton").click()
    if with_audio:
        page.locator("#audioInput").select_option("reverse")
    else:
        # A source without audio intentionally disables this select. The
        # correct fallback is already selected: do not ask Playwright to
        # interact with an inaccessible control.
        assert page.locator("#audioInput").input_value()=="none"
    assert page.locator("#reverseButton").is_enabled(),page.locator("#rangeNotice").inner_text()
    page.locator("#reverseButton").click()
    page.wait_for_function("""()=>
      !document.querySelector('#resultArea').hidden ||
      !document.querySelector('#reverseErrorDetails').hidden""",timeout=150000)
    if page.locator("#reverseErrorDetails").is_visible():
        # <pre> is inside a CLOSED native <details>: .inner_text()
        # returns an empty string even when textContent has the actual
        # converter error. Preserve this diagnostic to avoid blind reruns.
        detail=page.locator("#reverseErrorDetail").text_content() or "(empty error detail)"
        status=page.locator("#reverseStatus").text_content() or "(empty status)"
        raise AssertionError(
            f"A/V encode failed: mode={mode}, audio={with_audio}, "
            f"range={start}-{end}, status={status}, detail={detail}")
    if with_audio:
        # In both Reverse and Ping-pong, a language switch must translate
        # the AAC result using the verified output's metadata. No re-encode.
        original_lang=page.locator("html").get_attribute("lang")
        original_info=page.locator("#resultInfo").inner_text()
        original_url=page.locator("#resultVideo").evaluate("(v) => v.currentSrc")
        original_filename=page.locator("#reverseFilename").input_value()
        page.locator("#languageButton").click()
        translated=page.locator("#resultInfo").inner_text()
        assert translated != original_info, (mode,original_info,translated)
        if page.locator("html").get_attribute("lang")=="en":
            assert "AAC audio" in translated, translated
            if mode=="pingpong": assert "Ping-pong" in translated,translated
        else:
            assert "AAC音声付き" in translated,translated
            if mode=="pingpong": assert "往復再生" in translated,translated
        expected_video_label=(
            ("往復再生MP4のプレビュー" if mode=="pingpong" else "逆再生MP4のプレビュー")
            if page.locator("html").get_attribute("lang")=="ja" else
            ("Ping-pong MP4 preview" if mode=="pingpong" else "Reversed MP4 preview"))
        assert page.locator("#resultVideo").get_attribute("aria-label")==expected_video_label
        assert page.locator("#resultVideo").evaluate("(v) => v.currentSrc")==original_url
        assert page.locator("#reverseFilename").input_value()==original_filename
        assert page.locator("#saveReverseButton").is_enabled()
        page.locator("#languageButton").click()
        assert page.locator("html").get_attribute("lang")==original_lang
        assert page.locator("#resultInfo").inner_text()==original_info
    with page.expect_download(timeout=15000) as d:
        page.locator("#saveReverseButton").click()
    if with_audio:
        # The saved-result hint is also translatable without implying OS save.
        hint=page.locator("#flowSaveHint").inner_text()
        page.locator("#languageButton").click()
        translated_hint=page.locator("#flowSaveHint").inner_text()
        assert translated_hint != hint and ("MP4" in translated_hint), (hint,translated_hint)
        page.locator("#languageButton").click()
        assert page.locator("#flowSaveHint").inner_text()==hint
    target=directory/f"{mode}-{'aac' if with_audio else 'silent'}{filename_suffix}.mp4"
    d.value.save_as(target)
    source_frames=round(end*15)-round(start*15)
    expected_frames=frames if frames is not None else (
        (2*source_frames-2) if mode=="pingpong" else source_frames)
    mp4_info(target,expected_frames,with_audio,expected_frames/15,channels)
    if with_audio and check_tones:
        verify_audio_direction(target,mode)
    if with_audio and channels==2:
        verify_stereo_channels(target,expected_frames/15)
    if with_audio and not check_tones:
        samples=decoded_pcm(target)
        assert len(samples)>expected_frames/15*SAMPLE_RATE*.9,len(samples)
        for a,b in ((.18,.28),(expected_frames/15-.35,expected_frames/15-.25)):
            assert crossings(samples,a,b)>30,(mode,a,b)
    print(f"[PASS] {mode}: real {'stereo' if channels==2 else 'mono/silent'} "
          f"H264+{'AAC' if with_audio else 'no-audio'} {expected_frames} frames,"
          f" {expected_frames/15:.3f}s, downloaded and decoded",flush=True)
    return target


def check_reverse_joins(page, directory:Path):
    """The source frame number is encoded in eight wide black/white bars."""
    source=directory/"reverse-joins.mp4"
    bars=bytes(220 if n & (1<<bit) else 30
               for n in range(135) for row in range(2) for bit in range(8))
    subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","gray",
        "-s","8x2","-r","30","-i","pipe:0",
        "-f","lavfi","-i","sine=frequency=300:sample_rate=48000:duration=1",
        "-f","lavfi","-i","sine=frequency=990:sample_rate=48000:duration=3.5",
        "-filter_complex","[0:v]scale=720:400:flags=neighbor,format=yuv420p[v];"
                          "[1:a][2:a]concat=n=2:v=0:a=1[a]",
        "-map","[v]","-map","[a]","-c:v","libx264","-preset","ultrafast",
        "-c:a","aac",str(source)],input=bars,check=True)
    page.locator("#sourceInput").set_input_files(str(source))
    page.wait_for_function("() => !document.querySelector('#audioReverseOption').disabled",
                           timeout=40000)
    page.locator("#flowEditButton").click()
    page.locator("#qualityInput").select_option("720")
    # 30 -> 15fps samples even source frames. The old timeline began with a
    # two-frame chunk for both rounded 2.1s windows and for the 4.1s window.
    for start,end,audio,expected in [
        (0,2.1,False,range(62,-1,-2)),
        (.1,4.2,False,range(124,3,-2)),
        (.1,2.2,True,range(64,3,-2)),
    ]:
        path=export(page,directory,"reverse",audio,start=start,end=end,
                    frames=len(expected),check_tones=False,filename_suffix=f"-join-{end}")
        report=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
            "-show_entries","stream=width,height,duration:packet=pts_time,dts_time",
            "-of","json",str(path)]))
        video=report["streams"][0]
        assert (video["width"],video["height"])==(720,400),video
        assert abs(float(video["duration"])-len(expected)/15)<1e-5,video
        pts=sorted(float(p["pts_time"]) for p in report["packets"])
        dts=[float(p["dts_time"]) for p in report["packets"]]
        assert len(pts)==len(expected) and all(abs(t-i/15)<1e-5 for i,t in enumerate(pts)),pts
        assert all(abs(b-a-1/15)<1e-5 for a,b in zip(dts,dts[1:])),dts
        raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),
            "-vf","scale=8:1:flags=neighbor","-fps_mode","passthrough",
            "-f","rawvideo","-pix_fmt","gray","pipe:1"])
        decoded=[sum((v>128)<<bit for bit,v in enumerate(raw[i:i+8]))
                 for i in range(0,len(raw),8)]
        assert decoded==list(expected),(decoded,list(expected))
        if audio:
            samples=decoded_pcm(path)
            assert crossings(samples,.15,.35)>2*crossings(samples,1.6,1.8),"AAC not reversed"


def check_audio_reuse(browser, mode, url, directory, source):
    """Count the actual WASM jobs; elapsed time is not evidence of reuse."""
    page=browser.new_page(accept_downloads=True, viewport={"width":390,"height":844})
    errors,remote=[],[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("request",lambda r: remote.append(r.url)
            if r.url!=url and not r.url.startswith(("blob:","data:")) else None)
    page.add_init_script("""
        window.runs=[];
        const post=Worker.prototype.postMessage;
        Worker.prototype.postMessage=function(data,...rest) {
          if(data?.args && data.wasmBytes) runs.push(data.args[0]);
          return post.call(this,data,...rest);
        };
        window.mediaURLs=new Set();
        const create=URL.createObjectURL, revoke=URL.revokeObjectURL;
        URL.createObjectURL=blob=>{
          const url=create(blob);
          if(blob.type==='video/mp4') mediaURLs.add(url);
          return url;
        };
        URL.revokeObjectURL=url=>{mediaURLs.delete(url);revoke(url);};
    """)
    if mode=="ST":
        page.context.set_offline(True)
    page.goto(url)
    assert page.evaluate("crossOriginIsolated")== (mode=="MT")

    def choose():
        page.locator("#sourceInput").set_input_files(str(source))
        page.wait_for_function("() => !document.querySelector('#audioInput').disabled")
        page.locator("#rangeEnd").fill("1")
        page.locator("#qualityInput").select_option("360")
        page.locator("#fpsInput").select_option("15")
        page.locator("#modeReverseButton").click()

    def jobs():
        return page.evaluate("runs.splice(0).filter(arg=>arg!=='--inspect-audio')")

    def render(audio, expected, frames, fps=15, width=360, *, tones=False):
        page.locator("#audioInput").select_option("reverse" if audio else "none")
        page.locator("#reverseButton").click()
        page.wait_for_function("""() => !document.querySelector('#resultArea').hidden ||
              !document.querySelector('#reverseErrorDetails').hidden""",timeout=60000)
        assert page.locator("#reverseErrorDetails").is_hidden(),page.locator("#reverseErrorDetail").text_content()
        actual=jobs()
        assert actual==expected,(mode,expected,actual)
        assert page.locator("#resultVideo").evaluate("v=>v.videoWidth")==width
        with page.expect_download(timeout=15000) as d:
            page.locator("#saveReverseButton").click()
        target=directory/f"{mode}-toggle-{d.value.suggested_filename}"
        d.value.save_as(target)
        mp4_info(target,frames,audio,frames/fps)
        if audio and tones:
            verify_audio_direction(target,page.locator("#modeInput").input_value())
        # Compare both compressed H.264 samples and real decoded YUV frames.
        hashes=tuple(subprocess.check_output(["ffmpeg","-v","error","-i",str(target),
            "-map","0:v:0","-c:v",codec,"-f","hash","-hash","sha256","pipe:1"])
            for codec in ("copy","rawvideo"))
        page.locator("#flowBackToEditButton").click()
        return hashes

    choose()
    video=["--input"]
    sound=["--audio-segment","--mux-audio"]
    ping=["--input","--input","--concat"]
    original=render(True,video+sound,15,tones=True)
    assert render(False,[],15)==original
    assert render(True,["--mux-audio"],15,tones=True)==original
    page.locator("#draftButton").click()
    page.locator("#createFinalButton").wait_for(state="visible")
    assert not jobs(), "matching video should not be encoded again for a silent draft"
    page.locator("#flowBackToEditButton").click()
    assert render(False,[],15)==original
    assert render(True,["--mux-audio"],15)==original
    page.locator("#modePingpongButton").click()
    both=render(False,ping,28)
    assert render(True,sound,28,tones=True)==both
    assert render(False,[],28)==both
    page.locator("#fpsInput").select_option("30")
    render(True,ping+sound,58,30,tones=True)
    page.locator("#qualityInput").select_option("720")
    render(False,ping,58,30,640)
    page.locator("#rangeEnd").fill("0.8")
    render(True,ping+sound,46,30,640)
    print(f"[PASS] {mode}: no video jobs on audio toggles; identical H.264 + decoded frames; "
          "AAC direction, mode/FPS/dimensions/range misses",flush=True)

    # A late real AAC result must not start a mux after cancellation. Inject
    # failure only after real Worker completion to exercise the result guards.
    page.evaluate("""() => {
      const api=window.BrowserFFmpeg;
      window.BrowserFFmpeg={...api, async loadEmbedded(options) {
        const runner=await api.loadEmbedded(options), run=runner.run.bind(runner);
        runner.run=async opts=>{
          const out=await run(opts);
          if(opts.args[0]==='--audio-segment' && window.holdSound){
            window.holdSound=false;
            await new Promise(resolve=>{window.releaseSound=resolve;});
          }
          if(opts.args[0]==='--mux-audio' && window.failMux){
            window.failMux=false;
            throw Error('Simulated mux failure');
          }
          if(opts.args[0]==='--mux-audio' && window.dropTrack){
            window.dropTrack=false;
            // A genuine playable MP4, but missing the requested AAC track.
            out.files[0].data=new Uint8Array(await opts.files[0].data.arrayBuffer());
          }
          return out;
        };
        return runner;
      }};
    }""")
    page.locator("#modeReverseButton").click()
    page.locator("#rangeStart").fill("0.2")
    page.evaluate("window.failMux=true")
    page.locator("#reverseButton").click()
    page.locator("#reverseErrorDetails").wait_for(state="visible")
    assert jobs()==video+sound
    assert page.locator("#audioInput").input_value()=="reverse"
    assert page.locator("#saveReverseButton").is_hidden()
    retry=render(False,[],18,30,640)
    page.locator("#audioInput").select_option("reverse")
    page.evaluate("window.dropTrack=true")
    page.locator("#reverseButton").click()
    page.locator("#reverseErrorDetails").wait_for(state="visible")
    assert jobs()==sound and page.locator("#saveReverseButton").is_hidden()
    assert page.locator("#audioInput").input_value()=="reverse"
    assert render(False,[],18,30,640)==retry
    page.locator("#audioInput").select_option("reverse")
    page.evaluate("window.holdSound=true")
    page.locator("#reverseButton").click()
    page.wait_for_function("() => !!window.releaseSound")
    page.locator("#cancelReverseButton").click()
    assert jobs()==["--audio-segment"]
    assert render(True,sound,18,30,640)==retry
    url_before=page.locator("#resultVideo").get_attribute("src")
    page.evaluate("async () => {releaseSound(); await new Promise(requestAnimationFrame);}")
    assert not jobs() and page.locator("#resultVideo").get_attribute("src")==url_before
    assert page.locator("#reverseErrorDetails").is_hidden()
    page.locator("#rangeStart").fill("0")
    page.locator("#rangeEnd").fill("1")
    page.locator("#fpsInput").select_option("15")
    page.locator("#draftButton").click()
    page.locator("#createFinalButton").wait_for(state="visible")
    assert jobs()==video
    page.locator("#createFinalButton").click()
    page.locator("#saveReverseButton").wait_for(state="visible")
    assert jobs()==video+sound, "draft dimensions were substituted for final dimensions"
    with page.expect_download() as d:
        page.locator("#saveReverseButton").click()
    page.locator("#flowBackToEditButton").click()
    page.locator("#qualityInput").select_option("360")
    render(True,video+sound,15)
    choose()  # identical filename, bytes and settings, new source generation
    render(False,video,15)
    page.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide'))")
    assert page.evaluate("mediaURLs.size")==0, "source, output or probe URL leaked"
    assert not errors and not remote,(mode,errors,remote)
    page.close()
    print(f"[PASS] {mode}: failed audio never auto-mutes; silent retry reuses verified MP4; "
          "cancel + late completion, draft mismatch and same-file replacement safe",flush=True)

def main():
    with tempfile.TemporaryDirectory(prefix="reverse-v05-audio-") as temp:
        directory=Path(temp)
        voiced,silent,stereo,multiple=generate_sources(directory)
        server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                opt={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
                if os.getenv("CHROMIUM_EXE"):opt["executable_path"]=os.environ["CHROMIUM_EXE"]
                browser=pw.chromium.launch(**opt)
                try:
                    if ENABLED:
                        # Larger than the draft cap, with the same two-tone AAC.
                        fixture=directory/"reuse.mp4"
                        subprocess.run(["ffmpeg","-v","error","-y","-f","lavfi","-i",
                            "testsrc2=size=640x360:rate=30:duration=1.5","-i",str(voiced),
                            "-map","0:v:0","-map","1:a:0","-c:v","libx264","-preset","ultrafast",
                            "-pix_fmt","yuv420p","-c:a","copy",str(fixture)],check=True)
                        check_audio_reuse(browser,"ST",(DIST/"index.html").as_uri(),directory,fixture)
                        check_audio_reuse(browser,"MT",base+"/index.mt.html",directory,fixture)
                    for mode,html in (("ST","index.html"),("MT","index.mt.html")):
                        page=browser.new_page(accept_downloads=True,
                           viewport={"width":390,"height":844})
                        errors,remote=[],[]
                        page.on("pageerror",lambda e:errors.append(str(e)))
                        page.on("request",lambda r: remote.append(r.url)
                          if not r.url.startswith((base,"blob:","data:")) else None)
                        response=page.goto(base+"/"+html,wait_until="domcontentloaded")
                        assert response and response.status==200
                        assert page.evaluate("crossOriginIsolated")== (mode=="MT")
                        page.locator("#sourceInput").set_input_files(str(voiced))
                        page.locator("#reversePanel").wait_for(state="visible",timeout=10000)
                        assert page.locator("#audioInput").input_value()=="none"
                        if not ENABLED:
                            assert page.locator("#audioInput").is_disabled()
                            assert page.locator("#audioReverseOption").is_disabled()
                            print(f"[PASS] {mode}: unverified AAC export remains disabled",flush=True)
                            page.close()
                            continue

                        page.wait_for_function("() => !document.querySelector('#audioReverseOption').disabled",timeout=40000)
                        assert page.locator("#audioInput").is_enabled()
                        export(page,directory, "reverse", True,channels=1)
                        export(page,directory, "pingpong", True,channels=1)
                        # The 0.5s minimum requires eight frames at 15fps.
                        # Audio is aligned to the frame-snapped .533s window.
                        export(page,directory,"reverse",True,
                               end=.5,frames=8,check_tones=False,
                               channels=1,filename_suffix="-min")
                        export(page,directory,"pingpong",True,
                               end=.5,frames=14,check_tones=False,
                               channels=1,filename_suffix="-min")
                        # Real stereo, 5s Reverse and full 10s Ping-pong
                        # audio (20s of AAC after encoding) exercise the
                        # bounded areverse/asplit/concat and 2*N-2 timeline.
                        page.locator("#sourceInput").set_input_files(str(stereo))
                        page.locator("#reversePanel").wait_for(state="visible",timeout=10000)
                        page.wait_for_function(
                            "() => !document.querySelector('#audioReverseOption').disabled",
                            timeout=40000)
                        export(page,directory,"reverse",True,
                               end=5,frames=75,check_tones=False,
                               channels=2,filename_suffix="-5s")
                        export(page,directory,"pingpong",True,
                               end=10,frames=298,check_tones=False,
                               channels=2,filename_suffix="-10s")
                        check_reverse_joins(page,directory)
                        page.locator("#sourceInput").set_input_files(str(silent))
                        page.locator("#reversePanel").wait_for(state="visible",timeout=10000)
                        page.wait_for_function("""() =>
                          !document.querySelector('#audioNotice').textContent.includes('確認しています') &&
                          !document.querySelector('#audioNotice').textContent.includes('Checking this')""",
                          timeout=40000)
                        assert page.locator("#audioReverseOption").is_disabled()
                        assert page.locator("#audioInput").input_value()=="none"
                        export(page,directory,"reverse",False)

                        # v0.8 multi-audio compatibility: preserving the
                        # default silent mode is supported; choosing one of
                        # several source audio streams is NOT a feature.
                        page.locator("#sourceInput").set_input_files(str(multiple))
                        page.locator("#reversePanel").wait_for(state="visible",timeout=10000)
                        assert page.locator("#audioInput").input_value()=="none"
                        # Do not claim that a stream can be selected, nor that
                        # both audio tracks are present in the output.
                        page.locator("#sourceCompatibilityDetails > summary").click()
                        notes=page.locator("#sourceCompatibilityDetails").inner_text()
                        assert ("音声トラック" in notes or "audio tracks" in notes),notes
                        output=export(page,directory,"reverse",False,
                                      filename_suffix="-two-source-audio")
                        info=json.loads(subprocess.check_output([
                            "ffprobe","-v","error","-show_entries",
                            "stream=codec_type","-of","json",str(output)],text=True))
                        assert [x["codec_type"] for x in info["streams"]]==["video"],info
                        print(f"[PASS] {mode}: two AAC source tracks -> "
                              "default silent reverse H.264 MP4, no track picker",flush=True)

                        # Invalidated output cannot be saved after a new job.
                        page.locator("#flowEditButton").click()
                        page.locator("#modePingpongButton").click()
                        assert page.locator("#resultArea").is_hidden()
                        page.evaluate("""() => {
                          document.querySelector('#reverseButton').click();
                          document.querySelector('#cancelReverseButton').click();
                        }""")
                        assert page.locator("#resultArea").is_hidden()
                        assert page.locator("#saveReverseButton").is_hidden()
                        assert not errors,(mode,errors)
                        assert not remote,(mode,remote)
                        page.close()
                finally:browser.close()
        finally:
            server.shutdown()
            server.server_close()


if __name__=="__main__":
    main()
