# Reverse Clip v1.2.0

## 変更点

- 「前の完成版に戻す」で、編集や変換の中止・失敗後に、同じ動画で最後に作ったMP4と設定、ファイル名を戻せます。別の動画を選ぶか、ページを再読み込みすると消えます。
- 「ここから5秒」で再生位置から区間を選べます。PCでは動画の横に書き出し設定を並べ、スマホでは「出力設定へ」で移動できるようにしました。
- 音声だけを変える場合は、条件が同じなら映像を再利用します。試作が指定したサイズ・fps・音声と一致すれば、そのまま保存できます。
- 15fpsの逆再生で、2.1秒など一部の区間をMP4にできない問題を修正しました。

## What's new

- Restore the last completed MP4, settings and filename after an edit, cancellation or failed export. Choosing a new source or reloading clears it.
- Select up to five seconds from the playhead. Export controls sit beside the video on desktop, with a shortcut on phones.
- Reuse matching video when only audio changes. Save a draft directly if its dimensions, frame rate and audio match the requested output.
- Fix 15fps reverse exports that failed when joining chunks for certain selections, including 2.1 seconds.

## ダウンロード / Downloads

オフラインで使う場合はST版を選んでください。どの版でもDecompressionStreamに対応したブラウザが必要です。MT版はクロスオリジン分離とSharedArrayBufferに対応した配信環境が必要です。

| File | Use |
| --- | --- |
| `reverse-clip-v1.2.0.html` | ST: open directly, including offline |
| `reverse-clip-v1.2.0.self-extract.html` | Compressed ST: open directly, including offline |
| `reverse-clip-v1.2.0.mt.html` | MT: cross-origin-isolated host with SharedArrayBuffer |
| `reverse-clip-v1.2.0.mt.self-extract.html` | Compressed MT: same hosting requirements |

All variants require DecompressionStream for the embedded runtime. Compressed HTML also uses it at startup. Use `SHA256SUMS.txt` to verify the downloads. The two pairs of dependency and self-extract manifests describe the same HTML bytes under their build names (`index*.html`). The embedded UTC timestamp for official builds is the source commit time so retries can reproduce the same bytes. Short H.264 MP4 is the primary tested format. This release does not certify physical phones, Safari, OS sharing or prolonged high-resolution workloads.

## Licenses and corresponding source

The application source is MIT-licensed. The embedded FFmpeg and x264 runtime is GPL-2.0-or-later. See `LICENSE`, `THIRD_PARTY_NOTICES.md`, the [matching source archive](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz) and [GPL addendum](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md).
