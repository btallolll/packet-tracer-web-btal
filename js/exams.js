const params=new URLSearchParams(location.hash.slice(1)),key=params.get('admin'),exam=params.get('exam'),c=document.querySelector('#content');
function loadSiteSettings(){
  if(window.SiteSettings)return window.SiteSettings.load();
  try{return{theme:'light',accent:'blue',fontSize:'normal',compactMode:false,autoRefresh:true,refreshSeconds:12,showStats:true,defaultTab:'exam',defaultMinutes:60,defaultAiEnabled:false,defaultMaxScore:100,...JSON.parse(localStorage.getItem('site-settings')||'{}')}}catch{return{defaultTab:'exam',autoRefresh:true,refreshSeconds:12,showStats:true,defaultMinutes:60,defaultMaxScore:100}}
}
function applySiteSettings(){
  const s=loadSiteSettings();
  window.SiteSettings?.apply(s);
  const stats=document.querySelector('.stats');if(stats)stats.hidden=!s.showStats;
  const minIn=document.querySelector('#create input[name=minutes]');if(minIn&&!minIn.dataset.userEdited&&s.defaultMinutes){minIn.value=s.defaultMinutes;minIn.addEventListener('input',()=>{minIn.dataset.userEdited='1'},{once:true})}
  const aiSwitch=document.querySelector('#ai-grading-switch'),aiMax=document.querySelector('#ai-max-score'),aiWrap=document.querySelector('#ai-max-wrap');
  if(aiSwitch&&!aiSwitch.dataset.userEdited){aiSwitch.setAttribute('aria-checked',String(!!s.defaultAiEnabled));if(aiWrap)aiWrap.hidden=!s.defaultAiEnabled}
  if(aiMax&&!aiMax.dataset.userEdited&&s.defaultMaxScore){aiMax.value=s.defaultMaxScore;aiMax.addEventListener('input',()=>{aiMax.dataset.userEdited='1'},{once:true})}
}
const initialKindParam=new URLSearchParams(location.search).get('kind');
let activeKind=initialKindParam==='homework'?'homework':(initialKindParam==='exam'?'exam':loadSiteSettings().defaultTab);
applySiteSettings();
const isHw=()=>activeKind==='homework';
const earlyEngineer=document.querySelector('.engineer');if(earlyEngineer){earlyEngineer.querySelector('strong')?.replaceChildren(document.createTextNode('لوحة تحكم اختبارات'));earlyEngineer.querySelector('small')?.remove();earlyEngineer.querySelector('.avatar')?.remove()}
document.title='لوحة تحكم اختبارات';
if(location.pathname.endsWith('/create-exam.html')&&!key){location.replace('/exams.html');throw Error('admin-only-page');}
const rubricStyle=document.createElement('link');rubricStyle.rel='stylesheet';rubricStyle.href='/rubric.css';document.head.append(rubricStyle);
const dashboardDesign=document.createElement('link');dashboardDesign.rel='stylesheet';dashboardDesign.href='/dashboard-design.css';document.head.append(dashboardDesign);
const cleanInterface=()=>{document.title=isHw()?'لوحة تحكم الواجبات':'لوحة تحكم اختبارات';document.querySelectorAll('.engineer strong').forEach(x=>x.textContent=isHw()?'لوحة تحكم الواجبات':'لوحة تحكم اختبارات');document.querySelectorAll('h2').forEach(x=>{if(x.textContent.includes('لوحة المهندس'))x.textContent=isHw()?'لوحة تحكم الواجبات':'لوحة تحكم اختبارات'});document.querySelectorAll('input[name=title]').forEach(x=>x.placeholder=isHw()?'اسم الواجب أو رقم الشعبة':'اسم الاختبار أو رقم الشعبة');document.querySelectorAll('a.back').forEach(x=>x.textContent='العودة إلى لوحة التحكم')};setInterval(cleanInterface,250);
// Auto-refresh and live dashboard updates are managed inside admin().
if(key&&!exam)setInterval(()=>document.querySelectorAll('#list a[href*="#exam="]').forEach(x=>{if(x.dataset.copyReady)return;x.dataset.copyReady='1';x.textContent=isHw()?'🔗 نسخ رابط الواجب':'🔗 نسخ رابط الاختبار';x.style.cssText='display:inline-flex;align-items:center;gap:6px;padding:8px 15px;border-radius:11px;background:var(--accent-soft);border:1px solid var(--accent-border);color:var(--blue);text-decoration:none;font-weight:700;font-size:13.5px;cursor:pointer';x.onclick=async ev=>{ev.preventDefault();await navigator.clipboard.writeText(new URL(x.getAttribute('href'),location.origin).href);const old=x.textContent;x.textContent='✓ تم نسخ الرابط بنجاح';setTimeout(()=>x.textContent=old,1800)}}),250);
if(!location.pathname.endsWith('/create-exam.html')){const dashboardStyle=document.createElement('style');dashboardStyle.textContent='.dashboard-intro,.workspace aside .panel,.quick-card{display:none!important}.workspace{display:block!important}.workspace>section{width:100%!important}';document.head.append(dashboardStyle)}
document.querySelector('.brand')?.remove();document.querySelector('.engineer .avatar')?.remove();document.querySelector('.engineer small')?.remove();
const backEl=document.querySelector('.back');if(backEl){if(key)backEl.href='/exams.html#admin='+encodeURIComponent(key);backEl.style.margin='24px auto 0';backEl.style.width='fit-content'}
if(location.pathname.endsWith('/create-exam.html')){const createPageTimer=setInterval(()=>{const card=document.querySelector('.quick-card');if(!card)return;document.querySelector('.dashboard-intro')?.remove();document.querySelector('.stats')?.remove();document.querySelector('.workspace>section')?.remove();const workspace=document.querySelector('.workspace');workspace.style.display='block';card.style.maxWidth='920px';card.style.margin='0 auto';const details=card.querySelector('details');if(details)details.open=true;const heading=card.querySelector('h3');if(heading)heading.textContent='إنشاء اختبار أو واجب';clearInterval(createPageTimer)},100)}
if(location.pathname.endsWith('/create-exam.html')){const createStyle=document.createElement('style');createStyle.textContent='.dashboard-intro,.stats,.workspace>section,.workspace>aside>.panel{display:none!important}.workspace{display:block!important}.workspace>aside{display:block!important}.quick-card{display:block!important;max-width:920px!important;margin:0 auto!important}.quick-card details{display:block!important}.quick-card details>form{display:block!important}.quick-card details>summary{display:none!important}';document.head.append(createStyle)}
if(location.pathname.endsWith('/create-exam.html'))setInterval(()=>{const card=document.querySelector('.quick-card'),details=card?.querySelector('details'),form=details?.querySelector('form');if(form){card.append(form);details.remove()}},250);
else{const createLinkTimer=setInterval(()=>{const card=document.querySelector('.quick-card'),head=document.querySelector('.panel-head');if(!card||!head)return;const link=document.createElement('a');link.id='create-entry-link';link.href='/create-exam.html?kind='+activeKind+'#admin='+encodeURIComponent(key||'');link.textContent=isHw()?'＋ إنشاء واجب جديد':'＋ إنشاء اختبار جديد';link.style.cssText='display:inline-flex;align-items:center;gap:6px;padding:10px 18px;border-radius:12px;background:linear-gradient(135deg,var(--blue),var(--accent-2));color:#fff;font-weight:700;font-size:14px;text-decoration:none;box-shadow:0 8px 20px -6px var(--blue)';head.append(link);card.remove();clearInterval(createLinkTimer)},100)}
if(!location.pathname.endsWith('/create-exam.html'))setInterval(()=>{document.querySelectorAll('.dashboard-intro,.workspace aside .panel').forEach(x=>x.remove());const workspace=document.querySelector('.workspace');if(workspace){workspace.style.display='block';workspace.style.width='100%'}const panel=document.querySelector('.workspace section .panel');if(panel)panel.style.width='100%'},250);
function addPermanentDelete(data){const trash=document.querySelector('#list > details');if(!trash)return;[...trash.querySelectorAll('p')].forEach((row,i)=>{const e=data.exams.filter(e=>e.deleted)[i];if(!e)return;const button=document.createElement('button');button.textContent='حذف نهائي';button.className='danger-button';button.style.marginInlineStart='10px';button.onclick=()=>{const dialog=document.createElement('dialog');dialog.className='exam-dialog';dialog.dir='rtl';dialog.innerHTML='<h2>حذف نهائي دون استعادة</h2><p class="exam-name"></p><p>سيُحذف الاختبار وجميع محاولات الطلاب وملفاتهم ونتائجهم وسجل نشاطهم نهائيًا. لا يمكن التراجع عن هذه العملية.</p><label>اكتب «حذف» للتأكيد<input class="confirmation" autocomplete="off" placeholder="حذف"></label><button class="danger-button confirm" disabled>حذف الاختبار ونتائجه نهائيًا</button> <button class="cancel">تراجع</button><p class="dialog-error" role="alert"></p>';dialog.querySelector('.exam-name').textContent=e.title;document.body.append(dialog);const input=dialog.querySelector('input'),confirm=dialog.querySelector('.confirm');input.oninput=()=>confirm.disabled=input.value.trim()!=='حذف';dialog.querySelector('.cancel').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());confirm.onclick=async()=>{confirm.disabled=true;try{await api(e.id+'/purge',{confirmId:e.id});dialog.close();await admin(true)}catch(err){dialog.querySelector('.dialog-error').textContent=err.message;confirm.disabled=input.value.trim()!=='حذف'}};dialog.showModal();input.focus()};row.append(button)})}
function examControls(data){const list=document.querySelector('#list');[...list.children].forEach((article,i)=>{const e=data.exams[i];if(!e)return;if(e.deleted){article.hidden=true;return}const row=document.createElement('div');row.className='exam-controls';const badge=document.createElement('span');badge.textContent=e.closedAt?(isHw()?'انتهى الواجب':'انتهى الاختبار'):(isHw()?'الواجب متاح':'الاختبار متاح');row.append(badge);
const aiBtn=document.createElement('button');aiBtn.type='button';aiBtn.className=e.aiGrading?.enabled?'ai-toggle-btn is-on':'secondary ai-toggle-btn';aiBtn.textContent=e.aiGrading?.enabled?'تصحيح AI: مفعّل ✓':'تفعيل تصحيح AI';aiBtn.onclick=async()=>{aiBtn.disabled=true;try{await api(e.id+'/ai-toggle',{enabled:!e.aiGrading?.enabled,maxScore:e.aiGrading?.maxScore||100});await admin(true)}catch(err){fail(err);aiBtn.disabled=false}};row.append(aiBtn);
if(e.aiGrading?.enabled){const ungraded=data.attempts.filter(a=>a.exam===e.id&&a.status==='submitted'&&!a.aiGrade);if(ungraded.length){const allBtn=document.createElement('button');allBtn.type='button';allBtn.className='ai-action-btn';allBtn.textContent='تصحيح الكل بالـ AI ('+ungraded.length+')';allBtn.onclick=async()=>{allBtn.disabled=true;allBtn.textContent='جارٍ تصحيح المحاولات...';try{await api(e.id+'/ai-grade',{attemptId:'all'});await admin(true)}catch(err){fail(err);allBtn.disabled=false;allBtn.textContent='تصحيح الكل بالـ AI ('+ungraded.length+')'}};row.append(allBtn)}}
for(const [action,label] of [['end',isHw()?'إنهاء الواجب للجميع':'إنهاء الاختبار للجميع'],['delete',isHw()?'حذف الواجب':'حذف الاختبار']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.className=action==='delete'?'danger-button':'secondary';button.disabled=action==='end'&&!!e.closedAt;button.onclick=()=>{const dialog=document.createElement('dialog');dialog.dir='rtl';dialog.className='exam-dialog';const itemLabel=isHw()?'الواجب':'الاختبار';dialog.innerHTML=`<h2>${action==='end'?`إنهاء ${itemLabel} الآن؟`:`حذف ${itemLabel}؟`}</h2><p></p><p>${action==='end'?'يتوقف قبول محاولات جديدة، وتُسلّم المحاولات المتصلة عند الحفظ التالي خلال ثوانٍ. تبقى الأعمال والنتائج محفوظة.':`سيختفي ${itemLabel} من القائمة ويتوقف رابط الدخول. نحتفظ بالأعمال والنتائج في المحذوفات لتتمكن من استعادتها.`}</p><button class="confirm-action">${action==='end'?`نعم، إنهاء ${itemLabel}`:'نقل إلى المحذوفات'}</button> <button class="cancel-action">تراجع</button><p class="dialog-error" role="alert"></p>`;dialog.querySelector('p').textContent=e.title;document.body.append(dialog);dialog.querySelector('.cancel-action').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());dialog.querySelector('.confirm-action').onclick=async()=>{const b=dialog.querySelector('.confirm-action');b.disabled=true;try{await api(e.id+'/'+action,{});dialog.close();await admin(true)}catch(err){dialog.querySelector('.dialog-error').textContent=err.message;b.disabled=false}};dialog.showModal()};row.append(button)}article.insertBefore(row,article.children[1])});const trash=data.exams.filter(e=>e.deleted);if(trash.length){const box=document.createElement('details');const summary=document.createElement('summary');summary.textContent='المحذوفات ('+trash.length+')';box.append(summary);trash.forEach(e=>{const p=document.createElement('p');p.textContent=e.title+' — ';const b=document.createElement('button');b.textContent='استعادة';b.onclick=async()=>{try{await api(e.id+'/restore',{});await admin(true)}catch(err){fail(err)}};p.append(b);box.append(p)});list.append(box)}}
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
async function api(p='',b){const r=await fetch('/api/exams/'+p,{method:b?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:key||''},body:b?JSON.stringify(b):undefined});const d=await r.json();if(!r.ok)throw Error(d.error||'تعذر الوصول');return d}
function fail(e){document.querySelector('#error').textContent=e.message}
function gradingMode(data){
const form=document.querySelector('#create');
if(form){
mountAiDraftHelper(form);
const aiToggle=document.createElement('div');aiToggle.className='grading-guide ai-grading-box';aiToggle.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div><strong style="font-size:15px">تفعيل التصحيح بالذكاء الاصطناعي (AI)</strong><p style="margin:4px 0 0">عند التفعيل، يقرأ الذكاء الاصطناعي المهام والشروط المكتوبة في التعليمات ويفحص شبكة الطالب وإعداداتها ونتائج الاتصال (Ping)، ثم يضع الدرجة والتقرير التفصيلي.</p></div><button type="button" id="ai-grading-switch" class="ui-switch" role="switch" aria-checked="false" aria-label="تفعيل التصحيح بالذكاء الاصطناعي"></button></div><div id="ai-max-wrap" hidden style="margin-top:12px"><label>الدرجة الكاملة لتصحيح AI<input type="number" id="ai-max-score" min="1" max="1000" value="100"></label></div>';
form.querySelector('button[type=submit], button:not([type])').before(aiToggle);
const aiSw=aiToggle.querySelector('#ai-grading-switch'),aiMaxWrap=aiToggle.querySelector('#ai-max-wrap');
window.collectAiGrading=()=>({enabled:aiSw.getAttribute('aria-checked')==='true',maxScore:Math.max(1,Number(aiToggle.querySelector('#ai-max-score').value)||100)});
aiSw.onclick=()=>{aiSw.dataset.userEdited='1';const next=aiSw.getAttribute('aria-checked')!=='true';aiSw.setAttribute('aria-checked',String(next));aiMaxWrap.hidden=!next};
mountTopologyDesigner(form);
}
const cards=[...document.querySelector('#list').children].filter(x=>x.tagName==='ARTICLE');cards.forEach((card,i)=>{const e=data.exams[i];if(!e||e.deleted)return;const attempts=data.attempts.filter(a=>a.exam===e.id);card.querySelectorAll('article').forEach((row,j)=>{const a=attempts[j];if(!a||a.status==='active')return;
if(e.aiGrading?.enabled){const ab=document.createElement('button');ab.type='button';ab.className='ai-action-btn';ab.textContent=a.aiGrade?'إعادة التصحيح بالـ AI':'تصحيح بالـ AI';ab.onclick=async()=>{ab.disabled=true;ab.textContent='جارٍ التصحيح بالـ AI...';try{await api(e.id+'/ai-grade',{attemptId:a.id});await admin(true)}catch(err){fail(err);ab.disabled=false;ab.textContent=a.aiGrade?'إعادة التصحيح بالـ AI':'تصحيح بالـ AI'}};row.append(ab)}
if(a.aiGrade){const repBtn=document.createElement('button');repBtn.type='button';repBtn.className='secondary';repBtn.textContent='تقرير AI التفصيلي';repBtn.onclick=()=>openAiReport(a);row.append(repBtn);const p=document.createElement('p');p.className='ai-grade-note';p.textContent='تقييم AI: '+a.aiGrade.score+' من '+a.aiGrade.total+(a.aiGrade.summary?' — '+a.aiGrade.summary:'');row.append(p)}else if(a.aiPending){const p=document.createElement('p');p.className='ai-pending-note';p.textContent='⏳ بانتظار إكمال التصحيح بالذكاء الاصطناعي (تأكد من تفعيل محرك AI ومفتاح API من الإعدادات).';row.append(p)}else if(a.aiError){const p=document.createElement('p');p.className='ai-error-note';p.textContent='تنبيه AI: '+a.aiError;row.append(p)}
const b=document.createElement('button');b.textContent=a.manualGrade?'تعديل التقييم اليدوي':'تقييم العمل يدويًا';b.type='button';b.onclick=()=>{const dialog=document.createElement('dialog');dialog.dir='rtl';dialog.className='exam-dialog';dialog.innerHTML='<h2>تقييم يدوي</h2><p class="student-name"></p><form><label>الدرجة المستحقة<input name="score" type="number" min="0" step="0.5" required></label><label>من مجموع<input name="total" type="number" min="0.5" step="0.5" value="100" required></label><label>ملاحظات المهندس<textarea name="feedback"></textarea></label><button>حفظ التقييم</button><button type="button" class="cancel">إلغاء</button><p class="dialog-error" role="alert"></p></form>';dialog.querySelector('.student-name').textContent=a.name;if(a.manualGrade){dialog.querySelector('[name=score]').value=a.manualGrade.score;dialog.querySelector('[name=total]').value=a.manualGrade.total;dialog.querySelector('textarea').value=a.manualGrade.feedback}document.body.append(dialog);dialog.querySelector('.cancel').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());dialog.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const f=new FormData(ev.target);try{await api(e.id+'/grade',{attemptId:a.id,score:+f.get('score'),total:+f.get('total'),feedback:f.get('feedback')});dialog.close();await admin(true)}catch(err){dialog.querySelector('.dialog-error').textContent=err.message}};dialog.showModal()};row.append(b);if(a.manualGrade){const p=document.createElement('p');p.textContent='تقييم المهندس: '+a.manualGrade.score+' من '+a.manualGrade.total+' — '+a.manualGrade.feedback;row.append(p)}})})}
function mountAiDraftHelper(form){
const ta=form.querySelector('textarea[name=instructions]');
if(!ta||form.querySelector('.ai-draft-bar'))return;
const bar=document.createElement('div');bar.className='ai-draft-bar';
bar.innerHTML='<span class="ai-draft-label">المهام والشروط وتعليمات الاختبار <small class="ai-approved-pill" hidden>✓ معتمد من المهندس</small></span><button type="button" class="ai-draft-trigger">✨ تحسين النص بالـ AI</button>';
const wrap=document.createElement('div');wrap.className='ai-ta-wrap';
const loader=document.createElement('div');loader.className='ai-ta-loader';loader.hidden=true;loader.innerHTML='<span class="ai-spinner"></span><span>جارٍ تحسين النص وترتيب الخطوات...</span>';
const inlineReview=document.createElement('div');inlineReview.className='ai-inline-review';inlineReview.hidden=true;
inlineReview.innerHTML='<span>تم تحسين النص — راجعه في المربع ثم اعتمد أو تراجع:</span><div><button type="button" class="ai-approve-btn inline-approve">✓ اعتماد</button><button type="button" class="secondary inline-undo">↩ تراجع للأصل</button><button type="button" class="secondary inline-regen">↻ إعادة</button></div>';
ta.before(bar,wrap);wrap.append(ta,loader);wrap.after(inlineReview);
const approvedPill=bar.querySelector('.ai-approved-pill'),triggerBtn=bar.querySelector('.ai-draft-trigger');
let originalText='',busy=false;
async function runImprove(sourceText){
  if(busy)return;
  const text=String(sourceText??ta.value).trim();
  if(!text){fail(Error('اكتب المهام والشروط في المربع أولًا ثم اضغط «تحسين النص بالـ AI».'));ta.focus();return}
  document.querySelector('#error').textContent='';
  busy=true;
  if(sourceText===undefined)originalText=ta.value;
  triggerBtn.disabled=true;
  ta.readOnly=true;
  wrap.classList.add('is-loading');
  loader.hidden=false;
  inlineReview.hidden=true;
  approvedPill.hidden=true;
  try{
    const res=await api('admin/ai-draft',{currentText:text});
    if(res.instructions){ta.value=res.instructions;inlineReview.hidden=false}
  }catch(err){fail(err)}
  finally{
    busy=false;
    triggerBtn.disabled=false;
    ta.readOnly=false;
    wrap.classList.remove('is-loading');
    loader.hidden=true;
  }
}
triggerBtn.onclick=()=>runImprove();
inlineReview.querySelector('.inline-approve').onclick=()=>{inlineReview.hidden=true;approvedPill.hidden=false};
inlineReview.querySelector('.inline-undo').onclick=()=>{ta.value=originalText;inlineReview.hidden=true;approvedPill.hidden=true;ta.focus()};
inlineReview.querySelector('.inline-regen').onclick=()=>runImprove(originalText||ta.value);
}
function mountTopologyDesigner(form){
if(form.querySelector('.topology-designer-box'))return;
const ta=form.querySelector('textarea[name=instructions]');
if(!ta)return;
const box=document.createElement('div');
box.className='grading-guide topology-designer-box';
box.style.cssText='margin:14px 0;padding:16px;border-radius:16px;border:1px solid rgba(37,99,235,0.22);background:rgba(37,99,235,0.04)';
box.innerHTML=`
  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
    <div>
      <strong style="font-size:15px;display:block">🛠 تصميم الاختبار عمليًا من المحاكي</strong>
      <p style="margin:4px 0 0;font-size:13px;opacity:.85">صمّم الشبكة التي تريدها داخل المحاكي (أجهزة، توصيلات، إعدادات)، وعند النقر على «تم» يقوم الـ AI بتحويلها تلقائيًا إلى أسئلة للطلاب.</p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" id="open-sim-designer" style="padding:9px 14px;border-radius:10px;font-weight:700">فتح المحاكي لتصميم الشبكة</button>
      <button type="button" id="clear-sim-design" class="secondary" hidden style="padding:9px 12px;border-radius:10px">إزالة التصميم</button>
    </div>
  </div>
  <p id="sim-design-status" hidden style="margin:10px 0 0;font-size:13px;font-weight:700;color:#059669"></p>
  <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.25)">
    <strong style="font-size:13.5px;display:block;margin-bottom:8px">كيف يبدأ الطالب الاختبار؟ (اختر المناسب ولاحظ شرح كل خيار)</strong>
    <div style="display:grid;gap:8px">
      <label style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(148,163,184,0.3);cursor:pointer;margin:0">
        <input type="radio" name="startMode" value="scratch" checked style="width:auto;margin-top:4px">
        <span><strong style="display:block;font-size:13.5px">1. يبدأ الطالب من الصفر (مساحة فارغة)</strong><small style="display:block;font-size:12.5px;opacity:.8;margin-top:2px">هذا الخيار يفتح المحاكي للطالب فارغًا تمامًا، وعليه إضافة الأجهزة وتوصيل الكابلات وضبط الإعدادات بنفسه ليطابق تصميمك.</small></span>
      </label>
      <label style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(148,163,184,0.3);cursor:pointer;margin:0">
        <input type="radio" name="startMode" value="devices-only" style="width:auto;margin-top:4px">
        <span><strong style="display:block;font-size:13.5px">2. تبدأ الأجهزة موجودة للطالب (بدون توصيلات أو إعدادات)</strong><small style="display:block;font-size:12.5px;opacity:.8;margin-top:2px">هذا الخيار يضع الأجهزة التي أضفتها على مساحة عمل الطالب مسبقًا، لكن بدون كابلات أو برمجة؛ يقوم الطالب بتوصيلها وضبط إعداداتها.</small></span>
      </label>
      <label style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(148,163,184,0.3);cursor:pointer;margin:0">
        <input type="radio" name="startMode" value="topology-only" style="width:auto;margin-top:4px">
        <span><strong style="display:block;font-size:13.5px">3. تبدأ الشبكة موصّلة وجاهزة للإعداد فقط</strong><small style="display:block;font-size:12.5px;opacity:.8;margin-top:2px">هذا الخيار يفتح للطالب الأجهزة والكابلات موصّلة كما صممتها، لكن بدون أي عناوين IP أو VLAN أو توجيه؛ يكتفي الطالب ببرمجتها.</small></span>
      </label>
    </div>
  </div>
`;
const draftBar=form.querySelector('.ai-draft-bar');
(draftBar||ta).before(box);

let referenceSnapshot=null;
const statusEl=box.querySelector('#sim-design-status'),openBtn=box.querySelector('#open-sim-designer'),clearBtn=box.querySelector('#clear-sim-design');
const getStartMode=()=>box.querySelector('input[name="startMode"]:checked')?.value||'scratch';
const setStartMode=val=>{const r=box.querySelector(`input[name="startMode"][value="${val}"]`);if(r)r.checked=true};
const renderDesignState=()=>{
  if(referenceSnapshot&&Array.isArray(referenceSnapshot.devices)&&referenceSnapshot.devices.length){
    const dCount=referenceSnapshot.devices.length,lCount=(referenceSnapshot.links||[]).length;
    statusEl.hidden=false;
    statusEl.textContent=`✓ تم اعتماد تصميم الشبكة (${dCount} أجهزة، ${lCount} توصيلات) — سيتم استخدامه كمرجع لتصحيح AI`;
    openBtn.textContent='✎ تعديل التصميم في المحاكي';
    clearBtn.hidden=false;
  }else{
    statusEl.hidden=true;
    openBtn.textContent='فتح المحاكي لتصميم الشبكة';
    clearBtn.hidden=true;
  }
};

const rawDraft=sessionStorage.getItem('exam-designer-draft');
if(rawDraft){
  try{
    const d=JSON.parse(rawDraft);
    if(d.title)form.querySelector('input[name=title]').value=d.title;
    if(d.instructions)ta.value=d.instructions;
    if(d.minutes)form.querySelector('input[name=minutes]').value=d.minutes;
    if(d.closeAt)form.querySelector('input[name=closeAt]').value=d.closeAt;
    if(d.startMode)setStartMode(d.startMode);
    if(d.referenceSnapshot)referenceSnapshot=d.referenceSnapshot;
    const aiSw=form.querySelector('#ai-grading-switch'),aiMaxWrap=form.querySelector('#ai-max-wrap'),aiMax=form.querySelector('#ai-max-score');
    if(d.aiGrading&&aiSw){
      aiSw.dataset.userEdited='1';
      aiSw.setAttribute('aria-checked',String(!!d.aiGrading.enabled));
      if(aiMaxWrap)aiMaxWrap.hidden=!d.aiGrading.enabled;
      if(aiMax&&d.aiGrading.maxScore)aiMax.value=d.aiGrading.maxScore;
    }
  }catch{}
}

const rawResult=sessionStorage.getItem('exam-designer-result');
if(rawResult){
  try{
    const res=JSON.parse(rawResult);
    if(res.referenceSnapshot)referenceSnapshot=res.referenceSnapshot;
    if(res.generatedInstructions){
      ta.value=res.generatedInstructions;
      const pill=form.querySelector('.ai-approved-pill');
      if(pill){pill.textContent='✓ تم التوليد من المحاكي';pill.hidden=false}
    }
    sessionStorage.removeItem('exam-designer-result');
  }catch{}
}
renderDesignState();

clearBtn.onclick=()=>{
  referenceSnapshot=null;
  renderDesignState();
};

openBtn.onclick=()=>{
  const aiGrading=window.collectAiGrading?window.collectAiGrading():{enabled:false,maxScore:100};
  const draft={
    title:form.querySelector('input[name=title]')?.value||'',
    instructions:ta.value||'',
    minutes:form.querySelector('input[name=minutes]')?.value||60,
    closeAt:form.querySelector('input[name=closeAt]')?.value||'',
    startMode:getStartMode(),
    aiGrading,
    referenceSnapshot
  };
  sessionStorage.setItem('exam-designer-draft',JSON.stringify(draft));
  sessionStorage.setItem('exam-designer-session',JSON.stringify({
    adminKey:key,
    returnUrl:location.href,
    initialSnapshot:referenceSnapshot,
    startMode:getStartMode()
  }));
  location.href='/?design=1';
};

window.collectTopologyDesign=()=>({
  startMode:getStartMode(),
  referenceSnapshot
});
}
function openAiReport(a){const g=a.aiGrade;const dialog=document.createElement('dialog');dialog.dir='rtl';dialog.className='exam-dialog report-dialog';const items=(g.breakdown||[]).map(b=>`<li class="${b.passed?'is-pass':'is-fail'}"><span>${b.passed?'✓':'✗'}</span><div><strong>${esc(b.item)}</strong><small>${b.score} / ${b.maxScore} درجة</small>${b.reason?`<p>${esc(b.reason)}</p>`:''}</div></li>`).join('');dialog.innerHTML=`<h2>تقرير التصحيح بالذكاء الاصطناعي — ${esc(a.name)}</h2><p class="ai-report-score">الدرجة: <strong>${g.score} / ${g.total}</strong> <small>(${esc(g.model||'AI')})</small></p><p class="ai-report-summary">${esc(g.summary||'')}</p><ul class="report-list">${items}</ul><button type="button" class="cancel">إغلاق</button>`;document.body.append(dialog);dialog.querySelector('.cancel').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());dialog.showModal()}
function openAiSettingsDialog(){location.href='/settings.html#admin='+encodeURIComponent(key||'')}
window.openSiteSettings=openAiSettingsDialog;
let lastAdminSig='',livePollStarted=false,latestAiConfig=null;
function renderKindSwitch(onChange){const sw=document.createElement('div');sw.className='kind-switch';sw.innerHTML=`<button type="button" data-kind="exam" class="${!isHw()?'is-active':''}">اختبار</button><button type="button" data-kind="homework" class="${isHw()?'is-active':''}">واجب</button>`;sw.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{if(activeKind===btn.dataset.kind)return;activeKind=btn.dataset.kind;sw.querySelectorAll('button').forEach(b=>b.classList.toggle('is-active',b.dataset.kind===activeKind));const u=new URL(location.href);if(isHw())u.searchParams.set('kind','homework');else u.searchParams.delete('kind');history.replaceState(null,'',u.pathname+u.search+u.hash);onChange()});return sw}
function applyCreateKindLabels(){const form=document.querySelector('#create');if(!form)return;const hw=isHw();const titleIn=form.querySelector('input[name=title]');const instIn=form.querySelector('textarea[name=instructions]');const schedLbl=form.querySelector('label.schedule-field');const submitBtn=form.querySelector('button:not([type=button])');if(titleIn)titleIn.placeholder=hw?'اسم الواجب أو رقم الشعبة':'اسم الاختبار أو رقم الشعبة';if(instIn)instIn.placeholder=hw?'المهام والشروط وتعليمات الواجب':'المهام والشروط وتعليمات الاختبار';if(schedLbl&&schedLbl.firstChild&&schedLbl.firstChild.nodeType===3)schedLbl.firstChild.textContent=hw?'موعد إغلاق الواجب (اختياري)':'موعد إغلاق الاختبار (اختياري)';if(submitBtn)submitBtn.textContent=hw?'إنشاء الواجب':'إنشاء الاختبار'}
async function admin(force=false){const rawData=await api('admin');latestAiConfig=rawData.aiConfig||null;const visibleExams=rawData.exams.filter(e=>isHw()?e.kind==='homework':e.kind!=='homework');const visibleIds=new Set(visibleExams.map(e=>e.id));const visibleAttempts=rawData.attempts.filter(a=>visibleIds.has(a.exam));const d={...rawData,exams:visibleExams,attempts:visibleAttempts};const isCreatePage=location.pathname.endsWith('/create-exam.html');const sig=JSON.stringify({k:activeKind,e:d.exams.map(x=>[x.id,x.closedAt,x.deleted,x.aiGrading]),a:d.attempts.map(x=>[x.id,x.status,x.score,x.updated,x.events?.length,x.aiPending,x.aiError,x.aiGrade?.at,x.manualGrade?.at]),c:d.aiConfig});if(!force&&!isCreatePage&&lastAdminSig&&sig===lastAdminSig){updateLiveStamp();return}lastAdminSig=sig;const prevScroll=window.scrollY;const trashWasOpen=document.querySelector('#list > details')?.open||false;
const statSvg1='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>';
const statSvg2='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/></svg>';
const statSvg3='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>';
const statSvg4='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/></svg>';
const totalAttempts=d.attempts.length,submitted=d.attempts.filter(a=>a.status==='submitted').length,active=d.attempts.filter(a=>a.status==='active').length,available=d.exams.filter(e=>!e.deleted&&!e.closedAt).length;c.innerHTML=`<section class="dashboard-intro"><div><h2>لوحة المهندس</h2><p>مرحبًا بك يا أحمد، إليك مركز التحكم الكامل بالاختبارات والطلاب.</p></div><span class="welcome-badge">● النظام يعمل بكفاءة</span></section><section class="stats"><div class="stat"><span class="label">${isHw()?'الواجبات النشطة':'الاختبارات النشطة'}</span><strong>${available}</strong><span class="icon">${statSvg1}</span></div><div class="stat"><span class="label">${isHw()?'إجمالي الواجبات':'إجمالي الاختبارات'}</span><strong>${d.exams.length}</strong><span class="icon">${statSvg2}</span></div><div class="stat"><span class="label">محاولات قيد التنفيذ</span><strong>${active}</strong><span class="icon">${statSvg3}</span></div><div class="stat"><span class="label">محاولات مسلّمة</span><strong>${submitted}</strong><span class="icon">${statSvg4}</span></div></section><div class="workspace"><section><div class="panel"><div class="panel-head"><div><h3>${isHw()?'الواجبات وإدارة المحاولات':'الاختبارات وإدارة المحاولات'}</h3><p>أنشئ، راقب، قيّم، وراجع أعمال الطلاب من مكان واحد.</p></div></div><div id="list"></div></div></section><aside><div class="quick-card"><h3>إنشاء اختبار أو واجب</h3><p>صمّم اختبارًا أو واجبًا عمليًا مع تعليمات واضحة وتصحيح بالذكاء الاصطناعي (AI) أو يدوي.</p><details><summary>فتح نموذج الإنشاء</summary><form id="create"><input name="title" placeholder="${isHw()?'اسم الواجب أو رقم الشعبة':'اسم الاختبار أو رقم الشعبة'}" required><textarea name="instructions" placeholder="${isHw()?'المهام والشروط وتعليمات الواجب':'المهام والشروط وتعليمات الاختبار'}" required></textarea><label>المدة بالدقائق<input name="minutes" type="number" min="1" max="480" value="60" required></label><label class="schedule-field" for="exam-close-at">${isHw()?'موعد إغلاق الواجب (اختياري)':'موعد إغلاق الاختبار (اختياري)'}<input id="exam-close-at" name="closeAt" type="datetime-local" title="موعد الإغلاق بتوقيت جهازك"></label><button>${isHw()?'إنشاء الواجب':'إنشاء الاختبار'}</button></form></details></div><div class="panel"><div class="panel-head"><div><h3>هوية المنصة</h3><p>إشراف وإدارة بواسطة</p></div></div><strong>لوحة تحكم اختبارات</strong><p style="color:var(--muted);margin-bottom:0">مشرف اختبارات الشبكات والتقييم العملي</p></div></aside></div>`;
if(!isCreatePage){document.querySelector('.dashboard-intro')?.remove();document.querySelector('.workspace aside .panel')?.remove();const w=document.querySelector('.workspace');if(w){w.style.display='block';w.style.width='100%'}const h=document.querySelector('.workspace .panel-head');if(h&&!document.querySelector('#dashboard-refresh')){const b=document.createElement('button');b.id='dashboard-refresh';b.type='button';b.textContent='تحديث النتائج';b.className='secondary';b.onclick=()=>admin(true);h.append(b)}const listEl=document.querySelector('#list');if(listEl){const sw=renderKindSwitch(()=>admin(true));sw.querySelector('[data-kind=exam]').textContent='الاختبارات';sw.querySelector('[data-kind=homework]').textContent='الواجبات';listEl.before(sw)}const createLink=document.querySelector('#create-entry-link');if(createLink){createLink.href='/create-exam.html?kind='+activeKind+'#admin='+encodeURIComponent(key||'');createLink.textContent=isHw()?'＋ إنشاء واجب جديد':'＋ إنشاء اختبار جديد'}}
else{const form=document.querySelector('#create');if(form){const sw=renderKindSwitch(applyCreateKindLabels);form.prepend(sw)}}
document.querySelector('#list').innerHTML=d.exams.map(e=>`<article><h3>${esc(e.title)}</h3><a href="/exams.html#exam=${e.id}" target="_blank">رابط الطلاب</a><p>${e.minutes} دقيقة${e.aiGrading?.enabled?' • تصحيح AI مفعّل ('+(e.aiGrading.maxScore||100)+' درجة)':''}</p>${e.closeAt?`<p class="schedule-note">إغلاق مجدول: ${new Date(e.closeAt).toLocaleString('ar-SA')} (بتوقيت جهازك)</p>`:''}${d.attempts.filter(a=>a.exam===e.id).map(a=>`<article><strong>${esc(a.name)}</strong> — ${a.status==='active'?(Date.now()>a.deadline?'انتهى الوقت':(isHw()?'جارٍ الواجب':'جارٍ الاختبار')):'تم التسليم'} — الدرجة: ${a.score??'بانتظار التسليم'}<p>الأجهزة: ${a.snapshot.devices.length} | آخر حفظ: ${new Date(a.updated||a.started).toLocaleTimeString('ar-SA')} | تنبيهات: ${a.events.length}</p><button data-open="${a.id}">عرض العمل الحالي</button> <button data-download="${a.id}">تنزيل الملف</button></article>`).join('')}</article>`).join('')||(isHw()?'<p>لم تنشئ واجبات بعد.</p>':'<p>لم تنشئ اختبارات بعد.</p>');
c.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const a=d.attempts.find(x=>x.id===b.dataset.open);if(!a)return;const e=d.exams.find(x=>x.id===a.exam);sessionStorage.setItem('exam-review',JSON.stringify({snapshot:a.snapshot,studentName:a.name,examTitle:e?.title||''}));sessionStorage.setItem('exam-review-back',location.href);location.assign('/?review=1')});c.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>{const a=d.attempts.find(a=>a.id===b.dataset.download),link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(a.snapshot,null,2)],{type:'application/json'}));link.download='attempt-'+a.id+'.json';link.click();URL.revokeObjectURL(link.href)});
const scheduleInput=document.querySelector('#exam-close-at');scheduleInput.addEventListener('click',()=>{try{scheduleInput.showPicker?.()}catch{}});examControls(d);addPermanentDelete(d);gradingMode(d);
document.querySelector('#create').onsubmit=async ev=>{ev.preventDefault();try{document.querySelector('#error').textContent='';const f=new FormData(ev.target),aiGrading=window.collectAiGrading?window.collectAiGrading():{enabled:false,maxScore:100},design=window.collectTopologyDesign?window.collectTopologyDesign():{startMode:'scratch',referenceSnapshot:null};await api('admin',{kind:activeKind,title:f.get('title'),instructions:f.get('instructions'),minutes:+f.get('minutes'),closeAt:f.get('closeAt')?new Date(f.get('closeAt')).getTime():null,reveal:false,rules:[],aiGrading,startMode:design.startMode,referenceSnapshot:design.referenceSnapshot,template:null});sessionStorage.removeItem('exam-designer-draft');sessionStorage.removeItem('exam-designer-session');sessionStorage.removeItem('exam-designer-result');location.href='/exams.html?kind='+activeKind+'#admin='+encodeURIComponent(key)}catch(e){fail(e)}};
if(trashWasOpen){const tr=document.querySelector('#list > details');if(tr)tr.open=true}
finalizeAdminView();
if(!isCreatePage){window.scrollTo(0,prevScroll);startLiveDashboardRefresh()}}
function updateLiveStamp(){const el=document.querySelector('#live-refresh-pill');if(!el)return;const s=loadSiteSettings();el.textContent=s.autoRefresh?'● تحديث تلقائي • '+new Date().toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'○ تحديث يدوي'}
let livePollTimer=null;
function startLiveDashboardRefresh(){updateLiveStamp();if(livePollStarted)return;livePollStarted=true;const scheduleNext=()=>{const ms=Math.max(5,Number(loadSiteSettings().refreshSeconds)||12)*1000;livePollTimer=setTimeout(()=>{if(!document.hidden&&!document.querySelector('dialog[open]')&&loadSiteSettings().autoRefresh){admin(false).catch(()=>{})}scheduleNext()},ms)};scheduleNext()}
async function student(){const e=await api(exam);const hw=e.kind==='homework';c.innerHTML=`<div class="student-portal-wrap"><div class="student-portal-card"><div class="student-badge-row"><span class="student-pill">✦ ${hw?'واجب عملي':'اختبار عملي'}</span><span class="student-pill">⏱ المدة: ${e.minutes} دقيقة</span><span class="student-pill">🔒 محاولة واحدة</span></div><h2>${esc(e.title)}</h2><div class="student-instructions-box">${esc(e.instructions)}</div><form><label>اسم المتدرب الثلاثي أو الرباعي<input name="name" placeholder="اكتب اسمك الكامل هنا..." required maxlength="150"></label><label class="student-pledge-box"><input name="pledge" type="checkbox" required><span>أقر بأنني سأنجز ${hw?'الواجب':'الاختبار'} بنفسي دون مساعدة غير مصرح بها، وأوافق على حفظ عملي وسجل نشاطي وإتاحته للمهندس لأغراض التقييم.</span></label><p class="student-warning-note">⚠ تنبيه: مغادرة التبويب تُسجل تلقائياً لدى المشرف، ويستمر العدّاد حتى عند انقطاع الاتصال المؤقت.</p><button style="width:100%;min-height:50px;font-size:16px">أوافق وأبدأ ${hw?'الواجب':'الاختبار'} الآن ←</button></form></div></div>`;c.querySelector('form').onsubmit=async v=>{v.preventDefault();try{if(sessionStorage.getItem('attempt-'+exam))throw Error('بدأت محاولة بالفعل في هذه الجلسة');const a=await api(exam+'/start',{name:new FormData(v.target).get('name'),pledge:true});sessionStorage.setItem('attempt-'+exam,JSON.stringify({...a,instructions:e.instructions}));location.href='/?exam='+exam}catch(e){fail(e)}}}
function finalizeAdminView(){
cleanInterface();
const card=document.querySelector('.quick-card'),w=document.querySelector('.workspace');
document.querySelector('.dashboard-intro')?.remove();
document.querySelector('.workspace aside .panel')?.remove();
if(location.pathname.endsWith('/create-exam.html')){
const form=document.querySelector('#create');card.append(form);card.querySelector('details')?.remove();w.querySelector('section')?.remove();w.style.display='block';
}else{
const topbar=document.querySelector('.topbar');
let tools=document.querySelector('.topbar-tools');
if(!tools&&topbar){tools=document.createElement('div');tools.className='topbar-tools';topbar.append(tools)}
if(tools){
let live=document.querySelector('#live-refresh-pill');
if(!live){live=document.createElement('span');live.id='live-refresh-pill';live.className='live-refresh-pill';tools.append(live)}
let aiCfgBtn=document.querySelector('#ai-settings-btn');
if(!aiCfgBtn){aiCfgBtn=document.createElement('button');aiCfgBtn.id='ai-settings-btn';aiCfgBtn.type='button';aiCfgBtn.className='secondary ai-settings-btn';tools.append(aiCfgBtn)}
const aiReady=latestAiConfig?.enabled&&(latestAiConfig?.hasKey||latestAiConfig?.provider==='openai-local');
aiCfgBtn.innerHTML=`<span class="ai-dot ${aiReady?'is-on':''}"></span> ⚙ الإعدادات`;
aiCfgBtn.onclick=()=>openAiSettingsDialog(latestAiConfig);
}
applySiteSettings();
const refresh=document.querySelector('#dashboard-refresh');
if(refresh&&tools){
refresh.setAttribute('aria-label','تحديث النتائج');refresh.title='تحديث النتائج الآن';
refresh.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.55-1L20 9M4 15l2.35 3A7 7 0 0 0 17.9 17"/></svg>';
tools.append(refresh);
}
card.remove();w.style.display='block';
}
}
(key?admin():exam?student():Promise.reject(Error('افتح رابط المهندس أو رابط الاختبار المخصص لك'))).catch(fail);
