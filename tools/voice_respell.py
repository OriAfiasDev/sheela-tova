"""Respell vowel-marked Hebrew narration so the Edge voice says it right.
Captions keep normal spelling; only the text sent to the voice changes.
Two families the voice gets wrong:
  1. kamatz katan (כָּל read "kal"): כל and its prefixed forms, plus known words (חכמה, תכנית...).
  2. final patach after a vowel letter (מוֹחַ read "moha"): מוח, כוח, רוח, ריח, לוח, שבוע, מדוע...
Rules and word list live in pronunciation.json under "respell"."""
import json, re, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
NIQ = "\u0591-\u05C7"
PREF = "(?:[ובלמשהכ][" + NIQ + "]*)*"
def load():
    d = json.loads((ROOT / "pronunciation.json").read_text())
    return d.get("respell", {}) if isinstance(d.get("respell"), dict) else {}
def respell(text, extra=None):
    words = dict(load().get("words", {}))
    if extra: words.update(extra)
    out = []
    for tok in re.split(r"(\s+)", text):
        if not tok.strip():
            out.append(tok); continue
        core = tok.strip(".,:;?!\"'()־")
        if core in words:
            tok = tok.replace(core, words[core]); out.append(tok); continue
        # family 1: כָּל / כָל as a whole word after optional prefixes (כֹּל is already right)
        kol = lambda m: m.group(1) + ("כוֹל" if "\u05B0" in m.group(1)[-3:] else "כּוֹל")
        tok = re.sub(r"^(" + PREF + r")כּ?ָל(?=$|[.,:;?!־])", kol, tok)
        tok = re.sub(r"^(" + PREF + r")כָּל(?=$|[.,:;?!־])", kol, tok)
        # family 2: vowel letter or tsere/hirik-yod, then ח or ע with patach at the word's end
        tok = re.sub(r"([וי][" + NIQ + r"]*)ח\u05B7(?=$|[.,:;?!־])", r"\1אַח", tok)
        tok = re.sub(r"([וי][" + NIQ + r"]*)ע\u05B7(?=$|[.,:;?!־])", r"\1אַ", tok)
        out.append(tok)
    return "".join(out)
def problems(text):
    """Return words that still match a known trouble pattern after respelling (for the check)."""
    t = respell(text); bad = []
    for tok in t.split():
        core = tok.strip(".,:;?!\"'()־")
        if re.fullmatch(PREF + r"כּ?ָל", core) or re.search(r"[וי][" + NIQ + r"]*[חע]\u05B7$", core):
            bad.append(core)
    return bad
if __name__ == "__main__":
    bad = {}
    for f in sys.argv[1:] or sorted((ROOT / "tts/jobs").glob("*.json")):
        for it in json.loads(pathlib.Path(f).read_text())["items"]:
            if it.get("respell", True):
                b = problems(it["text"])
                if b: bad[f"{pathlib.Path(f).stem}/{it['name']}"] = b
    print(json.dumps(bad, ensure_ascii=False, indent=1) if bad else "ok")
    sys.exit(1 if bad else 0)
