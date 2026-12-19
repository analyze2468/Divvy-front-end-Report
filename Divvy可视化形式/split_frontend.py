# -*- coding: utf-8 -*-
"""
把 template3.html 拆成可独立打开的前端源码：
    index.html    引用外链 css / js
    style.css     全部样式
    app.js        全部交互脚本（地图、图表、打字机、点击详情）
    map_data.js   地图数据（window.MAPDATA）

用法：python split_frontend.py
输入：template3.html、map_data.json（同目录）
输出：前端源码/ 子目录
"""
import io, os, json

HERE = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.join(HERE, "template3.html")
DATA = os.path.join(HERE, "map_data.json")
OUT_DIR = os.path.join(HERE, "前端源码")

if not os.path.exists(TPL):
    raise SystemExit("缺少 template3.html")
if not os.path.exists(DATA):
    raise SystemExit("缺少 map_data.json")

os.makedirs(OUT_DIR, exist_ok=True)

with io.open(TPL, "r", encoding="utf-8") as f:
    lines = f.readlines()

# 定位标签行（下标从 0 开始）
i_s0 = next(i for i, l in enumerate(lines) if l.strip() == "<style>")
i_s1 = next(i for i, l in enumerate(lines) if l.strip() == "</style>")
i_j0 = next(i for i, l in enumerate(lines) if l.strip() == "<script>")
i_j1 = next(i for i, l in enumerate(lines) if l.strip() == "</script>")

css = "".join(lines[i_s0 + 1:i_s1])
js = "".join(lines[i_j0 + 1:i_j1])

# 数据改为外链注入
js = js.replace("const MAPDATA = __DATA__;", "const MAPDATA = window.MAPDATA;")
assert "window.MAPDATA" in js, "app.js 里没找到 MAPDATA 注入点"

head = "".join(lines[:i_s0])
body = "".join(lines[i_s1 + 1:i_j0])
tail = "".join(lines[i_j1 + 1:])

html = (head
        + '<link rel="stylesheet" href="style.css">\n'
        + body
        + '<script>window.MAPDATA = '
        + json.dumps(json.loads(open(DATA, encoding="utf-8").read()),
                     ensure_ascii=False, separators=(",", ":"))
        + ';</script>\n<script src="app.js"></script>\n'
        + tail)

with io.open(os.path.join(OUT_DIR, "style.css"), "w", encoding="utf-8", newline="\n") as f:
    f.write(css)
with io.open(os.path.join(OUT_DIR, "app.js"), "w", encoding="utf-8", newline="\n") as f:
    f.write(js)
with io.open(os.path.join(OUT_DIR, "index.html"), "w", encoding="utf-8", newline="\n") as f:
    f.write(html)

stale = os.path.join(OUT_DIR, "map_data.js")
if os.path.exists(stale):
    os.remove(stale)

for n in ("index.html", "style.css", "app.js"):
    p = os.path.join(OUT_DIR, n)
    print("{:<14} {:>10,} bytes".format(n, os.path.getsize(p)))
print("输出目录：" + OUT_DIR)
