// Multi-user API adapter for GYM-MANAGER
// - If VITE_API_URL is set (e.g. Cloudflare Tunnel / self-hosted Express server), routes /api/* there.
// - Otherwise (Netlify static hosting), runs a complete per-user isolated workspace engine in localStorage.

const API_BASE = (import.meta.env?.VITE_API_URL || '').replace(/\/+$/, '');
const ACCOUNTS_KEY = 'gym_manager_accounts_v1';
const SESSION_KEY = 'gym_manager_session_v1';
const WS_PREFIX = 'gym_manager_ws_v1_';

let originalFetch = null;

function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function nowTimeStr() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
}

function addMonths(dateStr, months) {
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return todayStr();
  const [y, m, d] = parts;
  const idx = (m - 1) + Number(months);
  const ty = y + Math.floor(idx / 12);
  const nm = ((idx % 12) + 12) % 12;
  const maxD = new Date(ty, nm + 1, 0).getDate();
  return `${ty}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, maxD)).padStart(2, '0')}`;
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback simple hash if Web Crypto unavailable (non-HTTPS localhost edge case)
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function getAccounts() {
  return readJSON(ACCOUNTS_KEY, []);
}

export function getCurrentUser() {
  const s = readJSON(SESSION_KEY, null);
  return s?.user || null;
}

export function isRemoteMode() {
  return Boolean(API_BASE);
}

function createEmptyWorkspace(gymName, ownerEmail) {
  return {
    settings: {
      gym_name: gymName || 'MY GYM',
      gym_phone: '',
      gym_email: ownerEmail || '',
      gym_address: '',
      gym_upi: '',
      currency: '₹'
    },
    plans: [
      { id: 1, name: 'Monthly Standard', duration_months: 1, amount: 1000, description: '1 Month Gym Access + Cardio' },
      { id: 2, name: 'Quarterly Saver', duration_months: 3, amount: 2700, description: '3 Months Gym Access + Diet Plan' },
      { id: 3, name: 'Half-Yearly Pro', duration_months: 6, amount: 5000, description: '6 Months Gym Access + Trainer Consultation' },
      { id: 4, name: 'Annual VIP', duration_months: 12, amount: 9000, description: '12 Months All Access + Diet + Locker' }
    ],
    members: [],
    attendance: [],
    payments: [],
    seq: { plan: 5, member: 1, code: 101, attendance: 1, payment: 1 }
  };
}

function loadWorkspace(userId) {
  return readJSON(`${WS_PREFIX}${userId}`, null) || createEmptyWorkspace('MY GYM', '');
}

function saveWorkspace(userId, ws) {
  writeJSON(`${WS_PREFIX}${userId}`, ws);
}

function computeMemberStatus(m) {
  const today = todayStr();
  return m.end_date < today ? 'Expired' : 'Active';
}

export async function signupAccount({ name, gymName, email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();
  const cleanGym = String(gymName || '').trim() || `${cleanName || 'My'}'s Gym`;
  if (!cleanEmail || !password || password.length < 4) {
    throw new Error('Please enter a valid email/username and password (4+ characters).');
  }

  if (API_BASE) {
    const f = originalFetch || window.fetch;
    const res = await f(`${API_BASE}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cleanName, gym_name: cleanGym, email: cleanEmail, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not create account.');
    writeJSON(SESSION_KEY, { user: data.user, token: data.token });
    return data.user;
  }

  const accounts = getAccounts();
  if (accounts.some(a => a.email === cleanEmail)) {
    throw new Error('An account with this email/username already exists.');
  }

  const id = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const salt = Math.random().toString(36).slice(2, 12);
  const hash = await hashPassword(password, salt);
  const user = { id, name: cleanName || cleanEmail.split('@')[0], gym_name: cleanGym, email: cleanEmail, created_at: new Date().toISOString() };

  accounts.push({ ...user, salt, hash });
  writeJSON(ACCOUNTS_KEY, accounts);
  saveWorkspace(id, createEmptyWorkspace(cleanGym, cleanEmail));
  writeJSON(SESSION_KEY, { user, token: `local_${id}` });
  return user;
}

export async function loginAccount({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Please enter your email/username and password.');
  }

  if (API_BASE) {
    const f = originalFetch || window.fetch;
    const res = await f(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Invalid credentials.');
    writeJSON(SESSION_KEY, { user: data.user, token: data.token });
    return data.user;
  }

  const accounts = getAccounts();
  const found = accounts.find(a => a.email === cleanEmail);
  if (!found) throw new Error('Account not found. Please create a new gym account.');
  const hash = await hashPassword(password, found.salt);
  if (hash !== found.hash) throw new Error('Incorrect password.');

  const user = { id: found.id, name: found.name, gym_name: found.gym_name, email: found.email, created_at: found.created_at };
  writeJSON(SESSION_KEY, { user, token: `local_${user.id}` });
  return user;
}

export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY);
}

function findLocalMember(ws, rawId) {
  const cleanId = String(rawId || '').trim();
  if (!cleanId) return null;
  const upper = cleanId.toUpperCase();
  const gymCodeFallback = upper.startsWith('GYM-') ? upper : `GYM-${upper}`;
  const isNumeric = /^\d+$/.test(cleanId);
  return ws.members.find(m => {
    const code = String(m.member_code || '').toUpperCase();
    return (
      code === upper ||
      code === gymCodeFallback ||
      String(m.phone || '') === cleanId ||
      (isNumeric && Number(m.id) === Number(cleanId)) ||
      String(m.name || '').toLowerCase().includes(cleanId.toLowerCase())
    );
  }) || null;
}

function nextInvoiceNo(ws) {
  const id = ws.seq.payment++;
  let num = 1000 + id;
  while (ws.payments.some(p => p.invoice_no === `INV-${num}`)) {
    num++;
  }
  return { id, invoice_no: `INV-${num}` };
}

function handleLocalApi(path, url, options) {
  const user = getCurrentUser();
  if (!user) return jsonRes({ error: 'Please sign in first.' }, 401);

  const method = (options?.method || 'GET').toUpperCase();
  const body = options?.body ? (() => { try { return JSON.parse(options.body); } catch { return {}; } })() : {};
  const ws = loadWorkspace(user.id);
  const today = todayStr();

  // Keep member statuses fresh
  ws.members.forEach(m => { m.status = computeMemberStatus(m); });

  // ---- Dashboard ----
  if (path === '/api/dashboard' && method === 'GET') {
    const activeMembers = ws.members.filter(m => m.end_date >= today).length;
    const expiredMembers = ws.members.filter(m => m.end_date < today).length;
    const feeDueMembers = ws.members.filter(m => Number(m.due_amount || 0) > 0).length;
    const todayAttendance = ws.attendance.filter(a => a.date === today).length;
    const totalDue = ws.members.reduce((sum, m) => sum + Number(m.due_amount || 0), 0);
    const monthPrefix = today.slice(0, 7);
    const monthlyRevenue = ws.payments
      .filter(p => String(p.payment_date || '').startsWith(monthPrefix))
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const in7 = new Date();
    in7.setDate(in7.getDate() + 7);
    const in7Str = todayStr(in7);
    const expiringSoon = ws.members
      .filter(m => m.status === 'Active' && m.end_date >= today && m.end_date <= in7Str)
      .sort((a, b) => a.end_date.localeCompare(b.end_date))
      .slice(0, 5);
    const recentPayments = [...ws.payments]
      .sort((a, b) => b.id - a.id)
      .slice(0, 6)
      .map(p => {
        const m = ws.members.find(x => x.id === p.member_id);
        return { ...p, phone: m?.phone || '' };
      });
    const recentAttendance = ws.attendance
      .filter(a => a.date === today)
      .sort((a, b) => b.id - a.id)
      .slice(0, 10)
      .map(a => {
        const m = ws.members.find(x => x.id === a.member_id);
        return {
          ...a,
          phone: m?.phone || '',
          member_status: m ? m.status : 'Active',
          due_amount: m?.due_amount || 0
        };
      });
    return jsonRes({
      totalMembers: ws.members.length,
      activeMembers,
      expiredMembers,
      feeDueMembers,
      todayAttendance,
      totalDue,
      monthlyRevenue,
      recentAttendance,
      recentPayments,
      expiringSoon,
      today
    });
  }

  // ---- Settings ----
  if (path === '/api/settings' && method === 'GET') {
    return jsonRes(ws.settings);
  }
  if (path === '/api/settings' && (method === 'PUT' || method === 'POST')) {
    ws.settings = { ...ws.settings, ...body };
    saveWorkspace(user.id, ws);
    if (body.gym_name) {
      const s = readJSON(SESSION_KEY, null);
      if (s?.user) {
        s.user.gym_name = body.gym_name;
        writeJSON(SESSION_KEY, s);
      }
      const accs = getAccounts();
      const idx = accs.findIndex(a => a.id === user.id);
      if (idx >= 0) { accs[idx].gym_name = body.gym_name; writeJSON(ACCOUNTS_KEY, accs); }
    }
    return jsonRes(ws.settings);
  }

  // ---- Plans ----
  if (path === '/api/plans' && method === 'GET') {
    return jsonRes([...ws.plans].sort((a, b) => a.duration_months - b.duration_months));
  }
  if (path === '/api/plans' && method === 'POST') {
    const dur = Number(body.duration_months);
    const amt = Number(body.amount);
    if (!body.name || isNaN(dur) || dur < 1 || body.amount === undefined || body.amount === null || body.amount === '' || isNaN(amt) || amt < 0) {
      return jsonRes({ error: 'Valid plan name, duration, and amount are required' }, 400);
    }
    const plan = {
      id: ws.seq.plan++,
      name: String(body.name).trim(),
      duration_months: dur,
      amount: amt,
      description: String(body.description || '').trim()
    };
    ws.plans.push(plan);
    saveWorkspace(user.id, ws);
    return jsonRes(plan, 201);
  }
  const planMatch = path.match(/^\/api\/plans\/(\d+)$/);
  if (planMatch) {
    const pid = Number(planMatch[1]);
    const idx = ws.plans.findIndex(p => p.id === pid);
    if (idx < 0) return jsonRes({ error: 'Plan not found' }, 404);
    if (method === 'PUT') {
      const dur = Number(body.duration_months ?? ws.plans[idx].duration_months);
      const amt = Number(body.amount ?? ws.plans[idx].amount);
      if (!body.name || isNaN(dur) || dur < 1 || isNaN(amt) || amt < 0) {
        return jsonRes({ error: 'Valid plan name, duration, and amount are required' }, 400);
      }
      ws.plans[idx] = {
        ...ws.plans[idx],
        name: String(body.name).trim(),
        duration_months: dur,
        amount: amt,
        description: String(body.description ?? ws.plans[idx].description ?? '').trim()
      };
      saveWorkspace(user.id, ws);
      return jsonRes(ws.plans[idx]);
    }
    if (method === 'DELETE') {
      ws.plans.splice(idx, 1);
      saveWorkspace(user.id, ws);
      return jsonRes({ success: true });
    }
  }

  // ---- Members ----
  if (path === '/api/members' && method === 'GET') {
    let list = [...ws.members];
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const status = (url.searchParams.get('status') || '').trim();
    const startDate = url.searchParams.get('startDate') || url.searchParams.get('from');
    const endDate = url.searchParams.get('endDate') || url.searchParams.get('to');
    if (search) {
      list = list.filter(m =>
        (m.name || '').toLowerCase().includes(search) ||
        (m.phone || '').toLowerCase().includes(search) ||
        (m.member_code || '').toLowerCase().includes(search)
      );
    }
    if (status === 'Active') list = list.filter(m => m.end_date >= today);
    else if (status === 'Expired') list = list.filter(m => m.end_date < today);
    else if (status === 'Due') list = list.filter(m => Number(m.due_amount || 0) > 0);
    if (startDate && endDate) {
      list = list.filter(m => (m.start_date || '') >= startDate && (m.start_date || '') <= endDate);
    } else if (startDate) {
      list = list.filter(m => (m.start_date || '') >= startDate);
    } else if (endDate) {
      list = list.filter(m => (m.start_date || '') <= endDate);
    }
    list.sort((a, b) => b.id - a.id);
    return jsonRes(list);
  }

  if (path === '/api/members' && method === 'POST') {
    if (!body.name || !body.phone || !body.plan_id || !body.start_date) {
      return jsonRes({ error: 'Name, phone, plan, and start date are required' }, 400);
    }
    const plan = ws.plans.find(p => p.id === Number(body.plan_id));
    if (!plan) return jsonRes({ error: 'Invalid plan selected' }, 400);

    const planMonths = Number(plan.duration_months || 1);
    const startDate = body.start_date || today;
    const endDate = addMonths(startDate, planMonths);
    const totalFee = Number(plan.amount || 0);
    const rawPaid = Number(body.paid_now ?? body.paid_amount ?? 0);
    if (isNaN(rawPaid) || rawPaid < 0) {
      return jsonRes({ error: 'Invalid payment amount' }, 400);
    }
    const paidAmount = Math.min(rawPaid, totalFee);
    const dueAmount = Math.max(0, totalFee - paidAmount);

    let codeNum = ws.seq.code++;
    while (ws.members.some(m => m.member_code === `GYM-${codeNum}`)) {
      codeNum = ws.seq.code++;
    }

    const member = {
      id: ws.seq.member++,
      member_code: `GYM-${codeNum}`,
      name: String(body.name || '').trim(),
      phone: String(body.phone || '').trim(),
      email: String(body.email || '').trim(),
      gender: body.gender || 'Male',
      age: Math.max(0, Number(body.age) || 0),
      plan_id: plan.id,
      plan_name: plan.name,
      plan_months: planMonths,
      start_date: startDate,
      end_date: endDate,
      total_fee: totalFee,
      paid_amount: paidAmount,
      due_amount: dueAmount,
      status: endDate < today ? 'Expired' : 'Active',
      emergency_contact: String(body.emergency_contact || '').trim(),
      notes: String(body.notes || '').trim(),
      created_at: new Date().toISOString()
    };
    ws.members.push(member);
    if (paidAmount > 0) {
      const { id: payId, invoice_no } = nextInvoiceNo(ws);
      ws.payments.push({
        id: payId,
        invoice_no,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.name,
        amount: paidAmount,
        payment_date: startDate,
        payment_mode: body.payment_mode || 'Cash',
        plan_name: member.plan_name,
        notes: 'Initial joining payment',
        created_at: new Date().toISOString()
      });
    }
    saveWorkspace(user.id, ws);
    return jsonRes(member, 201);
  }

  const renewMatch = path.match(/^\/api\/members\/(\d+)\/renew$/);
  if (renewMatch && method === 'POST') {
    const mid = Number(renewMatch[1]);
    const member = ws.members.find(m => m.id === mid);
    if (!member) return jsonRes({ error: 'Member not found' }, 404);
    const plan = ws.plans.find(p => p.id === Number(body.plan_id));
    if (!plan) return jsonRes({ error: 'Invalid plan' }, 400);

    const months = Number(plan.duration_months || 1);
    const effectiveStart = body.start_date || (member.end_date > today ? member.end_date : today);
    const endDate = addMonths(effectiveStart, months);
    const planAmount = Number(plan.amount || 0);
    const paidAmount = Number(body.paid_now ?? body.paid_amount ?? 0);
    if (isNaN(paidAmount) || paidAmount < 0) {
      return jsonRes({ error: 'Invalid payment amount' }, 400);
    }

    const newTotalFee = Number(member.total_fee || 0) + planAmount;
    const newPaidAmount = Number(member.paid_amount || 0) + paidAmount;
    const newDueAmount = Math.max(0, newTotalFee - newPaidAmount);

    member.plan_id = plan.id;
    member.plan_name = plan.name;
    member.plan_months = months;
    member.start_date = effectiveStart;
    member.end_date = endDate;
    member.total_fee = newTotalFee;
    member.paid_amount = newPaidAmount;
    member.due_amount = newDueAmount;
    member.status = endDate < today ? 'Expired' : 'Active';

    if (paidAmount > 0) {
      const { id: payId, invoice_no } = nextInvoiceNo(ws);
      ws.payments.push({
        id: payId,
        invoice_no,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.name,
        amount: paidAmount,
        payment_date: today,
        payment_mode: body.payment_mode || 'Cash',
        plan_name: member.plan_name,
        notes: body.notes || 'Plan Renewal',
        created_at: new Date().toISOString()
      });
    }
    saveWorkspace(user.id, ws);
    return jsonRes(member);
  }

  const memberMatch = path.match(/^\/api\/members\/(\d+)$/);
  if (memberMatch) {
    const mid = Number(memberMatch[1]);
    const idx = ws.members.findIndex(m => m.id === mid);
    if (idx < 0) return jsonRes({ error: 'Member not found' }, 404);
    if (method === 'GET') {
      const m = ws.members[idx];
      return jsonRes({
        member: m,
        attendance: ws.attendance
          .filter(a => a.member_id === mid)
          .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
          .slice(0, 50),
        payments: ws.payments
          .filter(p => p.member_id === mid)
          .sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id)
          .map(p => ({ ...p, phone: m.phone || '' }))
      });
    }
    if (method === 'PUT') {
      if (!body.name || !body.phone) {
        return jsonRes({ error: 'Name and phone are required' }, 400);
      }
      const cur = ws.members[idx];
      const next = {
        ...cur,
        name: String(body.name).trim(),
        phone: String(body.phone).trim(),
        email: String(body.email ?? cur.email ?? '').trim(),
        gender: body.gender || cur.gender || 'Male',
        age: Math.max(0, Number(body.age ?? cur.age) || 0),
        emergency_contact: String(body.emergency_contact ?? cur.emergency_contact ?? '').trim(),
        notes: String(body.notes ?? cur.notes ?? '').trim()
      };
      next.status = computeMemberStatus(next);
      ws.members[idx] = next;
      saveWorkspace(user.id, ws);
      return jsonRes(next);
    }
    if (method === 'DELETE') {
      ws.members.splice(idx, 1);
      ws.attendance = ws.attendance.filter(a => a.member_id !== mid);
      ws.payments = ws.payments.filter(p => p.member_id !== mid);
      saveWorkspace(user.id, ws);
      return jsonRes({ success: true, message: 'Member deleted' });
    }
  }

  // ---- Attendance ----
  if (path === '/api/attendance' && method === 'GET') {
    const date = url.searchParams.get('date');
    const startDate = url.searchParams.get('startDate') || url.searchParams.get('from');
    const endDate = url.searchParams.get('endDate') || url.searchParams.get('to');
    let list = [...ws.attendance];
    if (startDate && endDate) {
      list = list.filter(a => a.date >= startDate && a.date <= endDate);
    } else if (date) {
      list = list.filter(a => a.date === date);
    } else {
      if (startDate) list = list.filter(a => a.date >= startDate);
      if (endDate) list = list.filter(a => a.date <= endDate);
    }
    list = list.map(a => {
      const m = ws.members.find(x => x.id === a.member_id);
      return {
        ...a,
        phone: m?.phone || '',
        member_status: m ? computeMemberStatus(m) : 'Active',
        due_amount: m?.due_amount || 0,
        plan_name: m?.plan_name || '',
        end_date: m?.end_date || ''
      };
    }).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    return jsonRes(list);
  }

  if (path === '/api/attendance/checkin' && method === 'POST') {
    const rawId = String(body.identifier ?? body.query ?? body.member_code ?? body.code ?? '').trim();
    if (!rawId) {
      return jsonRes({ error: 'Member code or ID is required' }, 400);
    }
    const member = findLocalMember(ws, rawId);
    if (!member) {
      return jsonRes({ error: 'Member not found. Please check code or phone.' }, 404);
    }
    const already = ws.attendance.find(a => a.member_id === member.id && a.date === today);
    if (already) {
      return jsonRes({
        error: `Member ${member.name} (${member.member_code}) is ALREADY marked present today at ${already.check_in_time}`,
        alreadyMarked: true,
        attendance: already,
        member
      }, 400);
    }
    const record = {
      id: ws.seq.attendance++,
      member_id: member.id,
      member_code: member.member_code,
      member_name: member.name,
      date: today,
      check_in_time: nowTimeStr(),
      method: body.method || 'Manual',
      created_at: new Date().toISOString()
    };
    ws.attendance.push(record);
    saveWorkspace(user.id, ws);
    const isExpired = member.end_date < today || member.status === 'Expired';
    const isFeeDue = Number(member.due_amount || 0) > 0;
    return jsonRes({
      success: true,
      message: `Check-in recorded for ${member.name}`,
      attendance: record,
      member,
      warnings: {
        isExpired,
        isFeeDue,
        dueAmount: member.due_amount,
        endDate: member.end_date
      }
    });
  }

  if (path === '/api/attendance/import' && method === 'POST') {
    const rows = Array.isArray(body.records) ? body.records : [];
    if (rows.length === 0) {
      return jsonRes({ error: 'No attendance records provided for import.' }, 400);
    }
    let importedCount = 0;
    let skippedDuplicates = 0;
    let unmatchedCount = 0;
    const unmatchedSet = new Set();

    for (const rec of rows) {
      const rawId = String(rec.identifier ?? rec.member_code ?? rec.code ?? rec.phone ?? '').trim();
      const date = String(rec.date || '').trim();
      const time = String(rec.time ?? rec.check_in_time ?? '08:00 AM').trim();
      const recMethod = String(rec.method || 'PUNCH_MACHINE').trim();
      if (!rawId || !date) continue;

      const member = findLocalMember(ws, rawId);
      if (!member) {
        unmatchedCount++;
        unmatchedSet.add(rawId);
        continue;
      }

      const existing = ws.attendance.find(a => a.member_id === member.id && a.date === date);
      if (existing) {
        skippedDuplicates++;
        continue;
      }

      ws.attendance.push({
        id: ws.seq.attendance++,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.name,
        date,
        check_in_time: time,
        method: recMethod,
        created_at: new Date().toISOString()
      });
      importedCount++;
    }
    saveWorkspace(user.id, ws);
    return jsonRes({
      success: true,
      importedCount,
      skippedDuplicates,
      unmatchedCount,
      unmatchedIdentifiers: Array.from(unmatchedSet).slice(0, 20)
    });
  }

  const attMatch = path.match(/^\/api\/attendance\/(\d+)$/);
  if (attMatch && method === 'DELETE') {
    const aid = Number(attMatch[1]);
    ws.attendance = ws.attendance.filter(a => a.id !== aid);
    saveWorkspace(user.id, ws);
    return jsonRes({ success: true, message: 'Attendance record deleted' });
  }

  // ---- Payments ----
  if (path === '/api/payments' && method === 'GET') {
    const memberId = url.searchParams.get('member_id');
    const startDate = url.searchParams.get('startDate') || url.searchParams.get('from');
    const endDate = url.searchParams.get('endDate') || url.searchParams.get('to');
    let list = [...ws.payments];
    if (memberId) list = list.filter(p => Number(p.member_id) === Number(memberId));
    if (startDate && endDate) {
      list = list.filter(p => (p.payment_date || '') >= startDate && (p.payment_date || '') <= endDate);
    } else {
      if (startDate) list = list.filter(p => (p.payment_date || '') >= startDate);
      if (endDate) list = list.filter(p => (p.payment_date || '') <= endDate);
    }
    list = list
      .map(p => {
        const m = ws.members.find(x => x.id === p.member_id);
        return { ...p, phone: m?.phone || '', end_date: m?.end_date || '' };
      })
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id);
    return jsonRes(list);
  }

  if (path === '/api/payments' && method === 'POST') {
    const member = ws.members.find(m => m.id === Number(body.member_id));
    if (!member) return jsonRes({ error: 'Member not found' }, 404);
    const amount = Number(body.amount);
    if (isNaN(amount) || amount <= 0) {
      return jsonRes({ error: 'Valid member and positive payment amount are required' }, 400);
    }
    const { id: payId, invoice_no } = nextInvoiceNo(ws);
    const payment = {
      id: payId,
      invoice_no,
      member_id: member.id,
      member_code: member.member_code,
      member_name: member.name,
      amount,
      payment_date: body.payment_date || today,
      payment_mode: body.payment_mode || 'Cash',
      plan_name: member.plan_name,
      notes: String(body.notes || 'Fee Collection').trim(),
      created_at: new Date().toISOString()
    };
    ws.payments.push(payment);
    member.paid_amount = Number(member.paid_amount || 0) + amount;
    member.due_amount = Math.max(0, Number(member.total_fee || 0) - member.paid_amount);
    saveWorkspace(user.id, ws);
    return jsonRes({
      success: true,
      payment: { ...payment, phone: member.phone || '' },
      updatedDue: member.due_amount
    }, 201);
  }

  return jsonRes({ error: `Not found: ${method} ${path}` }, 404);
}

export function installApiAdapter() {
  if (originalFetch) return;
  originalFetch = window.fetch.bind(window);
  window.fetch = async (input, options = {}) => {
    const rawUrl = typeof input === 'string' ? input : input?.url || '';
    if (!rawUrl.startsWith('/api/')) {
      return originalFetch(input, options);
    }

    // Remote backend mode (e.g., Cloudflare Tunnel / self-hosted Express server)
    if (API_BASE) {
      const session = readJSON(SESSION_KEY, null);
      const headers = new Headers(options.headers || {});
      if (session?.token) headers.set('Authorization', `Bearer ${session.token}`);
      return originalFetch(`${API_BASE}${rawUrl}`, { ...options, headers });
    }

    // Standalone Netlify browser multi-user mode
    const url = new URL(rawUrl, window.location.origin);
    return handleLocalApi(url.pathname, url, options);
  };
}
