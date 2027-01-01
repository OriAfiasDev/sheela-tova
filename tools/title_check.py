"""Pre-render check for on-screen Hebrew titles: flags word tokens that mix digits with punctuation or
with Hebrew letters, which the letter-by-letter layout can show in the wrong order. Numbers followed by
punctuation ("1:") are laid out by core.js (punctuation moved to the left); anything else is flagged.
Usage: python tools/title_check.py motion/pages/ep002.js"""
import re, sys
bad = []
for f in sys.argv[1:]:
    src = open(f, encoding="utf-8").read()
    for m in re.finditer(r"text:\s*'([^']*)'", src):
        t = m.group(1); line = src.count("\n", 0, m.start()) + 1
        has_d = re.search(r"[0-9]", t); has_h = re.search(r"[\u05d0-\u05ea]", t)
        if has_d and has_h: bad.append((f, line, t, "digits and Hebrew letters in one token"))
        elif has_d and not re.fullmatch(r"[0-9][0-9.,]*([:;!?.,)]+)?", t) and not re.fullmatch(r"[0-9.,]+", t):
            bad.append((f, line, t, "digits with punctuation the layout does not handle"))
for b in bad: print("%s:%d  %r  %s" % b)
print("title check:", "ok" if not bad else f"{len(bad)} problem(s)"); sys.exit(1 if bad else 0)
