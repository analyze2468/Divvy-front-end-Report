# -*- coding: utf-8 -*-
"""
时长分布统计：读项目根的 csv/ 目录，输出 duration_stats.json 到本目录。
纯标准库，无需 pandas。

用法：python duration_stats.py
"""
import csv, os, json, array

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(HERE)
SRC = os.path.join(PROJ, "csv")
OUT = os.path.join(HERE, "duration_stats.json")

if not os.path.isdir(SRC):
    raise SystemExit("找不到 csv 目录：" + SRC)


def days_from_civil(y, m, d):
    y -= m <= 2
    era = (y if y >= 0 else y - 399) // 400
    yoe = y - era * 400
    doy = (153 * (m + (-3 if m > 2 else 9)) + 2) // 5 + d - 1
    doe = yoe * 365 + yoe // 4 - yoe // 100 + doy
    return era * 146097 + doe - 719468


def to_epoch(s):
    y = int(s[0:4]); mo = int(s[5:7]); d = int(s[8:10])
    h = int(s[11:13]); mi = int(s[14:16]); se = int(s[17:19])
    ms = int(s[20:23]) if len(s) > 20 and s[20:21] == '.' else 0
    return days_from_civil(y, mo, d) * 86400 + h * 3600 + mi * 60 + se + ms / 1000.0


buckets = {
    "all": array.array("d"),
    "member": array.array("d"),
    "casual": array.array("d"),
    "electric": array.array("d"),
    "classic": array.array("d"),
}
raw = 0
null_end = 0
neg = 0

files = sorted(f for f in os.listdir(SRC) if f.endswith(".csv"))
for fn in files:
    path = os.path.join(SRC, fn)
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        r = csv.reader(f)
        header = next(r)
        ix = {n: i for i, n in enumerate(header)}
        i_s, i_e = ix["started_at"], ix["ended_at"]
        i_mc, i_rt, i_el = ix["member_casual"], ix["rideable_type"], ix["end_lat"]
        for row in r:
            raw += 1
            if not row[i_el].strip():
                null_end += 1
                continue
            dur = to_epoch(row[i_e]) - to_epoch(row[i_s])
            if dur <= 0:
                neg += 1
                continue
            buckets["all"].append(dur)
            buckets[row[i_mc]].append(dur)
            buckets["electric" if "electric" in row[i_rt] else "classic"].append(dur)
    print("{} done, raw={}".format(fn, raw), flush=True)


def stats(arr):
    n = len(arr)
    if n == 0:
        return {}
    s = sorted(arr)

    def q(p):
        return s[min(n - 1, int(round(p * (n - 1))))]

    return {
        "n": n,
        "mean": round(sum(s) / n, 1),
        "p25": round(q(0.25), 1),
        "p50": round(q(0.50), 1),
        "p75": round(q(0.75), 1),
        "p90": round(q(0.90), 1),
        "p95": round(q(0.95), 1),
        "p99": round(q(0.99), 1),
        "max": round(s[-1], 1),
    }


out = {"raw_rows": raw, "null_end_lat": null_end, "negative_or_zero": neg}
for k, arr in buckets.items():
    out[k] = stats(arr)

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)

print(json.dumps(out, ensure_ascii=False, indent=2))
