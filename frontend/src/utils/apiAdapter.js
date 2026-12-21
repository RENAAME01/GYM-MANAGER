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
    const todayAttendance = ws.attendance.filter(a => a.date === today).length;
    const pendingDues = ws.members.reduce((sum, m) => sum + Number(m.due_amount || 0), 0);
    const monthPrefix = today.slice(0, 7);
    const monthlyRevenue = ws.payments
      .filter(p => String(p.payment_date || '').startsWith(monthPrefix))
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const in7 = new Date();
    in7.setDate(in7.getDate() + 7);
    const in7Str = todayStr(in7);
    const expiringSoon = ws.members
      .filter(m => m.end_date >= today && m.end_date <= in7Str)
      .sort((a, b) => a.end_date.localeCompare(b.end_date));
    const recentPayments = [...ws.payments].sort((a, b) => b.id - a.id).slice(0, 6);
    return jsonRes({
      totalMembers: ws.members.length,
      activeMembers,
      expiredMembers,
      todayAttendance,
      pendingDues,
      monthlyRevenue,
      expiringSoon,
      recentPayments,
      recentAttendance: ws.attendance.filter(a => a.date === today).slice(-10).reverse()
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
    return jsonRes(ws.plans);
  }
  if (path === '/api/plans' && method === 'POST') {
    const plan = {
      id: ws.seq.plan++,
      name: String(body.name || 'Custom Plan').trim(),
      duration_months: Number(body.duration_months || 1),
      amount: Number(body.amount || 0),
      description: String(body.description || '')
    };
    ws.plans.push(plan);
    saveWorkspace(user.id, ws);
    return jsonRes(plan, 201);
  }
  const planMatch = path.match(/^\/api\/plans\/(\d+)$/);
  if (planMatch) {
    const pid = Number(planMatch[1]);
    const idx = ws.plans.findIndex(p => p.id === pid);
    if (method === 'PUT' && idx >= 0) {
      ws.plans[idx] = {
        ...ws.plans[idx],
        name: body.name ?? ws.plans[idx].name,
        duration_months: Number(body.duration_months ?? ws.plans[idx].duration_months),
        amount: Number(body.amount ?? ws.plans[idx].amount),
        description: body.description ?? ws.plans[idx].description
      };
      saveWorkspace(user.id, ws);
      return jsonRes(ws.plans[idx]);
    }
    if (method === 'DELETE' && idx >= 0) {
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
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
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
    if (from) list = list.filter(m => (m.start_date || '') >= from);
    if (to) list = list.filter(m => (m.start_date || '') <= to);
    list.sort((a, b) => b.id - a.id);
    return jsonRes(list);
  }

  if (path === '/api/members' && method === 'POST') {
    const plan = ws.plans.find(p => p.id === Number(body.plan_id));
    const planMonths = Number(body.plan_months || plan?.duration_months || 1);
    const startDate = body.start_date || today;
    const endDate = body.end_date || addMonths(startDate, planMonths);
    const totalFee = Number(body.total_fee ?? plan?.amount ?? 0);
    const paidAmount = Number(body.paid_amount ?? 0);
    const dueAmount = Math.max(0, totalFee - paidAmount);
    const member = {
      id: ws.seq.member++,
      member_code: `GYM-${ws.seq.code++}`,
      name: String(body.name || '').trim(),
      phone: String(body.phone || '').trim(),
      email: body.email || '',
      gender: body.gender || 'Male',
      age: body.age ? Number(body.age) : null,
      plan_id: plan?.id || body.plan_id || null,
      plan_name: plan?.name || body.plan_name || 'Custom Plan',
      plan_months: planMonths,
      start_date: startDate,
      end_date: endDate,
      total_fee: totalFee,
      paid_amount: paidAmount,
      due_amount: dueAmount,
      status: endDate < today ? 'Expired' : 'Active',
      emergency_contact: body.emergency_contact || '',
      notes: body.notes || '',
      created_at: new Date().toISOString()
    };
    ws.members.push(member);
    if (paidAmount > 0) {
      ws.payments.push({
        id: ws.seq.payment++,
        invoice_no: `INV-${String(ws.seq.payment).padStart(4, '0')}`,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.name,
        amount: paidAmount,
        payment_date: startDate,
        payment_mode: body.payment_mode || 'Cash',
        plan_name: member.plan_name,
        notes: 'Initial membership payment',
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
    const months = Number(body.plan_months || plan?.duration_months || 1);
    const startDate = body.start_date || (member.end_date >= today ? member.end_date : today);
    const endDate = addMonths(startDate, months);
    const totalFee = Number(body.total_fee ?? plan?.amount ?? 0);
    const paidAmount = Number(body.paid_amount ?? totalFee);
    member.plan_id = plan?.id || member.plan_id;
    member.plan_name = plan?.name || member.plan_name;
    member.plan_months = months;
    member.start_date = startDate;
    member.end_date = endDate;
    member.total_fee = totalFee;
    member.paid_amount = Number(member.paid_amount || 0) + paidAmount;
    member.due_amount = Math.max(0, Number(member.due_amount || 0) + (totalFee - paidAmount));
    member.status = endDate < today ? 'Expired' : 'Active';
    let payment = null;
    if (paidAmount > 0) {
      payment = {
        id: ws.seq.payment++,
        invoice_no: `INV-${String(ws.seq.payment).padStart(4, '0')}`,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.name,
        amount: paidAmount,
        payment_date: today,
        payment_mode: body.payment_mode || 'Cash',
        plan_name: member.plan_name,
        notes: body.notes || 'Plan renewal',
        created_at: new Date().toISOString()
      };
      ws.payments.push(payment);
    }
    saveWorkspace(user.id, ws);
    return jsonRes({ member, payment });
  }

  const memberMatch = path.match(/^\/api\/members\/(\d+)$/);
  if (memberMatch) {
    const mid = Number(memberMatch[1]);
    const idx = ws.members.findIndex(m => m.id === mid);
    if (idx < 0) return jsonRes({ error: 'Member not found' }, 404);
    if (method === 'GET') {
      const m = ws.members[idx];
      return jsonRes({
        ...m,
        attendance: ws.attendance.filter(a => a.member_id === mid).sort((a, b) => b.id - a.id),
        payments: ws.payments.filter(p => p.member_id === mid).sort((a, b) => b.id - a.id)
      });
    }
    if (method === 'PUT') {
      const cur = ws.members[idx];
      const next = { ...cur, ...body };
      next.total_fee = Number(next.total_fee ?? cur.total_fee);
      next.paid_amount = Number(next.paid_amount ?? cur.paid_amount);
      next.due_amount = Math.max(0, Number(body.due_amount ?? (next.total_fee - next.paid_amount)));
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
      return jsonRes({ success: true });
    }
  }

  // ---- Attendance ----
  if (path === '/api/attendance' && method === 'GET') {
    const date = url.searchParams.get('date');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    let list = [...ws.attendance];
    if (date) list = list.filter(a => a.date === date);
    if (from) list = list.filter(a => a.date >= from);
    if (to) list = list.filter(a => a.date <= to);
    list = list.map(a => {
      const m = ws.members.find(x => x.id === a.member_id);
      return { ...a, phone: m?.phone || '', status: m ? computeMemberStatus(m) : 'Active', due_amount: m?.due_amount || 0 };
    }).sort((a, b) => b.id - a.id);
    return jsonRes(list);
  }

  if (path === '/api/attendance/checkin' && method === 'POST') {
    const q = String(body.query || body.member_code || body.code || '').trim().toLowerCase();
    const member = ws.members.find(m =>
      String(m.member_code).toLowerCase() === q ||
      String(m.phone).toLowerCase() === q ||
      String(m.name).toLowerCase().includes(q)
    );
    if (!member) return jsonRes({ error: 'Member not found for that code, phone, or name.' }, 404);
    const already = ws.attendance.find(a => a.member_id === member.id && a.date === today);
    const status = computeMemberStatus(member);
    if (already) {
      return jsonRes({ alreadyCheckedIn: true, message: `${member.name} already checked in today at ${already.check_in_time}.`, member, record: already, expired: status === 'Expired', hasDue: Number(member.due_amount || 0) > 0 });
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
    return jsonRes({ success: true, record, member, expired: status === 'Expired', hasDue: Number(member.due_amount || 0) > 0 }, 201);
  }

  if (path === '/api/attendance/import' && method === 'POST') {
    const rows = Array.isArray(body.records) ? body.records : [];
    let imported = 0;
    for (const r of rows) {
      const code = String(r.member_code || r.code || r.phone || '').trim().toLowerCase();
      const member = ws.members.find(m =>
        String(m.member_code).toLowerCase() === code ||
        String(m.phone).toLowerCase() === code ||
        String(m.name).toLowerCase() === code
      );
      if (!member) continue;
      ws.attendance.push({
        id: ws.seq.attendance++,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.name,
        date: r.date || today,
        check_in_time: r.check_in_time || r.time || nowTimeStr(),
        method: r.method || 'Import',
        created_at: new Date().toISOString()
      });
      imported++;
    }
    saveWorkspace(user.id, ws);
    return jsonRes({ success: true, imported, skipped: rows.length - imported });
  }

  const attMatch = path.match(/^\/api\/attendance\/(\d+)$/);
  if (attMatch && method === 'DELETE') {
    const aid = Number(attMatch[1]);
    ws.attendance = ws.attendance.filter(a => a.id !== aid);
    saveWorkspace(user.id, ws);
    return jsonRes({ success: true });
  }

  // ---- Payments ----
  if (path === '/api/payments' && method === 'GET') {
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    let list = [...ws.payments];
    if (from) list = list.filter(p => (p.payment_date || '') >= from);
    if (to) list = list.filter(p => (p.payment_date || '') <= to);
    list.sort((a, b) => b.id - a.id);
    return jsonRes(list);
  }

  if (path === '/api/payments' && method === 'POST') {
    const member = ws.members.find(m => m.id === Number(body.member_id));
    if (!member) return jsonRes({ error: 'Member not found' }, 404);
    const amount = Number(body.amount || 0);
    if (amount <= 0) return jsonRes({ error: 'Amount must be greater than 0.' }, 400);
    member.paid_amount = Number(member.paid_amount || 0) + amount;
    member.due_amount = Math.max(0, Number(member.due_amount || 0) - amount);
    const payment = {
      id: ws.seq.payment++,
      invoice_no: `INV-${String(ws.seq.payment).padStart(4, '0')}`,
      member_id: member.id,
      member_code: member.member_code,
      member_name: member.name,
      amount,
      payment_date: body.payment_date || today,
      payment_mode: body.payment_mode || 'Cash',
      plan_name: member.plan_name,
      notes: body.notes || 'Fee payment',
      created_at: new Date().toISOString()
    };
    ws.payments.push(payment);
    saveWorkspace(user.id, ws);
    return jsonRes(payment, 201);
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
