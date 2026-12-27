# Reverse Clip / 動画逆再生 — APP_SPEC.md

## v1.2.5 — selection group

- After loading a video, expose the trim controls as one group labelled by the visible title, “選択区間” or “Selection”. Keep both sliders individually named and keyboard operable. Update the group name when the user switches languages.

## v1.2.4 — headings for video selection

- Show or hide each picker heading together with its text. In both languages the initial narrow or short touch layout omits the desktop drop instruction and its heading. Keep the picker group named and the file and camera actions available.
- On desktop, expose exactly one level-three picker heading. It changes from “Drop a video here” to “Change video” after loading. Preserve keyboard focus on the source preview and the existing tab order.

## v1.2.3 — recovering an interrupted ST audio encode

- Extend the v1.2.2 recovery rule to the optional AAC encoding step. Use the existing single retry per export for either one video segment or audio encoding. Retry only a current job within ten seconds of the affected step starting, for a RuntimeError whose first message line matches the observed null reference error.
- Keep the verified video and the requested audio direction and time range. Show the audio retry in the selected language. Keep cancellation available. A cancelled or replaced job cannot retry. Leave the MT runtime, input handling, track checks and joining unchanged.
- Verify the MP4 and requested AAC track before enabling Save. An audio failure must never turn a request with sound into a silent download.

## v1.2.2 — recovering an interrupted ST video segment

- For ST video encoding, retry the affected segment once per export if its Worker reports a `RuntimeError` for access to a null reference in the first ten seconds of that segment. Display the retry status in the active language and preserve the completed chunks, current settings and cancellation.
- Only a current job can retry. Do not replay a second failed segment or use this path for audio, joining, MT, input errors or a matching log line. Retain the existing bounded file-read fallback and the full MP4 validation before publishing results.

## v1.2.1 — keyboard access to the source

- After loading a video on desktop, Shift+Tab from the preview heading reaches Record video, then Choose video. Keep the entire focus ring below the sticky header and the center of each button visible. On phones, also allow for the step navigation when returning to the video picker. In a short landscape viewport keep the focus ring on Choose from files above the bottom edge.
- With reduced motion enabled, show the audio choice at full opacity as soon as the track check enables it.
- Exercise both paths with a real AAC/MP4 source on ST and isolated MT. Keep the editor, saved MP4, runtime and source-replacement behavior unchanged.

If a Worker cannot read the selected file while checking audio, retry once with the existing in-memory fallback for files up to 64 MiB. Check the current source and cancellation state again after reading. A codec error must not trigger a copy.

## v1.2.0 — editor, MP4 export and distribution

This section supersedes the historical release plans below. Earlier gates are archived evidence, not claims of current device support.

- At 15fps, short tail segments must not cause non-monotonic decode timestamps when reverse chunks are joined. Preserve the selected frame range and order, frame and memory caps, and the requested audio. Check both silent and AAC exports at fractional boundaries on ST and isolated MT.
- Publish the version in `app.config.json` only on an increase on `main`. Tag the exact push SHA. Validate the four HTML files, ST/MT dependency and self-extract manifests, MIT license, GPL source and addendum links, release notes and checksums. Retry only missing draft assets; never move a tag or overwrite existing downloads. Pages is a separate deployment. Release and Pages builds use the commit time (UTC); ordinary local builds use the build clock.
- Open the ST files directly or host the MT files with cross-origin isolation and SharedArrayBuffer. All variants require DecompressionStream to unpack the embedded runtime.

### Editor and draft saving

- Editing invalidates the active result immediately: detach the player, revoke its URL and disable Save, Share and mobile Result navigation. Keep one immutable, verified export for the current source generation. “Restore last MP4” / 「前の完成版に戻す」 is an explicit editor action. It restores the original time fields (not frame-snapped times), mode, quality, fps, audio, preview loop, filename, download-request status and MP4 without invoking the encoder. Stop source playback and focus the restored result.
- A new exportable MP4 replaces this slot, including a verified draft that matches the requested output. Nonmatching drafts, cancellation and failures do not overwrite it. Confirm replacement of an undownloaded result even when it is no longer visible. Never attach an old output to a different source, including a reselected file with the same name and size. Release references on source replacement and page exit. No persistent media, editor state or output history.
- Keep at most one verified video-only MP4 and its optional matching AAC segment in memory for audio changes. Reuse only for the same source generation, snapped start and end, mode, frame rate, quality preset and actual output dimensions. Reuse the same Blob for silent output. Changing audio still requires an explicit Create action. Validate the requested AAC track and output preview before enabling export. A failed audio render may leave a verified video to retry, never a silent substitute. A smaller or slower draft must not displace a full-size video.
- Acceptance: compare restored file bytes, editor fields, filename and encode invocations. For audio toggles, compare compressed H.264 samples and decoded frames, track counts and audio order. Exercise cancellation, deliberate failures, source replacement and memory cleanup on offline ST and isolated MT. Check mobile and desktop, both languages, keyboard focus, and no requests for user media.

- Keep timeline actions in a single row at 320px and above in both languages, with tap targets at least 44px high. Use spacing rather than nested borders for source facts and output details. Preserve the active step, selected mode, keyboard focus, draft notice and progress indicators.
- Lock visible input actions and ignore drops during a conversion. Use the explicit Cancel button to change a source. Late native file events must still invalidate the old job safely. Cancelling a silent job that interrupted an audio probe restarts the probe once, without selecting audio or clearing the cancellation message.
- Label the optional audio action according to the playback mode and show checking, unavailable and missing audio next to the control. Starting the final render from a draft must reveal progress and focus Cancel.

- Desktop widths of 880px and above place source and timeline beside output settings and conversion actions. Phones retain the Video, Edit and Result steps and provide a keyboard-accessible jump to output settings. Start/end handles overlay the source filmstrip. File facts and processing notes are available through disclosures, with errors and recovery actions visible in the editor.
- Repeatedly selecting the current playback mode preserves the verified result and edited filename. Switching to another mode removes it from the active preview until explicitly restored.
- Select 5s from here selects up to five seconds on the editor’s 0.1s grid. At the end of the source, select the remaining interval or the final 0.5s if less remains.
- A valid source interval can be previewed independently of the encoder limits. Offer a one-click return to 15fps when that resolves a frame-rate constraint. Keep the interval and other settings.
- A verified draft with the selected output dimensions, frame rate and audio can be downloaded or shared using its existing MP4. A differing draft still requires a final render before export.

## 2026-11-20 — v1.1.1 editor and distribution regression fixes

- While an encoder job is active, numeric start/end inputs, both range handles, quality/fps/audio options, and mode controls are disabled. A user can intentionally stop the job via Cancel conversion. Settings regain their previous availability after completion, cancellation or failure.
- Invalid numeric trim input must clear the previous green timeline highlight rather than displaying a selection that does not match the fields; never silently clamp typed values.
- Transient thumbnail and source-preview notices and the empty thumbnail strip refresh on a Japanese/English switch without restarting the source.
- The primary file-picker and camera buttons have matching widths and heights. The file-provider fallback is a quiet secondary, touch/small-screen-only text action with an adequate tap target.
- Publish v1.1.1 ST/MT standalone variants and corresponding checksums from the same source as GitHub Pages after the owner merges the PR. Do not overwrite the immutable v1.1.0 Release. Runtime binaries, GPL notices and CSP remain unchanged.
- Validate via Node contracts, rendered desktop/mobile JA/EN tests, real ST and isolated MT MP4 generation, file:// offline ST builds, runtime network checks and GitHub Release artifact integrity. Physical-device, native sharing and prolonged high-resolution load certification remain separate acceptance items.

## 2026-11-06 — v1.1.0 editor and output improvements

This section supersedes historical 15fps-only, UI-freeze and pre-v1.0 status descriptions below. v1.1.0 adds an eight-image local thumbnail timeline, boundary preview while dragging, current-position start/end marking and a stationary selection-focused zoom viewport. Source replacement cancels pending thumbnail work and releases the decoder. Thumbnail failure must not block editing or exporting.

Playback modes use two accessible pressed-state buttons. Output settings show actual dimensions, selected FPS and the maximum source interval. Existing limits remain: 0.5–10s at 15fps, 1080p-class up to 5s. Experimental 30fps is limited to quality presets with long edge <=720px and source intervals <=5s, with the same <=48MiB chunk estimate. Invalid combinations are rejected without modifying user settings. All jobs snapshot their FPS.

Try a draft processes the entire selected interval at <=360px long edge, 15fps, without audio, using the pinned real encoder. Draft results are visibly identified, cannot be saved/shared through the app, and offer an explicit full-MP4 action. Final rendering keeps the chosen settings and output filename. The loop checkbox affects preview playback only; it does not embed a repeat count into the MP4. Native file sharing is exposed only when navigator.canShare confirms file support. It opens the OS share sheet on an explicit click, sanitizes the filename and retains the result on cancellation or failure. User data leaves the device only through a user-selected sharing destination. Normal conversion remains local and CSP stays connect-src none.

Acceptance: synthetic ST/MT real MP4 tests for 30fps reverse/ping-pong/AAC and draft, offline readable/self-extract tests, JA/EN 320/390/1360px layout, source replacement/cancel during thumbnails, exact filenames, bounded thumbnails and no application runtime network. Physical Android/iPhone, OS share-sheet delivery and high-resolution endurance remain separate manual checks.


## Latest raw MT distribution for header-isolated hosts

- Publish `pages-dist/index.mt.html` as a byte-identical copy of `dist/index.mt.html` so Browser Kitty can import the latest deployed main build without the Pages Service Worker bootstrap.
- Preserve the ST Pages root and the Service Worker-isolated `/mt/` route. The raw MT file is for hosts supplying cross-origin isolation headers, not direct use on GitHub Pages or `file://`; the existing MT readiness guard remains unchanged.
- The raw MT route does not change the pinned binaries or CSP. Browser Kitty's importer configuration is maintained separately.

## Phone footer and final Help metadata

- Keep the untruncated app name, language switcher and Help in the header. Keep the footer (version, app MIT, repository) and local-processing badge off phones (up to 820px and short coarse-pointer landscape). Retain the three functional steps at 820px and below.
- Use the downward drop icon only for the desktop picker. Keep Choose video / Record video and a separate unfiltered file picker on small and touch-landscape screens. Hidden native inputs must not add keyboard stops.
- End Help with About this app: version, application MIT text, ST/MT mode, UTC build time and distinct third-party licenses. Keep the Pages-only isolation helper separate from the bundled GPL runtime. MT help must explain isolation even after switching language; only ST supports direct offline opening. Keep the dialog scrollable and lock background scrolling.
- Runtime binaries, security policy and previous release assets are unchanged.

## 履歴：初回公開前の仕様と検証記録

> **当時の状況:** v0.9.0 RC準備中（main統合済み、従来Gate G2/G3未合格、アプリのタグ・正式リリース未実施。Builder専用WASMは公開済み）
> **作成日:** 2026-10-11  
> **目標版:** v1.0.0  
> **アプリ名:** Reverse Clip / 動画逆再生（仮称）  
> **アプリslug:** `reverse-clip`（仮）  
> **新規リポジトリ候補:** `ttomohisa/htmlapps-reverse-clip`（GitHub上で作成済み、2026-10-11確認）  
> **関連資料:** [`DEVELOPMENT_PLAN.md`](./DEVELOPMENT_PLAN.md)

## 2026-10-16 — v0.9.0 RC準備と機能凍結

ユーザーの継続開発指示および版数進行の確認により、
**開発版数のみv0.9.0**へ進める。製品Gate G2と
公開受入Gate G3は未合格のままで、RCの正式合格や
v1.0.0リリースを表明しない。

RC準備では新機能を凍結し、既存のST/MT、逆再生、
往復再生、音声なし初期値とAAC、15fps、入力／出力上限、
Worker/WASMの後片付け、元動画のローカル処理を維持する。
日本語／英語、スクリーンショット、CSP・単一HTML・
ファイル保存、Android実機、ライセンス／FFmpeg Builderの
恒久的な対応ソース配布を点検する。

`docs/release/RC_CHECKLIST.md`で受入項目A-01〜A-14と
実機未確認を明示。Android高負荷×3／RAM、
64MiB以下元動画全量コピー例外、音声聴取、iPhone延期、
実画面スクリーンショット、恒久GPL配布は残件。
Draft PRをマージせず、正式公開・Browser Kitty変更をしない。

## 2026-10-16 — v0.8.0 回転映像とHEVCの異常系検証

[ST/MTの実Chrome CI #38863445237](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/runs/38863445237)
で、180度・270度の表示回転付きMOVを検証した。非対称の
色マーカーを使い、動画の回転後のピクセルと出力MP4のピクセルを
比較し、平均RGB誤差0.46で一致した。元から検証済みの90度も
引き続き正常。完成MP4は実際に正しい向きの画素を持ち、
回転メタデータに依存せず再生できる。

HEVC 8-bit MOVと、10-bit BT.2020/PQタグ付きHEVC MOVも
生成して検証したが、今回のデスクトップChromeでは両方とも
プレビューできず、結果・保存を無効にしたまま安全に失敗した。
**HEVC変換対応やHDRの色精度を証明したわけではない。**
Android/iPhoneの実機、G2の高画質反復やメモリ、恒久的な
GPL対応ソース付きBuilder配布は未受入のまま維持する。

## 2026-10-16 — H.264 MOV・90度回転・破損MP4・複数音声の回帰検証

[ST/MT実Chrome CI #38857118532](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/runs/38857118532)で、
H.264 QuickTime MOVの実変換、90度回転表示の縦長90×160 MP4出力、
ISO BMFFヘッダーだけ残した破損MP4の安全な拒否、
AAC2トラック入力の「音声なし」出力（音声0トラック）を
確認した。プレビュー成功と、HEVC MOV／その他の回転角／HDR／
複数音声トラック選択を保証することは区別する。

本結果は合成H.264・デスクトップChromeの確認で、実機カメラの
向き、iPhone SafariやG2の高解像度連続メモリ試験は未受入。
FFmpeg・音声処理コア、CSP、外部通信方針は変更していない。

## 2026-10-16 — v0.8.0形式互換性・異常系強化への移行

ユーザーの指示で、既存Draft PR #2上の開発版をv0.8.0へ進める。v0.7.0で完成したスマホUI・保存・逆再生／往復再生・AACを維持する。元の開発計画どおりH.264 30/60fps、VFR、縦動画回転、MOV/HEVC、HDR/10-bit、複数音声、壊れたMP4、短すぎる動画、巨大入力などの互換性を検証する。

最初の実装は、正常にデコードできる0.5秒未満の動画を「壊れたファイル」ではなく区間長不足として日英で区別すること、入力形式・色の注意を折りたたみで説明すること。HDR/10-bit検出・原色の維持は未保証、出力15fps・複数音声トラック選択非対応を明記する。ST/MT実Chromeで短時間・30/60fpsのH.264動画を用いるテストを追加する。検証状況は `docs/feasibility/V080_COMPATIBILITY_MATRIX.md` に個別記録する。

この変更は**v0.8.0の開発着手**であり、全互換性試験・Android実機・iPhone（延期）の完了、G2合格、正式リリースを意味しない。既存の安全上限、元動画の外部送信禁止、Worker/WASMと単一HTMLの方針を維持する。

## 2026-10-16 — v0.7.0スマホUIの実装完了（自動テスト合格）

既存Draft PR #2上で「動画→編集→結果→MP4保存」の機能実装を仕上げた。完成結果の言語切替後も、実際の出力秒数・容量・音声あり／なし・往復再生・処理時間・ファイル名・動画Blobを保持して正しく表示する。失敗・中止メッセージも日英切替に追従し、変換エラー時はスマホのフォーカスを開いた詳細へ移動する。動画・結果プレビューと進行状況のアクセシブル名を日英・モード別に設定する。ヘルプの古い「音声非対応」表現とAndroidファイル全量コピーの説明を現在の動作へ合わせた。保存時はブラウザーのダウンロード開始のみを案内し、再保存を誘導する。

[実ST/MT Chrome・単一HTML等のCI #38850394911](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/runs/38850394911)と[PRプレビュー #38850394895](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/runs/38850394895)が成功。320×420px相当の短いスマホ画面、長い日本語名、未ダウンロード結果の保護、エラーから再変換、AAC付き逆再生／往復再生・無音・言語切替を検証した。

**判定：v0.7.0の実装とデスクトップブラウザー自動検証は完了。** ただし最新版のAndroid実機確認、iPhone（延期）、G2の高解像度・メモリ・ファイル提供元・音声聞き取りは未受入。Builderの対応ソース付き恒久GPL配布も未完了であり、正式リリース・マージ・Browser Kitty本体への追加は行わない。

## 2026-10-16 — スマホの処理中ナビ制御と見出し位置

スマートフォンでMP4変換を実行している間は「動画」画面への切り替えを無効にし、「編集」画面に進行表示と「処理を中止」を表示したままにする。中止・完了・失敗で移動制限を解除する。PCの既存連続画面は変更せず、元動画の変更・キャンセルで進行中の古いWorkerを無効にする既存の安全制御も残す。

画面の自動遷移後にフォーカスした見出しが固定ヘッダーの裏や表示領域の外へ隠れないよう、見出しを含む作業エリアへスクロールする。スマホ幅320/360/390pxと高さ568pxを含むChrome試験で確認する。ST/MT・AAC・画質・入力経路は変更しない。G2の実機高負荷検証とは区別する。

## 2026-10-16 — v0.7.0結果保護・キーボード操作

生成済みMP4のダウンロードをまだ開始していない場合、別の動画を選択すると確認ダイアログを表示する。キャンセルした場合は元動画・既存MP4・出力ファイル名を保持し、承認した場合だけ旧結果を破棄して新しい動画を読み込む。複数ファイルの誤ドロップでも未ダウンロードMP4を保持する。ダウンロードを開始した事実を、OSの保存完了とは扱わない。

モバイルでの動画読込み完了、結果への移動、編集への復帰、読み込み失敗時は、非表示の操作ボタンにフォーカスを残さないよう表示中の見出しへ移動する。変換中止後もフォーカスを復元する。通常の動画変換ロジックとG2判定は変更しない。詳細は `docs/feasibility/V070_MOBILE_FLOW.md`。

## 2026-10-16 — v0.7.0開発への移行（G2は未合格）

ユーザーの指示によりv0.7.0の**開発マイルストーン**へ進む。これは当初Gate順序に対する、開発着手のみの明示的な例外であり、G1/G2の正式合格・v1.0.0の受入条件緩和・正式公開を意味しない。

当初G2ではAndroid/iPhoneで高解像度の3回連続処理と音声・キャンセル・性能・元動画全量コピー禁止を求める。iPhone試験は延期され、Androidの実機反復・RAM・試聴の記録は不十分であり、64MiB以下のフォールバックで元ファイル全体をコピーする経路は残る。これらを未受入として残す。

従来の逆再生・往復再生・AAC、音声なし初期値、画質/時間上限、完全ローカル処理、Worker/WASMの後片付け、不完全MP4を保存しない安全策は維持する。過去のAndroid成功報告はv0.6.0固定Pages版が対象であり、最新v0.7.0の実機合格とは区別する。GPL対応ソース付き恒久配布は正式公開前の別必須条件として扱う。アプリ・BuilderのDraft PRはマージしない。

## 2026-10-13 — v0.5.0 Audio Modesの実ブラウザ検証

新しいST/MT専用WASMで「音声なし（初期値）」に加え「音声も逆再生」を条件付きで選択できるようになった。[CI 38358181120](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/runs/38358181120)で、0.5秒・1秒のAAC、5秒の独立ステレオ音源逆再生、10秒ステレオ往復（出力298フレーム、約19.867秒）について実MP4出力・PCM内容・音声/映像時間をST/MT両方で確認。音声なし入力はオプションを無効化し、動画のみの変換を維持する。完成MP4のフレーム数検査とチャンク安全上限は分離済み。

**残課題**：Android実機での聞き取り・メモリ/繰り返し、高解像度の実運用、音の折り返し点のクリック音評価、実撮影動画の音声/回転、対応ソース付きWASM恒久Release、製品G1〜G3。現在の期限付きバイナリだけで本番完成としない。検証記録：`docs/feasibility/V050_AUDIO_ACCEPTANCE.md`。

## 2026-10-13 — v0.5.0 Audio Modesの開発を開始

音声設定を「音声なし（既定）」と「音声も逆再生」に分ける。選択元に実音声トラックがあることをFFmpeg側で確認し、無音動画では音声モードを選択できないようにする。Reverseでは選択区間の音声を逆にし、Ping-pongでは正方向の音声と逆方向の音声が一往復する。最終MP4はH.264＋AAC、音声なしはH.264のみ。音声反転・折り返し部・末尾で可聴クリックや映像とのずれが発生しないことをST/MT両方の実動画で確認する。

AACデコーダー／エンコーダーの存在だけで対応と宣言しない。実際の音声付きMP4がデコードでき、音声の内容・尺・映像との同期を検証できるまでは`audio-mux`能力をロックに付けず、ユーザーの音声選択を無効とする。この段階はv0.5.0着手であり、リリース・ハードウェア検証済みの意味ではない。

## 2026-10-13 — v0.4.0 Ping-pong Chrome検証結果

専用WASMバイナリのST/MT両系統がビルド・ブラウザ検証を通過し、往復再生を有効化した。2026年10月13日の [App CI 38347758127](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/runs/38347758127) では0.5秒の最短区間、1秒／31フレーム／10秒の往復再生、変動フレーム間隔を実際に持つVFR元動画、黒い映像、縦長90×160の実MP4出力をST/MTで確認した。折り返しとループ端のフレーム順、H.264、サイズ、映像のみであることも検証した。

これは**デスクトップChromeでの実バイナリ試験**であり、Android実機・回転メタデータ・標準720p10秒／1080p5秒の負荷耐性やG1/G2合格を証明しない。現時点のWASMは2026年10月20日で失効する実験用Actions成果物で、恒久的なGPL対応ソースを添えた公開Releaseへ移行する必要がある。詳細は `docs/feasibility/V040_PINGPONG_ACCEPTANCE.md`。Browser Kitty連携はアプリ完成後まで保留。

## 2026-10-13 — v0.4.0 Ping-pong実装へ移行

往復再生は正方向＋逆方向の**実際の映像フレーム**を結合して作る。元区間の15fpsフレームが `f0..f(N−1)` なら `f0..f(N−1), f(N−2)..f1` を生成し、折り返しとループの接続部で同じフレームが連続しないようにする。出力全体は **2N−2 フレーム**、再生時間は `(2N−2)/15` 秒とする。先頭フレームへの最後の一歩はループの最初のフレームで実現する。

専用FFmpeg Builderに最大2秒の正方向H.264チャンクを追加し、往路を時系列順、復路を逆順（両端の重複フレームを除外）にして、最大16チャンクのMP4結合を行う。フレーム数の総量をWASM側で検査し、出力不一致・結合失敗・中止時に部分MP4を保存させない。UIでは逆再生と往復再生を排他的に選び、推定時間・進行・自動ファイル名をモードに合わせる。ユーザー編集済みファイル名は維持する。

旧ビルダーWASMで往復モードを誤実行させないため、アプリの`reverse-runtime.lock.json`に検証済み能力が固定されるまで選択肢は無効化する。音声反転は次のv0.5.0。現時点でG1/G2/G3合格、Android実機安定性、恒久GPL配布済みを意味しない。Browser Kitty本体を変更しない。

## 2026-10-13 — v0.3.0 Trim & Reverseへ移行

元動画プレビューの直下に開始・終了の範囲ハンドルを置き、タッチ・マウス・キーボードで操作できるようにする。0.5秒以上、低解像度実験版で最大10秒、HD 720p級の試験版で最大5秒の制限をハンドル操作に適用する。数値入力は中途入力を妨げず、制限外の値を勝手に修正せずに説明する。指定区間を元動画で再生して終端で停止できるようにするが、変換前の逆再生プレビューとは混同させない。途中区間と元動画終端近くで、実H.264 MP4のフレーム逆順・時間・保存ファイル名をST/MTで検証する。

配布アイコン・faviconはユーザー提供の緑 `#16624f`・64px角丸 `rx=16` の同一SVGにする。日英切替ボタンは EN / JA、処理表示は「完全ローカル処理」。ヘッダーには「好きな区間を逆再生MP4に」と用途を記し、技術的なST/MT表示はビルド情報に集約する。ヘルプを開いたときに背景画面を固定し、閉じたら元のスクロール位置へ戻す。

これは開発マイルストーンの進行で、Android実機受入やG1合格・正式公開を意味しない。Browser Kittyへの取り込みはアプリ完成後とし、Browser Kitty PR #41は未マージのまま閉鎖済み。

## 2026-10-13 — v0.2.0 取込・失敗回復の追加仕様

動画形式の初期判定は拡張子/MIMEだけに頼らず、先頭32バイトのISO-BMFF/QuickTimeアトム形式の軽量検査を行う。検査だけのために大きい動画全体をメモリへ読み込まない。ヘッダー通過は**コーデック対応の証明ではない**ため、ブラウザのデコード結果も検査する。写真・クラウドの読取、メタデータ取得が30秒を超える場合は復帰可能なエラーへ遷移させる。古い非同期読取は世代IDで破棄し、動画切替・失敗時に前の保存可能結果を消去する。読込中は利用者が明示的に中止でき、世代を無効化して次の動画選択へ戻れるようにする（OSのファイルプロバイダー自体を停止できるとは限らない）。複数動画を同時にドロップされた場合、最初の1本を暗黙に使用せずエラーを表示する。保存名の初期値は元動画のファイル名由来の `-reverse.mp4` とする。Android実機の受入は引き続き未完了。

## 2026-10-13 — v0.2.0 App Foundationへ移行

v0.1.xの技術検証・実験実装を根拠として、**v0.2.0アプリ基盤の開発を開始**する。G1を合格と読み替えるものではなく、Android実機での動画取込・差し替え・失敗状態からの回復を受入条件として引き続き記録する。入力は `empty / inspecting / ready / error` の状態遷移と世代IDで管理し、非対応・空・破損動画のエラーを日英で保持する。Reverse Clip本体以外（Browser Kitty）へは取り込まない。

## 2026-10-13 — v0.1.7 720p級画質の段階的検証

長辺720pxと標準720p級出力を混同しないように、HD 720p級（長辺1280px）を**別プリセット**として追加。横1280×720、縦720×1280相当の元動画は拡大せず同等以下のサイズで変換する。初期は**最大5秒まで**の試験機能とし、2秒以下の分割処理・96MiBのYUVフレーム保持量の見積り制約を適用する。動画が小さい場合は拡大しない。Android実機で反復・メモリ・保存の検証が終わるまでは標準720p10秒対応済みと記さない。

## 2026-10-13 — 開発順序：Browser Kitty取り込みは完成後

現段階ではReverse Clip本体・専用WASM Builderの開発／検証を先に進める。**Browser Kitty本体の変更や新規PR作成は、アプリの必要機能・実機安定性・恒久的なライセンス対応配布と公開判定がそろうまで行わない。** 誤って作成したBrowser Kitty Draft PR #41は未マージで閉じた。ST／MTの最終配布方針（Pages通常ST、/mt/がMT、将来のBrowser KittyがMT）は維持するが、直ちに取り込む意味ではない。

v0.1.6では、ロード中のキャンセル・元動画の切替後に古いWASM実行インスタンスが結果を公開しないようにし、解放・再試行をST／MTの実ブラウザー試験へ追加する。Android実機のMT性能確認ではないため、G1～G3と正式公開の合格を意味しない。

## 2026-10-12 — 対応プラットフォームの暫定変更

**現在の開発対象をAndroid Chrome実機およびWindows Chrome/Edgeに絞る。iPhone Safari／iPhone撮影HEVC MOVの検証・対応は当面延期する。** この更新は後段の旧受入条件に優先する。iPhoneは「未検証・将来再検討」であり、サポート済みとは表示しない。iPhone未検証だけを理由にAndroid/PC向けの実験開発を停止しない。ただし、正式リリースのプラットフォーム範囲を確定したことにはならず、旧G1/G2/G3のクロスプラットフォーム基準を合格済みとしない。

v0.1.3ではAndroid実機で1秒、5秒・長辺360px、5秒・長辺720pxの逆再生成功（ユーザー報告）。後者の処理時間は**12.7秒**。**長辺720pxと標準720p（1280×720）は同義ではない**。音声、往復再生、10秒、一般的な1080p出力、反復メモリ安全性、`file://`実行および恒久的なGPLソース付きWASM配布は未完了。目標品質・機能の無断縮小はしない。

## v0.1.4 実験版の変更点（2026-10-12）

最大10秒の**映像のみ逆再生**を実験的に追加。出力は15fps、品質は長辺360px／720px、各区間最大2秒で順に変換し1本のMP4に結合する。FFmpeg WASMで区間と最終出力のH.264フレーム数を数え、予定と違う場合は不完全な動画を保存させない。5秒を超える区間は実機で未検証であることを明示する。Androidで実測済みなのは5秒・長辺720pxで12.7秒（ユーザー報告）であり、10秒・長辺720pxのスマホ処理時間を保証するものではない。iPhone Safariは延期中。元の720p／1080p・音声／往復再生目標は変更していない。旧G1は未合格。

## v0.1.5 ST・MT配布方式（2026-10-12）

ユーザーの指示により、Reverse Clipの専用FFmpeg WASMを**ST版・MT版の2種類**でビルドする。GitHub Pagesの通常URLはST版、`/mt/` はMT版にする。Browser Kitty本体へ採用するのは**MT版**で、`/apps/reverse-clip.html` のみをCOOP/COEP/CORPで分離する。GitHub PagesのMTはサービスワーカー方式で分離し、単一HTMLのMTは適切なHTTPSヘッダーを必要とする。対応ブラウザー・分離条件を満たさない場合はエラーを表示し、STへ自動切替しない。

STとMTのバイナリはそれぞれ別のSHA-256で固定し、FFmpeg Builderの対応ソースとGPLライセンスを維持。STのAndroid実測（10秒84.73秒）はMTの性能保証ではない。iPhoneは従来どおり延期。詳細は `docs/THREADING_DISTRIBUTION.md`。

## 1. 製品定義

### 1.1 一文で説明する目的

スマートフォンなどで撮影した動画の**必要な短い区間**を選び、**逆再生**または**通常再生→逆再生（往復再生）**したMP4動画を、ファイルをサーバーへアップロードせずに作成・保存する。

### 1.2 解決する問題

- 写真アプリで撮影した動画を逆再生にしたいだけなのに、動画編集アプリのインストールや操作の習得が必要になる。
- 既存のオンライン逆再生サービスでは、手元の動画をアップロードする場合がある。
- 長い動画から数秒だけ逆再生したい場合、動画全体を編集・変換するのは煩雑である。
- スマートフォンのメモリでは、逆再生対象の全フレームを保持する方式が失敗しやすい。

### 1.3 対象ユーザー・代表シナリオ

- 家庭・日常：積み木が崩れる、水を注ぐ、ボールが飛ぶ等の動作を逆方向にして見せたい。
- SNS向けの短い素材：数秒の動きを逆再生／往復再生してMP4として取り出したい。
- 教育・説明：手元の簡単な動作を逆方向から確認したい。

**成功状態:** 初めての人が、動画選択→区間指定→モード選択→作成→MP4保存を、外部アカウントや外部アップロードなしで完了できる。

### 1.4 方針・差別化

- スマホで短い動画を処理するための**専用工具**。汎用動画エディタにしない。
- 一般ユーザーにFFmpeg、WASM、エンコード設定などの技術用語を必要以上に表示しない。
- 入力元と保存結果を明確に分け、元動画を一切変更しない。
- 処理能力の限界は隠さず、使える解像度・長さ・形式を説明する。
- **スマートフォンで安全に処理できることが採用条件。** 技術検証に失敗した場合は開発を停止する。

## 2. v1.0.0のスコープ

### 2.1 必須

| ID | 機能 | 要件 |
|---|---|---|
| F-01 | 動画取込 | 1ファイルの選択、ドラッグ&ドロップ。対応端末では動画撮影からの取込も提供。 |
| F-02 | プレビューと区間指定 | 元動画を再生・シークでき、開始・終了時刻を選択可能。 |
| F-03 | 逆再生 | 選択区間だけを時間逆順にしてMP4化する。 |
| F-04 | 往復再生 | 選択区間を通常方向に再生し、その後に逆方向へ戻すMP4を作る。 |
| F-05 | 音声 | 初期値は「音なし」。入力に音声があれば「音声も逆再生」を選択できる。 |
| F-06 | 品質選択 | 標準720p、高画質1080p。拡大補間はせず、端末・対象長の制約を明示する。 |
| F-07 | 変換中表示 | 処理段階・経過を表示し、キャンセル・再試行が可能。 |
| F-08 | 結果確認と保存 | 完成MP4の再生、情報確認、編集可能なファイル名、明示的な保存操作。 |
| F-09 | ローカル処理 | ユーザー動画の外部送信なし。配布用単一HTMLに必要な実行資産を内包。 |
| F-10 | モバイル・日英・アクセシビリティ | スマホで迷わず使える手順、日英UI、キーボード／スクリーンリーダー対応。 |

### 2.2 対象外（v1.0.0に入れない）

複数動画の一括処理、SNSへの直接投稿、GIF/WebP書き出し、手動BGM追加、テロップ、字幕、フィルター、トランジション、クロップ、動画速度変更、クラウド保存、ユーザー登録、編集プロジェクトの永続化、4Kでの書き出し、任意の長時間映像の逆再生。

> 「逆再生の速度変更」は既存のVideo Speed Changerと領域が重なるため、差別化目的で安易に追加しない。

## 3. ユーザーフロー

1. 初期画面で「動画を選ぶ」を選択。対応するモバイル端末では「撮影して取り込む」も表示する。
2. ファイルを読み込む。動画のサムネイル／プレビュー、ファイル名、元の長さ、表示サイズ、音声有無を確認する。
3. 再生バーの範囲ハンドル、または開始・終了の時刻入力で対象区間を指定する。
4. 「逆再生」「往復再生」を選択する。音声と品質は必要時だけ変更する。
5. 「MP4を作成」を実行する。進行表示に切り替わり、いつでもキャンセル可能。
6. 完了後、**実際に生成されたMP4**をブラウザでプレビューし、ファイル名を確認して「MP4を保存」する。
7. 元の範囲や設定を変更し、必要なら別の結果を作成する。

**重要:** 変換前のプレビューはあくまで元動画。逆再生した結果の厳密なプレビューは**変換完了後**に表示する。負の `video.playbackRate` に依存して「事前に逆再生プレビューできる」と誤認させない。

## 4. ファイル仕様と制限

### 4.1 入力

- **同時に扱うファイルは1つ。** 新しい元動画を読み込むと、進行中処理を無効化し、以前の結果を破棄する（必要に応じて確認）。
- 主対象形式：`.mp4`（H.264/AVC + AAC または無音）、`.mov` / `.mp4`（HEVC/H.265 + AAC または無音）。
- Android実機で撮影したMP4/H.264を優先的な必須テストケースとする。iPhone実機のMOV/HEVCは**当面延期**し、対象に戻す際に検証する。**対応を名乗るのは実機・実ファイルで成功した組合せだけ。**
- ファイル拡張子・MIME文字列のみで合格とせず、実際のコンテナ／コーデック情報を検査する。
- **入力1ファイル上限：1 GiB**（採用前の提案値。v0.1.0で入力経路・メタデータ読取の実機検証を行い、必要なら仕様変更する）。
- 元動画の総再生時間は主な処理制限ではない。長い元動画でも後述の短い区間だけを対象とし、動画全体を配列バッファへ読み込まない。
- 音声複数トラックは初期対応しない。実装で特定できた主要音声トラックのみを使用し、複数音声の扱いを明示する。
- DRM付き、破損、不正なメディア、非対応コーデックは理由と回復手段を表示する。
- HDR、Dolby Vision、特殊な10-bit色処理は**品質保証対象外**。検出して注意喚起し、色が正しく扱えない場合は誤った色の動画を黙って出力せず明示的に非対応とする。

### 4.2 対象区間

- 時刻指定は秒単位の小数第1位を基本とし、スライダーに加えて数値／時刻入力で調整可能。
- 最短 **0.5秒**、標準品質の最長 **10.0秒**。
- 高画質1080pの最長 **5.0秒**をv1.0.0の安全側の基本仕様とする。実機で安定する場合だけ最大10.0秒への引き上げを別途承認・記録する。
- 最初に選択される範囲は先頭から最大5.0秒（元動画が5秒未満なら全体、ただし0.5秒未満なら処理不可）。
- 範囲は `[開始, 終了)` の時間区間として扱い、終端を越えず、区間長によって制限を判定する。
- ユーザーが品質を変更して制限を超えた場合、**自動的に区間を縮めない**。明示的なメッセージで修正を促す。
- 可変フレームレート(VFR)、非整数fps、表示回転付き動画でも出力の時間軸と画面向きを破綻させない。

### 4.3 変換モード

- `reverse`：指定区間の映像フレームを逆順で出力する。
- `pingpong`：指定区間を正方向に再生後、逆方向に戻す（1往復を作成）。往復の折返し点で同じ最終フレームが不要に二重挿入され、停止して見えないようにする。
- 往復の末尾は逆方向に開始点まで戻る。一般的なプレイヤーでループ再生したときに、目立つ停止や黒フレームを挟まないこと。
- 動画に繰返し再生の指示を埋め込むだけではなく、**正方向・逆方向を実際のフレームとして書き込む**。

### 4.4 音声

- 既定：**音声なし**。映像だけのMP4を出力する。
- 「音声も逆再生」を選ぶと、`reverse` では対象区間の音を逆順にする。`pingpong` では正方向の音の後に逆方向の音が続く。
- 音声がない入力では音声設定を無効化し、「この動画に音声はありません」を表示する。
- 音声長は映像に合わせ、折返し部や終端で明らかなブツ切れ／クリック音を出さないようにする。
- 「音声をそのまま維持」「音楽を追加」は非対応。

### 4.5 出力

- `.mp4`、H.264/AVC、音声を選んだ場合のみAAC。通常のスマホ・PCで再生可能なプロファイルを使用する。
- 標準画質：**最大720p**、高画質：**最大1080p**。縦長動画は短辺に対応する上限で縦横比を保持する。元動画より拡大しない。
- フレームレートは最大30fpsを基本とする。30fpsを超える元動画を変換する場合、フレームレート変更を事前に表示する。VFRの扱いは実装で明示的に正規化し、出力は一貫したタイムスタンプにする。
- 90/180/270度等の表示回転情報は出力映像へ正しく反映する。画面が横倒しにならないこと。
- 書き出し時にはGPSや撮影位置等の不要な入力メタデータをコピーしない。
- 出力時間の目安は、逆再生なら選択区間長、往復ならその約2倍（折返しのフレーム境界調整により若干短くなる場合がある）。
- 出力前にファイル名を編集可能。既定は `<元ファイル名>-reverse.mp4` または `<元ファイル名>-pingpong.mp4`。危険な文字はサニタイズし、拡張子`.mp4`はUI側で固定する。
- 作成結果のプレビュー、時間、サイズ、解像度を表示した後、ユーザーの操作で保存する。
- iOSでは保存先・写真アプリへの移動はブラウザ／OSの動作に依存する。「直接写真アプリに保存される」とは説明しない。

## 5. 画面とUI/UX

### 5.1 共通デザイン

- Browser Kitty標準のライトテーマ、主色 `#16624F`、SVGアイコン。
- 初期画面に「動画を選ぶ」導線と「動画はアップロードしません」という事実ベースの説明を表示。
- 技術情報（WASM、コーデック、FPS詳細）は必要に応じて「詳細」に収める。
- UIは日本語／英語を切替可能。選んだファイルを再読込せずに切り替える。
- 処理完了の誤認を防ぐ。「MP4を作成」→処理中→「MP4を保存」を明確に区別する。

### 5.2 スマートフォン

- 画面幅320pxから確認。進行に応じて `動画` → `編集` → `結果` の3つの主画面を使う。結果画面は結果未生成時に「まだ動画がありません」と次の操作を説明する。
- ボトムナビはテンプレートのモバイル用コンポーネントを利用。セーフエリアを確保し、固定バーが内容を隠さない。
- 編集画面は**元動画プレビューのすぐ下に区間指定UI**を置き、モード／音声／品質を続ける。関連操作を遠い位置に離さない。
- 再生・範囲ハンドル・保存のタップ領域を十分確保（目安44px以上）。長い動画名は折り返しまたは省略し、全文を確認可能にする。
- 撮影ボタンは `input type=file` の `accept=video/*` と必要に応じた `capture` を使う。**カメラ起動方法はOS・ブラウザ依存**なので、撮影を強制できると約束しない。非対応時はファイル選択を案内する。
- ファイルを選ぶまではカメラ／マイク権限を要求しない。

### 5.3 PC

- 動画ドラッグ&ドロップ、ファイル選択、キーボードによる再生／一時停止／時刻調整に対応。
- 元動画と主要設定、完成結果が理解しやすい2カラム前後のレイアウト。スマホ画面を単に縮小したものにしない。

### 5.4 アクセシビリティ

- ボタンには文字またはアクセシブル名を設定。操作の有効／無効、選択状態は色以外でも判別可能。
- フォーカスリング、Tab順、Escで閉じるダイアログ、ARIAライブリージョン、キーボードでの時刻入力。
- 処理中のアニメーションは `prefers-reduced-motion` に配慮。
- 失敗理由と回復方法を読める文章で示す。

## 6. 実行状態・キャンセル・データ整合性

| 状態 | 表示・許される操作 |
|---|---|
| `empty` | 元動画未選択。ファイル選択／撮影のみ。 |
| `inspecting` | 元動画の形式・時間・向きを調査。進行中を明示。 |
| `ready` | 元動画プレビュー、区間、モード、音声、品質を編集。 |
| `loading-runtime` | 初回の処理エンジンを端末内で準備していることを表示。 |
| `processing` | 対象区間／処理段階、進捗（信頼できる場合だけ百分率）／経過、キャンセル。 |
| `result` | 作成動画のプレビュー、情報、ファイル名、保存／作り直す。 |
| `error` | 何に失敗したかを明示。設定を残して再試行可能。 |
| `cancelled` | 処理停止を明示。元動画と編集設定を保持。 |

- 処理には入力ファイル世代IDと設定スナップショットIDを付ける。完了コールバックが古い世代だった場合はUIへ反映しない。
- **元動画を置換した場合**は実行中処理を中断し、古い結果、古いオブジェクトURL、エラーを片付ける。
- **同じ元動画で再変換**する場合、前回成功した結果は新たな変換が成功するまで保持してよい。ただし「前回の結果」と表示して現在の設定と混同させない。
- 処理のキャンセルはWorkerの停止を含めて後片付けし、再変換できる状態に戻す。処理途中の不完全MP4を保存可能にしない。
- 変換失敗やキャンセルでユーザーの選択範囲・モード・ファイル名を消さない。
- オブジェクトURL、Worker、WASM仮想FS内の一時ファイルを、元動画の置換・再実行・終了時に可能な範囲で解放する。
- リロード時に元動画を復元したように見せない。メディア本体や編集プロジェクトは永続保存しない。

## 7. エラーと警告

- **非対応ファイル**：使用可能な形式を表示し、別ファイルを選べる。
- **読み取れない動画**：破損またはコーデック非対応の可能性を説明。
- **長すぎる区間**：何秒まで可能か明示し、区間を勝手に変更しない。
- **対象の端末では処理できない**：推奨する短縮・720pへの切替を案内。自動降格しない。
- **メモリ不足・処理停止**：理由を推定として説明し、別設定で再試行可能。ブラウザが強制終了するより事前予防を優先。
- **映像プレビュー不可**：メタデータが取れる場合は区間の数値入力を試せるが、正確なプレビューなしでの操作であることを明示する。入力自体が読めないなら処理を開始しない。
- **保存不可**：結果を保持できている限りファイル名変更・再保存を案内。
- **HDR等の未保証素材**：色が変わる可能性を事前に表示し、確実な変換ができない場合は実行を制限。

## 8. 技術設計と採用条件

### 8.1 実装基盤

- 実装開始時点の [`ttomohisa/htmlapps-template`](https://github.com/ttomohisa/htmlapps-template) `main` を確認し、`AGENTS.md`、`APP_SPEC.md`、ビルド／検証規約に従う。
- **FFmpeg WASM Builder** の現行プロファイルは`reverse`・`areverse`を有効化していないことを2026-10-11に確認済み。既存の速度変更APIへ非対応フィルターを渡して使えると想定しない。
- まず [`ttomohisa/htmlapps-ffmpeg-wasm-builder`](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder) で専用の `video-reverse` プロファイル追加可能性を検証する。FFmpeg本家CLIを必要としない、既存Builder方針に沿った**public libav API runner**とする。
- 最低限 `reverse` / `areverse`、trim／時間軸調整、縦横回転補正、scale、H.264/AACエンコード、MP4書出し、必要な分岐・結合処理を検討する。実際のビルドフラグとライブラリはPoCで確定する。
- 入力は `File` / `Blob` を丸ごとコピーせず、可能な範囲でWORKERFSなどのランダムアクセス可能な読込を使う。
- 長尺の区間を単純な `reverse` フィルターに一括投入しない。短い区間から検証し、必要に応じて**時間区間分割→区間内反転→逆順結合**を採用する。区切りに重複／欠落フレームを生まないことが前提。
- ブラウザ内で動く単一スレッド（ST）版を基本とし、`file://`でも使用可能にする。SharedArrayBuffer必須のMT版はv1.0.0の必須条件にしない。
- 依存はビルド時に固定したGitHub Release等から取り込み、asset名／SHA-256／ライセンスをロックし、HTML内へ埋め込む。実行時CDNを使わない。
- 実際の動画レンダリングはWorkerへ移し、メインスレッドを長時間ブロックしない。

### 8.2 通信・プライバシー

- HTMLを取得する初回のHTTP(S)通信を除き、アプリ実行時に入力動画／内容を外部へ送らない。
- アプリに`fetch`、XHR、WebSocket、外部CSS／font／script、分析SDK、テレメトリを追加しない。
- 完全ローカル処理と表示するのは、公開ビルドおよび`file://`で通信検査を通過した後だけ。
- CSPは原則`connect-src 'none'`、必要な `blob:` / WASM権限のみを限定的に許可。過剰な `https:` / `*` 許可はしない。
- 元動画はサーバー、LocalStorage、IndexedDB、Service Worker Cacheへ保存しない。処理中の端末メモリとユーザー操作によるMP4書出しだけを利用する。
- FFmpeg・x264等の第三者ライセンス、ビルド資産、対応ソースの関係を `THIRD_PARTY_NOTICES.md` 等に記載し検証する。

### 8.3 性能・負荷制御

- 逆再生用フレームの最大同時保持を抑えた方式を採用し、特にスマホのWebAssembly線形メモリ／ヒープに配慮する。
- 想定端末・動画特性・区間長・品質によって実行可否を事前判定し、重すぎる設定は実行前に分かりやすく警告または制限。
- 720p/5秒で処理時間90秒以内、1080p/5秒で180秒以内を**代表的な実機における暫定的な製品判断基準**とする。実測結果を記録し、著しい超過時は改善または開発中止を判断する。ユーザーへの保証時間ではない。
- 進捗率が推定不能な処理フェーズで架空の百分率を出さない。
- 変換完了後は元映像の必要な参照だけ保持し、不要な中間データを削除する。

## 9. 品質・受入基準

### 9.1 初回公開の対象と代表実機試験（2026-10-17見直し案）

初期公開対象は**Windows Chrome／Android ChromeのH.264 MP4**を中心とする。iPhone Safari・HEVC・HDR／10-bitは公開対象に含めず、未検証として説明する。長辺720px以下、0.5〜5秒の通常利用をP0基本ケースとし、UIに残る720p級／1080p級・長時間の試験設定は利用条件と性能非保証を明記する。正式な対応範囲の承認は公開前レビューで行う。

| 区分 | 対象と最低限の試験 | 合格の証拠 |
|---|---|---|
| P0／自動CI | ST／MTのH.264短尺Reverse・Ping-pong、フレーム順・MP4保存・AAC基本検証、破損入力の安全な拒否、キャンセル・古い結果の破棄、通信・CSP | 実ビルドを使用したChrome回帰CI |
| P0／Windows Chrome | ST単一HTMLを`file://`で読込み、H.264逆再生→MP4保存・再生。配信用MTは正しい隔離ヘッダーで検証 | 現行配布候補の自動＋必要な手動確認 |
| P0／Android Chrome実機 | H.264を選択、長辺720px以下・約5秒逆再生と1〜3秒往復再生を**各1回**、端末でMP4再生。中止→再試行を1回。対応AACを1回聴き、致命的な不具合を確認 | 端末・Android／Chrome版、入力元・結果・異常を記録。利用不能や重大な音ズレはNO-GO |
| P1／推奨 | Windows Edgeスポットチェック、別のAndroid機種・入力元、より高画質の追加試験 | 確認した範囲のみ対応表に記録 |
| P2／追加負荷試験 | 720p10秒／1080p5秒の各モード3連続、詳細RAM測定、iPhone/HEVC/HDR、全形式の組合せ | 標準対応を名乗る場合に必要な範囲で実施。初期公開P0の自動ブロッカーにはしない |

- 正しいMP4生成、ローカル処理、壊れた出力の非保存、ユーザー入力の保護、容量上限と再試行、ライセンスおよび恒久的なWASM対応ソース配布は**必須のまま**。
- 動画をすべて端末内で処理することと、端末メモリへの一時コピー有無は別問題。直接WorkerFSで読めないAndroid入力については**64MiB以下のときに限る**一時コピーを許容する改訂案とし、64MiB超を全量コピーしない。失敗時は安全に中止し、メモリ上限の保証を創作しない。
- 以前のG2で求めたAndroid/iPhone両OSでの各画質3連続・1GiB以下の無コピー試験は履歴として保持し、合格と読み替えない。見直しの詳細は[REVISED_ACCEPTANCE_SCOPE.md](docs/release/REVISED_ACCEPTANCE_SCOPE.md)。物理Androidの現行v0.9実機受入がまだ必要であり、G3は未合格。

### 9.2 挙動検証

| ID | 判定項目 |
|---|---|
| A-01 | ソースのフレーム番号・色を識別できるテスト動画で、逆再生出力の並びが逆順になっている。 |
| A-02 | 往復再生で折返しの停止／黒フレーム／欠落が目立たない。 |
| A-03 | 切出しの先頭・終端が指定範囲から大きく逸脱しない。フレーム単位の差分をテストレポート化する。 |
| A-04 | 音声あり／なしで仕様どおりに出力。逆転時、映像とのずれが概ね150ms以下。 |
| A-05 | 縦長MOV、90/180/270度回転、VFR素材で向きと時間軸が破綻しない。 |
| A-06 | 完成MP4を対象端末の標準動画プレイヤー／ブラウザで再生できる。 |
| A-07 | 元動画置換、キャンセル、連打、リロードを行っても古い変換結果が現れない。 |
| A-08 | 実行中・完了・失敗・未選択・非対応を視覚／文言で区別できる。 |
| A-09 | 320/360/390pxスマホ幅、長いファイル名、狭い高さ、モーダル、ソフトキーボードで操作を妨げない。 |
| A-10 | 日本語／英語のUI・ヘルプ・失敗表示に不自然な省略・未翻訳がない。 |
| A-11 | 実際の配布ビルドで動画アップロード・実行時外部依存がないことを通信検査で確認。 |
| A-12 | 通常単一HTMLと自己展開版がそれぞれ`file://`で動作し、CSP・WASM・Worker・保存を確認できる。 |
| A-13 | README、README日本語、CHANGELOG、第三者ライセンス、favicon、日英スクリーンショット、ビルド・CI検証が整っている。 |
| A-14 | 既存結果の保持／破棄と編集設定の対応関係が常に明確。誤ったファイル名・内容を保存させない。 |

### 9.3 受入失敗時のルール

- 当初のAndroid・iPhone双方を必須とするv0.1.0条件は、2026-10-12のAndroid/PC優先方針により暫定的に変更。Androidで実際の逆再生MP4作成・保存に成功したため実験開発は継続する。ただし旧G1を合格扱いせず、iPhoneも対応済みとしない。
- v0.6.0で720p/10秒と1080p/5秒の安定処理を成立させられなければ、仕様範囲の見直しを明示的に提案し、当初仕様のまま「完了」としない。
- 色変化・音ズレ・フレーム欠落を黙って許容してリリースしない。

## 10. 開発・リリース運用

- GitHubリポジトリとブランチが新規に用意された場合、実装開始時点で**その実際の状態**を確認する。
- 初期はテンプレート準拠、`APP_SPEC.md`と`AGENTS.md`の契約を実装優先とし、検証ごとに仕様差分を更新する。
- Builder側の新プロファイルはBuilderリポジトリ内の変更として切り分け、独立したリリースと実ブラウザSmoke testを行う。
- アプリ側は固定済みのビルド資産を取り込み、同じ動画に対する結果が再現可能な状態とする。
- Pull Requestの作成・更新は可能。**マージはユーザー本人が行い、アシスタントはマージしない。**
- v1.0.0タグは受入条件をすべて満たす検証済みコミットで付ける。
- v1.0.0以前にBrowser Kitty本体への登録やトップページ文章の変更は行わない。

## 11. 実装前の確認事項と仕様変更管理

以下はリリース時に未確定のまま放置しない。実測／PoCに基づき本書へ確定値を反映する。

1. FFmpeg WASMの専用 `video-reverse` プロファイルで`reverse`／`areverse`／往復連結が実行できるか。
2. 全区間反転をメモリ上限内で扱えるか。扱えなければ分割反転方式でフレーム境界・音声を正しく結合できるか。
3. iPhone実機HEVC MOVからの読込・縦横回転・書出しが可能か。
4. Android/iPhoneの720p10秒、1080p5秒のメモリ・速度の合格判定。
5. 標準出力のH.264 profile、AAC、fps・画質設定の最終値。
6. HDR素材の検出・警告・変換不可の判定方法。

変更が必要な場合は、`DEVELOPMENT_PLAN.md`のGate記録に理由・測定値・影響する受入項目・次の判断を残す。

## 12. 参照資料（2026-10-11に確認）

- Browser Kitty Guide（プロジェクトの共通設計原則）
- テンプレート: https://github.com/ttomohisa/htmlapps-template
- FFmpeg WASM Builder: https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder
- 既存 Video Speed Changer: https://github.com/ttomohisa/htmlapps-video-speed-changer
- FFmpeg `reverse` / `areverse` 公式ドキュメント: https://ffmpeg.org/ffmpeg-filters.html
- `HTMLMediaElement.playbackRate` の逆方向サポート: https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/playbackRate
- モバイル `capture` 属性の互換性: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture

---

**この仕様は実装の約束ではなく、Go/No-Go付きの開発契約である。** v0.1.0 / v0.6.0の技術Gateに合格したことを確認するまで、v1.0.0の完成可能性を保証しない。

## Offline application information

- Keep the app title, language switch and Help in the header. Use the desktop footer for the version, the app license and the configured GitHub link. At 820 CSS pixels or less hide the informational footer, preserving controls and operational notices.
- Finish Help with a collapsed **アプリ情報 / About this app** section. Show the same release version, a UTC build timestamp and the original license. Keep the source address readable offline. A repository link opens only at the user's request.
- Copy only the public app name, version, build time, variant and source revision when available. If clipboard access fails, offer the same text for manual copying. Never read the clipboard or include file paths or user input in this operation.
- Test both languages with a keyboard, a narrow viewport and a clean offline browser. Verify the last line of the license is reachable, Escape closes Help and keyboard focus returns to the trigger.
- Keep `src/app-info.json` aligned with `LICENSE`, the repository configuration and the actual distributed components. The builder reads these files locally through `scripts/expand-app-info.ps1`. Review the original attribution, license, notice, applicable source and distribution terms before changing a component or its recorded digest. Bundled text hashes use UTF-8 without BOM, trimmed and with LF line endings.
