(() => {
  const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });
  const hijriMonths = [
    'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر',
    'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
    'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
  ];
  const gregMonths = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];
  const weekdays = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
  const arNum = new Intl.NumberFormat('ar-SA', { useGrouping: false });
  const pad = n => String(n).padStart(2, '0');

  const hParts = date => Object.fromEntries(
    hijriFmt.formatToParts(date)
      .filter(p => p.type === 'year' || p.type === 'month' || p.type === 'day')
      .map(p => [p.type, +p.value])
  );

  const sameDay = (a, b) =>
    a && b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const toLocalValue = d =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

  function findHijriMonthDays(hYear, hMonth) {
    const now = new Date();
    const todayH = hParts(now);
    const estDays = Math.round((hYear - todayH.year) * 354.367 + (hMonth - todayH.month) * 29.53 - (todayH.day - 1));
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate() + estDays, 12, 0, 0, 0);

    const cmp = p => (p.year - hYear) * 400 + (p.month - hMonth) * 32 + (p.day - 1);
    for (let i = 0; i < 40; i++) {
      const diff = cmp(hParts(cursor));
      if (diff === 0) break;
      cursor.setDate(cursor.getDate() + (diff < 0 ? 1 : -1));
    }

    const days = [];
    for (let i = 0; i < 31; i++) {
      const d = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + i, 12, 0, 0, 0);
      const p = hParts(d);
      if (p.year !== hYear || p.month !== hMonth) break;
      days.push({ date: d, label: arNum.format(p.day) });
    }
    return days;
  }

  function findGregMonthDays(gYear, gMonth) {
    const count = new Date(gYear, gMonth, 0).getDate();
    return Array.from({ length: count }, (_, i) => ({
      date: new Date(gYear, gMonth - 1, i + 1, 12, 0, 0, 0),
      label: arNum.format(i + 1)
    }));
  }

  function formatRemaining(target) {
    const diff = target.getTime() - Date.now();
    if (diff <= 0) return '';
    const totalMins = Math.floor(diff / 60000);
    const days = Math.floor(totalMins / 1440);
    const hours = Math.floor((totalMins % 1440) / 60);
    const mins = totalMins % 60;
    const parts = [];
    if (days > 0) parts.push(days === 1 ? 'يوم' : days === 2 ? 'يومين' : `${arNum.format(days)} أيام`);
    if (hours > 0) parts.push(hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : `${arNum.format(hours)} ساعات`);
    if (days === 0 && mins > 0) parts.push(mins === 1 ? 'دقيقة' : mins === 2 ? 'دقيقتين' : `${arNum.format(mins)} دقيقة`);
    return parts.length ? `بعد ${parts.join(' و ')}` : 'أقل من دقيقة';
  }

  function mount() {
    const input = document.querySelector('#exam-close-at');
    if (!input || input.dataset.scheduleReady) return;
    input.dataset.scheduleReady = '1';

    const label = input.closest('label');
    if (label) {
      label.style.display = 'none';
    }
    input.hidden = true;

    const card = document.createElement('section');
    card.className = 'schedule-card';
    card.setAttribute('aria-label', 'موعد إغلاق الاختبار');
    card.innerHTML = `
      <div class="schedule-head">
        <div>
          <span class="schedule-title">موعد إغلاق الاختبار <small>(اختياري)</small></span>
          <p class="schedule-sub">يُغلق الاختبار تلقائيًا ويُسَلَّم عمل الطلاب عند حلول الموعد.</p>
        </div>
        <span class="schedule-badge">مفتوح بدون موعد</span>
      </div>

      <div class="schedule-presets" role="group" aria-label="اختصارات الموعد">
        <button type="button" class="preset-chip is-active" data-preset="none">بدون إغلاق</button>
        <button type="button" class="preset-chip" data-preset="1h">بعد ساعة</button>
        <button type="button" class="preset-chip" data-preset="3h">بعد ٣ ساعات</button>
        <button type="button" class="preset-chip" data-preset="today">نهاية اليوم</button>
        <button type="button" class="preset-chip" data-preset="tomorrow">غدًا ١١:٥٩ م</button>
        <button type="button" class="preset-chip" data-preset="3d">بعد ٣ أيام</button>
        <button type="button" class="preset-chip" data-preset="7d">بعد أسبوع</button>
        <button type="button" class="preset-chip" data-preset="custom">تحديد مخصص ▾</button>
      </div>

      <div class="schedule-custom" hidden>
        <div class="schedule-custom-grid">
          <div class="schedule-cal-wrap">
            <div class="schedule-mode-tabs" role="tablist" aria-label="نوع التقويم">
              <button type="button" class="mode-tab is-active" data-mode="hijri" role="tab" aria-selected="true">هجري (أم القرى)</button>
              <button type="button" class="mode-tab" data-mode="gregorian" role="tab" aria-selected="false">ميلادي</button>
            </div>
            <div class="schedule-cal-nav">
              <button type="button" class="cal-nav-btn" data-dir="-1" aria-label="الشهر السابق">‹</button>
              <strong class="cal-month-label"></strong>
              <button type="button" class="cal-nav-btn" data-dir="1" aria-label="الشهر التالي">›</button>
            </div>
            <div class="schedule-weekdays">
              ${weekdays.map(w => `<span>${w}</span>`).join('')}
            </div>
            <div class="schedule-days"></div>
          </div>

          <div class="schedule-time-wrap">
            <span class="time-label">وقت الإغلاق</span>
            <input type="time" class="schedule-time-input" value="23:59" aria-label="وقت الإغلاق">
            <div class="time-quick-chips">
              <button type="button" class="time-chip" data-time="12:00">١٢:٠٠ ظ</button>
              <button type="button" class="time-chip" data-time="18:00">٠٦:٠٠ م</button>
              <button type="button" class="time-chip" data-time="22:00">١٠:٠٠ م</button>
              <button type="button" class="time-chip is-active" data-time="23:59">١١:٥٩ م</button>
            </div>
            <small class="time-note">بتوقيت جهازك المحلي</small>
          </div>
        </div>
      </div>

      <div class="schedule-preview" hidden aria-live="polite"></div>
    `;

    (label || input).after(card);

    const badge = card.querySelector('.schedule-badge');
    const presetsWrap = card.querySelector('.schedule-presets');
    const customPanel = card.querySelector('.schedule-custom');
    const monthLabel = card.querySelector('.cal-month-label');
    const daysGrid = card.querySelector('.schedule-days');
    const timeInput = card.querySelector('.schedule-time-input');
    const preview = card.querySelector('.schedule-preview');

    let mode = 'hijri';
    let activePreset = 'none';
    let customOpen = false;
    let selectedDate = null; // Date (local) with chosen date + time

    const initH = hParts(new Date());
    let viewYear = initH.year;
    let viewMonth = initH.month;

    function syncViewToDate(d) {
      if (mode === 'hijri') {
        const p = hParts(d);
        viewYear = p.year;
        viewMonth = p.month;
      } else {
        viewYear = d.getFullYear();
        viewMonth = d.getMonth() + 1;
      }
    }

    function setActivePreset(name) {
      activePreset = name;
      presetsWrap.querySelectorAll('.preset-chip').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.preset === name);
      });
    }

    function renderCalendar() {
      const today = new Date();
      const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);

      monthLabel.textContent = mode === 'hijri'
        ? `${hijriMonths[viewMonth - 1]} ${arNum.format(viewYear)} هـ`
        : `${gregMonths[viewMonth - 1]} ${arNum.format(viewYear)}`;

      const days = mode === 'hijri'
        ? findHijriMonthDays(viewYear, viewMonth)
        : findGregMonthDays(viewYear, viewMonth);

      const firstWeekday = days.length ? days[0].date.getDay() : 0;
      const frag = document.createDocumentFragment();

      for (let i = 0; i < firstWeekday; i++) {
        frag.appendChild(document.createElement('span'));
      }

      for (const item of days) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-day';
        btn.textContent = item.label;
        const isPast = item.date < todayMid;
        if (isPast) btn.disabled = true;
        if (sameDay(item.date, today)) btn.classList.add('is-today');
        if (sameDay(item.date, selectedDate)) btn.classList.add('is-selected');
        btn.title = new Intl.DateTimeFormat('ar-SA', { dateStyle: 'full' }).format(item.date);
        btn.addEventListener('click', () => {
          const [hh, mm] = (timeInput.value || '23:59').split(':').map(Number);
          selectedDate = new Date(
            item.date.getFullYear(),
            item.date.getMonth(),
            item.date.getDate(),
            Number.isFinite(hh) ? hh : 23,
            Number.isFinite(mm) ? mm : 59,
            0,
            0
          );
          setActivePreset('custom');
          updateState();
          renderCalendar();
        });
        frag.appendChild(btn);
      }

      daysGrid.innerHTML = '';
      daysGrid.appendChild(frag);
    }

    function updateTimeChips() {
      card.querySelectorAll('.time-chip').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.time === timeInput.value);
      });
    }

    function updateState() {
      timeInput.setCustomValidity('');

      if (!selectedDate) {
        input.value = '';
        badge.textContent = 'مفتوح بدون موعد';
        badge.className = 'schedule-badge';
        preview.hidden = true;
        preview.className = 'schedule-preview';
        preview.innerHTML = '';
        return;
      }

      const now = new Date();
      if (selectedDate <= now) {
        input.value = '';
        badge.textContent = 'موعد غير صالح';
        badge.className = 'schedule-badge is-error';
        preview.hidden = false;
        preview.className = 'schedule-preview is-error';
        preview.innerHTML = '<span>الموعد المختار مضى؛ اختر وقتًا أو يومًا في المستقبل.</span>';
        timeInput.setCustomValidity('اختر موعدًا في المستقبل');
        return;
      }

      input.value = toLocalValue(selectedDate);
      const rem = formatRemaining(selectedDate);
      badge.textContent = `يغلق ${rem}`;
      badge.className = 'schedule-badge is-set';

      const hijriText = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      }).format(selectedDate);

      const gregText = new Intl.DateTimeFormat('ar-SA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(selectedDate);

      preview.hidden = false;
      preview.className = 'schedule-preview';
      preview.innerHTML = `
        <div class="preview-main">
          <strong>${hijriText}</strong>
          <span>الموافق: ${gregText}</span>
        </div>
        <button type="button" class="preview-clear">إلغاء الموعد</button>
      `;
      preview.querySelector('.preview-clear').addEventListener('click', () => {
        selectedDate = null;
        customOpen = false;
        customPanel.hidden = true;
        setActivePreset('none');
        updateState();
        renderCalendar();
      });
    }

    function applyPreset(preset) {
      const now = new Date();
      if (preset === 'none') {
        selectedDate = null;
        customOpen = false;
        customPanel.hidden = true;
        setActivePreset('none');
        updateState();
        return;
      }

      if (preset === 'custom') {
        customOpen = !customOpen;
        customPanel.hidden = !customOpen;
        if (customOpen && !selectedDate) {
          selectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 0, 0);
          timeInput.value = '23:59';
          updateTimeChips();
        }
        if (selectedDate) syncViewToDate(selectedDate);
        setActivePreset('custom');
        updateState();
        renderCalendar();
        return;
      }

      let target;
      if (preset === '1h') {
        target = new Date(now.getTime() + 60 * 60000);
      } else if (preset === '3h') {
        target = new Date(now.getTime() + 3 * 60 * 60000);
      } else if (preset === 'today') {
        target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0, 0);
        if (target <= now) target.setDate(target.getDate() + 1);
      } else if (preset === 'tomorrow') {
        target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 0, 0);
      } else if (preset === '3d') {
        target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 23, 59, 0, 0);
      } else if (preset === '7d') {
        target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 23, 59, 0, 0);
      }

      selectedDate = target;
      timeInput.value = `${pad(target.getHours())}:${pad(target.getMinutes())}`;
      updateTimeChips();
      syncViewToDate(target);
      customOpen = false;
      customPanel.hidden = true;
      setActivePreset(preset);
      updateState();
      renderCalendar();
    }

    presetsWrap.addEventListener('click', ev => {
      const btn = ev.target.closest('.preset-chip');
      if (btn) applyPreset(btn.dataset.preset);
    });

    card.querySelectorAll('.mode-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        if (mode === tab.dataset.mode) return;
        mode = tab.dataset.mode;
        card.querySelectorAll('.mode-tab').forEach(t => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        syncViewToDate(selectedDate || new Date());
        renderCalendar();
      });
    });

    card.querySelectorAll('.cal-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.dir);
        viewMonth += dir;
        if (viewMonth < 1) {
          viewMonth = 12;
          viewYear -= 1;
        } else if (viewMonth > 12) {
          viewMonth = 1;
          viewYear += 1;
        }
        renderCalendar();
      });
    });

    function onTimeChange() {
      updateTimeChips();
      if (!selectedDate) {
        const now = new Date();
        selectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 0, 0);
      }
      const [hh, mm] = (timeInput.value || '23:59').split(':').map(Number);
      selectedDate.setHours(Number.isFinite(hh) ? hh : 23, Number.isFinite(mm) ? mm : 59, 0, 0);
      setActivePreset('custom');
      updateState();
      renderCalendar();
    }

    timeInput.addEventListener('change', onTimeChange);
    timeInput.addEventListener('input', onTimeChange);

    card.querySelectorAll('.time-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        timeInput.value = btn.dataset.time;
        onTimeChange();
      });
    });

    renderCalendar();
    updateState();
  }

  const content = document.querySelector('#content');
  if (content) {
    new MutationObserver(mount).observe(content, { childList: true, subtree: true });
  }
  mount();
})();
