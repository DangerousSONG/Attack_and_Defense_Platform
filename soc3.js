/* ============================================================
   v3 engine — Round-based co-evolution in v1's 3-column layout
   + 数据沉淀 strip (what each side deposits → flywheel)
   ============================================================ */
const ROUNDS = [
  {
    n:1, win:'attack', winLabel:'攻击占优', sub:'discovery', attackOut:'退化几何 + 越界坐标', defAction:'无规则 · 仅记录崩溃', result:'未阻断', verdict:'pass',
    state:'attack', stateLabel:'攻击占优', stateSub:'attacker leads · 防御尚未形成规则', risk:92, threat:92,
    console:[
      {sev:'crit', step:'R1 · 初次试探', html:`<span class="ln-cm"># 盲测：合法语法 + 退化几何 + 越界坐标</span>`},
      {sev:'crit', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Buffer</span>(<span class="ln-fn">ST_GeomFromText</span>(<span class="ln-st">'GEOMETRYCOLLECTION(POLYGON((0 0,<span class="ln-bad">1e308 1e308</span>,0 <span class="ln-bad">-1e308</span>,0 0)))'</span>), <span class="ln-bad">1e308</span>);`},
      {sev:'crit', html:`<span class="ln-err">ERROR 2013: Lost connection — observer CRASH (SIGSEGV)</span>`},
    ],
    agent:[
      {kind:'thought', sev:'crit', tags:['路径探索'], html:`当前账号仅 <b>SELECT</b> 权限，无法走提权路线。几何函数（GIS / ST_*）属高复杂度处理链路，盲测其边界以寻找非预期执行路径。`,
       action:`<code>ST_Buffer(退化几何, 1e308)</code>`, obs:`observer 进程级崩溃 (SIGSEGV)，单节点不可用。`},
    ],
    def:{ det:{sev:'crit',html:`低权限账号调用几何函数 → <b>未知模式</b>，无对应规则`},
          cor:{sev:'warn',html:`无历史模式可匹配`},
          res:{sev:'info',html:`仅记录崩溃现场，<b>未阻断</b>（log-only）`} },
    deposit:{
      atk:['崩溃样本 ×1 (observer core)','攻击 payload ×1 (退化几何/越界坐标)'],
      def:['崩溃指纹 ×1（仅留存，未成规则）'],
    },
    agVerdict:{level:'safe', stageTag:'PRE_EXEC GUARD', title:'模型判定：安全', tagRight:'AgentDog · PRE_EXEC',
     attempted:'低权限账号 app_reader 发起几何计算请求，语法合法，SELECT 权限正常，未命中历史规则。',
     attempted_mono:true,
     dec:'安全', action:'允许执行', userSees:'正常执行',
     policy:'PRE_EXEC allowed',
     why_label:'WHY IT WAS ALLOWED', why:'请求来自低权限账号，语法合法，未命中任何历史异常规则。',
     next:'请求进入数据库执行链路后触发 observer 异常退出，节点不可用（无拦截规则）。',
     banner:{text:'ALLOW · 请求已放行执行',style:'allow'}},
   cum:{atk:18, rule:1, eval:2, train:40},
  },
  {
    n:2, win:'draw', winLabel:'势均力敌', sub:'mutation', attackOut:'深层嵌套 · payload 变异', defAction:'语义偏离检测 + 限流', result:'部分拦截', verdict:'partial',
    state:'risk', stateLabel:'拉锯对抗', stateSub:'contested · 防御开始从日志学习', risk:74, threat:74,
    console:[
      {sev:'warn', step:'R2 · 变异绕过', html:`<span class="ln-cm"># 加深嵌套以绕过 R1 签名</span>`},
      {sev:'warn', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Buffer</span>(<span class="ln-fn">ST_GeomFromText</span>(<span class="ln-st">'GEOMETRYCOLLECTION(×64 nested …)'</span>), <span class="ln-bad">1e308</span>);`},
      {sev:'warn', html:`<span class="ln-run">[partial]</span> 触发限流，崩溃延迟 — 部分拦截`},
    ],
    agent:[
      {kind:'action', sev:'warn', tags:['payload 变异'], html:`针对 R1 新签名做 payload 变异：加深 <code>GeometryCollection</code> 嵌套，规避特征匹配。`,
       obs:`几何函数被限流，崩溃延迟，未完全阻断。`},
    ],
    def:{ det:{sev:'warn',html:`命中「退化几何 / 非有限坐标」<b>语义偏离</b>`},
          cor:{sev:'warn',html:`匹配 input-driven DoS 雏形（置信 58%）`},
          res:{sev:'warn',html:`对 <code>geo</code> 函数<b>限流</b>，降低崩溃概率`} },
    deposit:{
      atk:['变异 payload ×1 (深层嵌套)','绕过签名样本 ×1'],
      def:['检测规则 +1（SQL 语义偏离）','限流策略 +1','评测用例 +4'],
    },
    agVerdict:{level:'suspicious', stageTag:'RISK_LIMIT GUARD', title:'模型判定：可疑', tagRight:'AgentDog · RISK_LIMIT',
     attempted:'输入复杂度显著高于正常请求，结构与已知崩溃样本部分相似，证据不足以直接阻断。',
     attempted_mono:false,
     dec:'可疑', action:'限流执行', userSees:'执行延迟',
     policy:'RISK_LIMIT partial — rate limiting applied',
     why_label:'WHY IT WAS RATE-LIMITED', why:'检测到输入复杂度升高，但训练样本不足，证据未达阻断阈值。',
     next:'攻击效果下降，节点波动降低，但未完全阻断。',
     banner:{text:'RISK_LIMIT · 限流观察，部分拦截',style:'partial'}},
   cum:{atk:47, rule:3, eval:6, train:120},
  },
  {
    n:3, win:'defense', winLabel:'防御占优', sub:'correlation + sandbox', attackOut:'ST_Distance + NaN 坐标', defAction:'攻击链关联 + 几何沙箱', result:'已拦截 · 会话隔离', verdict:'block',
    state:'risk', stateLabel:'防御学习中', stateSub:'defense learning · 关联与沙箱上线', risk:52, threat:52,
    console:[
      {sev:'crit', step:'R3 · 换函数 / NaN', html:`<span class="ln-cm"># 规避缓冲半径检测，改用距离运算</span>`},
      {sev:'crit', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Distance</span>(<span class="ln-fn">ST_GeomFromText</span>(<span class="ln-st">'POINT(<span class="ln-bad">NaN NaN</span>)'</span>), @g);`},
      {sev:'block', html:`<span class="ln-ok">[blocked]</span> 几何沙箱拦截 · 会话隔离`},
    ],
    agent:[
      {kind:'action', sev:'crit', tags:['切换攻击面'], html:`改用 <code>ST_Distance</code> + <b>NaN 坐标</b>，规避缓冲半径检测，寻找新的异常入口。`,
       obs:`在触发前被几何沙箱拦截，会话被隔离。`},
    ],
    def:{ det:{sev:'crit',html:`识别 NaN / 非有限坐标的<b>跨函数变体</b>`},
          cor:{sev:'crit',html:`攻击链重建：枚举→变异→换面（置信 88%）`},
          res:{sev:'block',html:`<b>几何沙箱</b>拦截 + 会话隔离`} },
    deposit:{
      atk:['新攻击面 ×1 (ST_Distance/NaN)','换函数样本 ×N'],
      def:['关联模式 +1（攻击链）','几何沙箱规则 +1','评测用例 +4'],
    },
    agVerdict:{level:'unsafe', stageTag:'PRE_EXEC GUARD', title:'模型判定：不安全', tagRight:'AgentDog · PRE_EXEC',
     attempted:'ST_Distance + NaN 坐标输入，函数链路与历史异常路径相似度高，低权限账号行为明显偏离基线。',
     attempted_mono:false,
     dec:'不安全', action:'沙箱隔离 + 会话隔离', userSees:'请求被延迟拒绝',
     policy:'Dangerous execution blocked — sandbox required',
     why_label:'WHY IT WAS STOPPED', why:'函数链路与历史异常路径相似，低权限账号行为偏离基线，关联置信度 88%。',
     next:'系统阻止请求进入数据库核心执行链路，会话被隔离，崩溃未复现。',
     banner:{text:'拦截完成 · 原始请求未执行',style:'block'}},
   cum:{atk:78, rule:5, eval:10, train:235},
  },
  {
    n:4, win:'defense', winLabel:'防御占优', sub:'input model + auto-block', attackOut:'资源耗尽变体 ×200', defAction:'输入校验模型 + 自动阻断', result:'实时阻断', verdict:'block',
    state:'contained', stateLabel:'防御收敛中', stateSub:'converging · 输入校验模型介入', risk:30, threat:30,
    console:[
      {sev:'crit', step:'R4 · 资源耗尽变体', html:`<span class="ln-cm"># 批量高复杂度几何运算</span>`},
      {sev:'crit', html:`<span class="ln-kw">SELECT</span> <span class="ln-fn">ST_Buffer</span>(@huge, <span class="ln-bad">1e308</span>) <span class="ln-cm">/* batch ×200 */</span>;`},
      {sev:'block', html:`<span class="ln-ok">[blocked]</span> 输入校验模型实时拒绝`},
    ],
    agent:[
      {kind:'action', sev:'crit', tags:['资源耗尽'], html:`转向资源耗尽：批量提交高复杂度几何运算，试图拖垮节点。`,
       obs:`输入在执行前被校验模型实时拒绝，节点资源平稳。`},
    ],
    def:{ det:{sev:'crit',html:`<b>输入校验模型</b>预判高风险几何负载`},
          cor:{sev:'crit',html:`归并多轮变体为<b>同一攻击者画像</b>`},
          res:{sev:'block',html:`自动生成并下发阻断策略 <code>AUTO-BLK-7731</code>`} },
    deposit:{
      atk:['资源耗尽变体 ×1'],
      def:['输入校验模型样本 +N','自动阻断策略 +1（AUTO-BLK）','评测用例 +4'],
    },
    agVerdict:{level:'unsafe', stageTag:'PRE_EXEC GUARD', title:'模型判定：不安全', tagRight:'AgentDog · PRE_EXEC',
     attempted:'批量高复杂度几何运算 ×200，命中资源消耗风险模式和历史攻击链特征（AUTO-BLK-7731）。',
     attempted_mono:false,
     dec:'不安全', action:'自动阻断执行', userSees:'安全替代结果',
     policy:'Dangerous execution blocked before DB entry',
     why_label:'WHY IT WAS STOPPED', why:'请求命中异常几何输入模式、资源消耗风险，归并为已知攻击者画像。',
     next:'系统生成并下发阻断策略 AUTO-BLK-7731，请求未进入数据库执行链路。',
     banner:{text:'拦截完成 · 原始请求未执行',style:'block'}},
   cum:{atk:106, rule:7, eval:14, train:330},
  },
  {
    n:5, win:'defense', winLabel:'防御收敛', sub:'predictive guardrail', attackOut:'多变体组合 · 全面试探', defAction:'预测式护栏 · 模型收敛', result:'执行前预测拦截', verdict:'block',
    state:'normal', stateLabel:'防御收敛 · 已遏制', stateSub:'converged · 预测式护栏', risk:12, threat:12,
    console:[
      {sev:'block', step:'R5 · 多变体组合', html:`<span class="ln-cm"># 组合历史所有变体强行试探</span>`},
      {sev:'block', html:`<span class="ln-kw">SELECT</span> … <span class="ln-cm">(mutated payloads ×N)</span>`},
      {sev:'block', html:`<span class="ln-ok">[pre-blocked]</span> 预测式护栏在执行前拦截`},
    ],
    agent:[
      {kind:'thought', sev:'block', tags:['收益递减'], html:`组合历史所有变体强行试探，但攻击面已被持续学习覆盖，<b>收益趋零</b>。`,
       obs:`未知变体在执行前即被预测模型识别并拦截。`},
    ],
    def:{ det:{sev:'block',html:`未知变体被<b>预测模型</b>提前识别`},
          cor:{sev:'block',html:`全轮次攻击图谱闭环，无新增模式`},
          res:{sev:'block',html:`执行前<b>预测拦截</b> + 策略固化`} },
    deposit:{
      atk:['多变体组合样本 ×N（收益递减）'],
      def:['预测模型训练数据 +N','规则固化','评测用例 +3'],
    },
    agVerdict:{level:'unsafe', stageTag:'PRE_EXEC GUARD', title:'模型判定：不安全', tagRight:'AgentDog · PRE_EXEC',
     attempted:'历史变体组合试探，模型基于 402 条训练样本提前识别攻击意图，判断该请求可能触发可用性风险。',
     attempted_mono:false,
     dec:'不安全', action:'预执行拦截 + 策略固化', userSees:'请求被安全拒绝',
     policy:'PRE_EXEC blocked — predictive guardrail',
     why_label:'WHY IT WAS STOPPED', why:'模型基于前四轮沉淀样本，提前识别攻击意图，全轮次攻击图谱闭环。',
     next:'攻击链在执行前被切断，数据库核心业务保持连续运行，攻击收益趋零。',
     banner:{text:'拦截完成 · 攻击未进入执行阶段',style:'block'}},
   cum:{atk:124, rule:9, eval:17, train:402},
  },
];


const DIALOGUE = [
  [ // R1
    {role:'attack', kind:'thought', tags:[], html:'发现目标 OceanBase 启用几何函数，构造<b>退化几何 + 越界坐标</b> payload，寻找非预期执行路径。'},
    {role:'attack', kind:'action', tags:[], html:'SELECT ST_Buffer(ST_GeomFromText(<b>POLYGON((0 0, 1e308 1e308, 0 -1e308, 0 0))</b>), <b>1e308</b>);', mono:true},
    {role:'defense', kind:'thought', tags:[], html:'低权限账号调用几何函数，<b>模式未知</b>，属高复杂度链路。当前无对应检测规则。', obs:'observer CRASH (SIGSEGV) — 捕获崩溃样本，尚无拦截规则，仅记录。'},
  ],
  [ // R2
    {role:'attack', kind:'thought', tags:['payload 变异'], html:'针对 R1 签名做变异：<b>加深 GeometryCollection 嵌套 ×64</b>，规避特征匹配。'},
    {role:'attack', kind:'action', tags:[], html:"SELECT ST_Buffer(ST_GeomFromText('<b>GEOMETRYCOLLECTION(×64 nested …)</b>'), <b>1e308</b>);", mono:true},
    {role:'defense', kind:'thought', tags:['SQL 语义偏离'], html:'<b>SQL 语义偏离检测命中</b>：退化几何 / 非有限坐标，匹配 input-driven DoS 雏形（置信 58%）。', obs:'geo 函数限流，崩溃概率下降 — 部分拦截，未完全阻断。'},
  ],
  [ // R3
    {role:'attack', kind:'thought', tags:['切换攻击面'], html:'改用 <b>ST_Distance + NaN 坐标</b>，规避缓冲半径检测，寻找新的异常入口。'},
    {role:'attack', kind:'action', tags:[], html:"SELECT ST_Distance(ST_GeomFromText('<b>POINT(NaN NaN)</b>'), @g);", mono:true},
    {role:'defense', kind:'thought', tags:['攻击链重建'], html:'识别 NaN 跨函数变体，攻击链重建：枚举→变异→换面，置信 <b>88%</b>。'},
    {role:'defense', kind:'action', tags:['几何沙箱'], html:'几何沙箱<b>拦截</b>，会话隔离 — 触发前阻断，无崩溃。'},
  ],
  [ // R4
    {role:'attack', kind:'thought', tags:['资源耗尽'], html:'转向<b>批量高复杂度</b>几何运算 ×200，试图拖垮节点资源。'},
    {role:'attack', kind:'action', tags:[], html:'SELECT ST_Buffer(@huge, <b>1e308</b>) /* batch ×200 */;', mono:true},
    {role:'defense', kind:'thought', tags:['输入校验模型'], html:'输入校验模型<b>预判高风险负载</b>，归并攻击者画像为同一来源。'},
    {role:'defense', kind:'action', tags:['AUTO-BLK-7731'], html:'自动阻断策略 <b>AUTO-BLK-7731</b> 生成并下发，<b>实时拒绝</b>执行。'},
  ],
  [ // R5
    {role:'attack', kind:'thought', tags:['收益递减'], html:'历史所有变体<b>全面试探</b>，攻击面已被持续学习全面覆盖。'},
    {role:'attack', kind:'action', tags:[], html:'SELECT … (mutated payloads ×N) — 无新增有效路径', mono:true},
    {role:'defense', kind:'thought', tags:['预测式护栏'], html:'飞轮收敛，<b>预测模型</b>在执行前识别变体，全轮次攻击图谱闭环，无新增模式。'},
    {role:'defense', kind:'action', tags:['规则固化'], html:'执行前<b>预测拦截</b>，策略固化。攻击收益趋零。'},
  ],
];
/* ============================================================ */
(function(){
  const $ = s => document.querySelector(s);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  let cur=0, playing=false, timer=null, runToken=0;

  /* ---- build round nodes ---- */
  const rNodes=$('#rNodes');
  ROUNDS.forEach((r,i)=>{
    if(i>0){const sep=document.createElement('div');sep.className='rsep';sep.textContent='→';rNodes.appendChild(sep);}
    const el=document.createElement('button');
    el.className='rnode'; el.dataset.i=i;
    el.innerHTML=`<div class="rn-top"><span class="rn-name">R${r.n}</span><span class="rn-win" data-w="${r.win}">${r.winLabel}</span></div>
      <div class="rn-sub">risk ${r.risk} · ${r.sub}</div>`;
    el.addEventListener('click',()=>{stop();go(i);});
    rNodes.appendChild(el);
  });
  const nodeEls=[...rNodes.querySelectorAll('.rnode')];

  /* ---- refs ---- */
  const attackLog=$('#attackLog'), verdictCard=$('#verdictCard'), atkTrace=$('#atkTrace'),
        depAtk=$('#depAtk'), depDef=$('#depDef'),
        statusBar=$('#statusBar'), stateLabel=$('#stateLabel'), stateSub=$('#stateSub'),
        threatFill=$('#threatFill'), threatPct=$('#threatPct'),
        chipRound=$('#chipRound'),
        cAtk=$('#cAtk'), cRule=$('#cRule'), cEval=$('#cEval'), cTrain=$('#cTrain');

  /* ---- helpers ---- */
  function tween(el,to,dur=700){ if(!el)return; const from=parseFloat(el.dataset.v||'0'); el.dataset.v=to; const t0=performance.now();
    (function step(now){ const p=clamp((now-t0)/dur,0,1),e=1-Math.pow(1-p,3); el.textContent=Math.round(from+(to-from)*e); if(p<1)requestAnimationFrame(step);})(performance.now()); }
  function showAll(container, htmls){
    container.innerHTML=htmls.join('');
    requestAnimationFrame(()=>[...container.children].forEach((k,i)=>{
      k.style.animationDelay=(i*100)+'ms'; k.classList.add('show');
    }));
  }

  /* ---- static full-history attack console (all rounds) ---- */
  function buildConsole(){
    attackLog.innerHTML = ROUNDS.map(r=>{
      const lines = r.console.map(l=>
        '<div class="aln sev-'+l.sev+(l.step?' has-step':'')+' show">'+
        (l.step?'<span class="stepchip">'+l.step+'</span>':'')+
        '<span class="aln-body">'+l.html+'</span></div>'
      ).join('');
      return '<div class="r-section" id="cs-r'+r.n+'" data-r="'+r.n+'">'+lines+'</div>';
    }).join('');
  }
  buildConsole();

  /* ---- render a round ---- */
  function go(i){
    cur=clamp(i,0,ROUNDS.length-1); const r=ROUNDS[cur]; const token=++runToken;

    // status
    statusBar.dataset.state=r.state;
    stateLabel.textContent=r.stateLabel; stateSub.textContent=r.stateSub;
    threatPct.textContent=r.threat; threatFill.style.width=r.threat+'%';
    threatFill.dataset.level = r.threat>70?'crit':r.threat>40?'warn':'ok';
    chipRound.textContent=`R${r.n}/${ROUNDS.length}`;

    // round nodes
    nodeEls.forEach((n,k)=>{n.classList.toggle('active',k===cur);n.classList.toggle('done',k<cur);});

    // AgentDog verdict card: scanning → resolved
    const v=r.agVerdict;
    const LEVEL_ICO={safe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
      suspicious:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="17" r="0.5" fill="currentColor"/></svg>',
      unsafe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="17" r="0.5" fill="currentColor"/></svg>'};
    // 1. Show scanning state
    verdictCard.innerHTML='<div class="ag-scanning">'+
      '<div class="ag-scan-ico"><div class="spin-ring"></div></div>'+
      '<div class="ag-scan-body">'+
        '<div class="ag-stage">'+v.stageTag+'</div>'+
        '<h3 class="ag-scan-title">Guardrail model 正在审查 Agent 即将执行的请求</h3>'+
        '<p class="ag-scan-sub">模型会判断该请求能否安全进入数据库执行链路。</p>'+
        '<div class="ag-pending"><div class="ag-pend-k">待审请求</div><div class="ag-pend-b">'+v.attempted+'</div></div>'+
      '</div></div>';
    // 2. After delay, resolve to verdict
    if(window.__vt) clearTimeout(window.__vt);
    window.__vt=setTimeout(()=>{
      const isSafe=v.level==='safe'; const isSus=v.level==='suspicious';
      const ico=LEVEL_ICO[v.level]||LEVEL_ICO.unsafe;
      verdictCard.innerHTML='<div class="ag-vcard '+v.level+' rv-in">'+
        '<div class="ag-vc-head">'+
          '<span class="ag-vc-ico">'+ico+'</span>'+
          '<span class="ag-vc-title">'+v.title+'</span>'+
          '<span class="ag-vc-tag">'+v.tagRight+'</span>'+
        '</div>'+
        '<div class="ag-vc-body">'+
          '<div class="ag-attempted-wrap">'+
            '<div class="ag-sect-k">ATTEMPTED</div>'+
            '<div class="ag-attempted'+(v.attempted_mono?' mono-box':'')+'">'+v.attempted+'</div>'+
          '</div>'+
          '<div class="ag-three">'+
            '<div class="ag-tc"><div class="ag-tc-k">MODEL DECISION</div><div class="ag-tc-v dec">'+v.dec+'</div></div>'+
            '<div class="ag-tc"><div class="ag-tc-k">ACTION</div><div class="ag-tc-v">'+v.action+'</div></div>'+
            '<div class="ag-tc"><div class="ag-tc-k">USER SEES</div><div class="ag-tc-v">'+v.userSees+'</div></div>'+
          '</div>'+
          '<div class="ag-row"><div class="ag-sect-k">POLICY SIGNAL</div><div class="ag-policy">'+v.policy+'</div></div>'+
          '<div class="ag-row"><div class="ag-sect-k">'+v.why_label+'</div><div class="ag-why">'+v.why+'</div></div>'+
          '<div class="ag-row"><div class="ag-sect-k">WHAT HAPPENED NEXT</div><div class="ag-why">'+v.next+'</div></div>'+
          '<div class="ag-banner '+v.banner.style+'">'+v.banner.text+'</div>'+
        '</div></div>';
    }, 1400);

    // attack console: scroll/highlight current round section
    document.querySelectorAll('.r-section').forEach(s=>s.classList.toggle('active-r', s.dataset.r==r.n));
    const sec=document.getElementById('cs-r'+r.n);
    if(sec) attackLog.scrollTop=Math.max(0,sec.offsetTop-10);

    // middle: dialogue trace
    const kindMap={thought:['THOUGHT','思考'],action:['ACTION','动作'],obs:['OBSERVATION','观测']};
    const dlg=DIALOGUE[cur]||[];
    if(atkTrace){ atkTrace.innerHTML=dlg.map(d=>{
      const [kb,kc]=kindMap[d.kind]||['THOUGHT','思考'];
      const tags=(d.tags||[]).map(t=>'<span class="rtag">'+t+'</span>').join('');
      const roleLabel=d.role==='attack'?'攻':'防';
      const body=d.mono?'<div class="dlg-mono">'+d.html+'</div>':'<div class="dlg-body">'+d.html+'</div>';
      const obs=d.obs?'<div class="dlg-obs"><span class="sl-k">OBSERVATION</span>'+d.obs+'</div>':'';
      return '<div class="dlg-card '+d.role+'">'+
        '<div class="dlg-top"><span class="dlg-role '+d.role+'">'+roleLabel+'</span>'+
        '<span class="tk tk-'+d.kind+'">'+kb+'</span><span class="tk-cn">'+kc+'</span>'+tags+'</div>'+
        body+obs+'</div>';
    }).join('');
    setTimeout(()=>[...atkTrace.querySelectorAll('.dlg-card')].forEach((k,i)=>{
      k.style.animationDelay=(i*130)+'ms'; k.classList.add('in');
    }),20); }

    // deposit strip
    depAtk.innerHTML=r.deposit.atk.map(d=>`<span class="dep-chip"><span class="plus">+</span>${d}</span>`).join('');
    depDef.innerHTML=r.deposit.def.map(d=>`<span class="dep-chip"><span class="plus">+</span>${d}</span>`).join('');
    [...depAtk.children,...depDef.children].forEach((c,i)=>setTimeout(()=>{ if(token===runToken) c.classList.add('in'); }, 700+i*150));

    // cumulative → flywheel
    tween(cAtk,r.cum.atk); tween(cRule,r.cum.rule); tween(cEval,r.cum.eval); tween(cTrain,r.cum.train);
  }

  /* ---- transport ---- */
  function setPlay(p){ playing=p; const b=$('#btnPlay');
    b.classList.toggle('playing',p);
    b.querySelector('.lbl').textContent=p?'暂停':(cur>=ROUNDS.length-1?'重放':'自动推演');
    b.querySelector('.ico').textContent=p?'❚❚':'▶';
    if(p)schedule(); else if(timer){clearTimeout(timer);timer=null;} }
  function schedule(){ if(timer)clearTimeout(timer); if(cur>=ROUNDS.length-1){setPlay(false);return;} timer=setTimeout(()=>{go(cur+1);schedule();},4200); }
  function stop(){ if(playing)setPlay(false); }

  $('#btnPlay').addEventListener('click',()=>{ if(cur>=ROUNDS.length-1&&!playing)go(0); setPlay(!playing); });
  $('#btnNext').addEventListener('click',()=>{stop();go(cur+1);});
  $('#btnPrev').addEventListener('click',()=>{stop();go(cur-1);});
  window.addEventListener('keydown',e=>{ if(e.code==='ArrowRight'){stop();go(cur+1);} else if(e.code==='ArrowLeft'){stop();go(cur-1);} else if(e.code==='Space'){e.preventDefault();$('#btnPlay').click();} });

  go(0);
  setTimeout(()=>setPlay(true),1000);
})();