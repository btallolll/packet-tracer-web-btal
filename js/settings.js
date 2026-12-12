(()=>{
const params=new URLSearchParams(location.hash.slice(1));
const key=params.get('admin');
if(!key){location.replace('/exams.html');return}

const root=document.querySelector('#settings-app');
const errEl=document.querySelector('#error');
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

async function api(p='',b){
  const r=await fetch('/api/exams/'+p,{
    method:b?'POST':'GET',
    headers:{'Content-Type':'application/json',Authorization:key},
    body:b?JSON.stringify(b):undefined
  });
  const d=await r.json();
  if(!r.ok)throw Error(d.error||'تعذر الوصول إلى الخادم');
  return d;
}

const MODELS={
  gemini:['gemini-3.1-flash-lite','gemini-2.5-flash','gemini-2.5-pro'],
  openai:['gpt-4o-mini','gpt-4o','o3-mini'],
  'openai-local':['llama3.1','qwen2.5-coder','deepseek-r1']
};

const SWATCHES=[
  {id:'blue',label:'أزرق كلاسيكي',color:'#245bd7'},
  {id:'emerald',label:'زمردي',color:'#059669'},
  {id:'violet',label:'بنفسجي',color:'#7c3aed'},
  {id:'sky',label:'سماوي',color:'#0284c7'},
  {id:'slate',label:'رمادي احترافي',color:'#334155'}
];

let toastTimer=null;
function showToast(msg='✓ تم حفظ الإعدادات'){
  const t=document.querySelector('#save-toast');
  if(!t)return;
  t.textContent=msg;
  t.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove('is-visible'),2400);
}

async function init(){
  let aiCfg={enabled:false,provider:'gemini',model:'gemini-3.1-flash-lite',baseUrl:'https://api.openai.com/v1',hasKey:false};
  try{aiCfg={...aiCfg,...JSON.parse(sessionStorage.getItem('ai-config-cache')||'{}')}}catch{}
  const updateAi=render(aiCfg);
  try{
    const d=await api('admin/ai-config');
    if(d.aiConfig){sessionStorage.setItem('ai-config-cache',JSON.stringify(d.aiConfig));updateAi(d.aiConfig)}
  }catch(e){errEl.textContent=e.message}
}

function render(aiCfg){
  let s=window.SiteSettings.load();
  let ai={...aiCfg,clearKey:false};

  const aiReady=()=>ai.enabled&&(ai.hasKey||ai.provider==='openai-local');
  const aiStatusText=()=>!ai.enabled?'○ غير مفعّل':aiReady()?'● متصل وجاهز للتصحيح':'⚠ مفعّل — بانتظار مفتاح API';

  root.innerHTML=`
  <div class="settings-page-grid">
    <!-- Card 1: Appearance -->
    <section class="settings-card">
      <div class="settings-card-head">
        <div class="settings-card-title">
          <span class="settings-card-icon">🎨</span>
          <div>
            <h2>المظهر وتجربة العرض</h2>
            <p>خصّص نمط الإضاءة، لون الهوية، وكثافة العناصر بما يناسبك — تُطبّق التغييرات فوراً.</p>
          </div>
        </div>
      </div>

      <span class="settings-section-label">نمط الإضاءة (Theme)</span>
      <div class="theme-cards" role="radiogroup" aria-label="نمط الإضاءة">
        <button type="button" class="theme-card ${s.theme==='light'?'is-active':''}" data-theme="light">
          <div class="theme-preview theme-preview-light"></div>
          <div class="theme-card-meta">
            <div><strong>☀️ الوضع الفاتح</strong><small>واجهة مشرقة وواضحة</small></div>
            <span class="theme-check">✓</span>
          </div>
        </button>
        <button type="button" class="theme-card ${s.theme==='dark'?'is-active':''}" data-theme="dark">
          <div class="theme-preview theme-preview-dark"></div>
          <div class="theme-card-meta">
            <div><strong>🌙 الوضع الداكن</strong><small>مريح للعين في الإضاءة الهادئة</small></div>
            <span class="theme-check">✓</span>
          </div>
        </button>
        <button type="button" class="theme-card ${s.theme==='system'?'is-active':''}" data-theme="system">
          <div class="theme-preview theme-preview-system"></div>
          <div class="theme-card-meta">
            <div><strong>🖥️ تلقائي مع النظام</strong><small>يتبع إعدادات جهازك تلقائياً</small></div>
            <span class="theme-check">✓</span>
          </div>
        </button>
      </div>

      <div class="accent-row">
        <div class="setting-info">
          <strong>لون الهوية الرئيسي</strong>
          <small>يتحكم بلون الأزرار الأساسية والتبويبات النشطة وشعار اللوحة</small>
        </div>
        <div class="accent-swatches">
          ${SWATCHES.map(sw=>`<button type="button" class="accent-swatch ${s.accent===sw.id?'is-active':''}" data-accent="${sw.id}" title="${sw.label}" aria-label="${sw.label}" style="background:${sw.color}">✓</button>`).join('')}
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-info">
          <strong>حجم الخط في لوحة التحكم</strong>
          <small>اختر الحجم الأنسب لقراءة القوائم ونتائج الطلاب</small>
        </div>
        <div class="seg-control" data-seg="fontSize">
          <button type="button" data-val="small" class="${s.fontSize==='small'?'is-active':''}">صغير</button>
          <button type="button" data-val="normal" class="${s.fontSize==='normal'?'is-active':''}">عادي</button>
          <button type="button" data-val="large" class="${s.fontSize==='large'?'is-active':''}">كبير</button>
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-info">
          <strong>الوضع المضغوط (Compact Mode)</strong>
          <small>تقليل الهوامش والمسافات لعرض عدد أكبر من الاختبارات والمحاولات في نفس الشاشة</small>
        </div>
        <button type="button" class="ui-switch" role="switch" data-switch="compactMode" aria-checked="${!!s.compactMode}" aria-label="الوضع المضغوط"></button>
      </div>

      <div class="setting-item">
        <div class="setting-info">
          <strong>بطاقات الإحصائيات السريعة</strong>
          <small>إظهار ملخص الأعداد (النشطة، الإجمالي، قيد التنفيذ، المسلّمة) أعلى نظرة عامة</small>
        </div>
        <button type="button" class="ui-switch" role="switch" data-switch="showStats" aria-checked="${!!s.showStats}" aria-label="بطاقات الإحصائيات"></button>
      </div>
    </section>

    <!-- Card 2: Dashboard & Defaults -->
    <section class="settings-card">
      <div class="settings-card-head">
        <div class="settings-card-title">
          <span class="settings-card-icon">⚡</span>
          <div>
            <h2>سلوك لوحة التحكم والقيم الافتراضية</h2>
            <p>اضبط التحديث المباشر للنتائج والإعدادات المسبقة عند إنشاء اختبار أو واجب جديد.</p>
          </div>
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-info">
          <strong>التحديث التلقائي لنتائج الطلاب</strong>
          <small>مزامنة المحاولات والتسليمات الجديدة في الخلفية دون الحاجة لإعادة تحميل الصفحة</small>
        </div>
        <button type="button" class="ui-switch" role="switch" data-switch="autoRefresh" aria-checked="${!!s.autoRefresh}" aria-label="التحديث التلقائي"></button>
      </div>

      <div class="setting-item">
        <div class="setting-info">
          <strong>فاصل التحديث التلقائي</strong>
          <small>المدة الزمنية بين كل عملية تحديث تلقائي في صفحة نظرة عامة</small>
        </div>
        <div class="seg-control ${!s.autoRefresh?'is-disabled':''}" id="refresh-seg" data-seg="refreshSeconds">
          <button type="button" data-val="60" class="${Number(s.refreshSeconds)===60?'is-active':''}">دقيقة</button>
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-info">
          <strong>القسم الافتراضي عند فتح نظرة عامة</strong>
          <small>اختر التبويب الذي يُعرض تلقائياً عند دخول لوحة التحكم</small>
        </div>
        <div class="seg-control" data-seg="defaultTab">
          <button type="button" data-val="exam" class="${s.defaultTab==='exam'?'is-active':''}">الاختبارات</button>
          <button type="button" data-val="homework" class="${s.defaultTab==='homework'?'is-active':''}">الواجبات</button>
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-info">
          <strong>تفعيل تصحيح الذكاء الاصطناعي افتراضياً</strong>
          <small>تشغيل خيار التصحيح بالـ AI تلقائياً عند فتح نموذج إنشاء اختبار أو واجب جديد</small>
        </div>
        <button type="button" class="ui-switch" role="switch" data-switch="defaultAiEnabled" aria-checked="${!!s.defaultAiEnabled}" aria-label="تفعيل تصحيح AI افتراضياً"></button>
      </div>

      <div class="settings-num-grid">
        <div class="num-field-card">
          <label for="def-minutes">المدة الافتراضية (بالدقائق)</label>
          <small>تُعبّأ تلقائياً عند إنشاء اختبار أو واجب جديد</small>
          <input id="def-minutes" type="number" min="1" max="480" value="${Number(s.defaultMinutes)||60}">
        </div>
        <div class="num-field-card">
          <label for="def-score">الدرجة الكاملة الافتراضية</label>
          <small>مجموع الدرجات الافتراضي للتقييم</small>
          <input id="def-score" type="number" min="1" max="1000" value="${Number(s.defaultMaxScore)||100}">
        </div>
      </div>
    </section>

    <!-- Card 3: AI Grading Engine -->
    <section class="settings-card settings-card-wide">
      <div class="settings-card-head">
        <div class="settings-card-title">
          <span class="settings-card-icon">🤖</span>
          <div>
            <h2>محرك الذكاء الاصطناعي (AI Grading)</h2>
            <p>يفحص طوبولوجيا شبكة الطالب وإعدادات CLI ونتائج Ping ويُصدر تقريراً تفصيلياً بالدرجة.</p>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span id="ai-status-pill" class="ai-status-pill ${aiReady()?'is-ready':''}">${aiStatusText()}</span>
          <button type="button" class="ui-switch" role="switch" id="ai-enabled-switch" aria-checked="${!!ai.enabled}" aria-label="تفعيل محرك الذكاء الاصطناعي"></button>
        </div>
      </div>

      <span class="settings-section-label">مزود الذكاء الاصطناعي</span>
      <div class="provider-cards" role="radiogroup" aria-label="مزود الذكاء الاصطناعي">
        <button type="button" class="provider-card ${ai.provider==='gemini'?'is-active':''}" data-provider="gemini">
          <span class="provider-badge">موصى به</span>
          <strong>Google Gemini</strong>
          <small>سريع ودقيق في تحليل أوامر Cisco IOS والشبكات</small>
        </button>
        <button type="button" class="provider-card ${ai.provider==='openai'?'is-active':''}" data-provider="openai">
          <strong>OpenAI</strong>
          <small>نماذج GPT-4o و GPT-4o-mini عبر واجهة OpenAI</small>
        </button>
        <button type="button" class="provider-card ${ai.provider==='openai-local'?'is-active':''}" data-provider="openai-local">
          <strong>نموذج محلي (Ollama)</strong>
          <small>يعمل على جهازك أو خادمك الخاص بدون مفتاح خارجي</small>
        </button>
      </div>

      <div class="settings-num-grid">
        <div class="num-field-card">
          <label for="ai-model-input">اسم النموذج (Model)</label>
          <small>اكتب اسم النموذج أو اختر من الاقتراحات السريعة</small>
          <input id="ai-model-input" value="${esc(ai.model||'gemini-3.1-flash-lite')}" dir="ltr">
          <div class="model-chips" id="model-chips"></div>
        </div>
        <div class="num-field-card" id="baseurl-wrap" ${ai.provider==='gemini'?'hidden':''}>
          <label for="ai-baseurl-input">رابط الخادم (Base URL)</label>
          <small>مثال لـ Ollama: <code dir="ltr">http://localhost:11434/v1</code></small>
          <input id="ai-baseurl-input" value="${esc(ai.baseUrl||'https://api.openai.com/v1')}" dir="ltr">
        </div>
      </div>

      <div class="num-field-card" id="apikey-wrap" style="margin-top:14px" ${ai.provider==='openai-local'?'hidden':''}>
        <label for="ai-apikey-input">
          مفتاح الواجهة البرمجية (API Key)
          <span id="key-saved-note" style="color:#059669;font-size:12px;font-weight:700;margin-inline-start:8px" ${ai.hasKey?'':'hidden'}>✓ مفتاح محفوظ على الخادم</span>
        </label>
        <small>يُحفظ المفتاح بأمان على الخادم المحلي ولا يُرسل للمتصفح بعد الحفظ — اتركه فارغاً للإبقاء على المفتاح الحالي.</small>
        <div class="api-key-group">
          <input id="ai-apikey-input" type="password" placeholder="${ai.hasKey?'••••••••••••••••••••••••':'الصق مفتاح API هنا...'}" autocomplete="off" dir="ltr">
          <button type="button" class="secondary" id="toggle-key-vis">إظهار</button>
          <button type="button" class="danger-button" id="clear-saved-key" ${ai.hasKey?'':'hidden'}>حذف المفتاح</button>
        </div>
      </div>

      <div style="margin-top:18px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <button type="button" class="primary-accent-btn" id="save-ai-btn">حفظ إعدادات الذكاء الاصطناعي</button>
      </div>
    </section>

    <!-- Footer Bar -->
    <div class="settings-footer-bar">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <button type="button" class="secondary" id="reset-defaults-btn">استعادة الإعدادات الافتراضية للمظهر</button>
        <span id="save-toast" class="save-toast" role="status">✓ تم حفظ الإعدادات</span>
      </div>
      <a href="/exams.html#admin=${encodeURIComponent(key)}" class="secondary" style="display:inline-flex;align-items:center;padding:10px 18px;border-radius:10px;border:1px solid #cbd5e1;text-decoration:none;font-weight:700">العودة إلى نظرة عامة ←</a>
    </div>
  </div>`;

  function renderModelChips(){
    const box=root.querySelector('#model-chips');
    const list=MODELS[ai.provider]||[];
    box.innerHTML=list.map(m=>`<button type="button" class="model-chip" data-m="${m}">${m}</button>`).join('');
    box.querySelectorAll('.model-chip').forEach(btn=>btn.onclick=()=>{
      root.querySelector('#ai-model-input').value=btn.dataset.m;
    });
  }
  renderModelChips();

  function refreshAiHeader(){
    const pill=root.querySelector('#ai-status-pill');
    pill.textContent=aiStatusText();
    pill.classList.toggle('is-ready',aiReady());
  }

  // Theme cards
  root.querySelectorAll('.theme-card').forEach(card=>card.onclick=()=>{
    s=window.SiteSettings.save({theme:card.dataset.theme});
    root.querySelectorAll('.theme-card').forEach(c=>c.classList.toggle('is-active',c===card));
    showToast('✓ تم تطبيق نمط الإضاءة');
  });

  // Accent swatches
  root.querySelectorAll('.accent-swatch').forEach(sw=>sw.onclick=()=>{
    s=window.SiteSettings.save({accent:sw.dataset.accent});
    root.querySelectorAll('.accent-swatch').forEach(x=>x.classList.toggle('is-active',x===sw));
    showToast('✓ تم تحديث لون الهوية');
  });

  // Segmented controls
  root.querySelectorAll('.seg-control').forEach(seg=>{
    const prop=seg.dataset.seg;
    seg.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
      const val=prop==='refreshSeconds'?Number(btn.dataset.val):btn.dataset.val;
      s=window.SiteSettings.save({[prop]:val});
      seg.querySelectorAll('button').forEach(b=>b.classList.toggle('is-active',b===btn));
      showToast();
    });
  });

  // Real Toggle Switches (site settings)
  root.querySelectorAll('.ui-switch[data-switch]').forEach(sw=>sw.onclick=()=>{
    const prop=sw.dataset.switch;
    const next=sw.getAttribute('aria-checked')!=='true';
    sw.setAttribute('aria-checked',String(next));
    s=window.SiteSettings.save({[prop]:next});
    if(prop==='autoRefresh'){
      root.querySelector('#refresh-seg')?.classList.toggle('is-disabled',!next);
    }
    showToast();
  });

  // Numeric defaults (save on change)
  const minIn=root.querySelector('#def-minutes');
  const scoreIn=root.querySelector('#def-score');
  minIn.onchange=()=>{
    const v=Math.min(480,Math.max(1,Number(minIn.value)||60));
    minIn.value=v;
    s=window.SiteSettings.save({defaultMinutes:v});
    showToast();
  };
  scoreIn.onchange=()=>{
    const v=Math.min(1000,Math.max(1,Number(scoreIn.value)||100));
    scoreIn.value=v;
    s=window.SiteSettings.save({defaultMaxScore:v});
    showToast();
  };

  // AI Switch
  const aiSwitch=root.querySelector('#ai-enabled-switch');
  aiSwitch.onclick=()=>{
    ai.enabled=aiSwitch.getAttribute('aria-checked')!=='true';
    aiSwitch.setAttribute('aria-checked',String(ai.enabled));
    refreshAiHeader();
  };

  // AI Provider Cards
  const modelInput=root.querySelector('#ai-model-input');
  const baseWrap=root.querySelector('#baseurl-wrap');
  const baseInput=root.querySelector('#ai-baseurl-input');
  const keyWrap=root.querySelector('#apikey-wrap');
  root.querySelectorAll('.provider-card').forEach(card=>card.onclick=()=>{
    ai.provider=card.dataset.provider;
    root.querySelectorAll('.provider-card').forEach(c=>c.classList.toggle('is-active',c===card));
    baseWrap.hidden=ai.provider==='gemini';
    keyWrap.hidden=ai.provider==='openai-local';
    if(ai.provider==='gemini'&&(modelInput.value.startsWith('gpt')||modelInput.value.startsWith('llama')))modelInput.value='gemini-3.1-flash-lite';
    else if(ai.provider==='openai'&&modelInput.value.startsWith('gemini'))modelInput.value='gpt-4o-mini';
    else if(ai.provider==='openai-local'&&(modelInput.value.startsWith('gemini')||modelInput.value.startsWith('gpt'))){
      modelInput.value='llama3.1';
      if(baseInput.value==='https://api.openai.com/v1')baseInput.value='http://localhost:11434/v1';
    }
    renderModelChips();
    refreshAiHeader();
  });

  // Show/hide API key
  const keyInput=root.querySelector('#ai-apikey-input');
  const visBtn=root.querySelector('#toggle-key-vis');
  visBtn.onclick=()=>{
    const show=keyInput.type==='password';
    keyInput.type=show?'text':'password';
    visBtn.textContent=show?'إخفاء':'إظهار';
  };

  // Clear saved key
  const clearBtn=root.querySelector('#clear-saved-key');
  clearBtn.onclick=async()=>{
    clearBtn.disabled=true;
    try{
      const res=await api('admin/ai-config',{
        enabled:ai.enabled,
        provider:ai.provider,
        model:modelInput.value.trim(),
        baseUrl:baseInput.value.trim(),
        clearKey:true
      });
      ai={...res.aiConfig};
      keyInput.value='';
      keyInput.placeholder='الصق مفتاح API هنا...';
      root.querySelector('#key-saved-note').hidden=true;
      clearBtn.hidden=true;
      refreshAiHeader();
      showToast('✓ تم حذف المفتاح المحفوظ');
    }catch(e){errEl.textContent=e.message}
    finally{clearBtn.disabled=false}
  };

  // Save AI button
  const saveAiBtn=root.querySelector('#save-ai-btn');
  saveAiBtn.onclick=async()=>{
    errEl.textContent='';
    saveAiBtn.disabled=true;
    saveAiBtn.textContent='جارٍ الحفظ...';
    try{
      const res=await api('admin/ai-config',{
        enabled:ai.enabled,
        provider:ai.provider,
        model:modelInput.value.trim()||'gemini-3.1-flash-lite',
        baseUrl:baseInput.value.trim()||'https://api.openai.com/v1',
        apiKey:keyInput.value.trim()
      });
      ai={...res.aiConfig};
      keyInput.value='';
      keyInput.placeholder=ai.hasKey?'••••••••••••••••••••••••':'الصق مفتاح API هنا...';
      root.querySelector('#key-saved-note').hidden=!ai.hasKey;
      clearBtn.hidden=!ai.hasKey;
      refreshAiHeader();
      showToast('✓ تم حفظ إعدادات الذكاء الاصطناعي');
    }catch(e){errEl.textContent=e.message}
    finally{
      saveAiBtn.disabled=false;
      saveAiBtn.textContent='حفظ إعدادات الذكاء الاصطناعي';
    }
  };

  // Keep the page visible while the AI status loads, without replacing the settings DOM.
  const updateAiFromServer=cfg=>{
    ai={...cfg};
    aiSwitch.setAttribute('aria-checked',String(!!ai.enabled));
    root.querySelectorAll('.provider-card').forEach(card=>card.classList.toggle('is-active',card.dataset.provider===ai.provider));
    modelInput.value=ai.model||'gemini-3.1-flash-lite';
    baseInput.value=ai.baseUrl||'https://api.openai.com/v1';
    baseWrap.hidden=ai.provider==='gemini';
    keyWrap.hidden=ai.provider==='openai-local';
    keyInput.placeholder=ai.hasKey?'••••••••••••••••••••••••':'الصق مفتاح API هنا...';
    root.querySelector('#key-saved-note').hidden=!ai.hasKey;
    clearBtn.hidden=!ai.hasKey;
    renderModelChips();
    refreshAiHeader();
  };

  // Reset defaults
  root.querySelector('#reset-defaults-btn').onclick=()=>{
    localStorage.removeItem('site-settings');
    window.SiteSettings.apply();
    render(ai);
    showToast('✓ تمت استعادة الإعدادات الافتراضية');
  };
  return updateAiFromServer;
}

init();
})();
