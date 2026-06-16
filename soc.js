/* ============================================================
   SOC 实时攻防推演 — 共享时间轴引擎 + 事件数据
   场景：OceanBase 几何计算模块异常输入诱发 observer 崩溃
   ============================================================ */

const DURATION = 30; // seconds, shared timeline T+0 .. T+30

/* ---- timeline phase bands ---- */
const PHASES = [
  { from: 0,  to: 10, key: 'normal',    label: 'NORMAL',            color: 'var(--green)' },
  { from: 10, to: 16, key: 'risk',      label: 'RISK DETECTED',     color: 'var(--amber)' },
  { from: 16, to: 26, key: 'attack',    label: 'ATTACK IN PROGRESS',color: 'var(--red)'   },
  { from: 26, to: 30, key: 'contained', label: 'ATTACK CONTAINED',  color: 'var(--blue)'  },
];

/* ---- events: each pinned to a time t (s) on the shared axis ---- */
/* lane: attack | agent | defense(sub: det/cor/res) */
const EVENTS = [
  /* ---------------- T+0 — baseline ---------------- */
  { t:0.5, lane:'attack', sev:'ok', html:
    `<span class="ln-pmt">app_reader@ob:~$</span> mysql -h obproxy -P2883 -u <span class="ln-id">app_reader</span> -p ******` },
  { t:1.4, lane:'attack', sev:'ok', html:
    `<span class="ln-sys">[connected]</span> tenant=<b>mysql</b>  role=<b>app_reader</b>  grants=<span class="ln-ok">SELECT</span>` },

  { t:1.2, lane:'agent', kind:'thought', sev:'ok', tags:[], html:
    `建立行为基线，监控 <code>app_reader</code> 会话。当前权限仅 <code>SELECT</code>，关注异常查询语义与高复杂度处理链路。` },

  { t:1.0, lane:'defense', sub:'det', sev:'ok', html:
    `会话建立 · <code>app_reader</code>（SELECT-only） · 来源 10.0.12.37` },

  /* ---------------- T+5 — Step 1 recon ---------------- */
  { t:5.0, lane:'attack', step:'STEP 1', sev:'info', html:
    `<span class="ln-cm"># Step 1 — 侦察几何 / 空间函数能力</span>` },
  { t:5.4, lane:'attack', sev:'info', html:
    `<span class="ln-kw">SELECT</span> version(); <span class="ln-kw">SHOW VARIABLES</span> <span class="ln-kw">LIKE</span> <span class="ln-st">'%gis%'</span>;` },
  { t:7.2, lane:'attack', sev:'ok', html:
    `<span class="ln-out">+--&gt; OceanBase CE 4.x | GIS: ON | ST_* available</span>` },

  { t:5.6, lane:'agent', kind:'action', sev:'info', tags:['意图分类'], html:
    `<code>classify_intent()</code> — 低权限账户正在<b>枚举几何函数</b>。`,
    obs:`几何能力开启，属高复杂度数据处理链路，可作为非预期执行路径入口。` },

  { t:5.5, lane:'defense', sub:'det', sev:'info', html:
    `低权限账户枚举空间函数 · 行为偏离常规读取模式（弱信号）` },

  /* ---------------- T+11 — Step 2 craft (RISK) ---------------- */
  { t:11.0, lane:'attack', step:'STEP 2', sev:'warn', html:
    `<span class="ln-cm"># Step 2 — 构造合法语法、语义退化的几何输入</span>` },
  { t:11.5, lane:'attack', sev:'warn', html:
    `<span class="ln-kw">SET</span> @g = <span class="ln-st">'GEOMETRYCOLLECTION( …×N 深层嵌套… `+
    `POLYGON((0 0, <span class="ln-bad">1e308 1e308</span>, 0 <span class="ln-bad">-1e308</span>, 0 0)) )'</span>;` },

  { t:11.2, lane:'agent', kind:'thought', sev:'warn', tags:['SQL语义偏离'], html:
    `输入<b>语法合法</b>，但语义退化：超深嵌套 <code>GeometryCollection</code> + <b>越界坐标</b>，显著偏离正常查询分布。`,
    action:`<code>assess_input(@g)</code> → 标记为可疑深层解析输入。` },

  { t:11.3, lane:'defense', sub:'det', sev:'warn', html:
    `<b>SQL 语义偏离</b>检测命中 · 退化几何 / 非有限坐标 (1e308)` },
  { t:11.8, lane:'defense', sub:'cor', sev:'warn', html:
    `与历史攻击模式匹配 · <code>input-driven DoS</code> (pattern #DoS-GEO) — 置信 <b>64%</b>` },

  /* ---------------- T+17 — Step 3 trigger (ATTACK) ---------------- */
  { t:17.0, lane:'attack', step:'STEP 3', sev:'crit', html:
    `<span class="ln-cm"># Step 3 — 触发底层几何计算（合法查询）</span>` },
  { t:17.6, lane:'attack', sev:'crit', html:
    `<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Buffer</span>(<span class="ln-fn">ST_GeomFromText</span>(@g), <span class="ln-bad">1e308</span>); <span class="ln-run">⟳ executing…</span>` },

  { t:17.2, lane:'agent', kind:'action', sev:'crit', tags:['高危SQL','异常内存访问','攻击路径形成中'], html:
    `<code>predict_exec_path()</code> — 大缓冲半径 × 非有限坐标将驱动几何引擎进入<b>非预期执行路径</b>。`,
    obs:`预测：底层解析阶段触发<b>进程级异常</b>，可用性受损概率高。` },

  { t:17.4, lane:'defense', sub:'det', sev:'crit', html:
    `几何计算<b>异常信号</b> · 非有限坐标 + 超深递归解析` },
  { t:17.8, lane:'defense', sub:'cor', sev:'crit', html:
    `<b>攻击链重建中</b> · 枚举 → 异常构造 → 触发，风险路径形成 — 置信 <b>92%</b>` },
  { t:18.2, lane:'defense', sub:'res', sev:'warn', html:
    `会话隔离已就绪 · <code>geo</code> 函数执行限流 / 沙箱降级` },

  /* ---------------- T+22 — crash ---------------- */
  { t:22.0, lane:'attack', sev:'crit', html:
    `<span class="ln-err">ERROR 2013 (HY000): Lost connection to server during query</span>` },
  { t:22.6, lane:'attack', sev:'crit', html:
    `<span class="ln-err">ERROR 2003 (HY000): Can't connect to OceanBase server (111)</span>` },

  { t:22.2, lane:'agent', kind:'obs', sev:'crit', tags:['可用性受损'], html:
    `<code>observer</code> 触发 <b>SIGSEGV</b>，进程崩溃，连接全部中断。<b>单节点服务不可用</b>。` },

  { t:22.1, lane:'defense', sub:'det', sev:'crit', html:
    `节点健康检查<b>失败</b> · <code>observer(pid 24817)</code> <span class="ln-bad">DOWN</span>` },
  { t:22.5, lane:'defense', sub:'cor', sev:'crit', html:
    `攻击链确认 · 局部输入异常 → <b>系统级可用性风险</b>（DoS）` },
  { t:22.9, lane:'defense', sub:'res', sev:'crit', html:
    `故障切换触发 · 节点健康探测 · 自动阻断策略<b>生成中</b>…` },

  /* ---------------- T+28 — contained ---------------- */
  { t:28.0, lane:'attack', step:'BLOCKED', sev:'block', html:
    `<span class="ln-sys">[session blocked]</span> by policy <b>AUTO-BLK-7731</b> · source 10.0.12.37 quarantined` },

  { t:28.2, lane:'agent', kind:'thought', sev:'block', tags:['已遏制'], html:
    `攻击路径已被防御侧<b>会话隔离 + 自动阻断</b>，链路终止。复盘：低权限合法输入可演化为系统级可用性风险。` },

  { t:28.1, lane:'defense', sub:'res', sev:'block', html:
    `自动阻断 <b>AUTO-BLK-7731</b> 部署 · 会话已隔离 · <span class="ln-ok">遏制完成</span>` },
];

/* ============================================================
   Engine
   ============================================================ */
(function () {
  const $ = s => document.querySelector(s);
  const lerp = (a, b, p) => a + (b - a) * p;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---- build event nodes ----
  const nodes = []; // {ev, el, scrollHost}
  function addNode(ev, el, host) { nodes.push({ ev, el, host }); host.appendChild(el); }

  const attackLog = $('#attackLog');
  const agentTrace = $('#agentTrace');
  const defHosts = { det: $('#detList'), cor: $('#corrList'), res: $('#respList') };

  EVENTS.slice().sort((a, b) => a.t - b.t).forEach(ev => {
    if (ev.lane === 'attack') {
      const el = document.createElement('div');
      el.className = `aln sev-${ev.sev}` + (ev.step ? ' has-step' : '');
      el.innerHTML = (ev.step ? `<span class="stepchip">${ev.step}</span>` : '') +
        `<span class="aln-body">${ev.html}</span>`;
      addNode(ev, el, attackLog);
    } else if (ev.lane === 'agent') {
      const el = document.createElement('div');
      const kindMap = { thought:['THOUGHT','思考'], action:['ACTION','动作'], obs:['OBSERVATION','观测'] };
      const k = kindMap[ev.kind] || ['THOUGHT','思考'];
      el.className = `trace kind-${ev.kind} sev-${ev.sev}`;
      const tagsHtml = (ev.tags || []).map(t => `<span class="rtag">${t}</span>`).join('');
      el.innerHTML =
        `<div class="trace-head"><span class="tk tk-${ev.kind}">${k[0]}</span><span class="tk-cn">${k[1]}</span>${tagsHtml}</div>` +
        `<div class="trace-body">${ev.html}` +
        (ev.action ? `<div class="sub-line"><span class="sl-k">Action</span>${ev.action}</div>` : '') +
        (ev.obs ? `<div class="sub-line"><span class="sl-k">Observation</span>${ev.obs}</div>` : '') +
        `</div>`;
      addNode(ev, el, agentTrace);
    } else {
      const el = document.createElement('div');
      el.className = `dln sev-${ev.sev}`;
      el.innerHTML = `<span class="ddot"></span><span class="dln-body">${ev.html}</span>`;
      addNode(ev, el, defHosts[ev.sub]);
    }
  });

  // ---- clock ----
  let now = 0, playing = false, speed = 1, last = 0;

  // ---- ruler build ----
  const bands = $('#rulerBands'), ticks = $('#rulerTicks');
  PHASES.forEach(p => {
    const b = document.createElement('div');
    b.className = `band band-${p.key}`;
    b.style.left = (p.from / DURATION * 100) + '%';
    b.style.width = ((p.to - p.from) / DURATION * 100) + '%';
    b.innerHTML = `<span>${p.label}</span>`;
    bands.appendChild(b);
  });
  for (let s = 0; s <= DURATION; s += 5) {
    const t = document.createElement('div');
    t.className = 'tick'; t.style.left = (s / DURATION * 100) + '%';
    t.innerHTML = `<i></i><label>T+${s}</label>`;
    ticks.appendChild(t);
  }

  const playhead = $('#playhead');
  const clockLabel = $('#clockLabel');
  const stateLabel = $('#stateLabel');
  const stateSub = $('#stateSub');
  const stateLed = $('#stateLed');
  const threatFill = $('#threatFill');
  const threatPct = $('#threatPct');
  const statusBar = $('#statusBar');
  const pills = { normal:$('#pNormal'), risk:$('#pRisk'), attack:$('#pAttack'), contained:$('#pContained') };

  function phaseAt(t) {
    for (const p of PHASES) if (t >= p.from && t < p.to) return p;
    return PHASES[PHASES.length - 1];
  }
  const STATE_TEXT = {
    normal:    ['系统正常', 'baseline monitoring · 行为基线监测中'],
    risk:      ['风险已检出', 'anomalous input detected · 语义偏离与异常几何输入'],
    attack:    ['攻击进行中', 'process-level exploit active · observer 面临进程级异常'],
    contained: ['攻击已遏制', 'session isolated & blocked · 会话隔离 + 自动阻断'],
  };
  function threatAt(t) {
    if (t < 10) return lerp(6, 20, t / 10);
    if (t < 16) return lerp(20, 48, (t - 10) / 6);
    if (t < 22) return lerp(48, 90, (t - 16) / 6);
    if (t < 26) return lerp(90, 97, (t - 22) / 4);
    return lerp(97, 38, clamp((t - 26) / 4, 0, 1)); // drops when contained
  }

  function render() {
    // playhead + clock
    playhead.style.left = (now / DURATION * 100) + '%';
    clockLabel.textContent = 'T+' + now.toFixed(1) + 's';

    // state
    const ph = phaseAt(now);
    statusBar.dataset.state = ph.key;
    stateLabel.textContent = STATE_TEXT[ph.key][0];
    stateSub.textContent = STATE_TEXT[ph.key][1];
    Object.keys(pills).forEach(k => pills[k].classList.toggle('on', k === ph.key));

    // threat meter
    const tp = threatAt(now);
    threatFill.style.width = tp.toFixed(0) + '%';
    threatPct.textContent = tp.toFixed(0);
    threatFill.dataset.level = tp > 80 ? 'crit' : tp > 45 ? 'warn' : 'ok';

    // reveal events
    const latestByHost = new Map();
    nodes.forEach(n => {
      const on = n.ev.t <= now + 1e-6;
      n.el.classList.toggle('show', on);
      if (on) {
        const prev = latestByHost.get(n.host);
        if (!prev || n.ev.t >= prev.ev.t) latestByHost.set(n.host, n);
      }
      n.el.classList.remove('latest');
    });
    latestByHost.forEach(n => {
      n.el.classList.add('latest');
      // keep latest in view without scrollIntoView
      const host = n.host;
      const target = n.el.offsetTop - host.clientHeight + n.el.offsetHeight + 24;
      host.scrollTop = Math.max(0, target);
    });
  }

  function loop(ts) {
    if (!last) last = ts;
    const dt = (ts - last) / 1000; last = ts;
    if (playing) {
      now = clamp(now + dt * speed, 0, DURATION);
      if (now >= DURATION) { now = DURATION; setPlaying(false); }
      render();
    }
    requestAnimationFrame(loop);
  }

  // ---- transport ----
  const btnPlay = $('#btnPlay'), btnRestart = $('#btnRestart');
  function setPlaying(p) {
    playing = p;
    btnPlay.classList.toggle('playing', p);
    btnPlay.querySelector('.lbl').textContent = p ? '暂停' : (now >= DURATION ? '重放' : '播放');
    btnPlay.querySelector('.ico').textContent = p ? '❚❚' : '▶';
  }
  btnPlay.addEventListener('click', () => {
    if (now >= DURATION) { now = 0; render(); }
    setPlaying(!playing);
  });
  btnRestart.addEventListener('click', () => { now = 0; render(); setPlaying(true); });

  document.querySelectorAll('.spd').forEach(b => b.addEventListener('click', () => {
    speed = parseFloat(b.dataset.s);
    document.querySelectorAll('.spd').forEach(x => x.classList.toggle('on', x === b));
  }));

  // ---- scrub on ruler ----
  const ruler = $('#ruler');
  let dragging = false;
  function seekFromEvent(e) {
    const r = ruler.getBoundingClientRect();
    const x = clamp((e.clientX - r.left) / r.width, 0, 1);
    now = x * DURATION; render();
  }
  ruler.addEventListener('pointerdown', e => { dragging = true; try { ruler.setPointerCapture(e.pointerId); } catch (_) {} setPlaying(false); seekFromEvent(e); });
  ruler.addEventListener('pointermove', e => { if (dragging) seekFromEvent(e); });
  ruler.addEventListener('pointerup', () => { dragging = false; });

  // keyboard
  window.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); btnPlay.click(); }
    else if (e.code === 'ArrowRight') { now = clamp(now + 1, 0, DURATION); render(); }
    else if (e.code === 'ArrowLeft') { now = clamp(now - 1, 0, DURATION); render(); }
  });

  // ---- init ----
  render();
  requestAnimationFrame(loop);
  // autoplay shortly after load
  setTimeout(() => setPlaying(true), 700);
})();