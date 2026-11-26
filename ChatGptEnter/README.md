# ChatGPT Shift+Enter Sender

ChatGPTの送信キーを入れ替えるChrome拡張です。

- オン: `Enter` で改行、選択したショートカットで送信
- 送信ショートカット: `Shift+Enter` または `Ctrl+Enter`
- オフ: ChatGPT標準の挙動
- 拡張アイコンのポップアップからオン/オフと送信ショートカットを切り替え

## インストール

1. Chromeで `chrome://extensions/` を開きます。
2. 右上の「デベロッパー モード」をオンにします。
3. 「パッケージ化されていない拡張機能を読み込む」を押します。
4. このフォルダを選択します。
5. ChatGPTのページを再読み込みします。

## 対応URL

- `https://chatgpt.com/*`
- `https://chat.openai.com/*`

## メモ

ChatGPT側の画面構造が変わった場合、送信ボタン検出のセレクタ調整が必要になることがあります。

ChromeStoreにある拡張でたまに怪しいのがあるのでソースを見せた状態で公開しておきます。
