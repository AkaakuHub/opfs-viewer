# OPFS Viewer

検査中のページのOrigin Private File System（OPFS）を読み取るWXT拡張機能です。フォルダーを移動し、ファイルのサイズ、更新日時、UTF-8または16進数のプレビューを確認できます。作成・更新・削除の操作はありません。

## セットアップ

Node.js 22.18以降と[Vite+](https://viteplus.dev/)を用意し、`vp install --frozen-lockfile`を実行します。`vp run check`で型を検査します。

| 対象 | ビルド | 読み込み先 |
| --- | --- | --- |
| Chrome | `vp run build` | `chrome://extensions`のデベロッパーモードで`.output/chrome-mv3`を読み込む |
| Edge | `vp run build:edge` | `edge://extensions`の開発者モードで`.output/edge-mv3`を読み込む |
| Firefox | `vp run build:firefox` | `about:debugging#/runtime/this-firefox`で`.output/firefox-mv3/manifest.json`を一時読み込みする |
| macOS Safari | `vp run build:safari` | Safariの「設定」→「デベロッパ」から`.output/safari-mv3`を一時読み込みする |

対象ページのDevToolsまたはWeb Inspectorを開き、**OPFS Viewer**を選びます。Safariで求められた場合は対象サイトへのアクセスを許可します。一時読み込みを提供しないmacOS Safariでは、MacのXcodeで`xcrun safari-web-extension-packager "$PWD/.output/safari-mv3" --macos-only`を実行してインストール用アプリを作成することができます。

[ChromeのDevTools拡張](https://developer.chrome.com/docs/extensions/how-to/devtools/extend-devtools) · [EdgeのDevTools拡張](https://learn.microsoft.com/microsoft-edge/extensions-chromium/developer-guide/devtools-extension) · [FirefoxのDevTools拡張](https://developer.mozilla.org/docs/Mozilla/Add-ons/WebExtensions/Extending_the_developer_tools) · [AppleのWeb Inspector拡張](https://developer.apple.com/documentation/safariservices/adding-a-web-development-tool-to-safari-web-inspector) · [Safariへのインストール](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension) · [Xcodeでのパッケージ化](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari)

## iPhone Safari

### ショートカットで試す

iPhoneのショートカットでも、Safariで開いたページのOPFSを確認することができます。Apple Developer Programへの加入やアプリのインストールは不要です。

1. 「設定」→「アプリ」→「ショートカット」→「詳細」でスクリプトの実行を許可します。
2. ショートカットを作り、「共有シートに表示」をオンにして、入力の種類を「SafariのWebページ」にします。
3. 「WebページでJavaScriptを実行」に`vp run console --shortcut list`が表示するJavaScriptを貼ります。次に「結果を表示」を追加します。
4. Safariで対象ページを開き、共有メニューからショートカットを実行します。

この手順はiPhone実機で未確認です。[Appleのショートカット設定手順](https://support.apple.com/guide/shortcuts/use-the-run-javascript-on-webpage-action-apdb71a01d93/ios)

### 拡張機能をインストールする

Macで`vp run build:safari`を実行し、Xcodeの`xcrun safari-web-extension-packager "$PWD/.output/safari-mv3" --ios-only`でiOSアプリを作成します。AppleはSafari Web拡張のiPhone実機テストにApple Developer Programへの加入が必要と案内しています。実機テストはXcodeから直接インストールするため、App Storeへの公開は不要です。Safari 17以降の対象ページでOPFS Viewerを選び、サイトへのアクセスを許可します。iPhone実機での動作は未確認です。[Appleのパッケージ化手順](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari) · [Appleの実機テスト手順](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension)

### Macからリモート検査する

iPhoneの「設定」→「アプリ」→「Safari」→「詳細」で「Webインスペクタ」をオンにします。Safariで対象ページを開き、iPhoneをMacに接続します。MacのSafariでWeb開発者向け機能を表示し、「開発」メニューから接続したiPhoneと対象ページを選びます。[AppleのiOSリモート検査手順](https://developer.apple.com/documentation/safari-developer-tools/inspecting-ios)

次のコマンドが出力するJavaScriptを、対象ページのトップフレームを選んだWeb Inspectorのコンソールで実行します。パスは階層ごとに引数で渡します。

```bash
vp run console list
vp run console list 'example directory'
vp run console preview 'example directory' 'notes.txt'
```

一覧とプレビューはMacのコンソールに表示されます。

## 読み取り範囲

- HTTPSまたはブラウザーが安全とみなすローカルHTTP上で、検査中のトップレベル文書の標準OPFSを読みます。iframe・名前付きStorage Buckets・ブラウザーの内部ページは対象外です。ブラウザーや閲覧モードによってはOPFSにアクセスできません。
- ページ遷移で表示を消去します。**Reload**を押すと、新しいページのルートを読み込みます。
- 一覧はブラウザーが返した先頭2,000件です。プレビューはUTF-8の場合は先頭32KiB、16進数の場合は先頭1KiBです。HTMLやSVGも文字列として表示します。
- 外部送信・永続保存・バックグラウンド処理はありません。Safariのポップアップは`activeTab`と`scripting`を使い、開いたタブのトップフレームだけを読み取ります。macOS SafariのWeb Inspectorパネルには`devtools`権限を使います。

[File System Standard](https://fs.spec.whatwg.org/) · [WXTのブラウザー別ビルド](https://wxt.dev/guide/essentials/target-different-browsers)
