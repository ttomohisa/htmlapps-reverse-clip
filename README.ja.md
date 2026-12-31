# Reverse Clip / 動画逆再生

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/workflows/deploy-pages.yml)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-16624f)](https://ttomohisa.github.io/htmlapps-reverse-clip/)
[![App: MIT](https://img.shields.io/badge/app%20license-MIT-blue)](LICENSE)
[![FFmpeg: GPL](https://img.shields.io/badge/FFmpeg%20WASM-GPL--2.0--or--later-blue)](THIRD_PARTY_NOTICES.md)

[English README](README.md)

動画の好きな区間を逆再生したり、通常再生から逆再生へ折り返す「往復再生」のMP4を作るアプリです。動画をサーバーへアップロードせず、ブラウザ内で処理します。登録・インストールは不要です。

オフライン用のHTMLは[最新のGitHub Release](https://github.com/ttomohisa/htmlapps-reverse-clip/releases/latest)からダウンロードできます。手元のファイルのバージョンは「？」→「アプリ情報」で、各版の変更点は[変更履歴](CHANGELOG.md)で確認できます。

## デモ

### [GitHub PagesでReverse Clipを開く](https://ttomohisa.github.io/htmlapps-reverse-clip/)

通常のページは**シングルスレッド版（ST）**です。対応ブラウザ向けに[マルチスレッド版（MT）](https://ttomohisa.github.io/htmlapps-reverse-clip/mt/)も公開しています。Webページの読み込みには通信が必要ですが、選択した動画の変換処理は端末内で行います。

MT版を初めて開くと、ページが自動で再読み込みされることがあります。開き直すよう案内が出たままなら、**動画を選ぶ前に**一度再読み込みしてください。案内が消えない場合は[通常版（ST）](https://ttomohisa.github.io/htmlapps-reverse-clip/)をご利用ください。

[![Reverse Clipの区間編集画面](assets/screenshot.png)](https://ttomohisa.github.io/htmlapps-reverse-clip/)

ローカルで生成したサンプル動画の編集画面です。サムネイルの両端のハンドルで区間を指定し、PCでは右側で出力を設定します。スマホでは「出力設定へ」で同じ設定に移れます。**Android実機による動作確認を表す画像ではありません。**

## 主な機能

- **好きな区間を逆再生** — 動画の開始・終了位置を選び、逆向きに再生するH.264 MP4を作れます。
- **往復再生MP4を作成** — 通常再生から逆再生へつなぎ、折り返し地点の重複フレームを除いて1本の動画にします。
- **音声も逆再生・往復再生** — 初期設定は音声なし。対応する音声トラックがあれば、選んだ再生モードに合わせてAAC音声を付けられます。
- **結果を確認して保存** — 完成したMP4をプレビューし、ファイル名を変更して保存できます。
- **PCとスマートフォンで操作** — 「動画 → 編集 → 結果」のスマホ向け画面、日英切替、中止・再試行に対応します。
- **単一HTML・ローカル処理** — FFmpeg WASMなどをHTMLに内包し、選んだ動画は端末内で変換します。

## すぐに使う

### Webで使う

[デモを開く](https://ttomohisa.github.io/htmlapps-reverse-clip/)だけで利用できます。アカウント登録もインストールも必要ありません。

### 単一HTMLをオフラインで使う

[最新のGitHub Release](https://github.com/ttomohisa/htmlapps-reverse-clip/releases/latest)で、**ファイル名に `.mt` が付かないHTMLを1つ**ダウンロードしてください。Chromeで直接開くと、オフラインでも使えます。容量の小さい `.self-extract.html` は開くと自動で展開されます。ソースコードのZIPやサーバーは不要です。

**MT版**の2ファイルは、クロスオリジン分離とSharedArrayBufferに対応したWeb配信環境が必要です。`file://` で直接開いても変換できません。

## 使い方

1. **動画：** 短いH.264 MP4を選びます。PCではドロップもできます。読み込み後にShift＋Tabを押すと、動画を選び直せます。スマホでは「動画を選ぶ」か「撮影する」を使います。写真アプリから開けないときは「ファイルから選択」をお試しください。
2. **編集：** 使いたい場面で「ここから5秒」を押すか、タイムラインや秒数入力で開始・終了を指定します。残りが5秒未満なら末尾まで、0.5秒未満なら最後の0.5秒を選びます。書き出し条件を外れても元動画の選択範囲は再生できます。15fpsに戻すだけで条件を満たす場合は、その場で切り替えられます。
3. **逆再生**または**往復再生**を選びます。
4. まずは**長辺360pxまたは720px**を選びます。720p級・1080p級は試験設定です。30fpsは長辺720px以下の設定で、5秒までの区間に使えます。
5. 初期設定は**音声なし**です。対応する音声が見つかると、音声付きに切り替えられます。音声の確認中も無音で作成でき、中止すると音声の確認が再開します。
6. MP4を作成します。途中で動画や設定を変更するには、先に「処理を中止」を押します。
7. **結果：** 完成動画を再生し、ファイル名を確認して保存します。「仕上がりを試す」は長辺360px以下・15fps・音声なしの試作です。出力寸法・fps・音声が設定と一致すれば「この動画を保存」で保存できます。異なる場合は「この設定でMP4を作成」を選びます。

**前の完成版に戻す**

区間や設定を変えた後でも、「出力設定」の「前の完成版に戻す」を押すと、直前のMP4と設定、ファイル名が戻ります。次の変換を中止したときや、変換に失敗したときも使えます。残るのは最後に完成した1本だけです。元動画を選び直すか、ページを再読み込みすると復元できなくなります。

**音声だけを変える**

音声を切り替えて、もう一度MP4を作成します。区間・再生モード・画質・fpsが同じで、作成済みの映像が残っていれば、映像は変換し直しません。音声を付けられなかったときは、音声付きで再試行するか、「音声なし」を選んで作成してください。

対応端末では「動画を共有」から共有先を選べます。再読み込みする前に保存してください。未保存の結果がある状態で別の動画へ切り替えると、破棄の確認を表示します。変換に失敗した場合や出力が不完全な場合は、完成済みMP4として保存させません。なお、ダウンロード開始の表示だけでは、端末への保存完了を保証しません。

### 画面例

| PC表示（日本語） | スマホ幅（日本語） |
| --- | --- |
| ![Reverse ClipのPC編集画面](assets/screenshot.png) | ![Reverse Clipのスマホ幅の編集画面](assets/screenshot-mobile.png) |

[英語版PC画面](assets/screenshot-en.png) · [英語版スマホ幅画面](assets/screenshot-mobile-en.png) · [画像の検証記録](docs/release/RC_SCREENSHOT_ASSET_MANIFEST.json)

合成動画を読み込んだ変換前の編集画面です。PC版Chromeの表示幅を変えて撮影したもので、スマホ実機の画面ではありません。

## GitHub Pagesでの公開

`main` に変更が入ると、[公開ワークフロー](.github/workflows/deploy-pages.yml)が依存ファイルを固定してHTMLを生成し、GitHub Pagesへ配信します。

- `/`：通常のST版
- `/mt/`：同一オリジンの補助スクリプトで必要な隔離環境を用意したMT版
- `/index.mt.html`：配信先で隔離用のヘッダーを設定する場合に使う、補助スクリプトなしのMT版

ほかのホスティング環境でMT版を使う場合も、対応するブラウザと隔離設定が必要です。

## 開発とビルド

```text
.
├─ src/index.template.html             # 日本語・英語を含むアプリ本体
├─ app.config.json                     # アプリの版数・出力先
├─ reverse-runtime.lock.json           # ST/MT WASMと対応ソースのハッシュ
├─ build-standalone.bat / .ps1          # Windows用の単一HTMLビルダー
├─ scripts/prepare-pages.ps1           # PagesのST/MT配信構成
├─ dist/index.html                     # 生成するST版HTML
├─ dist/index.self-extract.html        # 圧縮されたST版HTML
├─ dist/index.mt.html                  # 生成するMT版HTML
├─ dist/index.mt.self-extract.html     # 圧縮されたMT版HTML
└─ .github/workflows/                   # ビルド検証・デプロイ
```

Windowsでソースからビルドするには、`build-standalone.bat` を実行します。初回は依存ファイルの取得にネット接続が必要です。ルートの `reverse-clip.html` と `reverse-clip.mt.html` は、それぞれST版・MT版の通常HTMLのコピーです。変更する場合は生成物ではなく、`src/index.template.html` などを編集してください。

Node.jsのテストをすべて実行するには、PowerShell 7（`pwsh`）、Node.js 24、libx264対応のFFmpeg、`tar.exe`（現行のWindowsに付属）をPATHから実行できるようにしてください。テストは `dist/` と `pages-dist/` の生成物を使うため、リポジトリのルートで次の順に実行します。

```powershell
./scripts/check-powershell-syntax.ps1
./scripts/check-repository.ps1
./scripts/prepare-pages.ps1
node --test
```

FFmpeg WASMのバイナリ・対応ソース・ライセンス補足文書はSHA-256で固定しています。ST版・MT版の配布情報、ハッシュの照合方法、ブラウザでの試験は[オフライン検証手順](VERIFY_OFFLINE.md)にまとめています。詳しい仕様は[製品仕様](APP_SPEC.md)を参照してください。

## プライバシーと通信

- 読み込み・逆再生・プレビュー・MP4生成はブラウザ内で行います。「動画を共有」で共有先を選んだ場合にだけMP4を渡します。
- 生成HTMLには `connect-src 'none'` を含むContent Security Policyがあり、実行時に外部CDNのFFmpeg等を読み込みません。
- Web版では最初にページを取得する通信があります。MT版の隔離用スクリプトも同一サイトから読み込みますが、動画のアップロードには使いません。
- Androidのファイル提供元によっては、動画を直接読み込めないことがあります。その場合に限り、**64MiB以下のファイル**を端末内のメモリへ一時コピーして再試行することがあります。サーバー送信ではありません。

## 制限事項

- 一度に選べるのは**1 GiB以下の動画1本**です。主な対象はWindows・AndroidのChromeで扱う短い**H.264 MP4**です。H.264 MOVや一部のフレームレート・回転動画はPC版Chromeで検証していますが、あらゆる撮影動画の動作を保証するものではありません。
- 出力は**H.264 MP4・既定15fps**です。30fpsは上記の条件で選べます。元動画のフレームレートは保持しません。フレーム境界へ合わせるため、指定時刻がわずかに調整されることがあります。
- 通常利用では**0.5～5秒程度**の短い区間を想定しています。最大10秒の処理は試験的な対応で、1080p級は5秒までです。処理時間とメモリ使用量は端末によって異なります。
- **既定は音声なし**です。音声の逆再生は対応トラックだけ利用でき、複数音声トラックの選択には対応していません。
- HEVC/H.265への対応やHDR・10-bitの色再現は**保証していません**。スマホ実機やSafariでの動作、OSの共有機能、高解像度での長時間処理も動作保証の対象外です。
- どの版も、動画の変換にはブラウザの展開機能（`DecompressionStream`）が必要です。ローカルで直接開く場合はST版を使ってください。
- MP4の保存はブラウザへ依頼する方式です。見当たらない場合は端末のダウンロード先を確認してください。

## 使用ライブラリとライセンス

右上の「？」を開き、末尾の「アプリ情報」でバージョン・ライセンス・処理方式（ST／MT）・ビルド日時（UTC）を確認できます。ダウンロード版には、ソースをコミットした時刻を使っています。フッターがないスマホでも同じ場所にあります。

| 構成要素 | バージョン・参照先 | ライセンス | 用途 |
| --- | --- | --- | --- |
| Reverse Clipアプリ | このリポジトリ | [MIT](LICENSE) | UIと動画変換の操作 |
| FFmpeg + x264 WASM（ST/MT） | [Builder video-reverse-v1.10.6](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/tag/video-reverse-v1.10.6) | GPL-2.0-or-later | 映像・音声処理 |
| coi-serviceworker（Pages MT版のみ） | 0.1.7、[固定コミット](coi-serviceworker.lock.json) | MIT | GitHub Pagesでの隔離環境 |

FFmpeg・x264・Emscripten等の[対応ソース](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/ffmpeg-wasm-sources-v1.10.6.tar.gz)と[GPL補足文書](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder/releases/download/video-reverse-v1.10.6/VIDEO_REVERSE_LICENSE_ADDENDUM.md)は公開済みです。アプリ本体がMITでも、組み込まれたFFmpeg/x264 WASMのGPLライセンスは別に適用されます。詳細は[第三者ライセンス表記](THIRD_PARTY_NOTICES.md)を参照してください。

## v1.2.5

支援技術で開始・終了ハンドルをたどるとき、2つを含む操作グループの名前が「選択区間」と分かるようになりました。[リリースノート](docs/release/V125_RELEASE_NOTES.md)

## v1.2.4

スマホで見出しをたどるときに空の項目が出なくなりました。「動画を読み込む」の操作グループから選択や撮影に進めます。[リリースノート](docs/release/V124_RELEASE_NOTES.md)

## v1.2.3

保存版で音声の作成中に特定のエラーが起きると、作成済みの映像を残して、音声だけを一度やり直します。[リリースノート](docs/release/V123_RELEASE_NOTES.md)

## v1.2.2

ST版でMP4作成中に特定のエラーが起きると、止まった区間だけを一度やり直します。[リリースノート](docs/release/V122_RELEASE_NOTES.md)

## v1.2.1

動画を読み込んだ後、PCでShift＋Tabを押して「撮影する」「動画を選ぶ」に戻るときに、ボタンがヘッダーに隠れる不具合を修正しました。[リリースノート](docs/release/V121_RELEASE_NOTES.md) · [変更履歴](CHANGELOG.md)

不具合や改善案はGitHub Issuesからお知らせください。[開発への参加方法](CONTRIBUTING.md)も参照できます。

## バージョンとライセンス

ヘルプの「アプリ情報」で、このファイルの版、生成日時（UTC）、本体のライセンス全文とソースコードの入手先を確認できます。画面幅が820px以下のときも同じ場所から開けます。「バージョン情報をコピー」に含まれるのは公開ビルド情報だけです。入力内容やファイル名は含みません。同梱ソフトウェア・素材の利用条件は、各項目の原文と帰属表示をご確認ください。
