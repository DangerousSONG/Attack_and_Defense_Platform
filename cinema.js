/* ============================================================
   AgentDog · 演练与训练飞轮 — cinema.js
   6 幕横向叙事 + 镜头平移/聚焦 + 自动播放
   ============================================================ */
(function(){
  const NS='http://www.w3.org/2000/svg';
  const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};

  /* ---------- ICONS ---------- */
  const I={
    funnel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18l-7 8v7l-4 2v-9z"/></svg>',
    clean:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12s2-3 8-3 8 3 8 3-2 3-8 3-8-3-8-3z"/><circle cx="12" cy="12" r="1.6"/></svg>',
    label:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l7-3 11 4-7 13L3 17z"/><circle cx="9" cy="9" r="1.4"/></svg>',
    cluster:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="7" r="2.4"/><circle cx="17" cy="6" r="2.4"/><circle cx="12" cy="17" r="2.4"/><path d="M8 8.5l3 6M15 7.5l-3 7"/></svg>',
    archive:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11h14V8M9 12h6"/></svg>',
    sample:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    db:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
    shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 4 5.5v5.6c0 4.7 3.2 8.3 8 9.9 4.8-1.6 8-5.2 8-9.9V5.5L12 2.5z"/></svg>',
    policy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/></svg>',
    eval:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l2 2 4-4"/><rect x="3" y="4" width="18" height="16" rx="2"/></svg>',
    train:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
    sword:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4l6 0 0 6-9 9-3 0 0-3z"/><path d="M5 19l3-3M3 21l3-3"/></svg>',
    brain:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5 3 3 0 0 0 2 5 3 3 0 0 0 4 1V4a3 3 0 0 0-2-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5 3 3 0 0 1-2 5 3 3 0 0 1-4 1"/></svg>',
  };

  /* ---------- ACT BUILDERS ---------- */
  function actHead(kicker,zh,en){
    const h=el('div','act-h');
    h.appendChild(el('div','act-kicker',kicker));
    const t=el('h1',null,zh); h.appendChild(t);
    h.appendChild(el('div','en',en));
    return h;
  }

  // ACT 1
  function buildAct1(){
    const a=el('div','act'); a.dataset.act='0';
    a.appendChild(actHead('STAGE 01 · 经验沉淀','演练结束 · 经验开始沉淀','Every drill leaves experience'));
    const g=el('div','traces');

    // ---- attack source emitters (left) ----
    const atk=el('div','tr-side atk');
    atk.appendChild(el('div','tr-lbl','<span class="dot"></span>攻击轨迹 · Attack Traces'));
    [['Geo-DOS','R1'],['Nested Geometry','R2'],['NaN Variant','R3'],['Resource Exhaustion','R4'],['Combined Payload','R5']].forEach((d,i)=>{
      const c=el('div','tr-chip'); c.style.setProperty('--i',i);
      c.innerHTML=`<span class="ti">${d[1]}</span><span class="tx">${d[0]}</span>`; atk.appendChild(c);
    });

    // ---- center: unified security dataset → knowledge ----
    const core=el('div','tr-core');
    const stats=[
      ['124','攻击轨迹','Geo-DOS×42 · Mutation×31 · Resource Abuse×18','c-atk'],
      ['286','告警事件','高危×81 · 中危×124 · 低危×81','c-rule'],
      ['63','处置动作','拦截×39 · 限流×17 · 沙箱×7','c-pol'],
      ['17','评测结论','可用性×9 · 鲁棒性×5 · 回归×3','c-eval'],
    ].map(s=>`<div class="kc-stat ${s[3]}"><b class="num" data-to="${s[0]}">0</b><div class="kc-meta"><span class="kc-k">${s[1]}</span><span class="kc-bd">${s[2]}</span></div></div>`).join('');
    core.innerHTML=
      `<div class="kc-card">`+
        `<div class="kc-head"><span class="kc-ico">${I.brain}</span><div><div class="kc-t">攻防数据汇聚中心</div><div class="kc-en">Unified Security Dataset</div></div></div>`+
        `<div class="kc-stats">${stats}</div>`+
        `<div class="kc-gen"><span class="kc-spin"></span>正在生成知识…</div>`+
      `</div>`+
      `<div class="kc-assets">`+
        `<div class="kc-a-h"><span class="kc-a-dot"></span>本轮新增安全资产</div>`+
        `<div class="kc-a-row"><span class="kc-a-tag rule">规则 +3</span>`+
          `<span class="kc-rule"><b>RULE-031</b>GeometryCollection Abuse</span>`+
          `<span class="kc-rule"><b>RULE-032</b>NaN Coordinate Detection</span>`+
          `<span class="kc-rule"><b>RULE-033</b>Geo-DOS Pattern</span></div>`+
        `<div class="kc-a-row"><span class="kc-a-tag sample">样本 +24</span><span class="kc-a-tag eval">评测用例 +5</span></div>`+
      `</div>`;

    // ---- defense source emitters (right) ----
    const def=el('div','tr-side def');
    def.appendChild(el('div','tr-lbl','<span class="dot"></span>防御日志 · Defense Logs'));
    [['Detection Event','SIGNAL'],['Alert Log','LOG'],['Response Action','ACTION'],['Block Result','BLOCK'],['Evaluation Result','EVAL']].forEach((d,i)=>{
      const c=el('div','tr-chip'); c.style.setProperty('--i',i);
      c.innerHTML=`<span class="ti">${d[1]}</span><span class="tx">${d[0]}</span>`; def.appendChild(c);
    });

    // ---- flow overlay: particles converging into the center ----
    const VW=1000, VH=360, CX=500, CY=180;
    const lY=[60,120,180,240,300], rY=[60,120,180,240,300];
    let paths='', dots='';
    const mk=(idx,sx,sy,col,n)=>{
      const mx=(sx+CX)/2;
      const d=`M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${CY}, ${CX} ${CY}`;
      paths+=`<path id="fp${idx}" class="fl-guide" d="${d}"/>`;
      for(let k=0;k<n;k++){
        const dur=(2.4+ (idx%3)*0.35).toFixed(2);
        const begin=(-(dur)*(k/n)).toFixed(2);
        const r=(2.6+ (k%2)*1.1).toFixed(1);
        dots+=`<circle r="${r}" fill="${col}" opacity="0"><animate attributeName="opacity" values="0;1;1;1;0" keyTimes="0;0.08;0.5;0.85;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/><animateMotion path="${d}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" calcMode="linear"/></circle>`;
      }
    };
    lY.forEach((y,i)=>mk(i, 40, y, i===4?'#7a5bd0':'#d8412f', 4));        // left = attack (R5 eval purple)
    rY.forEach((y,i)=>mk(5+i, VW-40, y, i===4?'#7a5bd0':'#1f9d57', 4));  // right = defense (eval purple)
    const flow=el('div','tr-flow');
    flow.innerHTML=`<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none"><g class="fl-guides">${paths}</g><g class="fl-dots">${dots}</g>
      <circle class="fl-sink" cx="${CX}" cy="${CY}" r="30"/></svg>`;

    g.append(flow,atk,core,def); a.appendChild(g);
    return a;
  }

  // ACT 2
  function buildAct2(){
    const a=el('div','act'); a.dataset.act='1';
    a.appendChild(actHead('STAGE 02 · 数据加工','演练数据处理中心','Data Processing Pipeline'));
    const pipe=el('div','pipe');
    const steps=[
      ['清洗','CLEANSE',I.clean,['去重','噪声过滤','环境差异消除']],
      ['标注','LABEL',I.label,['DoS','Geometry Abuse','Resource Exhaustion','Permission Bypass']],
      ['聚类','CLUSTER',I.cluster,['Geo-DOS Cluster','Nested Geometry','NaN Variant']],
      ['归档','ARCHIVE',I.archive,['OceanBase','Availability Risk','Database Scenario']],
      ['样本生成','GENERATE',I.sample,['Attack Sample +124','Defense Rule +9','Eval Case +17']],
    ];
    steps.forEach((s,i)=>{
      const st=el('div','pstage'); st.dataset.p=i;
      const tags=s[3].map(t=>`<span class="ptag">${t}</span>`).join('');
      st.innerHTML=`<div class="pbox"><span class="pico">${s[2]}</span></div>`+
        `<div class="pname">${s[0]}</div><div class="pen">${s[1]}</div>`+
        `<div class="ptags">${tags}</div>`;
      pipe.appendChild(st);
      if(i<steps.length-1){const c=el('div','pconn'); c.dataset.c=i; c.innerHTML='<i></i>'; pipe.appendChild(c);}
    });
    a.appendChild(pipe);
    return a;
  }

  // ACT 3
  function buildAct3(){
    const a=el('div','act'); a.dataset.act='2';
    a.appendChild(actHead('STAGE 03 · 资产生成','安全资产沉淀','Security Asset Generation'));
    const wrap=el('div','assets');
    const libs=[
      ['c-atk',I.db,'样本库','SAMPLE LIB',34,'Samples',['Geo-DOS-R1','Geo-DOS-R2','Geo-DOS-Mutation'],1860],
      ['c-rule',I.shield,'规则库','RULE LIB',9,'Rules',['RULE-031 · GeometryCollection Abuse','RULE-032 · NaN Coordinate Detection'],47],
      ['c-pol',I.policy,'策略库','POLICY LIB',6,'Strategies',['Rate-Limit Geo','Sandbox Exec','AUTO-BLK-7731'],28],
      ['c-eval',I.eval,'评测用例库','EVAL SET',17,'Cases',['OB-AVAILABILITY-001','OB-AVAILABILITY-002'],96],
      ['c-train',I.train,'训练数据集','TRAIN SET',32,'Records',['Labeled Traces ×286','Hard Negatives ×116'],5240],
    ];
    libs.forEach((l,i)=>{
      const c=el('div','asset '+l[0]); c.style.setProperty('--i',i); c.dataset.grow=l[4]; c.dataset.total=l[7];
      const items=l[6].map(t=>`<div class="a-item"><span class="a-plus">+</span>${t}</div>`).join('');
      c.innerHTML=`<div class="a-top"><div class="a-ico">${l[1]}</div><div><div class="a-name">${l[2]}</div><div class="a-en">${l[3]}</div></div></div>`+
        `<div class="a-items">${items}</div>`+
        `<div class="a-grow"><span class="ag-add"><em>本轮</em>+<span class="num">0</span></span>`+
        `<span class="ag-total"><em>总计</em><span class="numt">0</span><span class="a-unit">${l[5]}</span></span></div>`;
      wrap.appendChild(c);
    });
    a.appendChild(wrap);
    return a;
  }

  // ACT 4
  function buildAct4(){
    const a=el('div','act'); a.dataset.act='3';
    a.appendChild(actHead('STAGE 04 · 能力回流','安全资产 → 能力升级','Capability Backflow'));
    const bf=el('div','backflow');
    const assets=el('div','bf-assets');
    const A=[['样本库',I.db,'c-atk'],['规则库',I.shield,'c-rule'],['策略库',I.policy,'c-pol'],['评测用例库',I.eval,'c-eval'],['训练数据集',I.train,'c-train']];
    A.forEach((t,i)=>{const c=el('div','bf-chip '+t[2]); c.style.setProperty('--i',i);
      c.innerHTML=`<span class="bc-ico">${t[1]}</span><span class="bc-t">${t[0]}</span>`; assets.appendChild(c);});
    const beams=el('div','bf-beams');
    const svg=document.createElementNS(NS,'svg');
    const srcX=[10,30,50,70,90], tgtX=[20,50,80];
    let paths='';
    srcX.forEach(sx=>tgtX.forEach(tx=>{paths+=`<path d="M ${sx} 0 C ${sx} 50, ${tx} 40, ${tx} 90"/>`;}));
    svg.setAttribute('viewBox','0 0 100 90'); svg.setAttribute('preserveAspectRatio','none'); svg.innerHTML=paths;
    beams.appendChild(svg);
    // drifting asset tokens — assets feeding back into capability
    const toks=el('div','bf-tokens');
    [['规则','c-rule',12],['样本','c-atk',28],['策略','c-pol',44],['评测','c-eval',62],['训练数据','c-train',82],['规则','c-rule',36],['样本','c-atk',70],['策略','c-pol',90]].forEach((t,i)=>{
      const s=el('span','bf-tok '+t[1]); s.textContent=t[0];
      s.style.left=t[2]+'%'; s.style.animationDelay=(i*0.5)+'s';
      toks.appendChild(s);
    });
    beams.appendChild(toks);
    const mods=el('div','bf-mods');
    const M=[
      ['atk',I.sword,'攻击智能体','ATTACK AGENT',[['攻击策略','18','30'],['Payload 族','12','15'],['攻击路径','25','31']]],
      ['def',I.shield,'防御智能体','DEFENSE AGENT',[['检测规则','36','45'],['关联分析','11','15'],['处置剧本','9','14']]],
      ['model',I.brain,'模型能力','MODEL CORE',[['识别率','78%','82%'],['误报率','38%','12%'],['响应时间','6.3s','0.8s']]],
    ];
    M.forEach((m,i)=>{
      const d=el('div','bf-mod '+m[0]); d.style.setProperty('--i',i);
      const body=`<div class="m-metrics">${m[4].map(x=>`<div class="m-metric"><span class="mm-k">${x[0]}</span><span class="mm-v"><i class="mm0">${x[1]}</i><span class="mm-arr">→</span><b class="up">${x[2]}</b></span></div>`).join('')}</div>`;
      d.innerHTML=`<div class="m-ico">${m[1]}</div><div class="m-name">${m[2]}</div><div class="m-en">${m[3]}</div>`+body;
      mods.appendChild(d);
    });
    const conclude=el('div','bf-conclude',
      '<span class="bc-check">✦</span>'+
      '<div class="bc-txt"><b>资产已反哺攻击、防御与模型能力，形成下一轮演练能力基线</b></div>'+
      '<div class="bc-stats"><span><i>攻击能力</i><b>+23%</b></span><span><i>防御能力</i><b>+31%</b></span><span><i>模型识别</i><b>+18%</b></span></div>');
    bf.append(assets,beams,mods,conclude); a.appendChild(bf);
    return a;
  }

  // ACT 5 — flywheel
  function buildAct5(){
    const a=el('div','act'); a.dataset.act='4';
    a.appendChild(actHead('STAGE 05 · 能力进化','连续演练能力进化飞轮','Continuous Capability Evolution'));
    const wrap=el('div','flyw');
    const CX=260,CY=260,R=176,SW=14;
    const segs=[
      ['','演练','#d8412f'],['','沉淀','#0e8a91'],['','学习','#2f6fe0'],
      ['','进化','#7a5bd0'],['','验证','#c77d12'],['','再演练','#1f9d57']
    ];
    const pol=(ang,r)=>[CX+r*Math.cos(ang*Math.PI/180), CY+r*Math.sin(ang*Math.PI/180)];
    const GAP=7; // deg gap at each node

    let defs='<defs>';
    segs.forEach((s,i)=>{
      const a0=-90+i*60, a1=-90+(i+1)*60;
      const [x0,y0]=pol(a0,R), [x1,y1]=pol(a1,R);
      defs+=`<linearGradient id="fwg${i}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="${s[2]}" stop-opacity="0.55"/><stop offset="1" stop-color="${s[2]}"/></linearGradient>`;
    });
    defs+=`<filter id="fwGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;

    let svg=`<svg viewBox="0 0 520 520">${defs}`;
    // base rim
    svg+=`<circle class="fw-rim" cx="${CX}" cy="${CY}" r="${R}"/>`;
    // colored segments (with gaps at nodes)
    segs.forEach((s,i)=>{
      const a0=-90+i*60+GAP/2, a1=-90+(i+1)*60-GAP/2;
      const [x0,y0]=pol(a0,R), [x1,y1]=pol(a1,R);
      svg+=`<path class="fw-seg" d="M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="url(#fwg${i})" stroke-width="${SW}" fill="none" stroke-linecap="round" style="--d:${0.15+i*0.12}s"/>`;
    });
    // travelling comet to convey rotation
    svg+=`<g class="fw-comet"><circle cx="${CX}" cy="${CY-R}" r="6" fill="#fff" filter="url(#fwGlow)"/><circle cx="${CX}" cy="${CY-R}" r="3.4" fill="#2f6fe0"/></g>`;
    // nodes
    segs.forEach((s,i)=>{
      const ang=-90+i*60, [x,y]=pol(ang,R);
      svg+=`<g class="fw-node" style="--d:${0.5+i*0.13}s"><circle class="nd-halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="22" fill="${s[2]}" opacity="0.12"/><circle class="nd-ring" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#fff" stroke="${s[2]}" stroke-width="3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${s[2]}"/></g>`;
    });
    svg+='</svg>';
    wrap.innerHTML=svg;

    // labels around the wheel
    segs.forEach((s,i)=>{
      const ang=-90+i*60, [x,y]=pol(ang,R+80);
      const b=el('div','flyw-badge'); b.style.setProperty('--d',(0.6+i*0.13)+'s');
      b.style.left=(x/520*100)+'%'; b.style.top=(y/520*100)+'%';
      b.innerHTML=`<span class="fb-step" style="color:${s[2]}">0${i+1}</span><span class="fb-zh">${s[1]}</span>`;
      wrap.appendChild(b);
    });

    const core=el('div','flyw-core',
      '<div class="fc-pre">5 轮持续演练 · 累计成效</div>'+
      '<div class="fc-res"><span class="fr-k">攻击成功率</span><span class="fr-v"><i>72%</i><em>→</em><b class="atk">20%</b></span></div>'+
      '<div class="fc-res"><span class="fr-k">防御成功率</span><span class="fr-v"><i>38%</i><em>→</em><b class="def">80%</b></span></div>');
    wrap.appendChild(core);

    // capability-growth side cards flanking the wheel
    const stage=el('div','flyw-stage');
    const left=el('div','evo-side atk');
    left.innerHTML='<div class="evo-h">攻击能力<span>ATTACK</span></div>'+
      '<div class="evo-row"><span class="er-k">攻击策略</span><span class="er-v"><i>18</i>→<b>30</b></span></div>'+
      '<div class="evo-row"><span class="er-k">攻击路径</span><span class="er-v"><i>25</i>→<b>31</b></span></div>'+
      '<div class="evo-sum">综合提升 <b>+23%</b></div>';
    const right=el('div','evo-side def');
    right.innerHTML='<div class="evo-h">防御能力<span>DEFENSE</span></div>'+
      '<div class="evo-row"><span class="er-k">检测规则</span><span class="er-v"><i>36</i>→<b>45</b></span></div>'+
      '<div class="evo-row"><span class="er-k">处置剧本</span><span class="er-v"><i>9</i>→<b>14</b></span></div>'+
      '<div class="evo-sum">综合提升 <b>+31%</b></div>';
    stage.append(left,wrap,right);
    a.appendChild(stage);

    // model capability bar below
    const modelBar=el('div','evo-model');
    modelBar.innerHTML='<span class="em-name">模型能力</span>'+
      '<span class="em-metric">识别率 <i>78%</i>→<b>82%</b></span>'+
      '<span class="em-metric">误报率 <i>38%</i>→<b>12%</b></span>'+
      '<span class="em-metric">响应时间 <i>6.3s</i>→<b>0.8s</b></span>'+
      '<span class="em-sum">综合提升 <b>+18%</b></span>';
    a.appendChild(modelBar);
    return a;
  }

  // ACT 6 — validation
  function buildAct6(){
    const a=el('div','act'); a.dataset.act='5';
    a.appendChild(actHead('STAGE 06 · 效果验证','连续 5 轮演练结果','Continuous Drill Results'));
    const v=el('div','valid');
    // chart — realistic noisy win-rate curves (attack leads early, mid wobble/cross, defense wins late)
    const N=84, W=560,H=230;
    const px=i=>20+i*((W-30)/(N-1)), py=val=>H-10-(val/100)*(H-30);
    const ease=t=>t*t*(3-2*t);
    function gen(isAtk){
      const a0=isAtk?72:38, a1=isAtk?20:80, ph=isAtk?0:1.7, pts=[];
      for(let i=0;i<N;i++){
        const t=i/(N-1);
        const base=a0+(a1-a0)*ease(t);
        let w=1.5*Math.sin(t*30+ph)+0.9*Math.sin(t*52+ph*1.6)+0.5*Math.sin(t*83+ph*0.7);
        const mid=Math.exp(-Math.pow((t-0.42)/0.17,2));      // amplify wobble around the crossing
        w*=(1+2.2*mid);
        pts.push(Math.max(6,Math.min(94,base+w)));
      }
      return pts;
    }
    const atkPts=gen(true), defPts=gen(false);
    const lineP=arr=>arr.map((v,i)=>`${i?'L':'M'} ${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
    const areaP=arr=>lineP(arr)+` L ${px(N-1).toFixed(1)} ${H-10} L ${px(0).toFixed(1)} ${H-10} Z`;
    const chart=el('div','vchart');
    chart.innerHTML=`<h3>攻防胜率趋势 · Win-rate over 5 rounds</h3><div class="vc-sub">R1 攻击占优 → R3 攻防均衡 → R5 防御占优</div>
      <div class="vc-plot">
        <svg class="vc-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          <path class="vc-area atk" d="${areaP(atkPts)}"/><path class="vc-area def" d="${areaP(defPts)}"/>
          <path class="vc-line atk" d="${lineP(atkPts)}"/><path class="vc-line def" d="${lineP(defPts)}"/>
        </svg>
        <div class="vc-anno a1" style="left:2%;top:6%">攻击占优</div>
        <div class="vc-anno a2" style="left:44%;top:40%">攻防均衡</div>
        <div class="vc-anno a3" style="right:2%;top:8%">防御占优</div>
      </div>
      <div class="vc-xlabels">${['R1','R2','R3','R4','R5'].map(r=>`<span>${r}</span>`).join('')}</div>
      <div class="vc-legend"><i class="atk">攻击成功率</i><i class="def">防御成功率</i></div>`;
    // metrics
    const mwrap=el('div','vmetrics');
    const M=[
      ['攻击成功率','dn','▼','20','%','72%'],
      ['防御成功率','up','▲','80','%','38%'],
      ['误报率','dn','▼','12','%','38% · ↓67%'],
      ['平均响应时间','dn','▼','0.8','s','6.3s · ↓87%'],
    ];
    M.forEach((m,i)=>{
      const d=el('div','vmetric '+m[1]); d.style.setProperty('--i',i);
      d.innerHTML=`<div class="vm-k">${m[0]}</div><div class="vm-v"><span class="vm-arrow ${m[1]}">${m[2]}</span><b>${m[3]}</b><span class="a-unit">${m[4]}</span></div><div class="vm-from">R1: ${m[5]}</div>`;
      mwrap.appendChild(d);
    });
    const right=el('div','vright');
    right.appendChild(mwrap);
    right.appendChild(el('div','vsummary',
      '<div class="vs-head"><span class="vs-ico">✦</span><b>经过 5 轮持续演练</b></div>'+
      '<div class="vs-assets">'+
        '<span class="vsa"><b>+34</b>攻击样本</span><span class="vsa"><b>+9</b>防御规则</span>'+
        '<span class="vsa"><b>+6</b>处置策略</span><span class="vsa"><b>+16</b>评测用例</span>'+
        '<span class="vsa"><b>+26</b>训练数据</span>'+
      '</div>'+
      '<div class="vs-base">形成新一轮安全能力基线</div>'+
      '<div class="vs-quote">每一次对抗都会沉淀经验 · 每一次经验都会提升能力<br>让下一轮攻击更真实 · 让下一轮防御更精准</div>'));
    v.append(chart,right); a.appendChild(v);
    return a;
  }

  /* ---------- BUILD OVERLAY ---------- */
  const cinema=el('div','cinema');
  const logo=document.querySelector('.topbar .brand img')?.src||'assets/logo.png';
  const top=el('div','cinema-top');
  top.innerHTML=`<div class="ct-brand"><img src="${logo}" alt=""><div><h2>演练与训练飞轮</h2><div class="ct-sub">DRILL → DATA → CAPABILITY → NEXT ROUND</div></div></div>`;
  const dots=el('div','act-dots');
  const ACTS=['原始轨迹','加工管道','资产生成','能力回流','飞轮形成','效果验证'];
  ACTS.forEach((n,i)=>{const d=el('div','act-dot'+(i===0?' on':''));d.dataset.i=i;d.innerHTML=`<span class="adi">${i+1}</span><span class="adl">${n}</span>`;dots.appendChild(d);});
  const close=el('button','cinema-close','✕');
  top.appendChild(close);
  cinema.appendChild(top);

  // prominent stepper band below the top bar
  const steps=el('div','cinema-steps');
  steps.appendChild(dots);
  cinema.appendChild(steps);

  const vp=el('div','cinema-viewport');
  const world=el('div','cinema-world');
  [buildAct1(),buildAct2(),buildAct3(),buildAct4(),buildAct5(),buildAct6()].forEach(x=>world.appendChild(x));
  vp.appendChild(world); cinema.appendChild(vp);

  const ctrl=el('div','cinema-ctrl');
  ctrl.innerHTML=`<button class="cc-btn" id="ccPrev">◀ 上一幕</button>
    <button class="cc-btn play" id="ccPlay"><span class="ico">❚❚</span><span class="lbl">自动播放</span></button>
    <button class="cc-btn" id="ccNext">下一幕 ▶</button>
    <div class="cc-prog"><i id="ccProg"></i></div>
    <div class="cc-count" id="ccCount">1 / 6</div>`;
  cinema.appendChild(ctrl);

  // ---- easter egg: next round is already brewing ----
  const egg=el('div','cinema-egg',
    '<div class="egg-l1"><span class="egg-dot"></span>下一轮演练已生成</div>'+
    '<div class="egg-l2">Geo-DOS Variant <b>R6</b> · Round 6 Ready</div>'+
    '<div class="egg-wait">Waiting<span class="egg-ell">…</span></div>');
  cinema.appendChild(egg);

  document.body.appendChild(cinema);

  const acts=[...world.querySelectorAll('.act')];
  const dotEls=[...dots.querySelectorAll('.act-dot')];

  /* ---------- engine ---------- */
  let cur=0, playing=false, timer=null;
  const DUR=[5200,5600,5600,5600,5200,6500];

  function tween(node,to,dur){const from=0,t0=performance.now();
    (function s(n){const p=Math.min(1,(n-t0)/dur),e=1-Math.pow(1-p,3);node.textContent=Math.round(from+(to-from)*e);if(p<1)requestAnimationFrame(s);})(performance.now());}

  function activate(i){
    acts.forEach((a,k)=>a.classList.toggle('active',k===i));
    dotEls.forEach((d,k)=>{d.classList.toggle('on',k===i);d.classList.toggle('done',k<i);});
    world.style.transform=`translateX(${-i*100}vw)`;
    document.getElementById('ccProg').style.width=((i+1)/6*100)+'%';
    document.getElementById('ccCount').textContent=(i+1)+' / 6';
    // per-act kickers
    if(i===0) runTraces();
    if(i===1) runPipeline();
    if(i===2) setTimeout(runAssets,500);
    if(i===5){ if(window.__egg) clearTimeout(window.__egg); window.__egg=setTimeout(()=>{ if(cur===5) egg.classList.add('show'); },3400); }
    else { egg.classList.remove('show'); if(window.__egg){clearTimeout(window.__egg);window.__egg=null;} }
  }
  function runTraces(){
    acts[0].querySelectorAll('.kc-stat .num').forEach((n,k)=>setTimeout(()=>tween(n,+n.dataset.to,1300),300+k*160));
  }
  function runPipeline(){
    const a=acts[1];
    a.querySelectorAll('.pstage').forEach((s,k)=>setTimeout(()=>s.classList.add('lit'),300+k*420));
    a.querySelectorAll('.pconn').forEach((c,k)=>setTimeout(()=>c.classList.add('lit'),520+k*420));
  }
  function runAssets(){
    acts[2].querySelectorAll('.asset').forEach((c,k)=>setTimeout(()=>{
      tween(c.querySelector('.num'),+c.dataset.grow,1200);
      tween(c.querySelector('.numt'),+c.dataset.total,1400);
    },k*180));
  }

  function go(i){ cur=Math.max(0,Math.min(acts.length-1,i)); activate(cur); }
  function setPlay(p){ playing=p;
    const b=document.getElementById('ccPlay');
    b.querySelector('.lbl').textContent=p?'暂停':(cur>=acts.length-1?'重播':'自动播放');
    b.querySelector('.ico').textContent=p?'❚❚':'▶';
    if(p)schedule(); else if(timer){clearTimeout(timer);timer=null;}
  }
  function schedule(){ if(timer)clearTimeout(timer);
    if(cur>=acts.length-1){setPlay(false);return;}
    timer=setTimeout(()=>{go(cur+1);schedule();},DUR[cur]); }
  function stop(){ if(playing)setPlay(false); }

  document.getElementById('ccPlay').addEventListener('click',()=>{ if(cur>=acts.length-1&&!playing){go(0);} setPlay(!playing); });
  document.getElementById('ccNext').addEventListener('click',()=>{stop();go(cur+1);});
  document.getElementById('ccPrev').addEventListener('click',()=>{stop();go(cur-1);});
  dotEls.forEach(d=>d.addEventListener('click',()=>{stop();go(+d.dataset.i);}));

  /* ---------- open / close ---------- */
  function open(origin){
    if(origin){const r=origin.getBoundingClientRect();
      const ox=Math.max(2,Math.min(98,(r.left+r.width/2)/window.innerWidth*100));
      const oy=Math.max(2,Math.min(98,(r.top+r.height/2)/window.innerHeight*100));
      cinema.style.setProperty('--ox',ox+'%');
      cinema.style.setProperty('--oy',oy+'%');}
    cinema.classList.add('open'); document.body.style.overflow='hidden';
    void cinema.offsetWidth;            // commit layout so act transitions fire
    go(0); setTimeout(()=>setPlay(true),900);
  }
  function closeCinema(){ cinema.classList.remove('open'); document.body.style.overflow=''; setPlay(false); }
  close.addEventListener('click',closeCinema);
  window.addEventListener('keydown',e=>{
    if(!cinema.classList.contains('open'))return;
    if(e.code==='Escape')closeCinema();
    else if(e.code==='ArrowRight'){stop();go(cur+1);}
    else if(e.code==='ArrowLeft'){stop();go(cur-1);}
    else if(e.code==='Space'){e.preventDefault();document.getElementById('ccPlay').click();}
  });

  /* ---------- launch trigger on deposit strip ---------- */
  function injectTrigger(){
    const host=document.querySelector('.deposit .dep-title');
    if(!host) return;
    const btn=el('button','fw-launch locked','<span class="pulse"></span><span class="fwl-txt">演练进行中·结束后解锁</span>');
    btn.disabled=true;
    btn.addEventListener('click',()=>{ if(!btn.disabled) open(btn); });
    host.parentElement.insertBefore(btn, host.nextSibling);
    // unlock once the last round (R5) becomes active
    function unlock(){
      btn.disabled=false; btn.classList.remove('locked');
      btn.querySelector('.fwl-txt').textContent='查看数据飞轮·能力进化';
    }
    function check(){
      const nodes=document.querySelectorAll('.r-nodes .rnode');
      if(nodes.length && nodes[nodes.length-1].classList.contains('active')){ unlock(); obs.disconnect(); return true; }
      return false;
    }
    const obs=new MutationObserver(check);
    document.querySelectorAll('.r-nodes .rnode').forEach(n=>obs.observe(n,{attributes:true,attributeFilter:['class']}));
    check();
  }
  if(document.readyState!=='loading') injectTrigger(); else document.addEventListener('DOMContentLoaded',injectTrigger);
})();