/* ══════════════════ 地图数据 ══════════════════ */
const MAPDATA = window.MAPDATA;

/* ══════════════════ EchoText ══════════════════ */
(function(){
  const root = document.getElementById('echo');
  if(!root) return;
  const text = root.dataset.text || root.textContent;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const COUNT = reduce ? 0 : 10, OFF = 15, LAG = 0.26, FADE = 0.74, BLUR = 2.2;
  root.textContent = '';
  const layers = [];
  for(let i=COUNT;i>=1;i--){
    const s = document.createElement('span');
    s.className = 'ec'; s.setAttribute('aria-hidden','true'); s.textContent = text;
    const d = i/COUNT;
    s.style.color = 'color-mix(in srgb, #aa88ff ' + Math.round(22 + (1-d)*70) + '%, #ffffff)';
    s.style.opacity = '0';
    s.style.filter = 'blur(' + (BLUR*d).toFixed(2) + 'px)';
    root.appendChild(s);
    layers[i] = s;
  }
  const front = document.createElement('span');
  front.className = 'ec fr'; front.textContent = text;
  root.appendChild(front);

  const st = {
    tx:0, ty:0, pos:new Array(COUNT+1), act:0, t0:performance.now(), last:0, raf:0, run:true
  };
  for(let i=0;i<=COUNT;i++) st.pos[i] = {x:0, y:OFF*(i+0.35)};

  window.addEventListener('pointermove', e=>{
    const r = root.getBoundingClientRect();
    if(!r.width) return;
    const dx = e.clientX-(r.left+r.width/2), dy = e.clientY-(r.top+r.height/2);
    const dist = Math.hypot(dx,dy), reach = Math.min(1, dist/560);
    st.tx = dist? dx/dist*reach*OFF : 0;
    st.ty = dist? dy/dist*reach*OFF*0.62 : 0;
    if(!st.raf){ st.last=0; st.raf=requestAnimationFrame(loop); }
  }, {passive:true});

  function loop(now){
    st.raf = 0;
    const dt = st.last ? Math.min(now-st.last,64) : 16.67;
    const step = dt/16.67; st.last = now;
    const el = now - st.t0;
    const ep = Math.min(1, el/1100);
    const rest = 1 - (1-Math.pow(1-ep,3));
    let sep = 0;
    for(let i=0;i<=COUNT;i++){
      const p = st.pos[i], d = i/COUNT;
      const amt = rest*OFF*(i+0.35);
      const dx = st.tx + 0*amt, dy = st.ty + amt;
      const k = 1-Math.pow(1-Math.min(0.34/(1+i*LAG*4.2),0.36), step);
      p.x += (dx-p.x)*k; p.y += (dy-p.y)*k;
      if(i>0) sep = Math.max(sep, Math.hypot(p.x-st.pos[0].x, p.y-st.pos[0].y));
      const sc = 1 + d*0.02;
      const node = layers[i];
      if(node) node.style.transform = 'translate3d('+p.x.toFixed(2)+'px,'+p.y.toFixed(2)+'px,0) scale('+sc.toFixed(3)+')';
    }
    const target = Math.max(rest, Math.min(1, sep/(OFF*2.2)));
    st.act += (target-st.act)*(1-Math.pow(0.84,step));
    for(let i=1;i<=COUNT;i++){
      const node = layers[i];
      if(node) node.style.opacity = String(Math.pow(FADE,i)*st.act).slice(0,5);
    }
    const running = ep<1 || st.act>0.004 || sep>0.4;
    if(running) st.raf = requestAnimationFrame(loop);
  }
  st.raf = requestAnimationFrame(loop);
  document.addEventListener('pointerout', e=>{ if(!e.relatedTarget){ st.tx=0; st.ty=0; if(!st.raf){st.last=0;st.raf=requestAnimationFrame(loop);} } });
})();

/* ══════════════════ 首屏粒子 ══════════════════ */
(function(){
  const cv = document.getElementById('pcv');
  if(!cv) return;
  const ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio||1, 2);
  let W=0,H=0, raf=null;
  const N = window.innerWidth < 800 ? 900 : 2400;
  const P = [];
  const M = {x:-9, y:-9, active:false};
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  function resize(){
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W*dpr; cv.height = H*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    P.length = 0;
    const R0 = Math.min(W,H)*0.30;
    const CX = W*0.66, CY = H*0.50;
    for(let i=0;i<N;i++){
      // 椭圆薄环：向右侧聚成潮汐环，左侧留白给文字
      const a = Math.random()*Math.PI*2;
      const rr = R0*(0.84 + Math.random()*0.24) * (0.94+Math.random()*0.12);
      P.push({
        ox: CX + Math.cos(a)*rr*1.34,
        oy: CY + Math.sin(a)*rr*0.80,
        x:0,y:0, vx:0, vy:0,
        r: Math.random()*1.3+0.35,
        pz: Math.random(),
        ph: Math.random()*6.28
      });
    }
    P.forEach(p=>{ p.x = p.ox + (Math.random()-.5)*W*0.26; p.y = p.oy + (Math.random()-.5)*H*0.26; });
  }

  cv.addEventListener('pointermove', e=>{
    const r = cv.getBoundingClientRect();
    M.x = e.clientX-r.left; M.y = e.clientY-r.top; M.active = true;
  });
  cv.addEventListener('pointerleave', ()=>{ M.active=false; M.x=-9; M.y=-9; });

  let t = 0;
  function tick(){
    t += 0.006;
    ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation = 'lighter';
    for(let i=0;i<P.length;i++){
      const p = P[i];
      // 弹簧回归
      const kx = (p.ox-p.x)*0.0052, ky = (p.oy-p.y)*0.0052;
      p.vx += kx; p.vy += ky;
      // 潮汐呼吸
      p.vx += Math.sin(t*1.1 + p.ph)*0.0035;
      p.vy += Math.cos(t*0.9 + p.ph)*0.0035;
      // 鼠标涡流
      if(M.active){
        const dx = p.x-M.x, dy = p.y-M.y, d2 = dx*dx+dy*dy;
        if(d2 < 34000){
          const d = Math.sqrt(d2)||1, f = (1-d/184)*0.9;
          p.vx += (dx/d)*f*0.55 - (dy/d)*f*0.30;
          p.vy += (dy/d)*f*0.55 + (dx/d)*f*0.30;
        }
      }
      p.vx *= 0.962; p.vy *= 0.962;
      p.x += p.vx; p.y += p.vy;
      const near = M.active ? Math.max(0, 1-Math.hypot(p.x-M.x,p.y-M.y)/200) : 0;
      const a = (0.085 + p.pz*0.26 + near*0.5);
      if(p.pz > 0.965) ctx.fillStyle = 'rgba(170,136,255,'+(a*0.9)+')';
      else if(p.pz > 0.90) ctx.fillStyle = 'rgba(79,209,197,'+(a*0.5)+')';
      else ctx.fillStyle = 'rgba(214,214,224,'+(a*0.85)+')';
      const s = p.r*(1+near*1.7);
      ctx.beginPath(); ctx.arc(p.x,p.y,s,0,6.2832); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(tick);
  }
  resize();
  if(!reduce) tick(); else { /* static frame */ ctx.clearRect(0,0,W,H); }

  let rt=null;
  window.addEventListener('resize', ()=>{ clearTimeout(rt); rt=setTimeout(resize,180); });
})();

/* ══════════════════ 交互：数据点点击 ══════════════════ */
function bindPoints(box, hint){
  const vis = box.closest('.vis') || box.parentNode;
  const d = document.createElement('div');
  d.className = 'detail';
  const idle = '<span class="hint">▸ '+hint+'</span>';
  d.innerHTML = idle;
  vis.appendChild(d);
  box.addEventListener('click', function(e){
    const it = e.target.closest('.br,.c,.row,tr');
    if(!it || !box.contains(it) || !it.dataset.info) return;
    const was = it.classList.contains('on');
    box.querySelectorAll('.on').forEach(function(x){ x.classList.remove('on'); });
    box.classList.remove('on');
    if(was){ d.classList.remove('hot'); d.innerHTML = idle; return; }
    it.classList.add('on');
    box.classList.add('on');
    d.classList.add('hot');
    d.innerHTML = it.dataset.info;
  });
}

/* ══════════════════ TextType 打字机 ══════════════════ */
(function(){
  const el = document.getElementById('tt1');
  if(!el) return;
  let lines = [];
  try{ lines = JSON.parse(el.dataset.lines || '[]'); }catch(err){ return; }
  if(!lines.length) return;
  const line = document.createElement('span');
  const cur = document.createElement('span');
  cur.className = 'tt-cursor';
  el.appendChild(line); el.appendChild(cur);
  let li = 0, ci = 0, dir = 1;
  function tick(){
    const txt = lines[li];
    if(dir === 1){
      if(ci < txt.length){
        const s = document.createElement('span');
        s.className = 'cc';
        s.textContent = txt[ci];
        line.appendChild(s);
        ci++;
        setTimeout(tick, 32 + Math.random()*38);
      }else{
        dir = -1;
        setTimeout(tick, 2300);
      }
    }else{
      if(ci > 0){
        ci--;
        if(line.lastChild) line.removeChild(line.lastChild);
        setTimeout(tick, 15);
      }else{
        dir = 1;
        li = (li + 1) % lines.length;
        setTimeout(tick, 280);
      }
    }
  }
  setTimeout(tick, 900);
})();

/* ══════════════════ kv 数值：数字放大、文字收灰 ══════════════════ */
(function(){
  var NUM = /[\u2212\-+]?[\d][\d,\.]*%?/;
  document.querySelectorAll('.kv .r b').forEach(function(b){
    if(b.querySelector('.num')) return;
    var t = b.textContent.trim();
    if(!NUM.test(t)) return;
    var parts = t.split(/([\u2212\-+]?[\d][\d,\.]*%?)/);
    var html = parts.map(function(p){
      if(!p) return '';
      if(/^[\u2212\-+]?[\d][\d,\.]*%?$/.test(p)) return '<em class="num">' + p + '</em>';
      return '<i class="u">' + p.replace(/</g, '&lt;') + '</i>';
    }).join('');
    b.innerHTML = html;
  });
})();

/* ══════════════════ 图表 ══════════════════ */
(function(){
  const rows = [
    ['散客 · 电车 · 日票免费',1652879,1,'<b>1,652,879 单 · 25.9%</b>　最大单块。日票 24 小时内不限次，散客把电车当"城市公交"用 —— 这块不是通勤，是观光与接驳，调度上要用大容量电车兜底。'],
    ['会员 · 电车 · 短途付费',1385675,0,'<b>1,385,675 单 · 21.7%</b>　通勤主力。会员 + 电车 + 短途，特征是"取车点离家/公司近"，对站点满桩最敏感。'],
    ['会员 · 普通车 · 免费',919492,0,'<b>919,492 单 · 14.4%</b>　会员前 45 分钟免费，普通车成本低，是短途首选 —— 这类订单对"车够不够"极度敏感，缺车直接流失。'],
    ['会员 · 电车 · 中短途',880427,0,'<b>880,427 单 · 13.8%</b>　介于通勤与长途之间的过渡需求，调度优先级中等。'],
    ['会员 · 电车 · 长途',549951,0,'<b>549,951 单 · 8.6%</b>　长途意味着单次占用车辆时间长，回收周期慢，晚高峰后需要主动补车。'],
    ['散客 · 普通车 · 日票',485744,0,'<b>485,744 单 · 7.6%</b>　游客用普通车走短程，集中在景区与地铁口周边站点。'],
    ['会员 · 普通车 · 超时',300421,0,'<b>300,421 单 · 4.7%</b>　超过 45 分钟开始计费，这类用户骑行时长长、车辆占用久，是"看不见的运力黑洞"。'],
    ['疑似误触',110619,0,'<b>110,619 单 · 1.7%</b>　时长 <60 秒且起终点同站，属于开锁即还的无效单，分析口径里单列剔除或标记。'],
    ['散客 · 普通车 · 超时',42496,0,'<b>42,496 单 · 0.7%</b>　散客长时长订单，量小但单车周转最慢。'],
    ['散客 · 电车 · 超时',33361,0,'<b>33,361 单 · 0.5%</b>　体量最小之一，可忽略调度影响。'],
    ['会员 · 电车 · 超长途',19799,0,'<b>19,799 单 · 0.3%</b>　尾部极端值，长距离跨区还车，容易造成跨区车辆淤积。']
  ];
  const box = document.getElementById('b2'), mx = rows[0][1];
  rows.forEach(([k,v,hi,info])=>{
    const d = document.createElement('div');
    d.className = 'br'+(hi?' hi':'');
    d.dataset.info = info;
    d.innerHTML = '<div class="l">'+k+'</div><div class="t"><div class="f" data-w="'+(v/mx*100).toFixed(1)+'"></div></div><div class="v">'+(v/10000).toFixed(0)+' 万</div>';
    box.appendChild(d);
  });
  bindPoints(box, '点击任一订单类型，查看它意味着什么');
})();

(function(){
  const data = [
    ['早高峰','06–09',233,0,'<b>233 千单/小时 · 总量 700k</b>　早高峰只有 3 小时，被硬性时间窗压缩，所以"每小时强度"不如晚高峰 —— 但方向高度集中，单向涌入市中心。'],
    ['平峰','09–17',221,0,'<b>221 千单/小时 · 总量 1,770k</b>　时长最长（8 小时），总量最大，是车辆自然流动的"底色"，不需要调度干预。'],
    ['晚高峰','17–20',391,1,'<b>391 千单/小时 · 总量 1,173k</b>　真正的峰值，是早高峰的 1.68 倍。原因：下班时间分散在 3 小时内，且叠加休闲出行。调度主战场在这里。'],
    ['低峰','20–06',70,0,'<b>70 千单/小时 · 总量 695k</b>　夜间需求极稀薄，是唯一可以安全挪车的窗口 —— 但夜间运力也最少。']
  ];
  const box = document.getElementById('c3'), mx = 391;
  data.forEach(([k,h,v,hi,info])=>{
    const c = document.createElement('div');
    c.className = 'c'+(hi?' hi':'');
    c.dataset.info = info;
    c.innerHTML = '<div class="v">'+v+'</div><div class="b" data-h="'+(v/mx*100).toFixed(1)+'"></div><div class="k">'+k+'<small>'+h+'</small></div>';
    box.appendChild(c);
  });
  bindPoints(box, '点击任一时段，查看每小时强度与调度含义');
})();

(function(){
  const rows = [
    ['早高峰',700,660,'<b>开始 700k / 结束 660k · −40k</b>　结束后比开始时少 4 万单，说明 09 点后仍有零星回流，但整体是"净流出"—— 车被骑向办公区。'],
    ['平峰',1770,1723,'<b>开始 1,770k / 结束 1,723k · −47k</b>　8 小时内净减少，车辆在持续向办公区单向漂移。'],
    ['晚高峰',1173,1219,'<b>开始 1,173k / 结束 1,219k · +46k</b>　唯一"越骑越多"的时段：20 点时仍在爬升，说明晚高峰的真实终点比 20 点更晚，回收要往后延。'],
    ['低峰',695,733,'<b>开始 695k / 结束 733k · +38k</b>　夜间骑行反而在增加，多为夜归与跨夜订单。']
  ];
  const mx = 1770;
  const box = document.getElementById('d4');
  const hdr = document.createElement('div');
  hdr.className = 'hdr2';
  hdr.innerHTML = '<div class="c1">开始</div><div class="c0">时段 · 千单</div><div>结束</div>';
  box.appendChild(hdr);
  rows.forEach(([k,s,e,info])=>{
    const r = document.createElement('div'); r.className='row';
    r.dataset.info = info;
    r.innerHTML = '<div class="lb">'+k+'</div>'+
      '<div class="mid"><div class="lft"><div class="b s" data-w="'+(s/mx*100).toFixed(1)+'"></div></div>'+
      '<div class="rgt"><div class="b e" data-w="'+(e/mx*100).toFixed(1)+'"></div></div></div>'+
      '<div style="color:#e8e8e8;font-size:10.5px;text-align:left">'+s+' / '+e+'</div>';
    box.appendChild(r);
  });
  bindPoints(box, '点击任一时段，对比开始量与结束量的方向差');
})();

(function(){
  const rows = [
    ['高峰',224483,192369,'<b>周末 224.5k / 节假日 192.4k · −14%</b>　节假日高峰期出行比普通周末少 3.2 万单，但仍远高于工作日以外的任何时段 —— 说明节假日是"晚起版通勤"。'],
    ['早平峰',29725,39611,'<b>周末 29.7k / 节假日 39.6k · +33%</b>　反直觉：节假日早间出行反而更多，因为外地游客已入住、本地人睡到中午才动，早段由游客贡献。'],
    ['晚平峰',61382,59515,'<b>周末 61.4k / 节假日 59.5k · −3%</b>　几乎持平，晚间的休闲出行节假与周末同质。'],
    ['深夜',35773,17373,'<b>周末 35.8k / 节假日 17.4k · −51%</b>　节假日深夜只有周末一半，夜间运力可以大幅缩减，把车集中在景区周边。']
  ];
  const mx = 224483;
  const box = document.getElementById('d7');
  const hdr = document.createElement('div');
  hdr.className = 'hdr2';
  hdr.innerHTML = '<div class="c1">周末</div><div class="c0">时段 · 单</div><div>节假日</div>';
  box.appendChild(hdr);
  rows.forEach(([k,s,e,info])=>{
    const r = document.createElement('div'); r.className='row';
    r.dataset.info = info;
    r.innerHTML = '<div class="lb">'+k+'</div>'+
      '<div class="mid"><div class="lft"><div class="b s" data-w="'+(s/mx*100).toFixed(1)+'"></div></div>'+
      '<div class="rgt"><div class="b e" data-w="'+(e/mx*100).toFixed(1)+'"></div></div></div>'+
      '<div style="color:#e8e8e8;font-size:10.5px;white-space:nowrap">'+(s/1000).toFixed(1)+'k/'+(e/1000).toFixed(1)+'k</div>';
    box.appendChild(r);
  });
  bindPoints(box, '点击任一时段，对比周末与节假日的量差');
})();

(function(){
  const rows = [
    ['工作日 · 无雨→小雨',-14.5,1,'<b>−14.5%</b>　工作日小雨就砍掉近 15% 的单量，因为通勤者会立刻切换到地铁/公交 —— 工作日对小雨最敏感（有替代方案）。'],
    ['工作日 · 小雨→大雨',-8.1,0,'<b>−8.1%</b>　已经下雨的人继续骑（剩下的是刚需），所以从"小雨到大雨"的边际影响只有 8%，不是线性衰减。'],
    ['周末 · 无雨→小雨',-10.4,0,'<b>−10.4%</b>　周末弹性小一些，休闲出行可以改期。'],
    ['周末 · 小雨→大雨',-48.8,1,'<b>−48.8%</b>　周末大雨直接腰斩一半 —— 休闲需求对"大雨"几乎零容忍。'],
    ['节假日 · 无雨→小雨',-47.0,1,'<b>−47.0%</b>　节假日小雨就掉近一半，因为主体是游客，随时可取消行程。'],
    ['节假日 · 小雨→中雨',-74.5,1,'<b>−74.5%</b>　最脆弱的一格：节假日遇中雨，需求只剩四分之一。这类日子运维不必强行补车。']
  ];
  const box = document.getElementById('b8'), mx = 74.5;
  rows.forEach(([k,v,hi,info])=>{
    const d = document.createElement('div');
    d.className = 'br'+(hi?' hi':'');
    d.dataset.info = info;
    d.innerHTML = '<div class="l">'+k+'</div><div class="t"><div class="f" data-w="'+(Math.abs(v)/mx*100).toFixed(1)+'"></div></div><div class="v">'+(v).toFixed(1)+'%</div>';
    box.appendChild(d);
  });
  bindPoints(box, '点击任一场景，查看降雨弹性差异');
})();

(function(){
  const rows = [
    ['终点经纬度缺失',5169,1,'<b>−5,169 行</b>　终点坐标为空，无法参与 OD 流向分析，但起点与时长仍可用。剔除后不影响时段口径。'],
    ['时间倒挂 start≥end',249,0,'<b>−249 行</b>　结束时间早于开始时间，属于设备或系统时间错误，无法计算时长。'],
    ['跨月 ride_id 重复',35,0,'<b>−35 行</b>　同一次骑行跨月被切分为两行，去重后保留首行。']
  ];
  const box = document.getElementById('fn1'), mx = 5169;
  rows.forEach(([k,v,hi,info])=>{
    const d = document.createElement('div');
    d.className = 'br'+(hi?' hi':'');
    d.dataset.info = info;
    d.innerHTML = '<div class="l">'+k+'</div><div class="t"><div class="f" data-w="'+Math.max(1.6,v/mx*100).toFixed(1)+'"></div></div><div class="v">−'+v.toLocaleString('en-US')+'</div>';
    box.appendChild(d);
  });
  bindPoints(box, '点击任一剔除规则，查看剔除原因');
})();

(function(){
  const rows = [
    ['居住区','Clark St & Elm St',5578,7197,'r','<b>晚高峰 +29%</b>　典型居住区：早上车被骑走、晚上被骑回来，站点在 17 点后必须留出足够空桩。'],
    ['居住区','State & Chicago Ave',5208,7303,'r','<b>晚高峰 +40%</b>　回流最猛的两处之一，19 点后若满桩，用户会直接放弃还车。'],
    ['办公区','Clinton St & Washington Blvd 2',10794,9834,'w','<b>早高峰 −9%</b>　全市最大办公区站点，早晚都高位运行，是"永远缺车/永远满桩"的双向瓶颈。'],
    ['办公区','Canal St & Madison St',9876,9155,'w','<b>早高峰 −7%</b>　办公区核心，早高峰到达量近万，调度要在 07:30 前完成补车。'],
    ['办公区','Clinton St & Jackson Blvd',9859,7751,'w','<b>晚高峰 −21%</b>　早高峰比晚高峰多 2,108 单，早高峰后大量空桩，需要反向回收。'],
    ['办公区','Wells St & Hubbard St',8764,8086,'w','<b>早晚均衡</b>　两个高峰差距仅 8%，说明该站点混合了办公与夜间消费。'],
    ['景点','Navy Pier',0,15482,'o','<b>早高峰 0 单 / 晚高峰 15,482 单</b>　全市最极端的单峰站点：白天进不去、傍晚集中散场，必须在 17 点前调入大批车辆。']
  ];
  const t = document.getElementById('t6');
  let html = '<thead><tr><th>类型</th><th>站点</th><th style="text-align:right">早高峰</th><th style="text-align:right">晚高峰</th></tr></thead><tbody>';
  rows.forEach(([tag,name,a,b,cls,info])=>{
    html += '<tr data-info="'+info.replace(/"/g,'&quot;')+'"><td><span class="tg '+cls+'">'+tag+'</span></td><td>'+name+'</td><td class="n">'+a.toLocaleString('en-US')+'</td><td class="n">'+b.toLocaleString('en-US')+'</td></tr>';
  });
  html += '</tbody>';
  t.innerHTML = html;
  bindPoints(t, '点击任一站点，查看早晚高峰方向差');
})();

/* ══════════════════ 进场 + 导航高亮 ══════════════════ */
(function(){
  const io = new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(e.isIntersecting){
        e.target.classList.add('in');
        e.target.querySelectorAll('[data-w]').forEach(el=>{ el.style.width = el.dataset.w+'%'; });
        e.target.querySelectorAll('[data-h]').forEach(el=>{ el.style.height = el.dataset.h+'%'; });
        io.unobserve(e.target);
      }
    });
  },{threshold:0.12});
  document.querySelectorAll('.rv').forEach(el=>io.observe(el));

  // 非 rv 的图表容器也需要触发（图表在 .vis.rv 内，已覆盖）
  const links = [...document.querySelectorAll('#rnav a')];
  const secs = links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const io2 = new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(!e.isIntersecting) return;
      const id = '#'+e.target.id;
      links.forEach(a=>a.classList.toggle('on', a.getAttribute('href')===id));
    });
  },{rootMargin:'-45% 0px -50% 0px'});
  secs.forEach(s=>io2.observe(s));

  // 锚点平滑滚动
  document.querySelectorAll('a[href^="#"]').forEach(a=>{
    a.addEventListener('click', ev=>{
      const el = document.querySelector(a.getAttribute('href'));
      if(!el) return;
      ev.preventDefault();
      window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY - 40, behavior:'smooth'});
    });
  });
})();

/* ══════════════════ OD 潮汐地图 ══════════════════ */
(function(){
  const cv = document.getElementById('cv');
  if(!cv || !MAPDATA) return;
  const ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio||1, 2);

  const ST = MAPDATA.stations, FL = MAPDATA.flows, SL = MAPDATA.meta.slots;
  let W=0,H=0;
  const N=ST.length, F=FL.length;

  const curX=new Float32Array(N), curI=new Float32Array(N);
  const tgtX=new Float32Array(N), tgtI=new Float32Array(N);
  const curF=new Float32Array(F), tgtF=new Float32Array(F);

  let slot=0, maxV=1, maxF=1, playing=false, timer=null, alive=false;

  const P=[];
  for(let i=0;i<120;i++) P.push({x:Math.random(),y:Math.random(),vx:(Math.random()-.5)*.00016,vy:(Math.random()-.5)*.00016,r:Math.random()*1.2+.3,a:Math.random()*.3+.08});

  const R=Math.PI/180;
  const MERC=l=>Math.log(Math.tan(Math.PI/4+l*R/2));
  let bx0=1e9,bx1=-1e9,by0=1e9,by1=-1e9;
  for(const s of ST){
    const x=s.o*R, y=MERC(s.a);
    if(x<bx0)bx0=x; if(x>bx1)bx1=x;
    if(y<by0)by0=y; if(y>by1)by1=y;
  }
  let sc=1,ox=0,oy=0,maxDist=1;
  const px=l=>l*R*sc+ox, py=l=>oy-MERC(l)*sc;
  function fit(){
    const bw=bx1-bx0||1, bh=by1-by0||1;
    sc=Math.min(W/bw,H/bh)*.84;
    ox=W/2-(bx0+bx1)/2*sc; oy=H/2+(by0+by1)/2*sc;
    maxDist=1;
    for(let k=0;k<F;k++){
      const a=ST[FL[k].s], b=ST[FL[k].e];
      const d=Math.hypot(px(b.o)-px(a.o), py(b.a)-py(a.a));
      if(d>maxDist)maxDist=d;
    }
  }
  function resize(){
    W=cv.clientWidth||window.innerWidth; H=cv.clientHeight||window.innerHeight;
    cv.width=W*dpr; cv.height=H*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0); fit();
  }

  const pills=[];
  const SHORT=[['早高峰','平峰','晚高峰','低峰'],['早平峰','高峰','晚平峰','低峰'],['早平峰','高峰','晚平峰','低峰']];
  const bar=document.getElementById('allpills');
  for(let i=0;i<12;i++){
    const g=Math.floor(i/4), k=i%4;
    const b=document.createElement('button');
    b.className='pill g'+g;
    b.textContent=SHORT[g][k];
    b.onclick=()=>{stop();setSlot(i);};
    bar.appendChild(b); pills[i]=b;
  }

  function setSlot(i){
    slot=i; pills.forEach((p,j)=>p.classList.toggle('on',j===i));
    let mv=0,mf=0,tot=0;
    for(let k=0;k<N;k++){
      tgtX[k]=ST[k].x[i]; tgtI[k]=ST[k].i[i];
      const v=tgtX[k]+tgtI[k]; if(v>mv)mv=v; tot+=v;
    }
    for(let k=0;k<F;k++){tgtF[k]=FL[k].v[i]; if(tgtF[k]>mf)mf=tgtF[k];}
    maxV=Math.max(mv,1); maxF=Math.max(mf,1);
    document.getElementById('hudV').textContent=tot.toLocaleString('en-US');
    document.getElementById('hudK').textContent=SL[i]+' · 总单量';
  }

  function draw(){
    ctx.clearRect(0,0,W,H);

    for(const p of P){
      p.x+=p.vx; p.y+=p.vy;
      if(p.x<0)p.x=1; if(p.x>1)p.x=0;
      if(p.y<0)p.y=1; if(p.y>1)p.y=0;
      ctx.beginPath();
      ctx.fillStyle='rgba(226,226,232,'+(p.a*.5)+')';
      ctx.arc(p.x*W,p.y*H,p.r,0,6.2832); ctx.fill();
    }

    ctx.strokeStyle='rgba(255,255,255,.022)'; ctx.lineWidth=1;
    for(let x=0;x<W;x+=76){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=76){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

    ctx.globalCompositeOperation='lighter';
    for(let k=0;k<N;k++){
      const v=curX[k]+curI[k]; if(v<=.6)continue;
      const net=curI[k]-curX[k];
      const f=Math.min(1,Math.pow(v/maxV,.42));
      const r=4+f*30, x=px(ST[k].o), y=py(ST[k].a);
      const col=net>0?'79,209,197':'255,122,69';
      const a=.05+f*.20;
      const gr=ctx.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,'rgba('+col+','+a+')');
      gr.addColorStop(.45,'rgba('+col+','+(a*.30)+')');
      gr.addColorStop(1,'rgba('+col+',0)');
      ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(x,y,r,0,6.2832); ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';

    for(let k=0;k<N;k++){
      const v=curX[k]+curI[k]; if(v<=0)continue;
      const net=curI[k]-curX[k];
      const f=Math.min(1,Math.pow(v/maxV,.45));
      const r=1.1+f*3.8, x=px(ST[k].o), y=py(ST[k].a);
      ctx.beginPath();
      ctx.fillStyle=net>0?('rgba(110,232,220,'+(.45+f*.5)+')'):('rgba(255,140,86,'+(.45+f*.5)+')');
      ctx.arc(x,y,r,0,6.2832); ctx.fill();
    }

    ctx.lineCap='round';
    for(let k=0;k<F;k++){
      const v=curF[k]; if(v<.5)continue;
      const a=ST[FL[k].s], b=ST[FL[k].e];
      const x1=px(a.o),y1=py(a.a),x2=px(b.o),y2=py(b.a);
      const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy);
      if(d<40)continue;
      const mx=(x1+x2)/2,my=(y1+y2)/2;
      const cx=mx-dy/d*d*.24, cy=my+dx/d*d*.24;
      const dw=Math.min(1,d/maxDist);
      const tt=Math.min(1,Math.pow(v/maxF,.5))*(.45+.55*dw);
      ctx.strokeStyle='rgba(246,243,235,'+(.05+tt*.62)+')';
      ctx.lineWidth=.6+tt*3.0;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.quadraticCurveTo(cx,cy,x2,y2); ctx.stroke();
      if(tt>.35){
        ctx.beginPath();
        ctx.fillStyle='rgba(244,241,232,'+(tt*.5)+')';
        ctx.arc(x2,y2,1.6+tt*1.8,0,6.2832); ctx.fill();
      }
    }

    let grd=ctx.createRadialGradient(W*.16,H*.34,0,W*.16,H*.34,Math.max(W,H)*.72);
    grd.addColorStop(0,'rgba(0,0,0,.84)');
    grd.addColorStop(.5,'rgba(0,0,0,.36)');
    grd.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=grd; ctx.fillRect(0,0,W,H);

    let top1=null,tv=-1;
    for(let k=0;k<N;k++){const s=ST[k],v=s.x[slot]+s.i[slot];if(v>tv){tv=v;top1=s;}}
    if(top1&&W>700){
      ctx.font='10px ui-monospace,Menlo,monospace';
      ctx.fillStyle='rgba(170,136,255,.75)';
      ctx.textAlign='center';
      const x=px(top1.o), y=py(top1.a)-16;
      ctx.fillText(top1.n.length>22?top1.n.slice(0,20)+'…':top1.n,x,y);
    }
  }

  let raf=null;
  function tick(){
    if(!alive){raf=null;return;}
    for(let k=0;k<N;k++){
      const dx=tgtX[k]-curX[k], di=tgtI[k]-curI[k];
      if(Math.abs(dx)>.4||Math.abs(di)>.4){curX[k]+=dx*.14;curI[k]+=di*.14;}
      else{curX[k]=tgtX[k];curI[k]=tgtI[k];}
    }
    for(let k=0;k<F;k++){
      const d=tgtF[k]-curF[k];
      if(Math.abs(d)>.3)curF[k]+=d*.14; else curF[k]=tgtF[k];
    }
    draw();
    raf=requestAnimationFrame(tick);
  }
  function kick(){ if(!raf){alive=true;raf=requestAnimationFrame(tick);} }

  const playBtn=document.getElementById('play');
  function stop(){playing=false;clearInterval(timer);timer=null;playBtn.classList.remove('on');playBtn.textContent='▶ 播放潮汐';}
  playBtn.onclick=()=>{
    if(playing){stop();return;}
    playing=true;playBtn.classList.add('on');playBtn.textContent='❚❚ 暂停';
    timer=setInterval(()=>{setSlot((slot+1)%12);},1900);
  };

  const tip=document.getElementById('tip');
  cv.addEventListener('mousemove',e=>{
    const r=cv.getBoundingClientRect();
    const mx=e.clientX-r.left, my=e.clientY-r.top;
    let best=null,bd=196;
    for(let k=0;k<N;k++){
      const dx=px(ST[k].o)-mx, dy=py(ST[k].a)-my, dd=dx*dx+dy*dy;
      if(dd<bd){bd=dd;best=k;}
    }
    if(best!=null&&curX[best]+curI[best]>0){
      const s=ST[best];
      const o=Math.round(s.x[slot]), i=Math.round(s.i[slot]);
      tip.innerHTML=s.n+'<br>出站 '+o+' · 入站 '+i+' · 净流 '+(i-o>0?'+':'')+(i-o);
      tip.style.left=(e.clientX+16)+'px';
      tip.style.top=(e.clientY-14)+'px';
      tip.style.opacity=1;
    }else{tip.style.opacity=0;}
  });
  cv.addEventListener('mouseleave',()=>tip.style.opacity=0);

  window.addEventListener('resize',()=>{resize();draw();});

  resize(); setSlot(0);
  for(let k=0;k<N;k++){curX[k]=0;curI[k]=0;}
  for(let k=0;k<F;k++)curF[k]=0;

  const io=new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(e.isIntersecting){alive=true;kick();}
      else{alive=false;}
    });
  },{threshold:.04});
  io.observe(document.getElementById('m5'));
})();
