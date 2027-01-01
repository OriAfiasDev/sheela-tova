"""Automatic picture checks for a finished episode: dark or empty seconds, frozen stretches, and a
contact sheet (one frame every 3 s) for a human look at text and layout. Usage: python tools/qa_video.py video.mp4 outdir"""
import subprocess, sys, json, pathlib, numpy as np
src, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]))
W, H, FPS = 160, 90, 4
raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", src, "-vf", f"fps={FPS},scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"])
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32) / 255
mean, std = fr.mean((1, 2)), fr.std((1, 2)); diff = np.r_[1, np.abs(np.diff(fr, axis=0)).mean((1, 2))]
issues = []
for i, t in enumerate(np.arange(len(fr)) / FPS):
    if t < 0.6 or t > dur - 1.2: continue
    if mean[i] < 0.07 and std[i] < 0.06: issues.append({"t": round(float(t), 2), "what": "dark", "mean": round(float(mean[i]), 3)})
    elif std[i] < 0.025: issues.append({"t": round(float(t), 2), "what": "flat/empty", "std": round(float(std[i]), 3)})
# frozen: 3 s with almost no change
run = 0
for i in range(len(fr)):
    run = run + 1 if diff[i] < 0.0015 else 0
    if run == 3 * FPS: issues.append({"t": round(i / FPS - 3, 2), "what": "frozen 3 s"})
(out / "qa.json").write_text(json.dumps({"duration": dur, "issues": issues}, indent=1))
print("duration", dur, "issues", len(issues)); [print(x) for x in issues[:40]]
# contact sheets
ts = np.arange(1.5, dur - 1, 3.0)
for k in range(0, len(ts), 20):
    grp = ts[k:k + 20]; args = []
    for t in grp: args += ["-ss", f"{t:.2f}", "-i", src]
    n = len(grp); cols = 5
    filt = "".join(f"[{i}:v]trim=end_frame=1,scale=384:216,drawtext=text='{grp[i]:.1f}':x=6:y=6:fontsize=18:fontcolor=yellow:box=1:boxcolor=black@0.6[v{i}];" for i in range(n))
    layout = "|".join(f"{(i % cols) * 384}_{(i // cols) * 216}" for i in range(n))
    filt += "".join(f"[v{i}]" for i in range(n)) + f"xstack=inputs={n}:layout={layout}:fill=black[o]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args, "-filter_complex", filt, "-map", "[o]", "-frames:v", "1", str(out / f"sheet{k // 20}.png")], check=True)
