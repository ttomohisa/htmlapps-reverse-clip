# Reverse Clip v1.2.5: offline and standalone verification

Use the **single-thread (ST)** build for direct `file://` access. The **multi-thread (MT)** build needs an isolated web host. Check **? → About this app** for the version, ST/MT mode and UTC build timestamp. The [published downloads](https://github.com/ttomohisa/htmlapps-reverse-clip/releases/latest) may differ from a source checkout.

## Build and check the files

On Windows, run `build-standalone.bat` to build the app, or use the repository checks below to build and validate it. The first build fetches the [Builder video-reverse-v1.10.6 Release](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/tag/video-reverse-v1.10.6). [reverse-runtime.lock.json](reverse-runtime.lock.json) pins the ST and MT archives, embedded files, corresponding source and GPL addendum by SHA-256. See [third-party notices](THIRD_PARTY_NOTICES.md). Opening a standalone file does not fetch these dependencies.

```powershell
./scripts/check-powershell-syntax.ps1
./scripts/check-repository.ps1
./scripts/prepare-pages.ps1
node --test tests/feasibility/threading-distribution.test.mjs tests/feasibility/pages-dual-thread.test.mjs
```

| Mode | Readable HTML in `dist/` | Self-extracting HTML in `dist/` | Checksums and metadata in `dist/` |
| --- | --- | --- | --- |
| ST | `index.html` | `index.self-extract.html` | `self-extract-manifest.json` |
| MT | `index.mt.html` | `index.mt.self-extract.html` | `self-extract-manifest.mt.json` |

- Verify that `reverse-clip.html` and `reverse-clip.mt.html` at the repository root match their readable builds byte for byte. Each gzip payload must restore the corresponding readable HTML exactly. The tests check the app version, threading mode, byte lengths and SHA-256 values for the readable file, gzip payload and wrapper.
- In a release, the HTML filenames use `reverse-clip-v1.2.5` instead of `index`. The manifests keep the build filenames. Compare the SHA-256 hashes of the downloaded files with the matching entries in `SHA256SUMS.txt` from **the same release**, not a separate local build.
- To repeat a build with the same source timestamp, set `$env:SOURCE_DATE_EPOCH = git show -s --format=%ct HEAD` before building from a clean Git checkout. Use the same toolchain and checkout settings for both runs. Without that variable, local builds use the current UTC time.

## Direct offline ST check

After loading a clip, inspect the accessibility tree. Both sliders should be in the “Selection” group (“選択区間” in Japanese). Switch languages, then check that the group name changes and each slider still responds to the arrow keys.

Check the picker in Japanese and English. At 767px and below or in short touch landscape, the initial list of headings should skip the desktop drop instruction. The picker group must still have a name. At 1360px, check that “Drop a video here” changes to “Change video” after selection.

1. Copy each ST HTML to an empty directory. Disconnect from the network and open each file directly in Chrome. Confirm `location.protocol === 'file:'`. Reload and check that the editor appears without console or CSP errors. Both files need `DecompressionStream` for the embedded runtime. The self-extracting file also uses it to open the editor.
2. Select a short H.264 MP4. On desktop, press Shift+Tab twice from the preview heading. Check that the focus ring for each video picker stays visible below the header and Enter opens the picker. Dismiss it to keep the original file. Choose 0–1s, a 360px long edge, 15fps and no audio. Create a reverse MP4, edit the filename, save and play the downloaded file. Check frame order and duration, not just the on-page preview. On a source longer than 2.2s, repeat at 15fps with 0–2.1s (32 frames) and 0.1–2.2s (31 frames) to exercise both sides of a chunk boundary.
3. Confirm there are no HTTP(S) requests during loading, conversion or saving. Both builds must retain `connect-src 'none'` with local Blob workers and WASM enabled. Do not use native sharing during this network check.

## Hosted MT and Pages

- Serve each MT HTML over HTTPS or localhost with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. Confirm `crossOriginIsolated === true` and `typeof SharedArrayBuffer === 'function'`. Repeat the MP4 check. Without isolation, the app must explain why conversion is unavailable, not silently switch to ST.
- On a PR preview, open both MT files and check the final response after redirects. The extensionless paths `/index.mt` and `/index.mt.self-extract` also need isolation headers. The ST root must stay unisolated.
- The staged Pages root (`pages-dist/index.html`) and raw MT file (`pages-dist/index.mt.html`) must match the readable ST and MT builds. Only `pages-dist/mt/index.html` includes the same-origin isolation helper and may reload automatically on first visit. If the isolation notice remains, reload `/mt/` once before selecting a video.
- The raw MT file is for hosts that provide isolation headers. On Pages, `/index.mt.html` must show the notice and keep both draft and final conversion disabled.
- After the page and any isolation helper load, verify that no video data leaves the browser and no remote codec, analytics or CDN request occurs.

## Editing, cancellation and recovery

Open an ST download, select a short MP4 with AAC, enable reverse audio, export, play the result, and save it. Repeat after changing the input. If audio encoding restarts, verify that the finished video is kept, Cancel still works, and the saved MP4 contains reversed AAC audio. Only one automatic restart is available per export across video and audio. A second failure must leave Save disabled for the incomplete result.

Repeat with a short H.264 MP4 containing AAC, using both ST files offline and both MT files on an isolated host.

1. Create a ping-pong clip with audio, change its filename and save it. Move the end time by 0.1s, keeping a valid selection. The old result must no longer be available for saving or sharing.
2. Start a new conversion. Check that source controls and settings are locked and drops are ignored. Choose **Cancel conversion**. No partial file should be available. Use **Restore last MP4** and verify the selection, mode, quality, frame rate, audio, preview loop and filename. Download again and compare the bytes with the first MP4.
3. Turn audio off, create and save, then turn it on and repeat. With the same encoded video still in memory, the H.264 stream hashes should match while the AAC track disappears and reappears. A failed audio render must not offer a silent substitute.
4. Use **Try a draft**. A silent 15fps draft with matching output dimensions can be saved directly when the requested settings also specify 15fps and no audio. A nonmatching draft must require a final render and must not replace the last finished clip.
5. After cancelling or finishing a conversion, select another source. If the last result has not been downloaded, cancel the discard prompt first and confirm it remains recoverable. Accept replacement, then reload. Neither action may leave a previous result or restore button.

## Reproducible browser tests

Use the [browser test setup](tests/feasibility/README.md). These scripts use synthetic media.

- `file-standalone-browser-smoke.py`: direct `file://` navigation to both ST files, a 2s input at 10fps, a 1s reverse export and no HTTP(S) requests.
- `browser-video-smoke.py`: readable ST and isolated MT over localhost. The source is **15s at 10fps (150 frames)**. At **15fps**, the 0–10s selection yields **150 output frames**, 0–5s yields **75**, and 0.1–9.87s yields **146** after frame-grid snapping. Verify frame order across chunks, repeated exports, cancellation and saved files.
- `editor-browser-smoke.py` and `audio-browser-smoke.py`: timeline editing, draft export, restoration, audio direction and reuse. See also `pages-browser-smoke.py` for the Pages isolation path.

Run the [published Pages check](tests/verify-published-pages.py) from the repository root with the same browser test setup. It checks the deployed version independently of your local build.

```powershell
$env:PAGES_URL = 'https://ttomohisa.github.io/htmlapps-reverse-clip/'
python tests/verify-published-pages.py
```

## Physical-device checks

On Android Chrome, try a video from Photos and one from Downloads. If a file provider blocks direct Worker access, inputs up to 64 MiB can use an in-memory copy; larger inputs must not use this fallback. Test cancellation and retry, portrait and landscape playback, Japanese and English text, long filenames and actual saved playback. Check native sharing separately on supported devices. Record the device, browser, input source, selected range and outcome.

Desktop viewport and user-agent tests do not establish physical-device compatibility, audible quality or sustained memory use. iPhone Safari, HEVC and HDR fidelity are not claimed. The [original RC checklist](docs/release/RC_CHECKLIST.md) is historical evidence, not a sign-off for this build.
