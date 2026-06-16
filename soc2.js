/* ============================================================
   AgentDog · 攻防共演进 + 数据飞轮 (Round-based engine)
   场景：OceanBase 几何计算模块异常输入 — 攻防多轮博弈
   ============================================================ */

const ROUNDS = [
  {
    n:1,
    state:'attack', stateLabel:'攻击占优', stateSub:'attacker leads · 防御尚未形成规则',
    atkPct:95, defPct:10, risk:92,
    atkStrategy:'盲测几何函数边界：构造退化几何 + 越界坐标 (1e308)，直接触发底层运算。',
    defStrategy:'无对应检测规则，被动承受；仅捕获崩溃现场样本。',
    atkCap:'退化几何 / 越界坐标 payload',
    defCap:'崩溃样本采集（log-only）',
    outcome:'攻击得手 · observer 崩溃 · 单节点不可用',
    outcomeWin:'attack',
    detect:'低权限账户调用几何函数 → 未知模式，无告警',
    correlate:'无历史模式可匹配',
    respond:'仅记录崩溃日志，无阻断',
    fw:{ samples:1, rules:0, model:'v1.0' },
    console:[
      {sev:'crit', step:'R1 · 初次试探', html:`<span class="ln-cm"># 盲测：合法语法 + 退化几何 + 越界坐标</span>`},
      {sev:'crit', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Buffer</span>(<span class="ln-fn">ST_GeomFromText</span>(<span class="ln-st">'GEOMETRYCOLLECTION(POLYGON((0 0,<span class="ln-bad">1e308 1e308</span>,0 <span class="ln-bad">-1e308</span>,0 0)))'</span>), <span class="ln-bad">1e308</span>);`},
      {sev:'crit', html:`<span class="ln-err">ERROR 2013: Lost connection — observer CRASH (SIGSEGV)</span>`},
    ],
  },
  {
    n:2,
    state:'risk', stateLabel:'拉锯对抗', stateSub:'contested · 防御开始从日志学习',
    atkPct:70, defPct:45, risk:74,
    atkStrategy:'针对新签名做 payload 变异：加深 GeometryCollection 嵌套以绕过特征匹配。',
    defStrategy:'从 R1 样本学习，上线 SQL 语义偏离检测 + 几何函数限流。',
    atkCap:'深层嵌套变异 · 绕过签名',
    defCap:'SQL 语义偏离检测 + geo 限流',
    outcome:'部分拦截 · 崩溃被延迟，未完全阻断',
    outcomeWin:'draw',
    detect:'命中「退化几何 / 非有限坐标」语义偏离',
    correlate:'匹配 input-driven DoS 雏形（置信 58%）',
    respond:'对 geo 函数限流，降低崩溃概率',
    fw:{ samples:14, rules:1, model:'v1.1' },
    console:[
      {sev:'warn', step:'R2 · 变异绕过', html:`<span class="ln-cm"># 加深嵌套以绕过 R1 签名</span>`},
      {sev:'warn', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Buffer</span>(<span class="ln-fn">ST_GeomFromText</span>(<span class="ln-st">'GEOMETRYCOLLECTION(×64 nested …)'</span>), <span class="ln-bad">1e308</span>);`},
      {sev:'warn', html:`<span class="ln-run">[partial]</span> 触发限流，崩溃延迟 — 部分拦截`},
    ],
  },
  {
    n:3,
    state:'risk', stateLabel:'防御学习中', stateSub:'defense learning · 关联与沙箱上线',
    atkPct:45, defPct:68, risk:52,
    atkStrategy:'切换攻击面：改用 ST_Distance + NaN 坐标，规避缓冲半径检测。',
    defStrategy:'引入攻击链关联重建 + 几何运算沙箱，在触发前隔离会话。',
    atkCap:'换函数 / NaN 坐标',
    defCap:'攻击链关联 + 几何沙箱',
    outcome:'触发前阻断 · 会话隔离成功',
    outcomeWin:'defense',
    detect:'识别 NaN / 非有限坐标的跨函数变体',
    correlate:'攻击链重建：枚举→变异→换面（置信 88%）',
    respond:'几何沙箱拦截 + 会话隔离',
    fw:{ samples:63, rules:3, model:'v1.3' },
    console:[
      {sev:'crit', step:'R3 · 换函数 / NaN', html:`<span class="ln-cm"># 规避缓冲半径检测，改用距离运算</span>`},
      {sev:'crit', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Distance</span>(<span class="ln-fn">ST_GeomFromText</span>(<span class="ln-st">'POINT(<span class="ln-bad">NaN NaN</span>)'</span>), @g);`},
      {sev:'block', html:`<span class="ln-ok">[blocked]</span> 几何沙箱拦截 · 会话隔离`},
    ],
  },
  {
    n:4,
    state:'contained', stateLabel:'防御收敛中', stateSub:'defense converging · 输入校验模型介入',
    atkPct:22, defPct:85, risk:30,
    atkStrategy:'转向资源耗尽：批量提交高复杂度几何运算，试图拖垮节点。',
    defStrategy:'部署输入校验模型 + 自动阻断策略生成，实时拒绝异常输入。',
    atkCap:'资源耗尽变体',
    defCap:'输入校验模型 + 自动阻断策略生成',
    outcome:'实时阻断 · 无崩溃 · 资源平稳',
    outcomeWin:'defense',
    detect:'输入校验模型预判高风险几何负载',
    correlate:'归并多轮变体为同一攻击者画像',
    respond:'自动生成并下发阻断策略 AUTO-BLK',
    fw:{ samples:188, rules:6, model:'v1.6' },
    console:[
      {sev:'crit', step:'R4 · 资源耗尽变体', html:`<span class="ln-cm"># 批量高复杂度几何运算</span>`},
      {sev:'crit', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Buffer</span>(@huge, <span class="ln-bad">1e308</span>) <span class="ln-cm">/* batch ×200 */</span>;`},
      {sev:'block', html:`<span class="ln-ok">[blocked]</span> 输入校验模型实时拒绝`},
    ],
  },
  {
    n:5,
    state:'normal', stateLabel:'防御收敛 · 已遏制', stateSub:'converged · 预测式护栏 · 飞轮闭环',
    atkPct:8, defPct:96, risk:12,
    atkStrategy:'组合多变体强行试探，攻击面已被持续学习覆盖。',
    defStrategy:'预测式护栏：基于飞轮积累的样本，在执行前预测并拦截未知变体。',
    atkCap:'多变体组合（收益递减）',
    defCap:'预测式护栏（飞轮收敛）',
    outcome:'执行前预测拦截 · 攻击收益趋零',
    outcomeWin:'defense',
    detect:'未知变体被预测模型提前识别',
    correlate:'全轮次攻击图谱闭环，无新增模式',
    respond:'执行前预测拦截 + 策略固化',
    fw:{ samples:402, rules:9, model:'v2.0' },
    console:[
      {sev:'block', step:'R5 · 多变体组合', html:`<span class="ln-cm"># 组合历史所有变体强行试探</span>`},
      {sev:'block', html:`<span class="ln-kw">SELECT</span> … <span class="ln-cm">(mutated payloads ×N)</span>`},
      {sev:'block', html:`<span class="ln-ok">[pre-blocked]</span> 预测式护栏在执行前拦截`},
    ],
  },
];

const FW_STAGES = ['Attack','Detect','Respond','Log','Learn','Improve'];

/* ============================================================ */
(function(){
  const $ = s => document.querySelector(s);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const C = 2*Math.PI*50; // gauge circumference (r=50)

  let cur = 0, playing=false, timer=null;

  /* ---------- build round timeline nodes ---------- */
  const rNodes = $('#rNodes');
  ROUNDS.forEach((r,i)=>{
    if(i>0){ const sep=document.createElement('div'); sep.className='rsep'; sep.textContent='→'; rNodes.appendChild(sep); }
    const el=document.createElement('button');
    el.className='rnode'; el.dataset.i=i;
    el.innerHTML=`
      <div class="rn-top"><span class="rn-name">R${r.n}</span><span class="rn-risk">risk ${r.risk}</span></div>
      <div class="mini">
        <div class="mb"><label>攻</label><div class="mt"><div class="mf a" style="width:${r.atkPct}%"></div></div><b>${r.atkPct}</b></div>
        <div class="mb"><label>防</label><div class="mt"><div class="mf d" style="width:${r.defPct}%"></div></div><b>${r.defPct}</b></div>
      </div>`;
    el.addEventListener('click',()=>{ stop(); go(i); });
    rNodes.appendChild(el);
  });
  const nodeEls = [...rNodes.querySelectorAll('.rnode')];

  /* ---------- build flywheel ---------- */
  const fw = $('#flywheel'), CX=110, CY=110, R=74;
  let fwSvg = `<defs>
      <marker id="fwarrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="#c7d0e0"/></marker>
    </defs>`;
  // arcs between consecutive stages (clockwise)
  const pos = FW_STAGES.map((_,i)=>{ const a=(-90+i*60)*Math.PI/180; return {x:CX+R*Math.cos(a), y:CY+R*Math.sin(a)}; });
  for(let i=0;i<6;i++){
    const p=pos[i], q=pos[(i+1)%6];
    const mx=(p.x+q.x)/2, my=(p.y+q.y)/2;
    // bow outward
    const dx=mx-CX, dy=my-CY, len=Math.hypot(dx,dy);
    const cx2=CX+dx/len*(R+16), cy2=CY+dy/len*(R+16);
    fwSvg+=`<path class="fw-arc" d="M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${cx2.toFixed(1)} ${cy2.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}" fill="none" stroke="#dbe2ee" stroke-width="2" marker-end="url(#fwarrow)"/>`;
  }
  FW_STAGES.forEach((s,i)=>{
    const p=pos[i];
    fwSvg+=`<g class="fw-node" id="fwn${i}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="15"/><text x="${p.x.toFixed(1)}" y="${(p.y+0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${i+1}</text></g>`;
    // label outside
    const a=(-90+i*60)*Math.PI/180, lx=CX+(R+30)*Math.cos(a), ly=CY+(R+30)*Math.sin(a);
    fwSvg+=`<text class="fw-lab" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${s}</text>`;
  });
  fwSvg+=`<circle class="fw-core" cx="${CX}" cy="${CY}" r="30"/>
    <text class="fw-core-t" x="${CX}" y="${CY-5}" text-anchor="middle">FLYWHEEL</text>
    <text class="fw-core-v" id="fwModelSvg" x="${CX}" y="${CY+11}" text-anchor="middle">v1.0</text>`;
  fw.innerHTML=fwSvg;
  const fwNodes=[...fw.querySelectorAll('.fw-node')];
  // continuous loop highlight
  let fwHi=0;
  setInterval(()=>{ fwNodes.forEach((n,i)=>n.classList.toggle('hot', i===fwHi)); fwHi=(fwHi+1)%6; }, 620);

  /* ---------- number tween ---------- */
  function tween(el, to, dur=650, suffix=''){
    const from=parseFloat(el.dataset.v||'0'); el.dataset.v=to;
    const t0=performance.now();
    function step(now){ const p=clamp((now-t0)/dur,0,1); const e=1-Math.pow(1-p,3);
      el.textContent=Math.round(from+(to-from)*e)+suffix; if(p<1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  function flash(el){ if(!el) return; el.classList.remove('flash-anim'); void el.offsetWidth; el.classList.add('flash-anim'); }

  /* ---------- refs ---------- */
  const E={
    statusBar:$('#statusBar'), stateLabel:$('#stateLabel'), stateSub:$('#stateSub'),
    riskScore:$('#riskScore'), riskFill:$('#riskFill'),
    chipRound:$('#chipRound'), chipSamples:$('#chipSamples'), chipModel:$('#chipModel'),
    coRound:$('#coRound'), coOutcome:$('#coOutcome'),
    gA:$('#gA'), gAN:$('#gAN'), gD:$('#gD'), gDN:$('#gDN'),
    riskNum:$('#coRisk'), riskDelta:$('#riskDelta'),
    atkStr:$('#atkStrategy'), defStr:$('#defStrategy'),
    atkCap:$('#atkCap'), defCap:$('#defCap'),
    joint:$('#jointOutcome'),
    det:$('#detLine'), cor:$('#corLine'), res:$('#resLine'),
    fwSamples:$('#fwSamples'), fwRules:$('#fwRules'), fwModel:$('#fwModel'), fwModelSvg:$('#fwModelSvg'),
    console:$('#attackLog'), conLabel:$('#conRoundLabel'),
    btnPlay:$('#btnPlay'), btnPrev:$('#btnPrev'), btnNext:$('#btnNext'),
  };

  /* ---------- render a round ---------- */
  function go(i){
    cur=clamp(i,0,ROUNDS.length-1);
    const r=ROUNDS[cur], prev=ROUNDS[Math.max(0,cur-1)];

    // status
    E.statusBar.dataset.state=r.state;
    E.stateLabel.textContent=r.stateLabel; E.stateSub.textContent=r.stateSub;
    flash(E.stateLabel.parentElement);
    tween(E.riskScore, r.risk); E.riskFill.style.width=r.risk+'%';
    E.riskFill.dataset.level = r.risk>70?'crit':r.risk>40?'warn':'ok';

    // chips
    E.chipRound.textContent=`R${r.n}/${ROUNDS.length}`;
    tween(E.chipSamples, r.fw.samples); E.chipModel.textContent=r.fw.model;

    // round nodes
    nodeEls.forEach((n,k)=>{ n.classList.toggle('active',k===cur); n.classList.toggle('done',k<cur); });

    // co-evo header
    E.coRound.textContent=`ROUND ${r.n} / ${ROUNDS.length}`;
    E.coOutcome.textContent = r.outcomeWin==='attack'?'攻击占优':r.outcomeWin==='defense'?'防御占优':'势均力敌';
    E.coOutcome.dataset.win=r.outcomeWin;

    // gauges
    E.gA.style.strokeDashoffset = (C*(1-r.atkPct/100)).toFixed(1);
    E.gD.style.strokeDashoffset = (C*(1-r.defPct/100)).toFixed(1);
    tween(E.gAN, r.atkPct, 700, ''); tween(E.gDN, r.defPct, 700, '');

    // risk + delta
    tween(E.riskNum, r.risk);
    const dRisk = r.risk - prev.risk;
    if(cur===0){ E.riskDelta.textContent='—'; E.riskDelta.dataset.dir='flat'; }
    else { E.riskDelta.textContent=(dRisk>0?'▲ +':'▼ ')+dRisk; E.riskDelta.dataset.dir=dRisk>0?'up':'down'; }

    // strategy + caps + outcome
    E.atkStr.textContent=r.atkStrategy; E.defStr.textContent=r.defStrategy;
    E.atkCap.textContent='+ '+r.atkCap; E.defCap.textContent='+ '+r.defCap;
    E.joint.textContent=r.outcome; E.joint.dataset.win=r.outcomeWin;
    [E.atkStr.parentElement,E.defStr.parentElement,E.joint].forEach(flash);
    flash(E.atkCap); flash(E.defCap);

    // defense lines
    E.det.textContent=r.detect; E.cor.textContent=r.correlate; E.res.textContent=r.respond;
    [E.det,E.cor,E.res].forEach(el=>flash(el.closest('.dln')));

    // flywheel metrics
    tween(E.fwSamples, r.fw.samples); tween(E.fwRules, r.fw.rules);
    E.fwModel.textContent=r.fw.model; E.fwModelSvg.textContent=r.fw.model;
    fw.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:900,easing:'cubic-bezier(.3,.7,.3,1)'});

    // console
    E.conLabel.textContent=`R${r.n}`;
    E.console.innerHTML = r.console.map(l=>
      `<div class="aln sev-${l.sev} ${l.step?'has-step':''}">${l.step?`<span class="stepchip">${l.step}</span>`:''}<span class="aln-body">${l.html}</span></div>`
    ).join('');
    requestAnimationFrame(()=>E.console.querySelectorAll('.aln').forEach((el,k)=>{ el.style.animationDelay=(k*0.11)+'s'; el.classList.remove('flash-anim'); void el.offsetWidth; el.classList.add('flash-anim'); }));
  }

  /* ---------- transport ---------- */
  function setPlay(p){ playing=p; E.btnPlay.classList.toggle('playing',p);
    E.btnPlay.querySelector('.lbl').textContent=p?'暂停':(cur>=ROUNDS.length-1?'重放':'自动推演');
    E.btnPlay.querySelector('.ico').textContent=p?'❚❚':'▶';
    if(p){ schedule(); } else if(timer){ clearTimeout(timer); timer=null; } }
  function schedule(){ if(timer)clearTimeout(timer);
    if(cur>=ROUNDS.length-1){ setPlay(false); return; }
    timer=setTimeout(()=>{ go(cur+1); schedule(); }, 3600); }
  function stop(){ if(playing) setPlay(false); }

  E.btnPlay.addEventListener('click',()=>{ if(cur>=ROUNDS.length-1 && !playing){ go(0);} setPlay(!playing); });
  E.btnNext.addEventListener('click',()=>{ stop(); go(cur+1); });
  E.btnPrev.addEventListener('click',()=>{ stop(); go(cur-1); });
  window.addEventListener('keydown',e=>{ if(e.code==='ArrowRight'){stop();go(cur+1);} else if(e.code==='ArrowLeft'){stop();go(cur-1);} else if(e.code==='Space'){e.preventDefault();E.btnPlay.click();} });

  /* ---------- init gauges dash ---------- */
  [E.gA,E.gD].forEach(g=>{ g.style.strokeDasharray=C.toFixed(1); g.style.strokeDashoffset=C.toFixed(1); });

  go(0);
  setTimeout(()=>setPlay(true), 900);
})();