# ストア提出

## Chromeウェブストア

- 名前　OPFS Viewer
- カテゴリ　Developer Tools
- 単一の用途　DevToolsで検査しているページのOPFSを読み取り、フォルダーやファイルの内容を確認する
- 英語の説明　Browse the inspected website’s Origin Private File System in DevTools. Navigate folders and inspect file sizes, modification dates, and bounded UTF‑8 or hexadecimal previews. OPFS Viewer reads data locally and leaves files unchanged.
- 日本語の説明　DevToolsで検査しているページのOPFSを閲覧します。フォルダーを移動し、ファイルのサイズと更新日時を確認できます。ファイルの先頭をUTF-8または16進数でプレビューできます。
- プライバシーポリシー　https://github.com/AkaakuHub/opfs-viewer/blob/main/PRIVACY.md
- サポート　https://github.com/AkaakuHub/opfs-viewer/issues

`vp run zip:chrome`で生成したChrome用のZIPを提出します。ストアの画像欄には128×128pxのアイコン、1280×800pxのスクリーンショット、440×280pxのプロモーション画像を添付します。[掲載情報](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) · [画像の要件](https://developer.chrome.com/docs/webstore/images)

### プライバシーと権限

- 閲覧対象はDevToolsで選んだページ。拡張機能にホスト権限やバックグラウンド処理はない。
- 選んだページからOPFSのメタデータとプレビューを読み、拡張パネルの表示に使う。外部送信、別ファイルへの保存、分析は行わない。
- スクリプトは拡張のZIPに含まれる。DevToolsの`inspectedWindow.eval()`は、同梱した読み取り関数を検査中のページで実行するために使う。

[ダッシュボードのプライバシー欄](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)

## EdgeとFirefox

`vp run zip:edge`と`vp run zip:firefox`で、それぞれの提出用ZIPを作ります。Firefoxでソースの提出を求められたときは、同じコミットのソースとREADMEのビルド手順を添付します。[Edgeの提出手順](https://learn.microsoft.com/microsoft-edge/extensions-chromium/publish/publish-extension) · [Firefoxの提出手順](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/)
