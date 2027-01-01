"""Synthesize every job in tts/jobs/*.json that has no output yet.
Job format: {"items":[{"name":"a","voice":"he-IL-HilaNeural","rate":"-5%","pitch":"+0Hz","text":"..."}]}
Writes tts/out/<job>/<name>.mp3 and <name>.json (word timings)."""
import asyncio, json, pathlib, sys, edge_tts
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from voice_respell import respell
ROOT = pathlib.Path(__file__).resolve().parent.parent
async def synth(item, outdir):
    mp3 = outdir / f"{item['name']}.mp3"
    if mp3.exists():
        return
    kw = dict(rate=item.get("rate", "+0%"), pitch=item.get("pitch", "+0Hz"))
    try:
        text = respell(item["text"]) if item.get("respell", True) else item["text"]
        com = edge_tts.Communicate(text, item["voice"], boundary="WordBoundary", **kw)
    except TypeError:
        com = edge_tts.Communicate(text, item["voice"], **kw)
    words = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] in ("WordBoundary", "SentenceBoundary"):
                words.append({"t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7, "w": ch["text"]})
    (outdir / f"{item['name']}.json").write_text(json.dumps(words, ensure_ascii=False))
async def main():
    for job in sorted((ROOT / "tts/jobs").glob("*.json")):
        outdir = ROOT / "tts/out" / job.stem
        outdir.mkdir(parents=True, exist_ok=True)
        for item in json.loads(job.read_text())["items"]:
            try:
                for attempt in range(3):
                    try:
                        await asyncio.wait_for(synth(item, outdir), timeout=150)
                        break
                    except asyncio.TimeoutError:
                        (outdir / f"{item['name']}.mp3").unlink(missing_ok=True)
                        print("timeout, retry", job.stem, item["name"], attempt + 1)
                else:
                    raise RuntimeError("voice service timed out 3 times")
                print("ok", job.stem, item["name"])
            except Exception as e:
                print("fail", job.stem, item["name"], e)
                (outdir / f"{item['name']}.mp3").unlink(missing_ok=True)
asyncio.run(main())
