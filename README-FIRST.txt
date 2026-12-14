Reverse Clip v1.2.0 | 動画逆再生

オフラインで使うには、配布版の「.mt」が付かないHTMLを1つ選び、
Chromeで開いてください。再読み込みすると編集内容と未保存のMP4は消えます。
同じ元動画で作った最後の1本は、「前の完成版に戻す」で復元できます。

For offline use, choose one HTML file without ".mt" and open it in Chrome.
Start with a short H.264 MP4. Select a section, choose Reverse or Ping-pong,
create the MP4, then preview and save it. Audio is off by default.
Save before replacing the source or reloading. Restore last MP4 keeps only
the most recent finished clip for the current source in this tab.

Downloads / 配布版:
https://github.com/ttomohisa/htmlapps-reverse-clip/releases/latest

v1.2.0 file names / ファイル名:
  reverse-clip-v1.2.0.html                  ST, offline / オフライン用
  reverse-clip-v1.2.0.self-extract.html     ST, compressed / 自己展開版
  reverse-clip-v1.2.0.mt.html               MT, hosted / Web配信用
  reverse-clip-v1.2.0.mt.self-extract.html  MT, hosted / Web配信用・自己展開版

MT needs a cross-origin-isolated web server and SharedArrayBuffer.
MT版は隔離設定が必要です。HTMLを直接開く場合はST版を使ってください。
Check the version under ? > About this app / 「？」→「アプリ情報」.
For available versions and SHA-256 checksums, see the published releases.

Source checkout / ソースからのビルド:
  build-standalone.bat (Windows) → dist/index.html (ST)
  README.ja.md / README.md / VERIFY_OFFLINE.md

License / ライセンス:
  Application: MIT (LICENSE)
  FFmpeg + x264 WASM: GPL-2.0-or-later (THIRD_PARTY_NOTICES.md)
  Matching source and notices / 対応ソース・補足文書:
  https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/tag/video-reverse-v1.10.6
