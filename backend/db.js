import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'gym.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

export function getLocalTodayDate(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Initialize Tables
export function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      duration_months INTEGER NOT NULL,
      amount REAL NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code TEXT UNIQUE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      gender TEXT DEFAULT 'Male',
      age INTEGER,
      plan_id INTEGER,
      plan_name TEXT,
      plan_months INTEGER,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      total_fee REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      due_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'Active',
      emergency_contact TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      member_code TEXT NOT NULL,
      member_name TEXT NOT NULL,
      date TEXT NOT NULL,
      check_in_time TEXT NOT NULL,
      method TEXT DEFAULT 'Manual',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT UNIQUE,
      member_id INTEGER NOT NULL,
      member_code TEXT NOT NULL,
      member_name TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_date TEXT NOT NULL,
      payment_mode TEXT DEFAULT 'Cash',
      plan_name TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
    );
  `);

  // Default settings if not exist
  const existingGymName = db.prepare('SELECT value FROM settings WHERE key = ?').get('gym_name');
  if (!existingGymName) {
    const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    insertSetting.run('gym_name', 'FITNESS ZONE GYM');
    insertSetting.run('gym_phone', '+91 98765 43210');
    insertSetting.run('gym_email', 'contact@fitnesszonegym.com');
    insertSetting.run('gym_address', 'Main Market, Station Road, Opp. City Plaza');
    insertSetting.run('gym_upi', 'fitnesszone@upi');
    insertSetting.run('currency', '₹');
  }

  // Default plans if none exist
  const planCount = db.prepare('SELECT COUNT(*) as count FROM plans').get();
  if (planCount && planCount.count === 0) {
    const insertPlan = db.prepare('INSERT INTO plans (name, duration_months, amount, description) VALUES (?, ?, ?, ?)');
    insertPlan.run('Monthly Standard', 1, 1000, '1 Month Gym Access + Cardio');
    insertPlan.run('Quarterly Saver', 3, 2700, '3 Months Gym Access + Diet Plan');
    insertPlan.run('Half-Yearly Pro', 6, 5000, '6 Months Gym Access + Trainer Consultation');
    insertPlan.run('Annual VIP', 12, 9000, '12 Months All Access + Diet + Locker');
  }

  // Insert seed members if empty
  const memberCount = db.prepare('SELECT COUNT(*) as count FROM members').get();
  if (memberCount && memberCount.count === 0) {
    const today = new Date();
    const formatDate = (d) => getLocalTodayDate(d);

    // Seed 1: Rahul Sharma (Active, Fully Paid)
    const m1Start = new Date(today);
    m1Start.setDate(today.getDate() - 10);
    const m1End = new Date(m1Start);
    m1End.setMonth(m1End.getMonth() + 3);

    const insertMember = db.prepare(`
      INSERT INTO members (
        member_code, name, phone, email, gender, age, plan_id, plan_name, plan_months,
        start_date, end_date, total_fee, paid_amount, due_amount, status, emergency_contact, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertMember.run(
      'GYM-101', 'Rahul Sharma', '9876501234', 'rahul@example.com', 'Male', 24,
      2, 'Quarterly Saver', 3, formatDate(m1Start), formatDate(m1End),
      2700, 2700, 0, 'Active', '9811122233 (Father)', 'Morning Batch (6 AM - 8 AM)'
    );

    // Seed 2: Priya Patel (Due fee)
    const m2Start = new Date(today);
    m2Start.setDate(today.getDate() - 5);
    const m2End = new Date(m2Start);
    m2End.setMonth(m2End.getMonth() + 1);

    insertMember.run(
      'GYM-102', 'Priya Patel', '9812345678', 'priya.patel@example.com', 'Female', 22,
      1, 'Monthly Standard', 1, formatDate(m2Start), formatDate(m2End),
      1000, 500, 500, 'Active', '9822233344 (Mother)', 'Evening Cardio Batch'
    );

    // Seed 3: Amit Kumar (Expired)
    const m3Start = new Date(today);
    m3Start.setDate(today.getDate() - 40);
    const m3End = new Date(today);
    m3End.setDate(today.getDate() - 10);

    insertMember.run(
      'GYM-103', 'Amit Kumar', '9988776655', 'amit.k@example.com', 'Male', 28,
      1, 'Monthly Standard', 1, formatDate(m3Start), formatDate(m3End),
      1000, 1000, 0, 'Expired', '9900011122', 'Needs Renewal Call'
    );

    // Seed payment for Rahul
    const insertPayment = db.prepare(`
      INSERT INTO payments (invoice_no, member_id, member_code, member_name, amount, payment_date, payment_mode, plan_name, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPayment.run('INV-1001', 1, 'GYM-101', 'Rahul Sharma', 2700, formatDate(m1Start), 'UPI', 'Quarterly Saver', 'Full Payment Received');
    insertPayment.run('INV-1002', 2, 'GYM-102', 'Priya Patel', 500, formatDate(m2Start), 'Cash', 'Monthly Standard', 'Part Payment');

    // Seed attendance for today
    const nowTime = new Date().toLocaleTimeString('en-IN', { hour12: true });
    const insertAtt = db.prepare(`
      INSERT INTO attendance (member_id, member_code, member_name, date, check_in_time, method)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertAtt.run(1, 'GYM-101', 'Rahul Sharma', formatDate(today), '07:15 AM', 'QR_SCAN');
  }
}
