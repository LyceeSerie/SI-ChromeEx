# リリース手順

## ビルド

1. `ChordTubeCompanion/manifest.json` と `package.json` のバージョンを揃えます。
2. `ChordTubeCompanion/CHANGELOG.md` と `releases/vバージョン.md` を更新します。
3. リポジトリルートで実行します。

```powershell
py -3 scripts/package_release.py
```

自動テスト、JavaScript構文、manifest、ローカル参照、ZIP内容を確認します。`dist/ChordTubeCompanion-バージョン.zip` と対応する `.sha256` を生成します。ZIPのルートに `manifest.json` が入ります。同じ環境・ソースからは同じZIPとハッシュになります。

## GitHub Release

準備した変更をコミットしてPushした後、下書きを作成します。

```powershell
gh release create chordtube-v1.4.0 dist/ChordTubeCompanion-1.4.0.zip dist/ChordTubeCompanion-1.4.0.zip.sha256 --repo LyceeSerie/SI-ChromeEx --target main --title "ChordTube Companion v1.4.0" --notes-file releases/v1.4.0.md --draft
```

下書きの添付ZIP・バージョン・説明を確認してから公開します。バージョンを上げるときは、コマンドのファイル名とタグも変更してください。

配布ZIPは展開して「パッケージ化されていない拡張機能」として読み込む形式です。Chrome Web Storeへの公開は別途行います。
