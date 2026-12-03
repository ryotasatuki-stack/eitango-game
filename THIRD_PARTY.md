# 使っている外部のデータ・ライブラリ

## 単語データ（data/words.json）

`data/words.json` は次の2つから `tools/build_words.py` で作ったものです。
このファイルは CC BY-SA 4.0（https://creativecommons.org/licenses/by-sa/4.0/deed.ja ）で公開します。

- mGSL — marmooo's General Service List
  - https://github.com/marmooo/mGSL （取得時のコミット 3e991c5）
  - ライセンス：CC BY-SA 4.0
  - 使った部分：dist/mGSL.csv の単語の並び順（頻度順）と日本語訳
- EJDICT — パブリックドメインの英和辞書
  - https://github.com/kujirahand/EJDICT （取得時のコミット 88cbb07）
  - ライセンス：CC0 1.0 Universal
  - 使った部分：src/*.txt の訳語の最初の部分（補足の意味として表示）

## ライブラリ

- ts-fsrs 6.0.1 — `vendor/ts-fsrs-6.0.1.umd.js`
  - https://github.com/open-spaced-repetition/ts-fsrs
  - ライセンス：MIT（`vendor/LICENSE-ts-fsrs.txt`）
- typst-js — `print/vendor/typst-js/js.typ`
  - https://github.com/okumuralab/typst-js （取得時のコミット 0c16672）
  - ライセンス：MIT No Attribution（`print/vendor/typst-js/LICENSE`）
- typst-anshere — `print/vendor/anshere/anshere.typ`
  - https://github.com/1STEP621/typst-anshere （取得時のコミット 32f5689）
  - ライセンス：MIT（`print/vendor/anshere/LICENSE`）

## フォント

ゲームは Google Fonts の Klee One と Zen Maru Gothic（どちらも SIL Open Font License 1.1）を読み込みます。
PDFは、パソコンに入っている日本語フォント（原ノ味、Noto CJK、ヒラギノ、游書体の順に探します）を使います。
