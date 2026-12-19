# -*- coding: utf-8 -*-
"""
把 map_data.json 注入 template3.html，生成单文件《Divvy作品集.html》。

用法：python build_page.py
输出：本目录 Divvy作品集.html，并同步一份到上一级（项目根）。
"""
import io, os

HERE = os.path.dirname(os.path.abspath(__file__))

TPL = os.path.join(HERE, "template3.html")
DATA = os.path.join(HERE, "map_data.json")
OUT = os.path.join(HERE, "Divvy作品集.html")

for p in (TPL, DATA):
    if not os.path.exists(p):
        raise SystemExit("缺少依赖文件：" + p)

with io.open(TPL, "r", encoding="utf-8") as f:
    html = f.read()
with io.open(DATA, "r", encoding="utf-8") as f:
    data = f.read()

if "__DATA__" not in html:
    raise SystemExit("template3.html 里找不到 __DATA__ 占位符")

html = html.replace("__DATA__", data)

with io.open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write(html)

size = len(html.encode("utf-8"))
print("生成：{}  ({:,} bytes)".format(OUT, size))
