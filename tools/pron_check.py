"""Automatic pronunciation check for narration made by tools/tts_jobs.py.
A multilingual phoneme recogniser (facebook/wav2vec2-xlsr-53-espeak-cv-ft) listens to each line.
Each recognised phoneme is assigned to a word by the voice's own word timings, and the word's
vowel sequence is compared with the vowels its niqqud asks for (the respelled text the voice got).
Hebrew homographs like כל (kol/kal) and מוח (moach/moha) differ only in vowels, so vowels are what we check.
Usage: python tools/pron_check.py JOB [JOB...]   -> tts/check/<job>.json, prints flagged words."""
import json, pathlib, subprocess, sys, unicodedata
import numpy as np, torch
from huggingface_hub import hf_hub_download
from transformers import Wav2Vec2ForCTC, Wav2Vec2FeatureExtractor
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from voice_respell import respell
from pron_align import check_line
MODEL = "facebook/wav2vec2-xlsr-53-espeak-cv-ft"
fe = Wav2Vec2FeatureExtractor.from_pretrained(MODEL)
model = Wav2Vec2ForCTC.from_pretrained(MODEL).eval()
vocab = json.load(open(hf_hub_download(MODEL, "vocab.json")))
inv = {v: k for k, v in vocab.items()}
BLANK = vocab.get("<pad>", 0)
# niqqud -> vowel class
PATACH, KAMATZ, HPATACH = "\u05B7", "\u05B8", "\u05B2"
TSERE, SEGOL, HSEGOL = "\u05B5", "\u05B6", "\u05B1"
HIRIK, HOLAM, HOLAMV, HKAMATZ, KUBUTZ, DAGESH = "\u05B4", "\u05B9", "\u05BA", "\u05B3", "\u05BB", "\u05BC"
def expected_vowels(word):
    w = unicodedata.normalize("NFC", word)
    out = []
    chars = list(w)
    for i, c in enumerate(chars):
        if c in (PATACH, KAMATZ, HPATACH): out.append("a")
        elif c in (TSERE, SEGOL, HSEGOL): out.append("e")
        elif c == HIRIK: out.append("i")
        elif c in (HOLAM, HOLAMV, HKAMATZ): out.append("o")
        elif c == KUBUTZ: out.append("u")
        elif c == DAGESH and i > 0 and chars[i-1] == "ו":
            # shuruk: vav + dagesh with no other vowel on the vav
            nxt = chars[i+1] if i + 1 < len(chars) else ""
            if not (nxt and "\u05B0" <= nxt <= "\u05BB"): out.append("u")
    # final patach genuva is pronounced before the last consonant; order is already right for vowels
    return out
VMAP = {}
for k in ["a", "aː", "ɑ", "ɑː", "æ", "ɐ", "ʌ", "a̟"]: VMAP[k] = "a"
for k in ["e", "eː", "ɛ", "ɛː", "e̞"]: VMAP[k] = "e"
for k in ["i", "iː", "ɪ", "y"]: VMAP[k] = "i"
for k in ["o", "oː", "ɔ", "ɔː", "o̞", "ɒ"]: VMAP[k] = "o"
for k in ["u", "uː", "ʊ", "ɯ"]: VMAP[k] = "u"
def vclass(p):
    p = p.strip()
    if p in VMAP: return VMAP[p]
    base = p.rstrip("ːˑ̃")
    return VMAP.get(base)
def load(mp3):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"])
    return np.frombuffer(raw, dtype=np.float32)
def recognise(x):
    inp = fe(x, sampling_rate=16000, return_tensors="pt")
    with torch.no_grad():
        ids = model(inp.input_values).logits[0].argmax(-1).tolist()
    step = len(x) / 16000 / max(1, len(ids))
    out, prev = [], None
    for f, i in enumerate(ids):
        if i != prev and i != BLANK:
            tok = inv.get(i, "")
            if tok and tok not in ("<s>", "</s>", "<unk>", "|"):
                out.append((tok, f * step))
        prev = i
    return out
def lev(a, b):
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j-1] + 1, p + (a[i-1] != b[j-1]))
    return d[len(b)]
def check_item(job, item):
    outdir = ROOT / "tts/out" / job
    mp3, wj = outdir / f"{item['name']}.mp3", outdir / f"{item['name']}.json"
    if not mp3.exists() or not wj.exists(): return None
    words = [w for w in json.loads(wj.read_text()) if w["w"].strip()]
    phon = recognise(load(mp3))
    res = []
    for k, w in enumerate(words):
        t0 = w["t"] - 0.02
        t1 = (words[k+1]["t"] if k + 1 < len(words) else w["t"] + w["d"]) + 0.02
        got_ph = [p for p, t in phon if t0 <= t < t1]
        got = [v for v in (vclass(p) for p in got_ph) if v]
        exp = expected_vowels(w["w"])
        dist = lev(exp, got)
        # the classic errors: an expected o heard as a, or a word that lost/changed most vowels
        ao = any(e == "o" and g == "a" for e, g in zip(exp, got)) or any(e == "a" and g == "o" for e, g in zip(exp, got))
        flag = bool(exp) and (ao or dist >= max(2, len(exp)))
        res.append({"w": w["w"], "t": round(w["t"], 2), "exp": "".join(exp), "got": "".join(got), "ph": " ".join(got_ph), "flag": flag})
    al = check_line([w["w"] for w in words], [p for p, _ in phon])
    for r, a in zip(res, al):
        r.update({"flag_window": r["flag"], "flag": a["flag"], "why": a["why"], "exp": a["exp"], "got": a["got"]})
    return res
def phonemes_of(mp3):
    return [p for p, _ in recognise(load(mp3))]
def main(jobs):
    (ROOT / "tts/check").mkdir(parents=True, exist_ok=True)
    for job in jobs:
        spec = json.loads((ROOT / "tts/jobs" / f"{job}.json").read_text())
        report = {}
        for item in spec["items"]:
            r = check_item(job, item)
            if r is None: continue
            report[item["name"]] = r
            fl = [f"{x['w']}({x['exp']}→{x['got']} {x['why']})" for x in r if x["flag"]]
            print(job, item["name"], f"{len(fl)}/{len(r)} flagged:", " ".join(fl))
        (ROOT / "tts/check" / f"{job}.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
if __name__ == "__main__":
    main(sys.argv[1:])
