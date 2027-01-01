"""Hebrew captions from an episode timeline: python tools/make_srt.py timeline.json out.srt
Breaks at sentence or clause punctuation, at most ~42 letters a line."""
import json, sys
def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
TL = json.load(open(sys.argv[1])); cues = []
for sc in TL['scenes']:
    cur = []
    for w in sc['words']:
        cur.append(w); txt = ' '.join(x['w'] for x in cur)
        end = w['w'][-1] in '.?!:' or (w['w'][-1] in ',;' and len(txt) > 18) or len(txt) > 38
        if end: cues.append(cur); cur = []
    if cur: cues.append(cur)
out = []
for i, c in enumerate(cues):
    st = c[0]['t']; en = c[-1]['t'] + c[-1]['d']
    nxt = cues[i + 1][0]['t'] if i + 1 < len(cues) else en + 1
    en = min(max(en + 0.25, st + 1.0), nxt)
    out.append(f"{i + 1}\n{ts(st)} --> {ts(en)}\n{' '.join(x['w'] for x in c)}\n")
open(sys.argv[2], 'w').write('\n'.join(out)); print(len(out), 'captions')
