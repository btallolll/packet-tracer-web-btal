const crypto = require('crypto');
const storage = require('./exam-storage');
const { gradeWithAI, generateExamInstructions, generateExamFromTopology } = require('./exam-grader');

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 5000000) throw new Error('الطلب كبير جدًا');
  }
  return raw ? JSON.parse(raw) : {};
}

function normalizedStudentName(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('ar');
}

const defaultAiConfig = () => ({
  enabled: false,
  provider: 'gemini',
  model: 'gemini-3.1-flash-lite',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1'
});

function buildStudentTemplate(referenceSnapshot, startMode) {
  if (!referenceSnapshot || !Array.isArray(referenceSnapshot.devices) || startMode === 'scratch') {
    return null;
  }
  const devices = referenceSnapshot.devices.map(d => ({
    id: d.id,
    name: d.name,
    type: d.type,
    modelKey: d.modelKey,
    x: d.x,
    y: d.y,
    power: true,
    modules: d.modules ? JSON.parse(JSON.stringify(d.modules)) : {}
  }));
  const links = startMode === 'topology-only' && Array.isArray(referenceSnapshot.links)
    ? JSON.parse(JSON.stringify(referenceSnapshot.links))
    : [];
  const notes = Array.isArray(referenceSnapshot.notes)
    ? JSON.parse(JSON.stringify(referenceSnapshot.notes))
    : [];
  return { devices, links, notes };
}

async function handleRequest(req, res, b, retry = 0) {
  const u = new URL(req.url, 'http://localhost');
  if (!u.pathname.startsWith('/api/exams')) return false;

  const reply = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };

  try {
    const loaded = await storage.load();
    let db = loaded.data;
    let etag = loaded.etag;
    if (!db.aiConfig) db.aiConfig = defaultAiConfig();
    async function save() { etag = await storage.save(db, etag); }
function publicAiConfig() {
  const cfg = db.aiConfig || defaultAiConfig();
  const envKey = cfg.provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY;
  return {
    enabled: !!cfg.enabled,
    provider: cfg.provider || 'gemini',
    model: cfg.model || (cfg.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'),
    baseUrl: cfg.baseUrl || 'https://api.openai.com/v1',
    hasKey: Boolean((cfg.apiKey && cfg.apiKey.trim()) || envKey)
  };
}

async function triggerAutoAIGrade(exam, attempt) {
  if (!exam?.aiGrading?.enabled || !attempt || attempt.status !== 'submitted') return;
  const pub = publicAiConfig();
  if (!pub.enabled || (!pub.hasKey && pub.provider !== 'openai-local')) {
    attempt.aiPending = true;
    await save();
    return;
  }
  attempt.aiPending = true;
  delete attempt.aiError;
  await save();
  try {
    const result = await gradeWithAI({ exam, attempt, aiConfig: db.aiConfig });
    attempt.aiGrade = result;
    attempt.score = result.score;
    attempt.aiPending = false;
    delete attempt.aiError;
    await save();
  } catch (err) {
    attempt.aiPending = false;
    attempt.aiError = err.message || 'تعذر التصحيح بالذكاء الاصطناعي';
    await save();
  }
}

async function finalizeAttemptSubmission(exam, attempt, submittedAt) {
  attempt.status = 'submitted';
  attempt.submitted = submittedAt;
  attempt.results = [];
  if (!attempt.manualGrade && !attempt.aiGrade) delete attempt.score;
  if (exam.aiGrading?.enabled) await triggerAutoAIGrade(exam, attempt);
}

async function closeScheduledExams() {
  let changed = false;
  const now = Date.now();
  for (const e of db.exams) {
    if (!e.closeAt || e.closeAt > now) continue;
    if (!e.closedAt) {
      e.closedAt = e.closeAt;
      changed = true;
    }
    for (const a of db.attempts.filter(a => a.exam === e.id && a.status === 'active')) {
      a.deadline = Math.min(a.deadline, e.closeAt);
      await finalizeAttemptSubmission(e, a, e.closeAt);
      changed = true;
    }
  }
  if (changed) await save();
}

    await closeScheduledExams();
      const admin = req.headers.authorization === db.key;
      const rewrittenPath = u.searchParams.get('examPath');
      const parts = rewrittenPath === null
        ? u.pathname.split('/').filter(Boolean)
        : ['api', 'exams', ...rewrittenPath.split('/').filter(Boolean)];
      const id = parts[2];
      const action = parts[3];

      if (id === 'admin') {
        if (!admin) return reply(403, {});
        if (action === 'ai-draft') {
          if (req.method !== 'POST') return reply(405, {});
          const text = String(b.currentText || '').trim();
          if (!text) {
            return reply(400, { error: 'اكتب المهام والشروط أولًا ليقوم الذكاء الاصطناعي بتحسينها واختصارها' });
          }
          const draft = await generateExamInstructions({
            currentText: text,
            aiConfig: db.aiConfig
          });
          return reply(200, draft);
        }
        if (action === 'ai-from-topology') {
          if (req.method !== 'POST') return reply(405, {});
          if (!b.snapshot || !Array.isArray(b.snapshot.devices) || !b.snapshot.devices.length) {
            return reply(400, { error: 'أضف جهازًا واحدًا على الأقل في المحاكي قبل توليد الأسئلة.' });
          }
          const startMode = ['scratch', 'devices-only', 'topology-only'].includes(b.startMode) ? b.startMode : 'scratch';
          const result = await generateExamFromTopology({
            snapshot: b.snapshot,
            startMode,
            aiConfig: db.aiConfig
          });
          return reply(200, result);
        }
        if (action === 'ai-config') {
          if (req.method === 'GET') return reply(200, { aiConfig: publicAiConfig() });
          if (req.method !== 'POST') return reply(405, {});
          const cfg = db.aiConfig || defaultAiConfig();
          cfg.enabled = !!b.enabled;
          if (['gemini', 'openai', 'openai-local'].includes(b.provider)) cfg.provider = b.provider;
          if (typeof b.model === 'string' && b.model.trim()) cfg.model = b.model.trim().slice(0, 120);
          if (typeof b.baseUrl === 'string' && b.baseUrl.trim()) cfg.baseUrl = b.baseUrl.trim().slice(0, 300);
          if (b.clearKey) cfg.apiKey = '';
          else if (typeof b.apiKey === 'string' && b.apiKey.trim()) cfg.apiKey = b.apiKey.trim();
          db.aiConfig = cfg;
          await save();
          return reply(200, { ok: true, aiConfig: publicAiConfig() });
        }
        if (!action && req.method === 'GET') {
          return reply(200, { exams: db.exams, attempts: db.attempts, aiConfig: publicAiConfig() });
        }
        if (!action && req.method === 'POST') {
          const closeDays = Number.isFinite(+b.closeDays) && +b.closeDays >= 1 && +b.closeDays <= 365 ? +b.closeDays : 0;
          if (!b.title || !Number.isFinite(+b.minutes) || +b.minutes < 1 || +b.minutes > 480) {
            return reply(400, { error: 'تحقق من العنوان والمدة' });
          }
          const closeAt = b.closeAt == null || b.closeAt === ''
            ? (closeDays ? Date.now() + closeDays * 86400000 : null)
            : b.closeAt;
          if (closeAt !== null && (typeof closeAt !== 'number' || !Number.isFinite(closeAt) || closeAt <= Date.now())) {
            return reply(400, { error: 'اختر تاريخ ووقت إغلاق في المستقبل' });
          }
          const aiMax = Number(b.aiGrading?.maxScore);
          const startMode = ['scratch', 'devices-only', 'topology-only'].includes(b.startMode) ? b.startMode : 'scratch';
          const referenceSnapshot = b.referenceSnapshot && Array.isArray(b.referenceSnapshot.devices)
            ? b.referenceSnapshot
            : null;
          const template = referenceSnapshot
            ? buildStudentTemplate(referenceSnapshot, startMode)
            : (b.template || null);
          const e = {
            id: crypto.randomUUID(),
            kind: b.kind === 'homework' ? 'homework' : 'exam',
            title: String(b.title),
            instructions: String(b.instructions || ''),
            minutes: +b.minutes,
            closeDays,
            closeAt,
            reveal: !!b.reveal,
            rules: Array.isArray(b.rules) ? b.rules : [],
            aiGrading: {
              enabled: !!b.aiGrading?.enabled,
              maxScore: Number.isFinite(aiMax) && aiMax > 0 && aiMax <= 1000 ? aiMax : 100
            },
            startMode,
            referenceSnapshot,
            template
          };
          db.exams.push(e);
          await save();
          return reply(200, e);
        }
      }

      const e = db.exams.find(x => x.id === id);
      if (!e) return reply(404, { error: 'الاختبار غير موجود' });

      if (action === 'start') {
        const nameKey = normalizedStudentName(b.name);
        if (!nameKey) return reply(400, { error: 'أدخل اسمك الكامل بشكل صحيح' });
        const previous = db.attempts.find(a => a.exam === id && normalizedStudentName(a.name) === nameKey);
        if (previous) {
          return reply(409, {
            error: previous.status === 'submitted' || Date.now() >= previous.deadline
              ? 'لقد استخدمت فرصتك في هذا الاختبار. لا يمكن التسجيل بالاسم نفسه مرة أخرى.'
              : 'لديك محاولة بدأت بالفعل بهذا الاسم. راجع المهندس إذا واجهت مشكلة في الدخول.'
          });
        }
      }

      if (action === 'ai-toggle') {
        if (!admin) return reply(403, {});
        if (req.method !== 'POST') return reply(405, {});
        const maxScore = Number(b.maxScore);
        e.aiGrading = {
          enabled: !!b.enabled,
          maxScore: Number.isFinite(maxScore) && maxScore > 0 && maxScore <= 1000
            ? maxScore
            : (e.aiGrading?.maxScore || 100)
        };
        await save();
        return reply(200, { ok: true, aiGrading: e.aiGrading });
      }

      if (action === 'ai-grade') {
        if (!admin) return reply(403, {});
        if (req.method !== 'POST') return reply(405, {});
        if (!e.aiGrading?.enabled) {
          return reply(409, { error: 'يجب تفعيل التصحيح بالذكاء الاصطناعي لهذا الاختبار أولًا.' });
        }
        const targets = b.attemptId === 'all'
          ? db.attempts.filter(a => a.exam === id && a.status === 'submitted' && !a.aiGrade)
          : db.attempts.filter(a => a.exam === id && a.id === b.attemptId && a.status === 'submitted');
        if (!targets.length) return reply(409, { error: 'لا توجد محاولات مسلّمة لتصحيحها' });

        const graded = [];
        for (const a of targets) {
          const result = await gradeWithAI({ exam: e, attempt: a, aiConfig: db.aiConfig });
          a.aiGrade = result;
          a.score = result.score;
          a.aiPending = false;
          delete a.aiError;
          graded.push({ attemptId: a.id, score: result.score, total: result.total });
        }
        await save();
        return reply(200, { ok: true, graded });
      }

      if (action === 'grade') {
        if (!admin) return reply(403, {});
        if (req.method !== 'POST') return reply(405, {});
        const a = db.attempts.find(a => a.id === b.attemptId && a.exam === id);
        if (!a || a.status !== 'submitted') return reply(409, { error: 'يمكن تقييم المحاولات المسلّمة فقط' });
        if (!Number.isFinite(b.score) || !Number.isFinite(b.total) || b.total <= 0 || b.score < 0 || b.score > b.total) {
          return reply(400, { error: 'تحقق من الدرجة والمجموع' });
        }
        a.manualGrade = { score: b.score, total: b.total, feedback: String(b.feedback || '').slice(0, 5000), at: Date.now() };
        a.score = b.score;
        await save();
        return reply(200, { ok: true });
      }

      if (action === 'purge') {
        if (!admin) return reply(403, {});
        if (req.method !== 'POST') return reply(405, {});
        if (!e.deleted) return reply(409, { error: 'انقل الاختبار إلى المحذوفات أولًا' });
        if (b.confirmId !== e.id) return reply(400, { error: 'تأكيد الحذف مطلوب' });
        db.attempts = db.attempts.filter(a => a.exam !== e.id);
        db.exams = db.exams.filter(x => x.id !== e.id);
        await save();
        return reply(200, { ok: true });
      }

      if (['end', 'delete', 'restore'].includes(action)) {
        if (!admin) return reply(403, {});
        if (req.method !== 'POST') return reply(405, {});
        if (action === 'restore') {
          e.deleted = false;
        } else {
          e.closedAt = e.closedAt || Date.now();
          if (action === 'delete') e.deleted = true;
          for (const a of db.attempts.filter(a => a.exam === id && a.status === 'active')) {
            a.deadline = Math.min(a.deadline, e.closedAt);
          }
        }
        await save();
        return reply(200, { ok: true });
      }

      if (e.deleted && !admin && action === 'start') return reply(410, { error: 'تم حذف الاختبار' });
      if (e.closedAt && action === 'start') return reply(409, { error: 'أنهى المهندس هذا الاختبار؛ لا يمكن بدء محاولة جديدة' });
      if (e.closeAt && Date.now() >= e.closeAt && action === 'start') return reply(409, { error: 'انتهت مدة التسجيل في هذا الاختبار' });

      if (req.method === 'GET') {
        return reply(200, { id: e.id, kind: e.kind || 'exam', title: e.title, instructions: e.instructions, minutes: e.minutes, closeAt: e.closeAt, closed: !!e.closedAt, deleted: !!e.deleted });
      }

      if (action === 'start') {
        if (!String(b.name || '').trim() || !b.pledge) return reply(400, { error: 'الاسم والإقرار مطلوبان' });
        const a = {
          id: crypto.randomUUID(),
          token: crypto.randomBytes(32).toString('hex'),
          exam: id,
          name: String(b.name).slice(0, 150),
          started: Date.now(),
          deadline: Math.min(Date.now() + e.minutes * 60000, e.closeAt || Infinity),
          status: 'active',
          snapshot: e.template || { devices: [], links: [], notes: [] },
          events: []
        };
        db.attempts.push(a);
        await save();
        return reply(200, a);
      }

      const a = db.attempts.find(x => x.id === b.id && x.exam === id && x.token === b.token);
      if (!a) return reply(403, {});

      if (a.status === 'active') {
        if (b.snapshot && Array.isArray(b.snapshot.devices) && Array.isArray(b.snapshot.links)) {
          a.snapshot = b.snapshot;
        }
        a.updated = Date.now();
        if (b.event) a.events.push({ at: Date.now(), type: String(b.event).slice(0, 100) });
        if (action === 'submit' || Date.now() >= a.deadline) {
          await finalizeAttemptSubmission(e, a, Date.now());
        }
        await save();
      }

      if (!e.rules.length && !a.manualGrade && !a.aiGrade && a.score !== undefined) {
        delete a.score;
        await save();
      }
      reply(200, { status: a.status, deadline: a.deadline });
    } catch (err) {
      const conflict = err.name === 'BlobPreconditionFailedError' || /ETag mismatch|Precondition failed/i.test(err.message || '');
      if (conflict && retry < 6) {
        await new Promise(resolve => setTimeout(resolve, 25 + Math.floor(Math.random() * 75)));
        return handleRequest(req, res, b, retry + 1);
      }
      reply(conflict ? 409 : 400, { error: conflict ? 'تعارض مؤقت في الحفظ؛ حاول مرة أخرى' : err.message || 'تعذر معالجة الطلب' });
    }
}

module.exports = async (req, res) => {
  let body;
  try {
    body = typeof req.body === 'object' && req.body !== null ? req.body
      : typeof req.body === 'string' ? JSON.parse(req.body)
      : await readBody(req);
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: err.message || 'تعذر قراءة الطلب' }));
    return;
  }
  return handleRequest(req, res, body);
};
