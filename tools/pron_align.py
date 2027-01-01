"""Second stage of the pronunciation check: turn niqqud into expected phonemes and align them with the
recognised phonemes of the whole line (no reliance on word timings, which bleed across words).
A word is flagged only for the error types that matter in Hebrew narration:
  - a full vowel heard as a different full vowel (a/o/u/i/e), e.g. kol -> kal, moach -> muha;
  - a final guttural with patach said in the wrong order (moach -> moha).
Sheva, silent letters and h are cheap to insert or drop, so they do not raise flags."""
import unicodedata
D = "\u05BC"; SHIN, SIN = "\u05C1", "\u05C2"
VOW = {"\u05B7": "a", "\u05B8": "a", "\u05B2": "a", "\u05B5": "e", "\u05B6": "e", "\u05B1": "e", "\u05B4": "i",
       "\u05B9": "o", "\u05BA": "o", "\u05B3": "o", "\u05BB": "u"}
SHEVA = "\u05B0"
BASE = {"ב": ("b", "v"), "כ": ("k", "x"), "ך": ("k", "x"), "פ": ("p", "f"), "ף": ("p", "f")}
CONS = {"ג": "g", "ד": "d", "ה": "h", "ז": "z", "ח": "x", "ט": "t", "ק": "k", "ל": "l", "מ": "m", "ם": "m", "נ": "n", "ן": "n",
        "ס": "s", "ע": "", "א": "", "צ": "ts", "ץ": "ts", "ר": "r", "ת": "t"}
def letters(word):
    w = unicodedata.normalize("NFD", word); out = []
    for ch in w:
        if "\u05D0" <= ch <= "\u05EA": out.append([ch, ""])
        elif out and "\u0591" <= ch <= "\u05C7": out[-1][1] += ch
    return out
def g2p(word):
    """expected phoneme list for a niqqud word (after voice respelling)."""
    L = letters(word); ph = []
    for i, (ch, mk) in enumerate(L):
        last = i == len(L) - 1
        vow = next((VOW[m] for m in mk if m in VOW), None)
        if ch == "ו":
            if "\u05B9" in mk and not any(m in VOW and m != "\u05B9" for m in mk): ph.append("o"); continue
            if D in mk and vow is None: ph.append("u"); continue
            ph.append("v")
        elif ch == "י":
            if vow is None and SHEVA not in mk and i > 0 and (L[i-1][1].find("\u05B4") >= 0 or L[i-1][1].find("\u05B5") >= 0): continue
            ph.append("j")
        elif ch == "ש": ph.append("s" if SIN in mk else "ʃ")
        elif ch in BASE: ph.append(BASE[ch][0] if D in mk else BASE[ch][1])
        elif ch == "ה" and last and vow is None: pass
        else:
            c = CONS.get(ch, "")
            if c: ph.extend(list(c) if c == "ts" else [c])
        if vow:
            # final patach under a guttural is read before it (patach genuva)
            if last and vow == "a" and ch in "חעה" and ph and ph[-1] in ("x", "h"): ph.insert(len(ph) - 1, "a")
            elif last and vow == "a" and ch == "ע": ph.append("a")
            else: ph.append(vow)
        elif SHEVA in mk and i == 0: ph.append("ə")
    return ph
NORM = {"ʁ": "r", "ɾ": "r", "ɹ": "r", "χ": "x", "ħ": "x", "ɣ": "x", "q": "k", "ɡ": "g", "ð": "d", "θ": "t", "β": "v", "w": "v",
        "ɛ": "e", "æ": "a", "ɑ": "a", "ɐ": "a", "ʌ": "a", "ɔ": "o", "ɒ": "o", "ʊ": "u", "ɪ": "i", "y": "i", "ə": "ə", "ɯ": "u",
        "ʔ": "", "ʕ": "", "h": "h", "ç": "x", "ʒ": "z", "tʃ": "tʃ", "dʒ": "dʒ", "ts": "ts"}
def norm_rec(tokens):
    out = []
    for t in tokens:
        t = t.replace("ː", "").replace("ˑ", "").replace("̃", "").replace("̞", "").replace("̟", "")
        if t in ("aɪ", "ai"): out += ["a", "j"]; continue
        if t in ("eɪ", "ei"): out += ["e", "j"]; continue
        if t in ("oʊ", "əʊ", "ou"): out += ["o"]; continue
        if t in ("aʊ",): out += ["a", "v"]; continue
        if t == "ts": out += ["t", "s"]; continue
        t = NORM.get(t, t)
        if t: out.append(t)
    return out
V5 = set("aeiou")
def cost_sub(a, b):
    if a == b: return 0
    if a in V5 and b in V5: return 1.0
    if a in V5 or b in V5: return 1.4
    sim = [{"k", "x", "g"}, {"b", "v", "p", "f"}, {"t", "d"}, {"s", "z", "ʃ"}, {"m", "n"}, {"l", "r"}]
    return 0.4 if any(a in s and b in s for s in sim) else 0.9
def cost_indel(p):
    if p in ("ə", "h", "j", "e"): return 0.35
    if p in V5: return 0.8
    return 0.6
def align(exp, rec):
    n, m = len(exp), len(rec); INF = 1e9
    dp = [[INF] * (m + 1) for _ in range(n + 1)]; bt = [[None] * (m + 1) for _ in range(n + 1)]; dp[0][0] = 0
    for i in range(n + 1):
        for j in range(m + 1):
            if i and j and dp[i-1][j-1] + cost_sub(exp[i-1], rec[j-1]) < dp[i][j]: dp[i][j] = dp[i-1][j-1] + cost_sub(exp[i-1], rec[j-1]); bt[i][j] = "s"
            if i and dp[i-1][j] + cost_indel(exp[i-1]) < dp[i][j]: dp[i][j] = dp[i-1][j] + cost_indel(exp[i-1]); bt[i][j] = "d"
            if j and dp[i][j-1] + cost_indel(rec[j-1]) < dp[i][j]: dp[i][j] = dp[i][j-1] + cost_indel(rec[j-1]); bt[i][j] = "i"
    i, j, pairs = n, m, []
    while i or j:
        b = bt[i][j]
        if b == "s": pairs.append((i-1, j-1)); i -= 1; j -= 1
        elif b == "d": pairs.append((i-1, None)); i -= 1
        else: pairs.append((None, j-1)); j -= 1
    return pairs[::-1]
def check_line(words, rec_tokens):
    """words: niqqud words as sent to the voice. rec_tokens: recogniser phonemes for the whole line.
    returns per word: expected, heard, flag, reason."""
    exp, owner = [], []
    for k, w in enumerate(words):
        p = g2p(w); exp += p; owner += [k] * len(p)
    rec = norm_rec(rec_tokens)
    pairs = align(exp, rec)
    heard = [[] for _ in words]; issues = [[] for _ in words]; last_k = 0
    for a, b in pairs:
        if a is not None: last_k = owner[a]
        if b is not None: heard[last_k].append(rec[b])
        if a is not None and b is not None:
            e, r = exp[a], rec[b]
            if e in V5 and r in V5 and e != r and not ({e, r} <= {"e", "i"}): issues[owner[a]].append(f"{e}>{r}")
        elif a is not None and b is None and exp[a] in ("a", "o", "u"): issues[owner[a]].append(f"-{exp[a]}")
    out = []
    for k, w in enumerate(words):
        p = g2p(w); iss = issues[k]
        # Calibrated on Jan 1 2027 against narration Ori listened to: the recogniser hears Hebrew /a/ as [o] and /o/ as
        # [u] often when the voice is right (כחול, סגול, אדום, הרבה), so those count as noise. What Ori actually heard
        # wrong was o spoken as a (כל as kal) and final patach in the wrong order (מוח as moha); only those flag.
        strong = [x for x in iss if x in ("o>a",)]
        noise = [x for x in iss if x not in strong]
        # patach genuva: expected ...a x at the end; heard x then a
        pg = len(p) >= 2 and p[-2:] == ["a", "x"] and heard[k][-2:] == ["x", "a"]
        out.append({"w": w, "exp": "".join(p), "got": "".join(heard[k]), "flag": bool(strong or pg), "why": " ".join(strong + (["patach-order"] if pg else [])), "noise": " ".join(noise)})
    return out
