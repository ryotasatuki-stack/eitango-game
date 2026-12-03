# eitango-game（英単語ラリー）

英単語を4択で覚えるブラウザゲームと、英単語の小テストPDFを作る道具をまとめたリポジトリです。

| 入っているもの | 場所 | 中身 |
|---|---|---|
| 英単語ラリー（ゲーム） | `index.html` | 4,800語を400語ずつ12レベルに分けて出題。スピード4択（60秒）、意味→英語（20問）、今日の復習の3モード |
| 単語データ | `data/words.json` | 頻度順の4,800語（英単語・短い意味・補足の意味）。番号は並び順 |
| 小テストPDF | `print/make_quiz.py` | 番号の範囲からランダムに50問×3回分。問題と解答をセットで1つのPDFに |
| 文章チェック | `.claude/skills/akanuke/` | 日本語のビジネス文書からAIっぽい書き方を抜くスキル（Claude Code用） |

## ゲームの遊び方

1. `index.html` をブラウザで開きます（GitHub Pages で公開すると、スマホからURLで開けます）。
2. レベル（Lv1＝1〜400番）か、番号の範囲を選びます。
3. モードを選びます。
   - スピード4択：60秒で英語→意味。速く答えるほど高得点で、連続正解にボーナスがつきます。
   - 意味→英語：日本語を見て英単語を選びます（20問）。
   - 今日の復習：前に間違えた単語や、忘れかけた単語だけが出ます。
4. キーボードでは 1〜4 で答え、Enter で次へ進みます。

答えた結果は単語ごとに記録され、次にいつ復習するかを ts-fsrs（間隔反復のアルゴリズム FSRS）が計算します。間違えた単語は数分後、覚えた単語は数日〜数週間後に「今日の復習」に戻ってきます。

記録の保存先は開き方で変わります。

- Claude のアーティファクトとして開いたとき：Claude アカウントの非公開の保存領域（ほかの人からは見えません）。同じアカウントならスマホとパソコンで続きができます。
- それ以外（ファイルを直接開く、GitHub Pages など）：その端末のブラウザの中だけ。

画面左下に、いまの保存先が表示されます。

## 小テストPDFの作り方

Python が入ったパソコンで、`print` フォルダに移動して実行します。

```
pip install typst
python make_quiz.py 1 400                      # 1〜400番から50問×3回分（英語→意味）
python make_quiz.py 401 800 --mode ja2en       # 意味→英語（頭文字つき、解答用紙つき）
python make_quiz.py 1 200 --count 30 --sets 5  # 30問×5回分
```

できあがりの見本は `print/sample/` にあります。

### 教室の単語帳の番号で作るとき

市販の単語帳の番号で出題したいときは、手元で「番号,英単語,意味」のCSVを用意して `--words` で指定します。

```
python make_quiz.py 1 100 --words 単語リスト.csv --title "単語テスト"
```

市販の単語帳の内容は出版社の著作物なので、このリポジトリ（公開されています）には入れないでください。CSVは手元のパソコンにだけ置き、教室の中で使う範囲にとどめてください。

## 単語データの作り直し

`data/words.json` は次のコマンドで作り直せます（語数は最後の数字で変えられます）。

```
git clone --depth 1 https://github.com/marmooo/mGSL
git clone --depth 1 https://github.com/kujirahand/EJDICT
python tools/build_words.py mGSL EJDICT 4800
```

## 使わせてもらっているもの

| 名前 | 使い道 | ライセンス |
|---|---|---|
| [mGSL](https://github.com/marmooo/mGSL)（marmooo） | 単語の頻度順と短い日本語訳 | CC BY-SA 4.0 |
| [EJDICT](https://github.com/kujirahand/EJDICT)（kujirahand） | 補足の意味 | CC0 1.0 |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)（Open Spaced Repetition） | 復習のタイミングの計算 | MIT |
| [typst-js](https://github.com/okumuralab/typst-js)（奥村晴彦） | PDFの日本語組版 | MIT No Attribution |
| [typst-anshere](https://github.com/1STEP621/typst-anshere)（1Step621） | 解答用紙の枠 | MIT |

詳しくは [THIRD_PARTY.md](THIRD_PARTY.md) を見てください。`data/words.json` は mGSL をもとにしているため、CC BY-SA 4.0 で公開します（使うときは出典の表示が必要で、手を加えて配る場合も同じライセンスにします）。
