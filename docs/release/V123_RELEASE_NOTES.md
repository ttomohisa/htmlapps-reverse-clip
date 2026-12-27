# Reverse Clip v1.2.3

## 変更点

- Linux版WebKitで保存版から音声付きのMP4を作成したときに、音声の処理が途中で止まることがありました。該当するエラーが起きると、完成した映像を残して音声だけをやり直します。
- 自動でやり直すのは、映像と音声を合わせて書き出し1回につき1回までです。やり直し中も中止できます。音声付きで作成できなかった場合に、無音の動画を代わりに保存することはありません。

## What's new

- The offline edition could stop while creating audio in Linux WebKit. For the specific early error we observed, it now keeps the verified video and retries only the audio.
- Each export has one automatic retry shared by video and audio. You can still cancel. If audio encoding fails, the app keeps Save disabled for that result.

## ダウンロード / Downloads

オフラインで使う場合はST版を選んでください。どの版でもDecompressionStreamに対応したブラウザが必要です。MT版はクロスオリジン分離とSharedArrayBufferに対応した配信環境が必要です。

| File | Use |
| --- | --- |
| `reverse-clip-v1.2.3.html` | ST: open directly, including offline |
| `reverse-clip-v1.2.3.self-extract.html` | Compressed ST: open directly, including offline |
| `reverse-clip-v1.2.3.mt.html` | MT: cross-origin-isolated host with SharedArrayBuffer |
| `reverse-clip-v1.2.3.mt.self-extract.html` | Compressed MT: same hosting requirements |

All variants require DecompressionStream for the embedded runtime. Compressed HTML also uses it at startup. Use `SHA256SUMS.txt` to verify the downloads. The two pairs of dependency and self-extract manifests describe the same HTML bytes under their build names (`index*.html`). The embedded UTC timestamp for official builds is the source commit time so retries can reproduce the same bytes. Short H.264 MP4 is the primary tested format. This release does not certify physical phones, Safari, OS sharing or prolonged high-resolution workloads.

## Licenses and corresponding source

The application source is MIT-licensed. The embedded FFmpeg and x264 runtime is GPL-2.0-or-later. See `LICENSE`, `THIRD_PARTY_NOTICES.md`, the [matching source archive](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz) and [GPL addendum](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md).
