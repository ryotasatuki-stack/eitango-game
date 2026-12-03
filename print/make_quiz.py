"""英単語の小テストPDFを作る（番号の範囲からランダムに出題、問題と解答をセットで出力）

使い方（このフォルダで）:
    pip install typst
    python make_quiz.py 1 400                      # 1〜400番から50問×3回分 → 英単語テスト_1-400.pdf
    python make_quiz.py 401 800 --mode ja2en       # 日本語→英語（頭文字つき・解答欄つき）
    python make_quiz.py 1 200 --count 30 --sets 5  # 30問×5回分
    python make_quiz.py 1 1900 --words 自分の単語リスト.csv --title "単語テスト"

--words を付けると、手元の単語リスト（CSV: 番号,英単語,意味）から出題します。
市販の単語帳のデータはリポジトリに入れず、教室の中だけで使う手元のファイルとして指定してください。
付けないときは ../data/words.json（mGSL＋EJDICT、4,800語）を使います。
"""
import argparse, csv, json, pathlib, platform, random, shutil, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent


def load_words(path):
    if path is None:
        data = json.loads((HERE.parent / 'data' / 'words.json').read_text(encoding='utf-8'))
        return {i + 1: (w, m) for i, (w, m, _) in enumerate(data)}
    words = {}
    with open(path, encoding='utf-8-sig', newline='') as f:
        for row in csv.reader(f):
            if len(row) < 3 or not row[0].strip().isdigit():
                continue  # 見出し行や空行は飛ばす
            words[int(row[0])] = (row[1].strip(), row[2].strip())
    return words


def pick_fonts():
    """日本語フォントを選ぶ（入っているものを優先）"""
    cands = [('Harano Aji Mincho', 'Harano Aji Gothic'), ('Noto Serif CJK JP', 'Noto Sans CJK JP'),
             ('Hiragino Mincho ProN', 'Hiragino Kaku Gothic ProN'), ('Yu Mincho', 'Yu Gothic')]
    if shutil.which('fc-list'):
        have = subprocess.run(['fc-list', ':lang=ja', 'family'], capture_output=True, text=True).stdout
        for s, g in cands:
            if s in have and g in have:
                return s, g
    return {'Darwin': cands[2], 'Windows': cands[3]}.get(platform.system(), cands[1])


def typ_str(s):
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"') + '"'


def main():
    ap = argparse.ArgumentParser(description='英単語の小テストPDFを作る')
    ap.add_argument('start', type=int, help='範囲の最初の番号')
    ap.add_argument('end', type=int, help='範囲の最後の番号')
    ap.add_argument('--count', type=int, default=50, help='1回の問題数（既定50）')
    ap.add_argument('--sets', type=int, default=3, help='何回分作るか（既定3）')
    ap.add_argument('--mode', choices=['en2ja', 'ja2en'], default='en2ja', help='en2ja=英語→意味 / ja2en=意味→英語')
    ap.add_argument('--words', help='自分の単語リストCSV（番号,英単語,意味）')
    ap.add_argument('--title', default='英単語 確認テスト')
    ap.add_argument('--seed', type=int, help='同じ問題を作り直したいときの番号')
    ap.add_argument('--out', help='出力ファイル名（.pdf）')
    a = ap.parse_args()

    words = load_words(a.words)
    pool = [n for n in range(a.start, a.end + 1) if n in words]
    if len(pool) < a.count:
        sys.exit(f'範囲 {a.start}〜{a.end} の単語が {len(pool)} 語しかありません（{a.count}問に足りません）')
    rnd = random.Random(a.seed)
    sets = []
    for _ in range(a.sets):
        nums = rnd.sample(pool, a.count)  # 1回の中では重複しない
        sets.append([(n, *words[n]) for n in nums])

    serif, sans = pick_fonts()
    sets_typ = '(' + ', '.join(
        '(' + ', '.join(f'({n}, {typ_str(w)}, {typ_str(m)})' for n, w, m in s) + ',)' for s in sets) + ',)'
    src = (f'#import "template.typ": quiz\n'
           f'#quiz(title: {typ_str(a.title)}, range-text: "{a.start}〜{a.end}番", mode: "{a.mode}", '
           f'font-serif: {typ_str(serif)}, font-sans: {typ_str(sans)}, sets: {sets_typ})\n')
    typ = HERE / '_quiz.typ'
    typ.write_text(src, encoding='utf-8')
    out = pathlib.Path(a.out) if a.out else HERE / f'{a.title.replace(" ", "")}_{a.start}-{a.end}_{a.mode}.pdf'
    try:
        import typst
    except ImportError:
        sys.exit('typst が入っていません。先に「pip install typst」を実行してください')
    typst.compile(str(typ), output=str(out), root=str(HERE))
    typ.unlink()
    print(f'作成しました: {out}（{a.count}問×{a.sets}回、問題と解答）')


if __name__ == '__main__':
    main()
