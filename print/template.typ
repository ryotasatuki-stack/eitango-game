// 英単語 小テストのひな形（make_quiz.py が読み込む）
// 組版: typst-js（奥村晴彦, MIT-0）  解答欄: typst-anshere（1Step621, MIT）
#import "vendor/typst-js/js.typ": js
#import "vendor/anshere/anshere.typ": q, q-break, q-blank, anshere

#let red = rgb("#c8371e")
#let line-color = luma(150)

// 見出し（テスト名・回・氏名・得点、その下に範囲と形式）
#let sheet-head(title, range-text, no, kind, answer) = {
  set text(size: 10.5pt)
  grid(
    columns: (1fr, auto),
    align: (left + bottom, right + bottom),
    [
      #text(size: 16pt, weight: "bold")[#title]
      #h(6pt)
      #text(size: 11pt)[第#no 回]
      #if answer { h(6pt); box(fill: red, inset: (x: 6pt, y: 3pt), radius: 2pt, text(fill: white, weight: "bold")[解答]) }
    ],
    if answer { [] } else {
      table(
        columns: (auto, 40mm, auto, 20mm),
        inset: (x: 6pt, y: 7pt),
        stroke: 0.6pt,
        [氏名], [], [得点], align(right)[／50],
      )
    },
  )
  v(3pt)
  line(length: 100%, stroke: 1pt)
  v(-4pt)
  text(size: 9pt, fill: luma(70))[範囲：#range-text　形式：#kind]
  v(2pt)
}

// 英語 → 日本語（意味を書く）: 2列×25行
#let sheet-en2ja(title, range-text, no, items, answer: false) = {
  sheet-head(title, range-text, no, "英語 → 意味を書く", answer)
  let half = calc.ceil(items.len() / 2)
  let col(part, start) = table(
    columns: (8mm, 30mm, 1fr),
    rows: 8.4mm,
    inset: (x: 4pt, y: 0pt),
    align: (right + horizon, left + horizon, left + horizon),
    stroke: (x, y) => (bottom: 0.5pt + line-color),
    ..part.enumerate().map(((i, it)) => (
      text(size: 9pt, fill: luma(90))[#(start + i)],
      text(font: ("Source Sans 3", "Noto Sans", "Arial"), size: 11.5pt, weight: "medium")[#it.at(1)],
      if answer { text(fill: red, size: 9.5pt)[#it.at(2)] } else { [] },
    )).flatten(),
  )
  grid(columns: (1fr, 1fr), column-gutter: 7mm,
    col(items.slice(0, half), 1),
    col(items.slice(half), half + 1),
  )
}

// 日本語 → 英語（頭文字つき）: 問題用紙と解答用紙（解答欄は anshere の枠）
#let ja2en-questions(title, range-text, no, items) = {
  sheet-head(title, range-text, no, "意味 → 英語（頭文字つき）", false)
  let half = calc.ceil(items.len() / 2)
  let col(part, start) = table(
    columns: (8mm, 1fr, 14mm),
    rows: 8.4mm,
    inset: (x: 4pt, y: 0pt),
    align: (right + horizon, left + horizon, left + horizon),
    stroke: (x, y) => (bottom: 0.5pt + line-color),
    ..part.enumerate().map(((i, it)) => (
      text(size: 9pt, fill: luma(90))[#(start + i)],
      text(size: 10pt)[#it.at(2)],
      text(font: ("Source Sans 3", "Noto Sans", "Arial"), size: 11pt)[#it.at(1).first()〜],
    )).flatten(),
  )
  grid(columns: (1fr, 1fr), column-gutter: 7mm,
    col(items.slice(0, half), 1),
    col(items.slice(half), half + 1),
  )
  v(1fr)
  align(right, text(size: 9pt, fill: luma(90))[答えは解答用紙に書く])
}

#let ja2en-answer-sheet(title, range-text, no, items, answer: false) = {
  sheet-head("解答用紙", title + "　" + range-text, no, "意味 → 英語（頭文字つき）", answer)
  v(4pt)
  set text(size: 10pt)
  let cells = items.map(it => q(content: if answer {
    text(fill: red, font: ("Source Sans 3", "Noto Sans", "Arial"), size: 10pt)[#it.at(1)]
  } else { h(1fr) }))
  let rows = ()
  for (i, c) in cells.enumerate() {
    rows.push(c)
    if calc.rem(i + 1, 4) == 0 { rows.push(q-break) }
  }
  let rest = calc.rem(cells.len(), 4)
  if rest != 0 { for _ in range(4 - rest) { rows.push(q-blank) } }
  counter("anshere-counter").update(0)
  anshere(rows)
}

#let sheet-ja2en(title, range-text, no, items, answer: false) = {
  if answer {
    ja2en-answer-sheet(title, range-text, no, items, answer: true)
  } else {
    ja2en-questions(title, range-text, no, items)
    pagebreak()
    ja2en-answer-sheet(title, range-text, no, items)
  }
}

#let quiz(title: "英単語 確認テスト", range-text: "", mode: "en2ja", sets: (), font-serif: "Noto Serif CJK JP", font-sans: "Noto Sans CJK JP") = {
  show: js.with(seriffont-cjk: font-serif, sansfont-cjk: font-sans, fontsize: 10.5pt, paper: "a4")
  set page(footer: context align(center, text(size: 8pt, fill: luma(120))[#title　#range-text　#counter(page).display()]))
  let sheet = if mode == "ja2en" { sheet-ja2en } else { sheet-en2ja }
  // 問題 → その回の解答 の順に並べる
  for (n, items) in sets.enumerate() {
    sheet(title, range-text, n + 1, items)
    pagebreak()
    sheet(title, range-text, n + 1, items, answer: true)
    if n + 1 < sets.len() { pagebreak() }
  }
}
