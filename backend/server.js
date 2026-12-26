import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { db, initDB, getLocalTodayDate } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initDB();

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '127.0.0.1';
const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'https://gym.karannegi.com,http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
);

app.use(cors({
  origin(origin, callback) {
    if (!origin || ALLOWED_ORIGINS.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  }
}));
app.use(express.json());

const API_AUTH_TOKEN = process.env.API_AUTH_TOKEN || '';
app.use('/api', (req, res, next) => {
  if (!API_AUTH_TOKEN) return next();
  const header = req.headers.authorization || '';
  if (header === `Bearer ${API_AUTH_TOKEN}`) return next();
  return res.status(401).json({ error: 'Unauthorized' });
});

const frontendDist = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
}

// Safely add months to a YYYY-MM-DD date string without timezone shift or day overflow (e.g. Jan 31 + 1 mo = Feb 28)
function addMonths(dateStr, months) {
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return getLocalTodayDate();
  }
  const [y, m, d] = parts;
  const targetMonthIndex = (m - 1) + Number(months);
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDaysInTargetMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, maxDaysInTargetMonth);
  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function generateMemberCode() {
  const seqRow = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'members'").get();
  const lastRow = db.prepare('SELECT id FROM members ORDER BY id DESC LIMIT 1').get();
  let num = Math.max(seqRow?.seq || 0, lastRow?.id || 0) + 101;
  while (db.prepare('SELECT id FROM members WHERE member_code = ?').get(`GYM-${num}`)) {
    num++;
  }
  return `GYM-${num}`;
}

function generateInvoiceNo() {
  const seqRow = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'payments'").get();
  const lastRow = db.prepare('SELECT id FROM payments ORDER BY id DESC LIMIT 1').get();
  let num = Math.max(seqRow?.seq || 0, lastRow?.id || 0) + 1001;
  while (db.prepare('SELECT id FROM payments WHERE invoice_no = ?').get(`INV-${num}`)) {
    num++;
  }
  return `INV-${num}`;
}

function updateMemberStatuses() {
  const today = getLocalTodayDate();
  const members = db.prepare('SELECT id, end_date, total_fee, paid_amount, status FROM members').all();
  const updateStmt = db.prepare('UPDATE members SET status = ?, due_amount = ? WHERE id = ?');

  for (const m of members) {
    const due = Math.max(0, m.total_fee - m.paid_amount);
    let newStatus = m.status;
    if (m.end_date < today) {
      newStatus = 'Expired';
    } else if (newStatus === 'Expired') {
      newStatus = 'Active';
    }
    updateStmt.run(newStatus, due, m.id);
  }
}

app.get('/api/dashboard', (req, res) => {
  try {
    updateMemberStatuses();
    const today = getLocalTodayDate();
    const currentMonth = today.substring(0, 7); // YYYY-MM

    const totalMembers = db.prepare('SELECT COUNT(*) as count FROM members').get().count;
    const activeMembers = db.prepare("SELECT COUNT(*) as count FROM members WHERE status = 'Active'").get().count;
    const expiredMembers = db.prepare("SELECT COUNT(*) as count FROM members WHERE status = 'Expired'").get().count;
    const feeDueMembers = db.prepare("SELECT COUNT(*) as count FROM members WHERE due_amount > 0").get().count;
    const todayAttendance = db.prepare('SELECT COUNT(*) as count FROM attendance WHERE date = ?').get(today).count;

    const totalDue = db.prepare('SELECT SUM(due_amount) as total FROM members').get().total || 0;
    const monthlyRevenue = db.prepare("SELECT SUM(amount) as total FROM payments WHERE payment_date LIKE ?").get(`${currentMonth}%`).total || 0;

    const recentAttendance = db.prepare(`
      SELECT a.*, m.phone, m.status as member_status, m.due_amount
      FROM attendance a
      LEFT JOIN members m ON a.member_id = m.id
      WHERE a.date = ?
      ORDER BY a.id DESC LIMIT 10
    `).all(today);

    const recentPayments = db.prepare(`
      SELECT p.*, m.phone
      FROM payments p
      LEFT JOIN members m ON p.member_id = m.id
      ORDER BY p.id DESC LIMIT 6
    `).all();

    const expiringSoon = db.prepare(`
      SELECT id, member_code, name, phone, plan_name, end_date, due_amount
      FROM members
      WHERE status = 'Active' AND end_date BETWEEN ? AND date(?, '+7 days')
      ORDER BY end_date ASC LIMIT 5
    `).all(today, today);

    res.json({
      totalMembers,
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
  } catch (error) {
    console.error('Dashboard Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/members', (req, res) => {
  try {
    updateMemberStatuses();
    const { search, status, startDate, endDate } = req.query;
    let query = 'SELECT * FROM members';
    const params = [];
    const conditions = [];

    if (search) {
      conditions.push('(name LIKE ? OR phone LIKE ? OR member_code LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (status && status !== 'All') {
      conditions.push('status = ?');
      params.push(status);
    }
    if (startDate && endDate) {
      conditions.push('start_date BETWEEN ? AND ?');
      params.push(startDate, endDate);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY id DESC';

    const members = db.prepare(query).all(...params);
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/members/:id', (req, res) => {
  try {
    updateMemberStatuses();
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!member) return res.status(404).json({ error: 'Member not found' });

    const attendance = db.prepare('SELECT * FROM attendance WHERE member_id = ? ORDER BY date DESC, id DESC LIMIT 50').all(req.params.id);
    const payments = db.prepare(`
      SELECT p.*, m.phone
      FROM payments p
      LEFT JOIN members m ON p.member_id = m.id
      WHERE p.member_id = ?
      ORDER BY p.payment_date DESC, p.id DESC
    `).all(req.params.id);

    res.json({ member, attendance, payments });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/members', (req, res) => {
  try {
    const {
      name, phone, email, gender, age, plan_id,
      start_date, paid_now, payment_mode, emergency_contact, notes
    } = req.body;

    if (!name || !phone || !plan_id || !start_date) {
      return res.status(400).json({ error: 'Name, phone, plan, and start date are required' });
    }

    const plan = db.prepare('SELECT * FROM plans WHERE id = ?').get(plan_id);
    if (!plan) return res.status(400).json({ error: 'Invalid plan selected' });

    const end_date = addMonths(start_date, plan.duration_months);

    const member_code = generateMemberCode();

    const total_fee = Number(plan.amount);
    const rawPaid = Number(paid_now || 0);
    if (isNaN(rawPaid) || rawPaid < 0) {
      return res.status(400).json({ error: 'Invalid payment amount' });
    }
    const paid_amount = Math.min(rawPaid, total_fee);
    const due_amount = Math.max(0, total_fee - paid_amount);

    const today = getLocalTodayDate();
    const status = end_date < today ? 'Expired' : 'Active';

    const insertStmt = db.prepare(`
      INSERT INTO members (
        member_code, name, phone, email, gender, age, plan_id, plan_name, plan_months,
        start_date, end_date, total_fee, paid_amount, due_amount, status, emergency_contact, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertStmt.run(
      member_code, name.trim(), phone.trim(), (email || '').trim(), gender || 'Male', Math.max(0, Number(age) || 0),
      plan.id, plan.name, plan.duration_months,
      start_date, end_date, total_fee, paid_amount, due_amount, status, (emergency_contact || '').trim(), (notes || '').trim()
    );

    const newMemberId = Number(result.lastInsertRowid);

    // If initial payment was made, generate invoice
    if (paid_amount > 0) {
      const invoice_no = generateInvoiceNo();
      db.prepare(`
        INSERT INTO payments (invoice_no, member_id, member_code, member_name, amount, payment_date, payment_mode, plan_name, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(invoice_no, newMemberId, member_code, name.trim(), paid_amount, start_date, payment_mode || 'Cash', plan.name, 'Initial joining payment');
    }

    const createdMember = db.prepare('SELECT * FROM members WHERE id = ?').get(newMemberId);
    res.status(201).json(createdMember);
  } catch (error) {
    console.error('Create Member Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/members/:id', (req, res) => {
  try {
    const { name, phone, email, gender, age, emergency_contact, notes } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }
    db.prepare(`
      UPDATE members SET
        name = ?, phone = ?, email = ?, gender = ?, age = ?, emergency_contact = ?, notes = ?
      WHERE id = ?
    `).run(name.trim(), phone.trim(), (email || '').trim(), gender || 'Male', Math.max(0, Number(age) || 0), (emergency_contact || '').trim(), (notes || '').trim(), req.params.id);

    const updated = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!updated) return res.status(404).json({ error: 'Member not found' });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/members/:id/renew', (req, res) => {
  try {
    const { plan_id, start_date, paid_now, payment_mode, notes } = req.body;
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!member) return res.status(404).json({ error: 'Member not found' });

    const plan = db.prepare('SELECT * FROM plans WHERE id = ?').get(plan_id);
    if (!plan) return res.status(400).json({ error: 'Invalid plan' });

    // Determine start date: if current plan is active and future, extend from current end date
    const today = getLocalTodayDate();
    let effectiveStart = start_date || today;
    if (member.end_date > today && !start_date) {
      effectiveStart = member.end_date;
    }

    const end_date = addMonths(effectiveStart, plan.duration_months);

    const planAmount = Number(plan.amount);
    const paidAmount = Number(paid_now || 0);
    if (isNaN(paidAmount) || paidAmount < 0) {
      return res.status(400).json({ error: 'Invalid payment amount' });
    }

    const newTotalFee = member.total_fee + planAmount;
    const newPaidAmount = member.paid_amount + paidAmount;
    const newDueAmount = Math.max(0, newTotalFee - newPaidAmount);
    const newStatus = end_date < today ? 'Expired' : 'Active';

    db.prepare(`
      UPDATE members SET
        plan_id = ?, plan_name = ?, plan_months = ?, start_date = ?, end_date = ?,
        total_fee = ?, paid_amount = ?, due_amount = ?, status = ?
      WHERE id = ?
    `).run(
      plan.id, plan.name, plan.duration_months, effectiveStart, end_date,
      newTotalFee, newPaidAmount, newDueAmount, newStatus, member.id
    );

    if (paidAmount > 0) {
      const invoice_no = generateInvoiceNo();
      db.prepare(`
        INSERT INTO payments (invoice_no, member_id, member_code, member_name, amount, payment_date, payment_mode, plan_name, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(invoice_no, member.id, member.member_code, member.name, paidAmount, today, payment_mode || 'Cash', plan.name, notes || 'Plan Renewal');
    }

    const updated = db.prepare('SELECT * FROM members WHERE id = ?').get(member.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/members/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM attendance WHERE member_id = ?').run(req.params.id);
    db.prepare('DELETE FROM payments WHERE member_id = ?').run(req.params.id);
    db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Member deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/attendance', (req, res) => {
  try {
    const { date, startDate, endDate } = req.query;
    let query = `
      SELECT a.*, m.phone, m.status as member_status, m.due_amount, m.plan_name, m.end_date
      FROM attendance a
      LEFT JOIN members m ON a.member_id = m.id
    `;
    const params = [];
    if (startDate && endDate) {
      query += ` WHERE a.date BETWEEN ? AND ? `;
      params.push(startDate, endDate);
    } else if (date) {
      query += ` WHERE a.date = ? `;
      params.push(date);
    }
    query += ` ORDER BY a.date DESC, a.id DESC`;
    const records = db.prepare(query).all(...params);
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function findMemberByIdentifier(rawId) {
  const cleanId = (rawId || '').toString().trim();
  if (!cleanId) return null;
  const gymCodeFallback = cleanId.toUpperCase().startsWith('GYM-') ? cleanId : `GYM-${cleanId}`;
  if (/^\d+$/.test(cleanId)) {
    return db.prepare(
      'SELECT * FROM members WHERE UPPER(member_code) = UPPER(?) OR phone = ? OR id = ? OR UPPER(member_code) = UPPER(?)'
    ).get(cleanId, cleanId, Number(cleanId), gymCodeFallback);
  }
  return db.prepare(
    'SELECT * FROM members WHERE UPPER(member_code) = UPPER(?) OR phone = ? OR UPPER(member_code) = UPPER(?)'
  ).get(cleanId, cleanId, gymCodeFallback);
}

app.post('/api/attendance/checkin', (req, res) => {
  try {
    updateMemberStatuses();
    const { identifier, method } = req.body; // identifier can be member_code (e.g. GYM-101), phone, or id
    if (!identifier) {
      return res.status(400).json({ error: 'Member code or ID is required' });
    }

    const member = findMemberByIdentifier(identifier);

    if (!member) {
      return res.status(404).json({ error: 'Member not found. Please check code or phone.' });
    }

    const today = getLocalTodayDate();
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

    // Check if already checked in today
    const already = db.prepare('SELECT * FROM attendance WHERE member_id = ? AND date = ?').get(member.id, today);
    if (already) {
      return res.status(400).json({
        error: `Member ${member.name} (${member.member_code}) is ALREADY marked present today at ${already.check_in_time}`,
        alreadyMarked: true,
        attendance: already,
        member
      });
    }

    const insertResult = db.prepare(`
      INSERT INTO attendance (member_id, member_code, member_name, date, check_in_time, method)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(member.id, member.member_code, member.name, today, nowTime, method || 'Manual');

    // Warning flags if expired or due
    const isExpired = member.end_date < today || member.status === 'Expired';
    const isFeeDue = member.due_amount > 0;

    res.json({
      success: true,
      message: `Check-in recorded for ${member.name}`,
      attendance: {
        id: Number(insertResult.lastInsertRowid),
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.name,
        date: today,
        check_in_time: nowTime,
        method: method || 'Manual'
      },
      member,
      warnings: {
        isExpired,
        isFeeDue,
        dueAmount: member.due_amount,
        endDate: member.end_date
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/attendance/import', (req, res) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'No attendance records provided for import.' });
    }

    const checkDupStmt = db.prepare('SELECT id FROM attendance WHERE member_id = ? AND date = ?');
    const insertStmt = db.prepare(
      'INSERT INTO attendance (member_id, member_code, member_name, date, check_in_time, method) VALUES (?, ?, ?, ?, ?, ?)'
    );

    let importedCount = 0;
    let skippedDuplicates = 0;
    let unmatchedCount = 0;
    const unmatchedSet = new Set();

    db.exec('BEGIN TRANSACTION');
    try {
      for (const rec of records) {
        const rawId = (rec.identifier || '').toString().trim();
        const date = (rec.date || '').toString().trim();
        const time = (rec.time || '08:00 AM').toString().trim();
        const method = (rec.method || 'PUNCH_MACHINE').toString().trim();

        if (!rawId || !date) continue;

        const member = findMemberByIdentifier(rawId);

        if (!member) {
          unmatchedCount++;
          unmatchedSet.add(rawId);
          continue;
        }

        const existing = checkDupStmt.get(member.id, date);
        if (existing) {
          skippedDuplicates++;
          continue;
        }

        insertStmt.run(member.id, member.member_code, member.name, date, time, method);
        importedCount++;
      }
      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }

    res.json({
      success: true,
      importedCount,
      skippedDuplicates,
      unmatchedCount,
      unmatchedIdentifiers: Array.from(unmatchedSet).slice(0, 20)
    });
  } catch (error) {
    console.error('Import Attendance Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/attendance/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM attendance WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/payments', (req, res) => {
  try {
    const { member_id, startDate, endDate } = req.query;
    let query = `
      SELECT p.*, m.phone, m.end_date
      FROM payments p
      LEFT JOIN members m ON p.member_id = m.id
    `;
    const params = [];
    const conditions = [];

    if (member_id) {
      conditions.push('p.member_id = ?');
      params.push(member_id);
    }
    if (startDate && endDate) {
      conditions.push('p.payment_date BETWEEN ? AND ?');
      params.push(startDate, endDate);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY p.payment_date DESC, p.id DESC';

    const payments = db.prepare(query).all(...params);
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/payments', (req, res) => {
  try {
    const { member_id, amount, payment_mode, payment_date, notes } = req.body;
    const payAmount = Number(amount);
    if (!member_id || isNaN(payAmount) || payAmount <= 0) {
      return res.status(400).json({ error: 'Valid member and positive payment amount are required' });
    }

    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
    if (!member) return res.status(404).json({ error: 'Member not found' });

    const invoice_no = generateInvoiceNo();
    const date = payment_date || getLocalTodayDate();

    db.prepare(`
      INSERT INTO payments (invoice_no, member_id, member_code, member_name, amount, payment_date, payment_mode, plan_name, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(invoice_no, member.id, member.member_code, member.name, payAmount, date, payment_mode || 'Cash', member.plan_name, (notes || 'Fee Collection').trim());

    // Update member's paid and due amounts
    const newPaid = member.paid_amount + payAmount;
    const newDue = Math.max(0, member.total_fee - newPaid);
    db.prepare('UPDATE members SET paid_amount = ?, due_amount = ? WHERE id = ?').run(newPaid, newDue, member.id);

    const paymentRecord = db.prepare(`
      SELECT p.*, m.phone
      FROM payments p
      LEFT JOIN members m ON p.member_id = m.id
      WHERE p.invoice_no = ?
    `).get(invoice_no);

    res.status(201).json({
      success: true,
      payment: paymentRecord,
      updatedDue: newDue
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/plans', (req, res) => {
  try {
    const plans = db.prepare('SELECT * FROM plans ORDER BY duration_months ASC').all();
    res.json(plans);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/plans', (req, res) => {
  try {
    const { name, duration_months, amount, description } = req.body;
    const dur = Number(duration_months);
    const amt = Number(amount);
    if (!name || isNaN(dur) || dur < 1 || amount === undefined || amount === null || amount === '' || isNaN(amt) || amt < 0) {
      return res.status(400).json({ error: 'Valid plan name, duration, and amount are required' });
    }
    const result = db.prepare('INSERT INTO plans (name, duration_months, amount, description) VALUES (?, ?, ?, ?)').run(
      name.trim(), dur, amt, (description || '').trim()
    );
    const plan = db.prepare('SELECT * FROM plans WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(plan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/plans/:id', (req, res) => {
  try {
    const { name, duration_months, amount, description } = req.body;
    const dur = Number(duration_months);
    const amt = Number(amount);
    if (!name || isNaN(dur) || dur < 1 || amount === undefined || amount === null || amount === '' || isNaN(amt) || amt < 0) {
      return res.status(400).json({ error: 'Valid plan name, duration, and amount are required' });
    }
    db.prepare('UPDATE plans SET name = ?, duration_months = ?, amount = ?, description = ? WHERE id = ?').run(
      name.trim(), dur, amt, (description || '').trim(), req.params.id
    );
    const plan = db.prepare('SELECT * FROM plans WHERE id = ?').get(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    res.json(plan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/plans/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM plans WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/settings', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM settings').all();
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/settings', (req, res) => {
  try {
    const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    for (const [key, val] of Object.entries(req.body)) {
      upsert.run(key, String(val));
    }
    const rows = db.prepare('SELECT * FROM settings').all();
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('*', (req, res) => {
  const indexHtml = path.join(frontendDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    res.sendFile(indexHtml);
  } else {
    res.status(404).send('Gym Management System: Please build frontend or start Vite dev server.');
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Gym Management System running on http://${HOST}:${PORT}`);
});
