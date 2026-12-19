# Divvy 可视化前端

Divvy 共享单车数据分析项目的可视化产物与源码。数据口径见上级目录 `README.md`。

## 目录

| 文件 | 说明 |
|---|---|
| `Divvy作品集.html` | **成品**，单文件、离线可双击打开，数据与样式全部内嵌 |
| `前端源码/index.html` | 拆分版入口，样式与脚本走外链，便于改代码 |
| `前端源码/style.css` | 全部样式（21 KB） |
| `前端源码/app.js` | 全部交互脚本：粒子潮汐环、EchoText、TextType 打字机、八章图表、图表点击详情、OD 潮汐地图 |
| `template3.html` | 页面模板源，含 `__DATA__` 占位符 |
| `map_data.json` | 地图聚合数据：1,811 站点 / 380 条 OD / 12 个时段 |

## 脚本

| 脚本 | 作用 | 依赖 |
|---|---|---|
| `build_page.py` | `template3.html` + `map_data.json` → `Divvy作品集.html` | 纯标准库 |
| `split_frontend.py` | `template3.html` + `map_data.json` → `前端源码/` | 纯标准库 |
| `build_map_data.py` | 从上级 `csv/` 重算 `map_data.json`，约 2–3 分钟 | 纯标准库 + 上级日历维表 |
| `duration_stats.py` | 骑行时长分位统计 → `duration_stats.json`，约 3–5 分钟 | 纯标准库 |

## 改页面的流程

1. 改 `template3.html`（样式、结构、脚本都在里面）
2. 跑 `python build_page.py` 生成成品
3. 要拆出版本再跑 `python split_frontend.py`

改 `Divvy作品集.html` 本身会被下次构建覆盖。

## 口径备注

- 原始 6,386,317 行，剔除 5,453 行（终点经纬度缺失 5,169 / 时间倒挂 249 / 跨月重复 35），保留 6,380,864 行，99.91%
- 起点站点名为空的订单整批保留，到站点分析环节再过滤
- 地图无外部瓦片，经纬度直接墨卡托投影自绘
