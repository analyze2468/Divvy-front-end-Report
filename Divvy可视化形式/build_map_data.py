# -*- coding: utf-8 -*-
"""
从项目根 csv/ 目录重算 OD 潮汐地图数据，输出 map_data.json 到本目录。
纯标准库，无需 pandas。全量跑约 2–3 分钟。

字段：
  stations[i] = {n 站名, a 纬度, o 经度, x[12] 出站, i[12] 入站, t 总量}
  flows[j]    = {s 起点索引, e 终点索引, v[12] 分时段单量, t 总量, _d 距离km}
  meta.slots  = 12 个时段标签

用法：python build_map_data.py
"""
import csv, os, json, math

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(HERE)
CSV_DIR = os.path.join(PROJ, "csv")
OUT = os.path.join(HERE, "map_data.json")
CAL = os.path.join(PROJ, "calendar_dim_2025-12_2026-11（对应时间的日历）.csv")

if not os.path.isdir(CSV_DIR):
    raise SystemExit("找不到 csv 目录：" + CSV_DIR)
if not os.path.exists(CAL):
    raise SystemExit("找不到日历维表：" + CAL)

# ---------- 日期 -> 0 工作日 / 1 周末 / 2 节假日 ----------
dates = {}
with open(CAL, "r", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        d = row["calendar_date"]
        if row.get("is_holiday") == "1":
            dates[d] = 2
        elif row.get("is_weekend") == "1":
            dates[d] = 1
        else:
            dates[d] = 0
print("calendar days:", len(dates))


def work_slot(h):
    if 6 <= h < 9: return 0
    if 9 <= h < 17: return 1
    if 17 <= h < 20: return 2
    return 3


def rest_slot(h):
    if 5 <= h < 10: return 0
    if 10 <= h < 18: return 1
    if 18 <= h < 22: return 2
    return 3


# name -> [latsum, lngsum, coordn, [out12], [in12]]
st = {}
od = {}
rows_used = 0

files = sorted(f for f in os.listdir(CSV_DIR) if f.endswith(".csv"))
for fn in files:
    path = os.path.join(CSV_DIR, fn)
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        r = csv.reader(f)
        header = next(r)
        ix = {n: i for i, n in enumerate(header)}
        i_sn, i_slat, i_slng = ix["start_station_name"], ix["start_lat"], ix["start_lng"]
        i_en, i_elat, i_elng = ix["end_station_name"], ix["end_lat"], ix["end_lng"]
        i_st = ix["started_at"]
        for row in r:
            ts = row[i_st]
            t = dates.get(ts[:10])
            if t is None:
                continue
            h = int(ts[11:13])
            slot = (work_slot(h) if t == 0 else rest_slot(h)) + t * 4
            sn = row[i_sn]
            en = row[i_en]
            if not sn:
                continue
            rows_used += 1

            rec = st.get(sn)
            if rec is None:
                rec = st[sn] = [0.0, 0.0, 0, [0] * 12, [0] * 12]
            rec[3][slot] += 1
            try:
                lat = float(row[i_slat]); lng = float(row[i_slng])
                rec[0] += lat; rec[1] += lng; rec[2] += 1
            except ValueError:
                pass

            if en:
                rec2 = st.get(en)
                if rec2 is None:
                    rec2 = st[en] = [0.0, 0.0, 0, [0] * 12, [0] * 12]
                rec2[4][slot] += 1
                try:
                    lat = float(row[i_elat]); lng = float(row[i_elng])
                    rec2[0] += lat; rec2[1] += lng; rec2[2] += 1
                except ValueError:
                    pass

                key = sn + "\x00" + en
                v = od.get(key)
                if v is None:
                    od[key] = [0] * 12
                    v = od[key]
                v[slot] += 1
    print("{} done, rows_used={}, stations={}, od={}".format(
        fn, rows_used, len(st), len(od)), flush=True)

# ---------- 站点表 ----------
names = sorted(st.keys(), key=lambda n: -(sum(st[n][3]) + sum(st[n][4])))
kept = []
for n in names:
    rec = st[n]
    tot = sum(rec[3]) + sum(rec[4])
    if tot < 5 or rec[2] == 0:
        continue
    kept.append({
        "n": n,
        "a": round(rec[0] / rec[2], 6),
        "o": round(rec[1] / rec[2], 6),
        "x": rec[3],
        "i": rec[4],
        "t": tot,
    })
print("stations kept:", len(kept))

index = {s["n"]: k for k, s in enumerate(kept)}


# ---------- OD 表 ----------
def dist_km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a["a"], a["o"], b["a"], b["o"]))
    d = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(d))


flows = []
for key, v in od.items():
    sn, en = key.split("\x00")
    a = index.get(sn); b = index.get(en)
    if a is None or b is None or a == b:
        continue
    tot = sum(v)
    if tot < 3:
        continue
    dk = dist_km(kept[a], kept[b])
    if dk < 0.6:
        continue
    # 距离加权：长距离通勤流优先，短距离高频对降权
    score = tot * (dk ** 1.6)
    flows.append({"s": a, "e": b, "v": v, "t": tot, "_d": round(dk, 2), "_s": score})
flows.sort(key=lambda x: -x["_s"])
flows = flows[:380]
for f in flows:
    f.pop("_s")
print("flows kept:", len(flows))
print("dist range:", min(f["_d"] for f in flows), max(f["_d"] for f in flows))
print("top3:", [(f["t"], f["_d"]) for f in flows[:3]])

payload = {
    "meta": {
        "rows_used": rows_used,
        "stations": len(kept),
        "flows": len(flows),
        "slots": [
            "工作日 早高峰 06-09", "工作日 平峰 09-17", "工作日 晚高峰 17-20", "工作日 低峰 20-06",
            "周末 早平峰 05-10", "周末 高峰 10-18", "周末 晚平峰 18-22", "周末 低峰 22-05",
            "节假日 早平峰 05-10", "节假日 高峰 10-18", "节假日 晚平峰 18-22", "节假日 低峰 22-05",
        ],
    },
    "stations": kept,
    "flows": flows,
}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
print("bytes:", os.path.getsize(OUT))
print("lat range:", min(s["a"] for s in kept), max(s["a"] for s in kept))
print("lng range:", min(s["o"] for s in kept), max(s["o"] for s in kept))
