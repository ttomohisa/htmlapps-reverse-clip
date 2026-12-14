# Third-party notices: Reverse Clip

The [video-reverse-v1.10.6 release](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/tag/video-reverse-v1.10.6) provides both compiled runtimes, their corresponding source and the supplemental license notice.

Reverse Clip's original application source is licensed under the repository's MIT license. Its bundled **video-reverse** WebAssembly runtime links **FFmpeg n9.0.1 and x264**, and is separately identified in its binary metadata as **GPL-2.0-or-later**, not MIT. Both the single-thread (ST) and multi-thread (MT/pthreads) variants use the same license classification. The application license does not replace FFmpeg/x264 license requirements.

## Current compiled runtime provenance

The published, SHA-256-pinned runtime is specified by `reverse-runtime.lock.json`:

- Builder repository: `ttomohisa/htmlapps-ffmpeg-wasm-builder`.
- Exact compiled Builder commit: `8e60da7cf9de644ce3f6cce9c007b17e6a385c53`.
- Builder version: **1.10.6**; profile: `video-reverse`.
- FFmpeg revision: **n9.0.1**, commit `bf1b838f2ab88b4f8fd83443325c782ea0e0f7fa`.
- x264 revision: commit `31e19f92f00c7003fa115047ce50978bc98c3a0d`.
- Emscripten toolchain: **6.0.6**, source commit `ce75e06884093bcefb86a6b8fd56a5d62a4cc245`.
- Public dedicated Builder profile Release: [video-reverse-v1.10.6](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/tag/video-reverse-v1.10.6).
- Public matching source file: [ffmpeg-wasm-sources-v1.10.6.tar.gz](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz); hash `9ceb47a5f46fb3484f8b1f6a8fa37e6d0dc4144aa09d78939ac9d23e8ab5ce92`.

Exact variant-specific `ffmpeg.js` and `ffmpeg.wasm` SHA-256 values, and the shared `browser-ffmpeg.js` loader digest, are recorded in `reverse-runtime.lock.json`. Builds reject mismatches. The ST output supports standalone local use; the MT variant requires cross-origin isolation and SharedArrayBuffer.

## Corresponding source and notices — public Builder profile distribution

The source archive includes the FFmpeg, x264 and Emscripten source trees, Builder build scripts and the `video-reverse` runner. Both binary ZIPs include FFmpeg, x264 and Emscripten license texts and `BUILDINFO.txt`.

The original ZIPs list the general Builder version `v1.10.6` and their generic third-party notices omit the `video-reverse` profile name. Use the dedicated profile release above, not the general Builder tag. The [GPL/x264 license addendum](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md) explains the difference and applies to both original binaries. SHA-256: `e011d66e3451dbf5ffa5f67f26636749664a69d285a3cfc665a71e36635e15f3`.

## GitHub Pages MT isolation helper

The GitHub Pages `/mt/` deployment conditionally loads `coi-serviceworker` **v0.1.7**, by Guido Zuidhof and contributors (MIT). Its exact commit and SHA-256 are pinned in `coi-serviceworker.lock.json`, with its notice in `licenses/coi-serviceworker-MIT.txt`. This helper is **not embedded** in the ST or MT single-HTML artifacts; it is a hosted Pages isolation fallback and is not a media upload or telemetry component.
