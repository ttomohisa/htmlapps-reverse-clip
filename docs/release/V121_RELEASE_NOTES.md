# Reverse Clip v1.2.1

## 変更点

- オフラインで動画を再生できても音声が選べない場合に、64 MiB以下のファイルに限りブラウザ内で読み込みを再試行します。
- 動画を読み込んだ後、PCでShift＋Tabを押して「撮影する」「動画を選ぶ」に戻るときに、ボタンがヘッダーに隠れる不具合を修正しました。
- 視差効果を減らす設定のとき、音声を選べるようになった瞬間も文字が薄くなりません。
- ヘルプの「アプリ情報」で、保存版でもライセンスとバージョンを確認できます。

## What's new

- When WebKit can play a local video but a worker cannot read it, audio detection now retries for files up to 64 MiB.
- On desktop, Shift+Tab from the video preview now keeps Record video and Choose video visible below the header.
- When you prefer reduced motion, the audio setting appears at full contrast as soon as it becomes available.
- Check the version and licenses offline under About this app in Help.

## ダウンロード / Downloads

オフラインで使う場合はST版を選んでください。どの版でもDecompressionStreamに対応したブラウザが必要です。MT版はクロスオリジン分離とSharedArrayBufferに対応した配信環境が必要です。

| File | Use |
| --- | --- |
| `reverse-clip-v1.2.1.html` | ST: open directly, including offline |
| `reverse-clip-v1.2.1.self-extract.html` | Compressed ST: open directly, including offline |
| `reverse-clip-v1.2.1.mt.html` | MT: cross-origin-isolated host with SharedArrayBuffer |
| `reverse-clip-v1.2.1.mt.self-extract.html` | Compressed MT: same hosting requirements |

All variants require DecompressionStream for the embedded runtime. Compressed HTML also uses it at startup. Use `SHA256SUMS.txt` to verify the downloads. The two pairs of dependency and self-extract manifests describe the same HTML bytes under their build names (`index*.html`). The embedded UTC timestamp for official builds is the source commit time so retries can reproduce the same bytes. Short H.264 MP4 is the primary tested format. This release does not certify physical phones, Safari, OS sharing or prolonged high-resolution workloads.

## Licenses and corresponding source

The application source is MIT-licensed. The embedded FFmpeg and x264 runtime is GPL-2.0-or-later. See `LICENSE`, `THIRD_PARTY_NOTICES.md`, the [matching source archive](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz) and [GPL addendum](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md).
