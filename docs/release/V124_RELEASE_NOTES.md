# Reverse Clip v1.2.4

## 変更点

- スマホなどで見出しをたどると、PC向けのドロップ案内が空の見出しとして残ることがありました。案内を表示しないときは、その見出しも読み上げの対象から外れます。
- PCでは動画を選ぶと、見出しが「動画をここにドロップ」から「動画を変更」に切り替わります。動画の変換と保存の手順は同じです。

## What's new

- Heading navigation now skips the desktop drop instruction when the picker hides it on narrow or short touch screens. The picker group still has a name in both languages.
- On desktop, the picker heading changes from “Drop a video here” to “Change video” after selection. Export and saving are unchanged.

## ダウンロード / Downloads

オフラインで使う場合はST版を選んでください。どの版でもDecompressionStreamに対応したブラウザが必要です。MT版はクロスオリジン分離とSharedArrayBufferに対応した配信環境が必要です。

| File | Use |
| --- | --- |
| `reverse-clip-v1.2.4.html` | ST: open directly, including offline |
| `reverse-clip-v1.2.4.self-extract.html` | Compressed ST: open directly, including offline |
| `reverse-clip-v1.2.4.mt.html` | MT: cross-origin-isolated host with SharedArrayBuffer |
| `reverse-clip-v1.2.4.mt.self-extract.html` | Compressed MT: same hosting requirements |

All variants require DecompressionStream for the embedded runtime. Compressed HTML also uses it at startup. Use `SHA256SUMS.txt` to verify the downloads. The two pairs of dependency and self-extract manifests describe the same HTML bytes under their build names (`index*.html`). The embedded UTC timestamp for official builds is the source commit time so retries can reproduce the same bytes. Short H.264 MP4 is the primary tested format. This release does not certify physical phones, Safari, OS sharing or prolonged high-resolution workloads.

## Licenses and corresponding source

The application source is MIT-licensed. The embedded FFmpeg and x264 runtime is GPL-2.0-or-later. See `LICENSE`, `THIRD_PARTY_NOTICES.md`, the [matching source archive](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz) and [GPL addendum](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md).
