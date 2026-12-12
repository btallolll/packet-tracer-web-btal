(async()=>{
const q=new URLSearchParams(location.search);if(q.has('review')){
  const raw=sessionStorage.getItem('exam-review');
  const review=raw?JSON.parse(raw):null;
  if(review)PT.examImport(review.snapshot||review);
  const panel=document.createElement('aside');
  panel.dir='rtl';
  panel.style='position:fixed;top:68px;right:14px;z-index:99999;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:14px;padding:12px 16px;box-shadow:0 12px 32px #0002;font-family:system-ui,sans-serif;max-width:min(380px,calc(100vw - 28px))';
  const title=document.createElement('strong');
  title.textContent=review?.studentName?'عرض عمل الطالب: '+review.studentName:'عرض عمل الطالب';
  panel.append(title);
  if(review?.examTitle){const exam=document.createElement('div');exam.textContent=review.examTitle;panel.append(exam)}
  if(!review){const missing=document.createElement('div');missing.textContent='تعذر العثور على العمل المحفوظ. ارجع إلى لوحة المهندس وافتحه مجددًا.';panel.append(missing)}
  const back=document.createElement('a');
  back.textContent='العودة إلى لوحة المهندس';
  const backUrl=new URL(sessionStorage.getItem('exam-review-back')||'/exams.html',location.origin);
  back.href=backUrl.origin===location.origin?backUrl.href:'/exams.html';
  back.style='display:block;margin-top:10px;color:#2563eb;font-weight:700';
  panel.append(back);
  document.body.append(panel);
  return
}
if(q.has('design')){
const rawSession=sessionStorage.getItem('exam-designer-session');
if(!rawSession){alert('انتهت جلسة تصميم الاختبار. افتح المحاكي من صفحة إنشاء الاختبار.');location.replace('/exams.html');return}
const sess=JSON.parse(rawSession);
if(sess.initialSnapshot&&Array.isArray(sess.initialSnapshot.devices)&&sess.initialSnapshot.devices.length){PT.examImport(sess.initialSnapshot)}
const panel=document.createElement('aside');panel.dir='rtl';
panel.style='position:fixed;bottom:14px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);background:rgba(255,255,255,0.94);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#0f172a;border:1px solid rgba(37,99,235,0.35);border-radius:16px;padding:10px 14px;z-index:99999;box-shadow:0 12px 32px -6px rgba(15,23,42,0.25);font-family:"IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif;line-height:1.4';
panel.innerHTML='<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center"><strong style="font-size:13.5px;color:#1d4ed8;white-space:nowrap">✦ وضع تصميم الاختبار</strong><div id="design-actions" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><button id="design-done" type="button" style="font-size:13px;font-weight:800;padding:7px 14px;border-radius:10px;border:0;color:#fff;background:linear-gradient(135deg,#2563eb,#1d4ed8);box-shadow:0 6px 14px -4px rgba(37,99,235,0.45);cursor:pointer;white-space:nowrap">✓ تم — توليد الأسئلة بالـ AI</button><button id="design-save-only" type="button" hidden style="font-size:12.5px;font-weight:700;padding:7px 11px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;cursor:pointer;white-space:nowrap">حفظ بدون AI</button><button id="design-cancel" type="button" style="font-size:12.5px;font-weight:700;padding:7px 11px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;color:#475569;cursor:pointer;white-space:nowrap">إلغاء</button></div><button id="design-toggle" type="button" title="تصغير / توسيع" style="font-size:12px;font-weight:700;padding:5px 9px;border-radius:8px;border:1px solid #cbd5e1;background:#f1f5f9;color:#334155;cursor:pointer">− تصغير</button></div><div id="design-status" hidden style="font-size:12px;color:#be123c;margin-top:6px;text-align:center"></div>';
document.body.append(panel);
const doneBtn=panel.querySelector('#design-done'),saveOnlyBtn=panel.querySelector('#design-save-only'),cancelBtn=panel.querySelector('#design-cancel'),toggleBtn=panel.querySelector('#design-toggle'),actionsEl=panel.querySelector('#design-actions'),statusEl=panel.querySelector('#design-status');
let minimized=false;
toggleBtn.onclick=()=>{minimized=!minimized;actionsEl.style.display=minimized?'none':'flex';statusEl.hidden=minimized||!statusEl.textContent;toggleBtn.textContent=minimized?'+ إظهار':'− تصغير'};
const goBack=()=>location.href=sess.returnUrl||('/create-exam.html#admin='+encodeURIComponent(sess.adminKey||''));
cancelBtn.onclick=goBack;
saveOnlyBtn.onclick=()=>{
const snapshot=PT.examExport();
sessionStorage.setItem('exam-designer-result',JSON.stringify({referenceSnapshot:snapshot,generatedInstructions:''}));
goBack();
};
doneBtn.onclick=async()=>{
const snapshot=PT.examExport();
if(!snapshot||!Array.isArray(snapshot.devices)||!snapshot.devices.length){statusEl.hidden=false;statusEl.style.color='#be123c';statusEl.textContent='أضف جهازًا واحدًا على الأقل في الشبكة قبل النقر على «تم».';return}
statusEl.hidden=false;
statusEl.style.color='#1d4ed8';
statusEl.textContent='⏳ جارٍ قراءة الشبكة وتوليد الأسئلة بالذكاء الاصطناعي...';
doneBtn.disabled=true;
try{
const r=await fetch('/api/exams/admin/ai-from-topology',{method:'POST',headers:{'Content-Type':'application/json','Authorization':sess.adminKey||''},body:JSON.stringify({snapshot,startMode:sess.startMode||'scratch'})});
const d=await r.json().catch(()=>({}));
if(!r.ok)throw Error(d.error||'تعذر توليد الأسئلة بالـ AI');
sessionStorage.setItem('exam-designer-result',JSON.stringify({referenceSnapshot:snapshot,generatedInstructions:d.instructions||''}));
goBack();
}catch(err){
statusEl.hidden=false;
statusEl.style.color='#be123c';
statusEl.textContent=err.message||'تعذر توليد الأسئلة بالـ AI';
saveOnlyBtn.hidden=false;
doneBtn.disabled=false;
}
};
return;
}
const id=q.get('exam');if(!id)return;const raw=sessionStorage.getItem('attempt-'+id);if(!raw){location.replace('/exams.html#exam='+id);return}const a=JSON.parse(raw);PT.examImport(a.snapshot);
const bar=document.createElement('aside');bar.id='exam-session-bar';bar.dir='rtl';bar.style='position:fixed;top:68px;right:14px;max-width:340px;max-height:44vh;overflow:auto;background:rgba(255,255,255,0.88);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#0f172a;border:1px solid rgba(37,99,235,0.3);border-radius:20px;padding:16px 18px;z-index:99999;box-shadow:0 18px 42px -8px rgba(15,23,42,0.22)';bar.innerHTML='<strong style="display:block;font-size:17px;color:#1d4ed8;margin-bottom:4px">✦ جلستك الحالية</strong><strong>الوقت المتبقي: <span id="exam-time"></span></strong><details><summary style="cursor:pointer;font-weight:700">المهام والتعليمات</summary><p style="white-space:pre-wrap;margin:8px 0 0;font-size:13.5px;color:#334155"></p></details><small id="exam-save" style="color:#64748b;display:block;margin:6px 0 10px">● الحفظ التلقائي نشط</small><button id="exam-submit" type="button">تسليم العمل نهائيًا</button>';bar.querySelector('p').textContent=a.instructions;document.body.append(bar);if(innerWidth<=700)bar.querySelector('details').open=false;
const deviceModal=document.getElementById('pt-device-modal');
if(deviceModal){const updateBarVisibility=()=>{bar.hidden=!deviceModal.classList.contains('hidden')};new MutationObserver(updateBarVisibility).observe(deviceModal,{attributes:true,attributeFilter:['class']});updateBarVisibility()}
const mobileStyle=document.createElement('style');mobileStyle.textContent='body>aside{font-family:"IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif;line-height:1.6}body>aside details{margin:10px 0;padding:10px 12px;background:rgba(241,245,249,0.85);border:1px solid rgba(148,163,184,0.3);border-radius:13px}body>aside #exam-time{display:inline-block;min-width:62px;text-align:center;color:#e11d48;font-size:20px;font-weight:800;background:rgba(225,29,72,0.08);padding:2px 10px;border-radius:999px}body>aside #exam-submit{width:100%;font-size:14.5px;font-weight:800;padding:10px 14px;border-radius:12px;border:0;color:#fff;background:linear-gradient(135deg,#e11d48,#be123c);box-shadow:0 8px 18px -6px rgba(225,29,72,0.55);cursor:pointer}@media(max-width:700px){body>aside{top:8px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:calc(100vw - 32px)!important;max-width:310px!important;max-height:none!important;padding:12px!important;font-size:13px!important}body>aside button{display:block;width:100%;margin-top:7px;min-height:38px}body>aside strong{font-size:15.5px!important}body>aside #exam-time{font-size:17px!important}}';document.head.append(mobileStyle);
let done=a.status!=='active',busy=false,pending=[];
async function sync(submit=false){if(done||busy)return;busy=true;const snapshot=PT.examExport();a.snapshot=snapshot;sessionStorage.setItem('attempt-'+id,JSON.stringify(a));const event=pending.join(', ');pending=[];try{const r=await fetch('/api/exams/'+id+'/'+(submit?'submit':'save'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:a.id,token:a.token,snapshot,event})});if(!r.ok)throw Error();const d=await r.json();bar.querySelector('#exam-save').textContent='✓ تم الحفظ • '+new Date().toLocaleTimeString('ar-SA');if(d.status==='submitted'){done=true;a.status='submitted';sessionStorage.setItem('attempt-'+id,JSON.stringify(a));const cover=document.createElement('div');cover.style='position:fixed;inset:0;background:radial-gradient(circle at top,#dbeafe,#eef3fb 60%);z-index:2147483647;display:grid;place-items:center;direction:rtl;font-family:"IBM Plex Sans Arabic",system-ui,sans-serif;padding:24px';cover.innerHTML=`<div style="background:rgba(255,255,255,0.88);backdrop-filter:blur(20px);border:1px solid #fff;border-radius:28px;padding:42px 36px;max-width:480px;text-align:center;box-shadow:0 24px 60px rgba(15,23,42,0.12)"><div style="width:68px;height:68px;margin:0 auto 16px;border-radius:22px;background:rgba(16,185,129,0.14);color:#059669;display:grid;place-items:center;font-size:32px;font-weight:800">✓</div><h2 style="margin:0 0 8px;font-size:24px;color:#0f172a">تم تسليم عملك بنجاح</h2><p style="margin:0;color:#64748b;font-size:16px">${d.score!==undefined?'الدرجة المرصودة: <strong>'+d.score+'</strong>':'وصلت محاولتك إلى لوحة المهندس للمراجعة والتقييم.'}</p></div>`;document.body.append(cover)}}catch(e){if(event)pending.push(event);bar.querySelector('#exam-save').textContent='⚠ تعذر الاتصال — محفوظ محلياً، جارٍ المحاولة'}finally{busy=false}}
bar.querySelector('#exam-submit').onclick=()=>{if(confirm('هل تؤكد تسليم الاختبار نهائيًا؟ لن تتمكن من تعديل المحاولة بعد ذلك.'))sync(true)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!done){pending.push('مغادرة تبويب الاختبار');sync()}});
window.addEventListener('beforeunload',e=>{if(!done){e.preventDefault();e.returnValue=''}});
setInterval(()=>{const left=Math.max(0,Math.ceil((a.deadline-Date.now())/1000));bar.querySelector('#exam-time').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(!left)sync(true)},1000);setInterval(()=>{if(!document.hidden)sync()},10000);if(done){done=false;await sync(true)}
})().catch(console.error);
