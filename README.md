# Reverse Clip / 動画逆再生

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/workflows/deploy-pages.yml)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-16624f)](https://ttomohisa.github.io/htmlapps-reverse-clip/)
[![App: MIT](https://img.shields.io/badge/app%20license-MIT-blue)](LICENSE)
[![FFmpeg: GPL](https://img.shields.io/badge/FFmpeg%20WASM-GPL--2.0--or--later-blue)](THIRD_PARTY_NOTICES.md)

[日本語版 README](README.ja.md)

Reverse a short video, or make it play forward and then backward (ping-pong), and save the result as an MP4. Everything runs in your browser without uploading the selected video. No account or installation is needed.

Download the standalone HTML from the [latest GitHub Release](https://github.com/ttomohisa/htmlapps-reverse-clip/releases/latest). To check a saved copy, open **? → About this app** and look up its version in the [changelog](CHANGELOG.md).

## Live demo

### [Open Reverse Clip on GitHub Pages](https://ttomohisa.github.io/htmlapps-reverse-clip/)

The root page runs the **single-thread (ST)** version. An [isolated multi-thread (MT) page](https://ttomohisa.github.io/htmlapps-reverse-clip/mt/) is also available for supported browsers. The web page is downloaded normally, but the video you select is processed on your device.

The MT page may reload automatically on your first visit. If the isolation message stays on screen, reload once **before choosing a video**. If the message persists, use the [standard ST page](https://ttomohisa.github.io/htmlapps-reverse-clip/).

[![Reverse Clip timeline editor in desktop Chromium](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-reverse-clip/)

The editor shows a locally generated sample in Chromium. Drag the handles on the filmstrip to select a section. Desktop export settings sit beside the video. On a phone, use **Go to output** to reach them. This screenshot is **not physical Android device certification**.

## Features

- **Reverse a selected section** — Choose the start and end points and create a backward-playing H.264 MP4.
- **Create a ping-pong clip** — Play the section forward and then backward in one MP4, excluding repeated frames at the turning point.
- **Include audio** — Output is silent by default. With a supported track, the AAC audio follows the selected playback mode.
- **Preview before saving** — Review the generated video, edit the output filename and download the MP4.
- **Work on phones and PCs** — Japanese/English UI, a mobile Video → Edit → Result flow, and controls for cancellation and retry.
- **Keep source files local** — The FFmpeg WebAssembly runtime and supporting files are embedded in the standalone HTML, without runtime CDN or media upload requests.

## Quick start

### Use it on the web

Open the [GitHub Pages demo](https://ttomohisa.github.io/htmlapps-reverse-clip/) in a compatible browser, then select a video. No sign-in or installation is required.

### Use a standalone HTML file offline

Open the [latest GitHub Release](https://github.com/ttomohisa/htmlapps-reverse-clip/releases/latest) and download **one HTML file without `.mt` in its name**. Open it directly in Chrome, even when offline. The smaller `.self-extract.html` file unpacks itself when you open it. You do not need the source ZIP, a server or any other files.

Both **MT** files require cross-origin isolation and SharedArrayBuffer. They cannot convert a video when opened directly via `file://`.

## How to use

1. **Video:** Choose or drop a short H.264 MP4. On desktop, press Shift+Tab after loading to return to the video buttons. On a phone, use **Choose video** or **Record video**. If your photos app cannot open the video, try **Choose from files**.
2. **Edit:** Use **Select 5s from here** at the desired scene, or set the boundaries with the timeline or time fields. Near the end it selects the remaining time, with a minimum of the final half-second. You can play a valid source selection even with incompatible export settings. Use **Switch to 15fps** when that change makes the selection exportable.
3. Select **Reverse** or **Ping-pong**.
4. Start with **360px or 720px long edge**. The 720p and 1080p presets are experimental. For 30fps, select at most 5 seconds and a long-edge preset of 720px or less.
5. Leave **No audio** selected or include the detected audio. You can start a silent export while the track is being checked. Cancelling that export resumes the check.
6. Create the MP4. To change the source or settings during export, select **Cancel conversion** first.
7. **Result:** Preview the output, choose a filename and save the MP4. **Try a draft** makes a silent 15fps preview up to 360px on the long edge. Use **Save this video** when its dimensions, frame rate and audio match your output settings. Otherwise, select **Create MP4 with these settings**.

**Restore last MP4**

After changing a setting or the selected section, choose **Restore last MP4** in the output settings. It brings back the clip, its settings and its filename without rendering again, even after a cancelled or failed attempt. Only the most recent clip ready to save is kept. Replacing the source or reloading the page clears it.

**Change just the audio**

Change the audio setting and create the MP4 again. When the section, playback mode, quality and frame rate match, the app can reuse the encoded video if it is still in memory. If adding audio fails, retry or select **No audio** and create the MP4 again.

On supported devices, **Share video** opens the system share sheet. Save before reloading. Choosing another source while an unsaved result is present asks for confirmation. Failed or incomplete results are not offered as valid MP4 downloads. Download initiation does not by itself guarantee that the browser or operating system finished saving the file.

### Screenshots

| Desktop (English) | Mobile-size viewport (English) |
| --- | --- |
| ![Reverse Clip desktop editor](assets/screenshot-en.png) | ![Reverse Clip mobile editor](assets/screenshot-mobile-en.png) |

[Japanese desktop](assets/screenshot.png) · [Japanese mobile viewport](assets/screenshot-mobile.png) · [Screenshot verification record](docs/release/RC_SCREENSHOT_ASSET_MANIFEST.json)

These are pre-export editor views of a synthetic video in desktop Chrome at two viewport sizes, not photos from a physical device.

## GitHub Pages deployment

A push to `main` triggers [the Pages workflow](.github/workflows/deploy-pages.yml), which builds the pinned assets and deploys the generated pages.

- `/` serves the single-thread standalone app.
- `/mt/` serves the multi-thread build with a locally hosted, pinned cross-origin-isolation Service Worker.
- `/index.mt.html` is the raw MT build for hosts that provide isolation headers.

On other hosting services, MT requires equivalent isolation support. Do not serve the MT file without the necessary browser security environment.

## Development and build

```text
.
├─ src/index.template.html             # Editable app source (JA/EN)
├─ app.config.json                     # App version and output paths
├─ reverse-runtime.lock.json           # ST/MT WASM and corresponding-source hashes
├─ build-standalone.bat / .ps1          # Windows single-HTML builder
├─ scripts/prepare-pages.ps1           # ST/MT GitHub Pages layout
├─ dist/index.html                     # Generated readable ST HTML
├─ dist/index.self-extract.html        # Generated compressed ST HTML
├─ dist/index.mt.html                  # Generated MT HTML
├─ dist/index.mt.self-extract.html     # Compressed MT HTML
└─ .github/workflows/                   # Validation and deployment
```

To build from source on Windows, run `build-standalone.bat`. The first build downloads the pinned dependencies. The root files `reverse-clip.html` and `reverse-clip.mt.html` are exact copies of the readable ST and MT builds. Edit the source template, not the generated files.

For the full Node test suite, put PowerShell 7 (`pwsh`), Node.js 24, FFmpeg with libx264 and `tar.exe` (included with current Windows versions) on your PATH. Run these commands in order from the repository root. The tests use the generated files in `dist/` and `pages-dist/`.

```powershell
./scripts/check-powershell-syntax.ps1
./scripts/check-repository.ps1
./scripts/prepare-pages.ps1
node --test
```

The build verifies FFmpeg WebAssembly files by SHA-256 before embedding them. See [offline and distribution checks](VERIFY_OFFLINE.md) for the ST/MT manifests, checksum verification and browser tests. See [APP_SPEC.md](APP_SPEC.md) for the full specification.

## Privacy and offline behavior

- Normal conversion does not upload your selected video. Native sharing hands it to a destination only when you choose one. Decoding, reversal, preview and export run in the browser.
- The generated HTML uses a restrictive Content Security Policy including `connect-src 'none'`; the runtime has no remote FFmpeg/CDN requirement.
- The GitHub Pages version makes normal requests to load the page. Its MT path also loads a same-origin isolation helper; this does not upload the video.
- Some Android file providers cannot be read directly by the Worker. For source files **up to 64 MiB**, the app may conditionally make a temporary copy **in device memory** to retry. This is not a server upload.

## Limitations and compatibility

- Choose one file at a time, up to **1 GiB**. Short **H.264 MP4** videos in Windows or Android Chrome are the main target. Desktop Chrome tests also cover selected H.264 MOV, frame-rate and rotation cases, but that does not guarantee every camera file works.
- Output is **H.264 MP4 at 15fps by default**, with experimental 30fps under the limits above. Source frame rate is not preserved, and selection boundaries can be adjusted slightly to frame boundaries.
- The ordinary recommended range is about **0.5–5 seconds**. Up to 10 seconds is experimental; the 1080p-class option is limited to 5 seconds. Processing time and memory use vary by device.
- **Silent output is the default.** Optional reversed audio is available only when the source audio can be read and processed; multiple audio-track selection is not supported.
- HEVC/H.265 and HDR/10-bit color fidelity are **not guaranteed**. Release testing does not certify physical phones, Safari, OS sharing or prolonged high-resolution processing.
- All variants require `DecompressionStream` to unpack the embedded video runtime. Use ST for direct `file://` access.
- Saving is initiated through the browser. Check your Downloads location if the output does not appear.

## Dependencies and licenses

Open **? → About this app** for the version, license, ST/MT variant and UTC build timestamp. Release downloads use the source commit time. On a phone this information stays available even though the footer is hidden.

| Component | Version / source | License | Purpose |
| --- | --- | --- | --- |
| Reverse Clip application | This repository | [MIT](LICENSE) | UI and browser-side workflow |
| FFmpeg + x264 WASM (ST/MT) | [Builder video-reverse-v1.10.6](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/tag/video-reverse-v1.10.6) | GPL-2.0-or-later | Video/audio processing |
| coi-serviceworker (Pages MT only) | 0.1.7, [pinned commit](coi-serviceworker.lock.json) | MIT | GitHub Pages isolation fallback |

The matching [FFmpeg/x264/Emscripten corresponding source](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz) and [GPL notice addendum](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md) are publicly available. The MIT license for the application does **not** relicense the bundled GPL runtime. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## v1.2.5

The start and end handles now belong to a group named **Selection** in the accessibility tree. [Release notes](docs/release/V125_RELEASE_NOTES.md)

## v1.2.4

On a phone, heading navigation skips the hidden drop instruction. Use the **Load a video** group to choose or record a video. [Release notes](docs/release/V124_RELEASE_NOTES.md)

## v1.2.3

If WebKit interrupts audio encoding in the offline edition, the app can retry just the audio while keeping the finished video. [Release notes](docs/release/V123_RELEASE_NOTES.md)

## v1.2.2

The ST edition can now retry one interrupted segment during MP4 creation without starting the whole video over. [Release notes](docs/release/V122_RELEASE_NOTES.md)

## v1.2.1

On desktop, Shift+Tab from the video preview now keeps Record video and Choose video visible below the header. [Release notes](docs/release/V121_RELEASE_NOTES.md) · [Changelog](CHANGELOG.md)

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard. Review the separate credits and licenses for bundled software or assets.
