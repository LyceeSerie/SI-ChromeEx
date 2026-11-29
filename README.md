# ChordTube Companion

ChordTubeの再生中コードを、Chromeのサイドパネルで確認する拡張です。

- ギターの押さえ方・鍵盤・MIDI風ピアノロール
- ボイシング切り替えと試聴
- キー・ディグリー・転調予告・五度圏
- スケール外の音を赤で表示

## ダウンロード・導入

[Releases](https://github.com/LyceeSerie/SI-ChromeEx/releases) の `ChordTubeCompanion-バージョン.zip` を展開し、Chromeの「パッケージ化されていない拡張機能を読み込む」で展開先を選択してください。Chrome 116以上が必要です。

[導入・更新手順](ChordTubeCompanion/INSTALL.md) / [使い方](ChordTubeCompanion/README.md) / [変更履歴](ChordTubeCompanion/CHANGELOG.md) / [プライバシー](ChordTubeCompanion/PRIVACY.md)

ChordTubeの非公式補助拡張です。ChordTube運営とは関係ありません。

## 開発・配布用ZIPの作成

Node.js 20以上・Python 3.10以上で、リポジトリのルートから実行します。外部パッケージは不要です。

```powershell
py -3 scripts/package_release.py
```

テスト・構文・参照ファイルを確認し、`dist/` にZIPとSHA-256を出力します。[リリース手順](RELEASING.md)
