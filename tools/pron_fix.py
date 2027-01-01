"""Fix loop for flagged narration words. For each line with flagged words of a type we know how to
respell, try a voice-only respelling, synthesize the line again, listen again, and keep the new take only
if the flags went down. Words that were fixed are added to pronunciation.json (respell.words, marked auto),
so later episodes get them right the first time. Usage: python tools/pron_fix.py JOB"""
import asyncio, json, pathlib, re, sys, shutil, unicodedata
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import pron_check as pc
from pron_align import check_line
from voice_respell import respell
import edge_tts
NIQ = "\u0591-\u05C7"
def variants(word, why):
    w = unicodedata.normalize("NFC", word); out = []
    if "patach-order" in why:
        out.append(re.sub("ח\u05B7$", "אַח", w)); out.append(re.sub("ע\u05B7$", "אַ", w))
    if "o>a" in why or "o>u" in why:
        out.append(re.sub("([א-ת][\u05BC\u05C1\u05C2]*)[\u05B8\u05C7](?=[א-ת][\u05BC\u05C1\u05C2]*\u05B0)", r"\1וֹ", w, count=1))
        out.append(re.sub("([א-הז-ת][\u05BC\u05C1\u05C2]*)\u05B9", r"\1וֹ", w, count=1))
    if "u>o" in why or "u>a" in why or "u>i" in why:
        out.append(re.sub("([א-ת][\u05BC\u05C1\u05C2]*)\u05BB", r"\1וּ", w, count=1))
    if "i>a" in why:
        out.append(re.sub("([א-ת][\u05BC\u05C1\u05C2]*)\u05B4(?!י)", r"\1ִי", w, count=1))
    return [v for v in dict.fromkeys(out) if v != w]
async def synth(text, voice, rate, pitch, mp3):
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary"); words = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] in ("WordBoundary", "SentenceBoundary"): words.append({"t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7, "w": ch["text"]})
    return words
def score(words_sent, mp3):
    al = check_line(words_sent, pc.phonemes_of(mp3)); return sum(a["flag"] for a in al), al
def main(job):
    spec = json.loads((ROOT / "tts/jobs" / f"{job}.json").read_text()); rep = json.loads((ROOT / "tts/check" / f"{job}.json").read_text())
    pj = json.loads((ROOT / "pronunciation.json").read_text()); auto = pj.setdefault("respell", {}).setdefault("words", {}); log = []
    for item in spec["items"]:
        r = rep.get(item["name"]); 
        if not r: continue
        flagged = [x for x in r if x["flag"]]
        if not flagged: continue
        sent = respell(item["text"]) if item.get("respell", True) else item["text"]
        best_n, best_text, fixes = len(flagged), None, {}
        tokens = sent.split()
        for x in flagged:
            core = x["w"]
            for v in variants(core, x["why"]):
                trial = " ".join(t.replace(core, v) if t.strip(".,:;?!\"'()־") == core else t for t in tokens)
                tmp = pathlib.Path("/tmp") / f"{item['name']}_try.mp3"
                words = asyncio.run(synth(trial, item["voice"], item.get("rate", "+0%"), item.get("pitch", "+0Hz"), tmp))
                n, al = score([w["w"] for w in words if w["w"].strip()], tmp)
                log.append(f"{item['name']} {core} -> {v}: {n} flags (was {best_n})")
                if n < best_n:
                    best_n, best_text = n, trial; fixes[core] = v; tokens = trial.split()
                    out = ROOT / "tts/out" / job; shutil.copy(tmp, out / f"{item['name']}.mp3")
                    (out / f"{item['name']}.json").write_text(json.dumps(words, ensure_ascii=False)); break
        for k, v in fixes.items():
            plain = k  # keyed by the niqqud word as sent
            auto[plain] = v
        if fixes: item["fixed_text"] = best_text
    (ROOT / "pronunciation.json").write_text(json.dumps(pj, ensure_ascii=False, indent=1))
    (ROOT / "tts/check" / f"{job}.fix.txt").write_text("\n".join(log) + "\n")
    print("\n".join(log) or "nothing to fix")
if __name__ == "__main__":
    main(sys.argv[1])
