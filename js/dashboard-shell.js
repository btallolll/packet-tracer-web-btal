// Bento & Frosted Glass SaaS shell + shared appearance & preferences engine.
(()=>{
const ACCENTS={
  blue:{primary:'#2563eb',secondary:'#06b6d4',soft:'rgba(37,99,235,0.11)',border:'rgba(37,99,235,0.28)'},
  emerald:{primary:'#059669',secondary:'#14b8a6',soft:'rgba(5,150,105,0.12)',border:'rgba(5,150,105,0.28)'},
  violet:{primary:'#7c3aed',secondary:'#ec4899',soft:'rgba(124,58,237,0.12)',border:'rgba(124,58,237,0.28)'},
  sky:{primary:'#0284c7',secondary:'#38bdf8',soft:'rgba(2,132,199,0.12)',border:'rgba(2,132,199,0.28)'},
  slate:{primary:'#334155',secondary:'#64748b',soft:'rgba(51,65,85,0.12)',border:'rgba(51,65,85,0.28)'}
};
const defaults=()=>({
  theme:'light',
  accent:'blue',
  fontSize:'normal',
  compactMode:false,
  showStats:true,
  autoRefresh:true,
  refreshSeconds:60,
  defaultTab:'exam',
  defaultMinutes:60,
  defaultMaxScore:100,
  defaultAiEnabled:false
});
function load(){
  try{
    const raw=JSON.parse(localStorage.getItem('site-settings')||'{}');
    if(raw.darkMode!==undefined&&!raw.theme)raw.theme=raw.darkMode?'dark':'light';
    return{...defaults(),...raw,refreshSeconds:60};
  }catch{return defaults()}
}
function isDarkActive(s=load()){
  const prefersDark=window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  return s.theme==='dark'||(s.theme==='system'&&prefersDark);
}
function apply(s=load()){
  const dark=isDarkActive(s);
  document.body.classList.toggle('dark-theme',dark);
  document.body.classList.toggle('compact-mode',!!s.compactMode);
  document.body.dataset.fontSize=s.fontSize||'normal';
  const pal=ACCENTS[s.accent]||ACCENTS.blue;
  document.documentElement.style.setProperty('--blue',pal.primary);
  document.documentElement.style.setProperty('--accent-2',pal.secondary);
  document.documentElement.style.setProperty('--accent-soft',pal.soft);
  document.documentElement.style.setProperty('--accent-border',pal.border);
  const stats=document.querySelector('.stats');
  if(stats)stats.hidden=!s.showStats;
  const qBtn=document.querySelector('#quick-theme-toggle');
  if(qBtn){
    qBtn.innerHTML=dark
      ?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      :'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
    qBtn.title=dark?'التبديل للوضع الفاتح':'التبديل للوضع الداكن';
  }
}
function save(next){
  const merged={...load(),...next};
  delete merged.darkMode;
  localStorage.setItem('site-settings',JSON.stringify(merged));
  apply(merged);
  return merged;
}
window.SiteSettings={defaults,load,save,apply,ACCENTS,isDarkActive};
apply();
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(load().theme==='system')apply()});

const hash=location.hash;
if(!new URLSearchParams(hash.slice(1)).has('admin'))return;
document.body.classList.add('saas-dashboard');
const path=location.pathname;
const creating=path.endsWith('create-exam.html');
const inSettings=path.endsWith('settings.html');

const ICONS={
  brand:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/></svg>',
  overview:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>',
  create:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>'
};

const nav=document.createElement('nav');
nav.className='saas-sidebar';
nav.setAttribute('aria-label','التنقل الرئيسي');
nav.innerHTML=`<div class="saas-logo"><span>${ICONS.brand}</span><div>منصة التقييم<small>الشبكات والتطبيق العملي</small></div></div><p class="nav-caption">مساحة العمل الرئيسية</p><a class="nav-overview">${ICONS.overview}<span>نظرة عامة</span></a><a class="nav-create">${ICONS.create}<span>إنشاء اختبار أو واجب</span></a><a class="nav-settings">${ICONS.settings}<span>الإعدادات والمظهر</span></a><div class="sidebar-note"><strong>✨ بيئة تقييم ذكية</strong><p>إدارة الاختبارات والواجبات العملية والتصحيح بالذكاء الاصطناعي من مكان واحد.</p></div><div class="sidebar-account"><span class="account-mark">م</span><div>لوحة المهندس<small>مشرف التقييم العملي</small></div></div>`;
nav.querySelector('.nav-overview').href='/exams.html'+hash;
nav.querySelector('.nav-create').href='/create-exam.html'+hash;
nav.querySelector('.nav-settings').href='/settings.html'+hash;
nav.querySelector(inSettings?'.nav-settings':creating?'.nav-create':'.nav-overview').setAttribute('aria-current','page');
document.body.prepend(nav);

const top=document.querySelector('.topbar');
if(top){
  const context=document.createElement('span');
  context.className='header-context';
  context.textContent=inSettings?'مساحة العمل  •  الإعدادات والمظهر':creating?'مساحة العمل  •  إنشاء اختبار أو واجب':'مساحة العمل  •  نظرة عامة';
  top.prepend(context);

  let tools=top.querySelector('.topbar-tools');
  if(!tools){tools=document.createElement('div');tools.className='topbar-tools';top.append(tools)}
  const qBtn=document.createElement('button');
  qBtn.type='button';
  qBtn.id='quick-theme-toggle';
  qBtn.className='quick-theme-btn';
  qBtn.onclick=()=>{
    const next=isDarkActive()?'light':'dark';
    save({theme:next});
    document.querySelectorAll('.theme-card').forEach(c=>c.classList.toggle('is-active',c.dataset.theme===next));
  };
  tools.prepend(qBtn);
  apply();

  const intro=document.createElement('section');
  intro.className='saas-intro';
  intro.innerHTML='<span class="intro-eyebrow"></span><h1></h1><p></p>';
  intro.querySelector('.intro-eyebrow').textContent=inSettings?'✦ تخصيص المنصة والنظام':creating?'✦ استوديو إعداد التقييم':'✦ مركز المتابعة والتحكم';
  intro.querySelector('h1').textContent=inSettings?'الإعدادات وهوية المنصة':creating?'صمّم اختبارك أو واجبك القادم':'نظرة شاملة على التقييمات';
  intro.querySelector('p').textContent=inSettings?'تحكّم في المظهر الزجاجي، ألوان الهوية، التحديث التلقائي، ومحرك التصحيح الذكي بلمسة واحدة.':creating?'حدّد النوع والتعليمات والمدة وجدول الإغلاق، ثم انشر الرابط للطلاب فوراً.':'راقب أداء الطلاب لحظياً، استعرض طوبولوجيا الشبكات، وصحّح المحاولات بالذكاء الاصطناعي أو يدوياً.';
  top.after(intro);
}
})();
