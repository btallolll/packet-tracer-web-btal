const path = require('path');

// Load the simulator's core & network engine in Node.js for accurate Ping & topology evaluation.
const PT = require(path.join(__dirname, 'js', 'core.js'));
require(path.join(__dirname, 'js', 'network.js'));

function buildNetworkFromSnapshot(snapshot) {
  const net = new PT.NetworkEngine();
  const devices = Array.isArray(snapshot?.devices) ? snapshot.devices : [];
  const links = Array.isArray(snapshot?.links) ? snapshot.links : [];

  for (const raw of devices) {
    const model = raw.modelKey ? PT.getModel(raw.modelKey) : null;
    const dev = {
      ...raw,
      power: raw.power !== false,
      modules: raw.modules || {},
      baseMac: raw.baseMac || PT.randomBaseMac(),
      ports: Array.isArray(raw.ports) && raw.ports.length
        ? raw.ports.map(p => ({ ...p, linkId: null, lineUp: false }))
        : [],
      rt: { lastStatus: {}, mac: [], arp: [] }
    };
    if (!dev.ports.length && model) {
      PT.buildPorts(dev);
      dev.ports.forEach(p => { p.linkId = null; p.lineUp = false; });
    }
    dev.cfg = raw.cfg
      ? JSON.parse(JSON.stringify(raw.cfg))
      : (model ? PT.defaultCfg(dev) : { ifaces: {}, vlans: {}, routes: [], host: {} });
    net.devices.push(dev);
  }

  for (const l of links) {
    const devA = net.getDevice(l.devA);
    const devB = net.getDevice(l.devB);
    if (!devA || !devB) continue;
    const pA = devA.ports.find(p => p.name === l.portA);
    const pB = devB.ports.find(p => p.name === l.portB);
    if (!pA || !pB) continue;
    const linkId = l.id || `l_${net.links.length}`;
    pA.linkId = linkId;
    pB.linkId = linkId;
    net.links.push({ ...l, id: linkId });
  }

  net.refreshLinkStates();
  return net;
}

function findDeviceIp(dev) {
  if (!dev?.cfg?.ifaces) return '';
  for (const ifc of Object.values(dev.cfg.ifaces)) {
    if (ifc && ifc.ip && !ifc.shutdown) return ifc.ip;
  }
  return '';
}

function runSnapshotPing(snapshot, srcName, target, cachedNet) {
  try {
    const net = cachedNet || buildNetworkFromSnapshot(snapshot);
    const srcDev = net.devices.find(d => d.name === srcName || d.cfg?.hostname === srcName);
    if (!srcDev) return { success: false, reason: 'الجهاز المصدر غير موجود' };

    let targetIp = String(target || '').trim();
    if (!PT.isIp(targetIp)) {
      const dstDev = net.devices.find(d => d.name === targetIp || d.cfg?.hostname === targetIp);
      if (!dstDev) return { success: false, reason: 'الجهاز الهدف غير موجود' };
      targetIp = findDeviceIp(dstDev);
      if (!targetIp) return { success: false, reason: 'الجهاز الهدف لا يملك عنوان IP مفعّل' };
    }

    const res = net.runPing(srcDev, targetIp, false);
    return { success: !!res.success, targetIp, hops: res.hops || [] };
  } catch (err) {
    return { success: false, reason: err.message };
  }
}

function getAllRoutes(dev) {
  const list = [];
  if (Array.isArray(dev?.cfg?.routes)) list.push(...dev.cfg.routes);
  if (Array.isArray(dev?.cfg?.staticRoutes)) list.push(...dev.cfg.staticRoutes);
  return list;
}

function matchesRule(snapshot, r, cachedNet) {
  const devices = Array.isArray(snapshot?.devices) ? snapshot.devices : [];
  const links = Array.isArray(snapshot?.links) ? snapshot.links : [];

  if (r.kind === 'ping') {
    return runSnapshotPing(snapshot, r.device, r.target, cachedNet).success;
  }

  const candidates = devices.filter(d => d.name === r.device || d.cfg?.hostname === r.device);
  if (candidates.length !== 1) return false;
  const d = candidates[0];

  if (r.kind === 'link') {
    const others = devices.filter(x => x.name === r.other || x.cfg?.hostname === r.other);
    if (others.length !== 1) return false;
    return links.some(l =>
      (l.devA === d.id && l.portA === r.portA && l.devB === others[0].id && l.portB === r.portB) ||
      (l.devB === d.id && l.portB === r.portA && l.devA === others[0].id && l.portA === r.portB)
    );
  }

  if (r.kind === 'vlan') {
    const v = d.cfg?.vlans?.[String(r.vlanId)];
    if (!v) return false;
    if (r.vlanName && String(v.name || '').trim().toLowerCase() !== String(r.vlanName).trim().toLowerCase()) {
      return false;
    }
    return true;
  }

  if (r.kind === 'switchport') {
    const iface = d.cfg?.ifaces?.[r.port];
    if (!iface) return false;
    if (r.mode && iface.mode !== r.mode) return false;
    if (r.mode === 'access' && r.vlanId !== undefined && r.vlanId !== '') {
      if (String(iface.accessVlan || 1) !== String(r.vlanId)) return false;
    }
    return true;
  }

  if (r.kind === 'route') {
    const routes = getAllRoutes(d);
    return routes.some(rt => {
      const dst = rt.network || rt.dst || rt.net || '';
      const mask = rt.mask || '';
      const hop = rt.nextHop || rt.hop || '';
      if (r.dst && dst !== r.dst) return false;
      if (r.mask && mask !== r.mask) return false;
      if (r.nextHop && hop !== r.nextHop) return false;
      return true;
    });
  }

  if (r.kind === 'rip') {
    const nets = d.cfg?.rip?.networks || [];
    return nets.includes(String(r.network || '').trim());
  }

  if (r.kind === 'ospf') {
    const procs = Object.values(d.cfg?.ospf || {});
    return procs.some(p => (p.networks || []).some(n => {
      const netMatch = !r.network || n.network === r.network;
      const areaMatch = r.area === undefined || r.area === '' || String(n.area) === String(r.area);
      return netMatch && areaMatch;
    }));
  }

  if (r.kind === 'dhcp') {
    if (d.type === 'server') {
      return !!d.cfg?.services?.dhcp?.on;
    }
    const pools = d.cfg?.dhcpPools || {};
    if (r.pool) return Boolean(pools[r.pool]);
    return Object.keys(pools).length > 0;
  }

  const value = String(r.path || '').split('.').reduce((v, k) => v && v[k], d);
  return value !== undefined && String(value) === String(r.value);
}

function evaluateRules(snapshot, rules) {
  const list = Array.isArray(rules) ? rules : [];
  const needsNet = list.some(r => r.kind === 'ping');
  const cachedNet = needsNet ? buildNetworkFromSnapshot(snapshot) : null;
  const results = list.map(r => ({ ...r, passed: matchesRule(snapshot, r, cachedNet) }));
  const score = results.reduce((n, r) => n + (r.passed ? Number(r.points) || 0 : 0), 0);
  return { results, score };
}

function summarizeSnapshotForAI(snapshot) {
  const net = buildNetworkFromSnapshot(snapshot);
  const devices = net.devices.map(d => {
    const ifaces = {};
    for (const [port, ifc] of Object.entries(d.cfg?.ifaces || {})) {
      const compact = {};
      if (ifc.ip) compact.ip = ifc.ip;
      if (ifc.mask) compact.mask = ifc.mask;
      if (ifc.shutdown) compact.shutdown = true;
      if (ifc.mode && ifc.mode !== 'dynamic auto') compact.mode = ifc.mode;
      if (ifc.accessVlan && ifc.accessVlan !== 1) compact.accessVlan = ifc.accessVlan;
      if (ifc.vlanId) compact.vlanId = ifc.vlanId;
      if (Object.keys(compact).length) ifaces[port] = compact;
    }

    const customVlans = {};
    for (const [vid, v] of Object.entries(d.cfg?.vlans || {})) {
      if (!['1', '1002', '1003', '1004', '1005'].includes(String(vid))) {
        customVlans[vid] = v.name || '';
      }
    }

    const info = {
      name: d.name,
      type: d.type,
      model: d.modelKey || d.type,
      hostname: d.cfg?.hostname || d.name,
      ifaces
    };
    if (d.cfg?.host?.gateway || d.cfg?.host?.dns || d.cfg?.host?.dhcp) {
      info.host = {
        gateway: d.cfg.host.gateway || '',
        dns: d.cfg.host.dns || '',
        dhcp: !!d.cfg.host.dhcp
      };
    }
    if (Object.keys(customVlans).length) info.vlans = customVlans;
    const routes = getAllRoutes(d);
    if (routes.length) info.routes = routes;
    if (d.cfg?.rip?.networks?.length) info.rip = d.cfg.rip.networks;
    if (d.cfg?.ospf && Object.keys(d.cfg.ospf).length) info.ospf = d.cfg.ospf;
    if (d.cfg?.services?.dhcp?.on) info.dhcpServer = d.cfg.services.dhcp.pools;
    if (d.cfg?.dhcpPools && Object.keys(d.cfg.dhcpPools).length) info.dhcpPools = d.cfg.dhcpPools;
    return info;
  });

  const links = net.links.map(l => {
    const a = net.getDevice(l.devA);
    const b = net.getDevice(l.devB);
    return a && b ? `${a.name}:${l.portA} <-> ${b.name}:${l.portB} (${l.cableType || 'cable'})` : null;
  }).filter(Boolean);

  // Pairwise Ping verification among end devices with active IPs
  const hosts = net.devices.filter(d => ['pc', 'laptop', 'server'].includes(d.type) && findDeviceIp(d));
  const pingTests = [];
  for (let i = 0; i < hosts.length && pingTests.length < 25; i++) {
    for (let j = i + 1; j < hosts.length && pingTests.length < 25; j++) {
      const targetIp = findDeviceIp(hosts[j]);
      const res = net.runPing(hosts[i], targetIp, false);
      pingTests.push({
        from: hosts[i].name,
        to: `${hosts[j].name} (${targetIp})`,
        success: !!res.success
      });
    }
  }

  return { devices, links, pingTests };
}

function extractJson(text) {
  const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) throw new Error('استجابة الذكاء الاصطناعي لم تتضمن JSON صالحًا');
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function gradeWithAI({ exam, attempt, aiConfig }) {
  const provider = aiConfig?.provider || 'gemini';
  const apiKey = (aiConfig?.apiKey || (provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY) || '').trim();
  const model = (aiConfig?.model || (provider === 'gemini' ? 'gemini-3.1-flash-lite' : 'gpt-4o-mini')).trim();
  const baseUrl = (aiConfig?.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const maxScore = Number(exam?.aiGrading?.maxScore) || 100;

  if (!aiConfig?.enabled) {
    throw new Error('محرك الذكاء الاصطناعي غير مفعّل. فعّله أولًا من «إعدادات تصحيح AI».');
  }
  if (!apiKey && provider !== 'openai-local') {
    throw new Error('مفتاح API للذكاء الاصطناعي غير مضبوط. أضفه من «إعدادات تصحيح AI».');
  }

  const networkSummary = summarizeSnapshotForAI(attempt.snapshot);
  const systemPrompt = [
    'أنت مهندس شبكات سيسكو (Cisco CCNA) ومصحح اختبارات عملي دقيق وعادل.',
    'مهمتك قراءة تعليمات وشروط الاختبار التي كتبها المهندس، ومقارنتها بعمل الطالب الفعلي (الأجهزة، التوصيلات، عناوين IP، البوابات، VLANs، التوجيه، ونتائج Ping المتحققة من المحاكي).',
    exam?.referenceSnapshot ? 'يتوفر أيضًا التصميم المرجعي الكامل الذي نفّذه المهندس (referenceNetwork)؛ استخدمه كمرجع دقيق للتحقق من مطابقة الطالب للأجهزة والتوصيلات والإعدادات.' : '',
    'أعد النتيجة بصيغة JSON فقط دون أي نص خارجه، وبالبنية التالية:',
    '{"score": number, "total": number, "summary": "ملخص عربي واضح لأداء الطالب", "breakdown": [{"item": "اسم الشرط أو المهمة", "passed": boolean, "score": number, "maxScore": number, "reason": "سبب الدرجة بالعربية"}]}',
    `يجب أن يكون total مساويًا لـ ${maxScore}، و score بين 0 و ${maxScore} ومساويًا لمجموع درجات breakdown.`
  ].filter(Boolean).join('\n');

  const userPayload = {
    examTitle: exam.title,
    instructionsAndRequirements: exam.instructions,
    maxScore,
    studentName: attempt.name,
    studentNetwork: networkSummary
  };
  if (exam?.referenceSnapshot) {
    userPayload.referenceNetwork = summarizeSnapshotForAI(exam.referenceSnapshot);
  }
  const userPrompt = JSON.stringify(userPayload, null, 2);

  let rawText = '';

  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || `خطأ من Gemini (HTTP ${res.status})`);
    rawText = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  } else {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || `خطأ من مزود AI (HTTP ${res.status})`);
    rawText = data.choices?.[0]?.message?.content || '';
  }

  const parsed = extractJson(rawText);
  const total = Number.isFinite(+parsed.total) && +parsed.total > 0 ? +parsed.total : maxScore;
  const score = Math.max(0, Math.min(total, Number(parsed.score) || 0));
  const breakdown = Array.isArray(parsed.breakdown) ? parsed.breakdown.map(b => ({
    item: String(b.item || ''),
    passed: !!b.passed,
    score: Number(b.score) || 0,
    maxScore: Number(b.maxScore) || 0,
    reason: String(b.reason || '')
  })) : [];

  return {
    score,
    total,
    summary: String(parsed.summary || '').slice(0, 4000),
    breakdown,
    model,
    provider,
    at: Date.now()
  };
}

async function callAiText({ systemPrompt, userPrompt, aiConfig, maxOutputTokens = 600 }) {
  const provider = aiConfig?.provider || 'gemini';
  const apiKey = (aiConfig?.apiKey || (provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY) || '').trim();
  const model = (aiConfig?.model || (provider === 'gemini' ? 'gemini-3.1-flash-lite' : 'gpt-4o-mini')).trim();
  const baseUrl = (aiConfig?.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');

  if (!aiConfig?.enabled) {
    throw new Error('محرك الذكاء الاصطناعي غير مفعّل. فعّله أولًا من «إعدادات تصحيح AI».');
  }
  if (!apiKey && provider !== 'openai-local') {
    throw new Error('مفتاح API للذكاء الاصطناعي غير مضبوط. أضفه من «إعدادات تصحيح AI».');
  }

  let rawText = '';
  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.15,
          maxOutputTokens,
          thinkingConfig: { thinkingBudget: 0 }
        }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || `خطأ من Gemini (HTTP ${res.status})`);
    rawText = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  } else {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.15,
        max_tokens: maxOutputTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || `خطأ من مزود AI (HTTP ${res.status})`);
    rawText = data.choices?.[0]?.message?.content || '';
  }

  return String(rawText || '').trim().replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/i, '').trim();
}

async function generateExamInstructions({ currentText, aiConfig }) {
  const systemPrompt = [
    'أنت محرر نصوص مختصر لمهندس شبكات سيسكو.',
    'مهمتك الوحيدة تحسين نص المهندس للمتدرب على شكل خطوات مرقمة قصيرة جدًا ومرتبة بهذا التسلسل الصارم (تجاهل أي مرحلة غير مذكورة في النص):',
    '1) وضع الأجهزة وتوصيلها أولًا (ابدأ بـ «ضع ...» مثل ضع سويتش، ضع الأجهزة، ثم صلها).',
    '2) التسمية ثانيًا (سمّ الأجهزة بالأسماء المطلوبة).',
    '3) إعدادات الـ IP والشبكة ثالثًا (عناوين IP، الفئات Class، القناع، البوابة).',
    '4) الإعدادات التي تحتاج أوامر CLI رابعًا (التاريخ والوقت، كلمات المرور والتشفير، VLAN، التوجيه، إلخ).',
    'قواعد صارمة:',
    '- كل خطوة في سطر واحد قصير جدًا وواضح ومصحّح إملائيًا (1. ...\\n2. ...).',
    '- ممنوع تمامًا إضافة أي شرط أو هدف أو درجات أو Ping لم يكتبه المهندس.',
    '- بدون رموز Markdown (لا ** ولا #).',
    '- أعد النص المرقم مباشرة فقط دون أي مقدمة أو شرح.'
  ].join('\n');

  const instructions = await callAiText({
    systemPrompt,
    userPrompt: String(currentText || '').trim(),
    aiConfig,
    maxOutputTokens: 350
  });
  return { instructions };
}

async function generateExamFromTopology({ snapshot, startMode = 'scratch', aiConfig }) {
  const summary = summarizeSnapshotForAI(snapshot);
  if (!summary.devices.length) {
    throw new Error('الشبكة فارغة؛ أضف جهازًا واحدًا على الأقل في المحاكي قبل توليد الأسئلة.');
  }

  const startHint = startMode === 'topology-only'
    ? 'ملاحظة: الأجهزة والتوصيلات موجودة مسبقًا للطالب، لذا ركّز في الأسئلة على تسمية/برمجة الأجهزة وضبط عناوين IP والـ VLANs والتوجيه والاتصال.'
    : startMode === 'devices-only'
      ? 'ملاحظة: الأجهزة موجودة مسبقًا على مساحة العمل بدون توصيلات أو إعدادات، لذا ابدأ بتوجيه الطالب لتوصيل الكابلات بين المنافذ الصحيحة ثم ضبط الإعدادات.'
      : 'ملاحظة: سيبدأ الطالب من مساحة عمل فارغة، لذا ابدأ بتوجيه الطالب لإضافة الأجهزة المطلوبة (بأنواعها وأسمائها) ثم توصيل الكابلات بين المنافذ المحددة ثم ضبط الإعدادات.';

  const systemPrompt = [
    'أنت مهندس شبكات سيسكو (Cisco CCNA) ومُعدّ اختبارات عملية.',
    'قام المهندس ببناء شبكة كاملة في المحاكي، ومهمتك قراءة ملخص الشبكة (الأجهزة، الأنواع، الأسماء، التوصيلات والمنافذ، عناوين IP، الأقنعة، البوابات، VLANs، التوجيه الثابت أو الديناميكي RIP/OSPF، وDHCP، ونتائج Ping الناجحة) وتحويل كل ما فعله إلى أسئلة ومهام عملية واضحة ومرتبة ينفذها الطالب ليصل إلى نفس النتيجة.',
    startHint,
    'قواعد صارمة:',
    '- اكتب الأسئلة/المهام على شكل نقاط مرقمة واضحة بالعربية (1. ...\\n2. ...).',
    '- اذكر أسماء الأجهزة والمنافذ وعناوين IP والأقنعة والبوابات وأرقام VLAN والشبكات بدقة كما وردت في ملخص الشبكة.',
    '- إذا كانت هناك اختبارات Ping ناجحة بين الأجهزة في شبكة المهندس، أضف في النهاية مهمة للتحقق من الاتصال (Ping) بينها.',
    '- لا تذكر أي شيء غير موجود في ملخص الشبكة، ولا تستخدم رموز Markdown (لا ** ولا #).',
    '- أعد قائمة الأسئلة/المهام المرقمة مباشرة فقط دون مقدمة أو خاتمة.'
  ].join('\n');

  const instructions = await callAiText({
    systemPrompt,
    userPrompt: JSON.stringify(summary, null, 2),
    aiConfig,
    maxOutputTokens: 900
  });
  return { instructions, summary };
}

module.exports = {
  buildNetworkFromSnapshot,
  runSnapshotPing,
  matchesRule,
  evaluateRules,
  summarizeSnapshotForAI,
  gradeWithAI,
  generateExamInstructions,
  generateExamFromTopology
};
