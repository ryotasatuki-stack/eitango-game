"""data/words.json を作る。

使い方: python tools/build_words.py <mGSLのフォルダ> <EJDICTのフォルダ> [語数]
  - mGSL  (https://github.com/marmooo/mGSL, CC BY-SA 4.0): 頻度順の単語と短い日本語訳
  - EJDICT (https://github.com/kujirahand/EJDICT, CC0 1.0): 詳しい意味（補足表示用）
出力: [[英単語, 意味, 補足], ...] 頻度順。番号(1始まり)＝配列の順番。
"""
import json, re, sys, pathlib

mgsl, ejdict = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
limit = int(sys.argv[3]) if len(sys.argv) > 3 else 4800

ej = {}
for f in sorted((ejdict / 'src').glob('*.txt')):
    for line in f.read_text(encoding='utf-8').splitlines():
        if '\t' not in line:
            continue
        k, v = line.split('\t', 1)
        for w in k.split(','):
            w = w.strip()
            if w and w == w.lower():  # 大文字の略語・地名（OLD, IN=Indiana など）は使わない
                ej.setdefault(w, v)

def short_detail(v):
    v = re.sub(r'《[^》]*》|〈[^〉]*〉', '', v)
    v = v.split(' / ')[0].split('・')[0]
    v = v.replace('『', '').replace('』', '')
    v = re.sub(r'《[^》]*》|〈[^〉]*〉|\(比較変化なし\)|\(\d+\)|\{[^}]*\}', '', v)
    v = re.sub(r'\s+', ' ', v).strip(' ,;:')
    v = v[:36]
    for a in '《〈[':
        if a in v:
            v = v[:v.find(a)]
    if v.count('(') > v.count(')'):
        v = v[:v.rfind('(')]
    v = v.strip(' ,;:')
    return v if len(v) >= 2 else ''

words, seen = [], set()
for line in (mgsl / 'dist' / 'mGSL.csv').read_text(encoding='utf-8').splitlines():
    if ',' not in line:
        continue
    w, m = line.split(',', 1)
    w, m = w.strip(), m.strip()
    if not re.fullmatch(r"[a-z][a-z'-]*[a-z]", w) or w in seen or not m:
        continue
    m = re.sub(r'［[^］]*］|〈[^〉]*〉|《[^》]*》', '', m)
    senses = [s.strip() for s in m.split('|') if s.strip()][:3]
    meaning = '、'.join(senses)
    if not meaning or len(meaning) > 30:
        continue
    seen.add(w)
    d = short_detail(ej.get(w, ''))
    words.append([w, meaning, '' if d in meaning else d])
    if len(words) >= limit:
        break

out = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'words.json'
out.write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in words) + '\n]\n', encoding='utf-8')
print(len(words), 'words ->', out, out.stat().st_size, 'bytes')
