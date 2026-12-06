"""Builds server/dodleDictionary.json from Norsk Ordbank (bokmål).

Download https://www.nb.no/sbfil/leksikalske_databaser/ordbank/20220201_norsk_ordbank_nob_2005.tar.gz,
extract fullformsliste.txt and run:
  python3 scripts/build-dodle-dictionary.py fullformsliste.txt server/dodleDictionary.json
Keeps every five-letter form typeable on the Dodle keyboard; accents become plain letters.
"""
import sys, re, json, unicodedata
src, out = sys.argv[1], sys.argv[2]
accents = str.maketrans('éèêëóòôàáâüç', 'eeeeoooaaauc')
words = set()
with open(src, encoding='latin-1') as f:
    next(f)
    for line in f:
        cols = line.rstrip('\r\n').split('\t')
        if len(cols) < 3: continue
        w = unicodedata.normalize('NFC', cols[2].strip()).lower().translate(accents)
        if re.fullmatch(r'[a-zæøå]{5}', w):
            words.add(w)
words = sorted(words)
open(out, 'w', encoding='utf-8').write(
    '[\n' + ',\n'.join(json.dumps(w, ensure_ascii=False) for w in words) + '\n]\n'
)
print(len(words), 'ord')
