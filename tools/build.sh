#!/usr/bin/env bash
# 販売用ファイルを作るスクリプト
#   使い方:  SELLER="あなたの屋号" CONTACT="連絡先（BOOTHのメッセージ等）" bash tools/build.sh
#   出力:    dist/<アプリ名>_製品版.zip（購入者向け）と dist/<アプリ名>_体験版.html（無料配布用）
set -euo pipefail
cd "$(dirname "$0")/.."

SELLER="${SELLER:-（販売者名）}"
CONTACT="${CONTACT:-（お問い合わせ先）}"
OUT=dist
rm -rf "$OUT"; mkdir -p "$OUT"

# ディレクトリ名:日本語の商品名
APPS=(
  "gyakusan-planner:合格逆算プランナー"
  "tensaku-studio:赤ペン添削スタジオ"
  "shidou-report:指導報告書メーカー"
)

esc_sed() { printf '%s' "$1" | sed -e 's/[\/&|]/\\&/g'; }
S_SELLER=$(esc_sed "$SELLER"); S_CONTACT=$(esc_sed "$CONTACT")

for pair in "${APPS[@]}"; do
  dir="${pair%%:*}"; name="${pair#*:}"
  src="apps/$dir/index.html"
  [ -f "$src" ] || { echo "見つかりません: $src" >&2; exit 1; }

  full="$OUT/${name}_製品版.html"
  trial="$OUT/${name}_体験版.html"
  sed -e "s|（販売者名）|$S_SELLER|g" -e "s|（お問い合わせ先）|$S_CONTACT|g" "$src" > "$full"
  sed -e "s|const EDITION = 'full';|const EDITION = 'trial';|" "$full" > "$trial"
  grep -q "const EDITION = 'trial';" "$trial" || { echo "体験版の切り替えに失敗: $dir" >&2; exit 1; }

  # 購入者向けzip（本体＋はじめにお読みください）
  tmp=$(mktemp -d)
  cp "$full" "$tmp/${name}.html"
  cat > "$tmp/はじめにお読みください.txt" <<EOF
${name}（個別指導ラボ シリーズ）をお買い上げいただき、ありがとうございます。

■使い方
1. 「${name}.html」をダブルクリック（スマホはファイルアプリでタップ）すると、ブラウザで開きます。
   インターネット接続やアカウント登録は不要です。
2. 最初にサンプルデータが入っています。操作を確かめたら、「設定・保存」から初期化するか、そのまま上書きしてお使いください。
3. 入力したデータは、開いた端末のブラウザの中にだけ保存されます。
   ・ブラウザの履歴やデータを消すと、入力内容も消えます。
   ・定期的に「設定・保存」→「バックアップを書き出す」で保存してください。
   ・別の端末へ移すときは、バックアップを書き出して、新しい端末で「読み込む」を使います。
4. 印刷・PDF保存は各画面のボタンから行えます（iPhoneは共有→プリント）。

■推奨環境
Chrome／Edge／Safari の最新版（Windows・Mac・iPhone・iPad・Android）

■ご利用条件
・1ライセンスにつき1教室（同一事業所）または1名でご利用いただけます。台数の制限はありません。
・本ファイルの再配布・転売・改変版の配布はご遠慮ください。
・計算結果や自動チェックは目安です。最終的な判断はご自身で行ってください。

■お問い合わせ
${CONTACT}
販売：${SELLER}
EOF
  (cd "$tmp" && zip -qr "$OLDPWD/$OUT/${name}_製品版.zip" .)
  rm -rf "$tmp"
  echo "作成: $OUT/${name}_製品版.zip / $OUT/${name}_体験版.html"
done
