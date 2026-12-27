# Reverse Clip v1.2.5

## 変更点

動画を読み込むと、開始・終了ハンドルなどの操作が「選択区間」というグループとして支援技術に伝わります。英語に切り替えるとグループ名も「Selection」に切り替わります。区間の調整や保存の手順は同じです。

## What's new

The trim controls now appear together under “Selection” in the accessibility tree. The group name follows the visible title when you switch languages. Each slider keeps its own label and keyboard controls.

## ダウンロード / Downloads

オフラインで使う場合はST版を選んでください。どの版でもDecompressionStreamに対応したブラウザが必要です。MT版はクロスオリジン分離とSharedArrayBufferに対応した配信環境が必要です。

| File | Use |
| --- | --- |
| `reverse-clip-v1.2.5.html` | ST: open directly, including offline |
| `reverse-clip-v1.2.5.self-extract.html` | Compressed ST: open directly, including offline |
| `reverse-clip-v1.2.5.mt.html` | MT: cross-origin-isolated host with SharedArrayBuffer |
| `reverse-clip-v1.2.5.mt.self-extract.html` | Compressed MT: same hosting requirements |

All variants require DecompressionStream for the embedded runtime. Compressed HTML also uses it at startup. Use `SHA256SUMS.txt` to verify the downloads. The two pairs of dependency and self-extract manifests describe the same HTML bytes under their build names (`index*.html`). The embedded UTC timestamp for official builds is the source commit time so retries can reproduce the same bytes. Short H.264 MP4 is the primary tested format. This release does not certify physical phones, Safari, OS sharing or prolonged high-resolution workloads.

## Licenses and corresponding source

The application source is MIT-licensed. The embedded FFmpeg and x264 runtime is GPL-2.0-or-later. See `LICENSE`, `THIRD_PARTY_NOTICES.md`, the [matching source archive](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz) and [GPL addendum](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md).
