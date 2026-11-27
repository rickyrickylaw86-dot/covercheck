import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  AgencySettings,
  AuditLogRecord,
  CoiRequestRecord,
  NormalizedPolicy,
  PolicyCheckRecord,
  PracticeFilter,
  PracticeType,
  QuoteComparisonRecord,
} from "./types";
import { seedDatabaseIfEmpty } from "./seed";

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "covercheck.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS agency_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      agency_name TEXT NOT NULL,
      agent_name TEXT NOT NULL,
      license_number TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      default_practice TEXT NOT NULL DEFAULT 'all',
      llm_provider TEXT NOT NULL DEFAULT 'none',
      llm_model TEXT NOT NULL DEFAULT '',
      llm_api_key TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      practice TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      policy_number TEXT NOT NULL,
      carrier TEXT NOT NULL,
      line_of_business TEXT NOT NULL,
      effective_date TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      annual_premium REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      structured_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policy_checks (
      id TEXT PRIMARY KEY,
      client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
      practice TEXT NOT NULL,
      title TEXT NOT NULL,
      expiring_json TEXT NOT NULL,
      renewal_json TEXT NOT NULL,
      findings_json TEXT NOT NULL,
      risk_score INTEGER NOT NULL,
      critical_count INTEGER NOT NULL,
      warning_count INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      reviewer_notes TEXT NOT NULL DEFAULT '',
      signed_off_by TEXT,
      signed_off_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quote_comparisons (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      practice TEXT NOT NULL,
      title TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      expiring_json TEXT NOT NULL,
      quotes_json TEXT NOT NULL,
      recommended_quote_id TEXT NOT NULL,
      agent_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coi_requests (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      holder_name TEXT NOT NULL,
      holder_address TEXT NOT NULL,
      holder_email TEXT NOT NULL DEFAULT '',
      project_description TEXT NOT NULL,
      required_limits_json TEXT NOT NULL,
      requested_wordings_json TEXT NOT NULL,
      compliance_result_json TEXT NOT NULL,
      compliance_status TEXT NOT NULL,
      workflow_status TEXT NOT NULL DEFAULT 'pending',
      certificate_number TEXT,
      issued_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      actor TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pilot_leads (
      id TEXT PRIMARY KEY,
      agency_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      email TEXT NOT NULL,
      practice TEXT NOT NULL,
      team_size TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  dbInstance = db;
  seedDatabaseIfEmpty(db);
  return db;
}

export function logAudit(
  entityType: AuditLogRecord["entityType"],
  entityId: string,
  action: string,
  actor: string,
  details: string
): void {
  const db = getDb();
  const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  db.prepare(
    `INSERT INTO audit_logs (id, entity_type, entity_id, action, actor, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, entityType, entityId, action, actor, details, new Date().toISOString());
}

export function getAgencySettings(): AgencySettings {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM agency_settings WHERE id = 1`).get() as Record<string, string> | undefined;
  if (!row) {
    return {
      agencyName: "Meridian Shield Insurance Agency",
      agentName: "Alex Rivera, CIC",
      licenseNumber: "AGY-884120",
      email: "service@meridianshield.example",
      phone: "+1 (512) 555-0194",
      address: "400 Congress Ave, Suite 1200, Austin, TX 78701",
      defaultPractice: "all",
      llmProvider: "none",
      llmModel: "",
      llmApiKey: "",
    };
  }
  return {
    agencyName: row.agency_name,
    agentName: row.agent_name,
    licenseNumber: row.license_number,
    email: row.email,
    phone: row.phone,
    address: row.address,
    defaultPractice: (row.default_practice as PracticeFilter) || "all",
    llmProvider: (row.llm_provider as AgencySettings["llmProvider"]) || "none",
    llmModel: row.llm_model || "",
    llmApiKey: row.llm_api_key || "",
  };
}

export function updateAgencySettings(input: Partial<AgencySettings>): AgencySettings {
  const db = getDb();
  const current = getAgencySettings();
  const merged = { ...current, ...input };
  db.prepare(
    `UPDATE agency_settings
     SET agency_name = ?, agent_name = ?, license_number = ?, email = ?, phone = ?, address = ?,
         default_practice = ?, llm_provider = ?, llm_model = ?, llm_api_key = ?
     WHERE id = 1`
  ).run(
    merged.agencyName,
    merged.agentName,
    merged.licenseNumber,
    merged.email,
    merged.phone,
    merged.address,
    merged.defaultPractice,
    merged.llmProvider,
    merged.llmModel,
    merged.llmApiKey
  );
  logAudit("settings", "1", "SETTINGS_UPDATED", merged.agentName, `Updated agency settings (LLM: ${merged.llmProvider})`);
  return merged;
}

export interface ClientRow {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  practice: PracticeType;
  currency: "USD" | "MYR" | "SGD";
  createdAt: string;
  policies: NormalizedPolicy[];
}

export function listClients(practice: PracticeFilter = "all"): ClientRow[] {
  const db = getDb();
  const rows = (
    practice === "all"
      ? db.prepare(`SELECT * FROM clients ORDER BY created_at DESC`).all()
      : db.prepare(`SELECT * FROM clients WHERE practice = ? ORDER BY created_at DESC`).all(practice)
  ) as Array<Record<string, string>>;

  const policyStmt = db.prepare(`SELECT structured_json FROM policies WHERE client_id = ? ORDER BY expiry_date DESC`);
  return rows.map((r) => {
    const polRows = policyStmt.all(r.id) as Array<{ structured_json: string }>;
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      email: r.email,
      phone: r.phone,
      address: r.address,
      practice: r.practice as PracticeType,
      currency: r.currency as "USD" | "MYR" | "SGD",
      createdAt: r.created_at,
      policies: polRows.map((p) => JSON.parse(p.structured_json) as NormalizedPolicy),
    };
  });
}

export function getClientBySlug(slug: string): ClientRow | null {
  const db = getDb();
  const r = db.prepare(`SELECT * FROM clients WHERE slug = ?`).get(slug) as Record<string, string> | undefined;
  if (!r) return null;
  const polRows = db
    .prepare(`SELECT structured_json FROM policies WHERE client_id = ? ORDER BY expiry_date DESC`)
    .all(r.id) as Array<{ structured_json: string }>;
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    email: r.email,
    phone: r.phone,
    address: r.address,
    practice: r.practice as PracticeType,
    currency: r.currency as "USD" | "MYR" | "SGD",
    createdAt: r.created_at,
    policies: polRows.map((p) => JSON.parse(p.structured_json) as NormalizedPolicy),
  };
}

export function listPolicyChecks(practice: PracticeFilter = "all"): PolicyCheckRecord[] {
  const db = getDb();
  const sql =
    practice === "all"
      ? `SELECT pc.*, c.name AS client_name FROM policy_checks pc LEFT JOIN clients c ON c.id = pc.client_id ORDER BY pc.created_at DESC`
      : `SELECT pc.*, c.name AS client_name FROM policy_checks pc LEFT JOIN clients c ON c.id = pc.client_id WHERE pc.practice = ? ORDER BY pc.created_at DESC`;
  const rows = (practice === "all" ? db.prepare(sql).all() : db.prepare(sql).all(practice)) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    clientId: r.client_id ? String(r.client_id) : null,
    clientName: r.client_name ? String(r.client_name) : undefined,
    practice: String(r.practice) as PracticeType,
    title: String(r.title),
    expiring: JSON.parse(String(r.expiring_json)),
    renewal: JSON.parse(String(r.renewal_json)),
    findings: JSON.parse(String(r.findings_json)),
    riskScore: Number(r.risk_score),
    criticalCount: Number(r.critical_count),
    warningCount: Number(r.warning_count),
    status: String(r.status) as PolicyCheckRecord["status"],
    reviewerNotes: String(r.reviewer_notes || ""),
    signedOffBy: r.signed_off_by ? String(r.signed_off_by) : null,
    signedOffAt: r.signed_off_at ? String(r.signed_off_at) : null,
    createdAt: String(r.created_at),
  }));
}

export function listQuoteComparisons(practice: PracticeFilter = "all"): QuoteComparisonRecord[] {
  const db = getDb();
  const sql =
    practice === "all"
      ? `SELECT qc.*, c.name AS client_name FROM quote_comparisons qc LEFT JOIN clients c ON c.id = qc.client_id ORDER BY qc.created_at DESC`
      : `SELECT qc.*, c.name AS client_name FROM quote_comparisons qc LEFT JOIN clients c ON c.id = qc.client_id WHERE qc.practice = ? ORDER BY qc.created_at DESC`;
  const rows = (practice === "all" ? db.prepare(sql).all() : db.prepare(sql).all(practice)) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    clientId: String(r.client_id),
    clientName: r.client_name ? String(r.client_name) : undefined,
    practice: String(r.practice) as PracticeType,
    title: String(r.title),
    currency: String(r.currency) as QuoteComparisonRecord["currency"],
    expiring: JSON.parse(String(r.expiring_json)),
    quotes: JSON.parse(String(r.quotes_json)),
    recommendedQuoteId: String(r.recommended_quote_id),
    agentNote: String(r.agent_note || ""),
    createdAt: String(r.created_at),
  }));
}

export function getQuoteComparisonById(id: string): QuoteComparisonRecord | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT qc.*, c.name AS client_name FROM quote_comparisons qc LEFT JOIN clients c ON c.id = qc.client_id WHERE qc.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: String(r.id),
    clientId: String(r.client_id),
    clientName: r.client_name ? String(r.client_name) : undefined,
    practice: String(r.practice) as PracticeType,
    title: String(r.title),
    currency: String(r.currency) as QuoteComparisonRecord["currency"],
    expiring: JSON.parse(String(r.expiring_json)),
    quotes: JSON.parse(String(r.quotes_json)),
    recommendedQuoteId: String(r.recommended_quote_id),
    agentNote: String(r.agent_note || ""),
    createdAt: String(r.created_at),
  };
}

export function listCoiRequests(): CoiRequestRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, c.name AS client_name, c.slug AS client_slug
       FROM coi_requests r
       JOIN clients c ON c.id = r.client_id
       ORDER BY r.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    clientId: String(r.client_id),
    clientName: String(r.client_name),
    clientSlug: String(r.client_slug),
    holderName: String(r.holder_name),
    holderAddress: String(r.holder_address),
    holderEmail: String(r.holder_email || ""),
    projectDescription: String(r.project_description),
    requiredLimits: JSON.parse(String(r.required_limits_json)),
    requestedWordings: JSON.parse(String(r.requested_wordings_json)),
    complianceResult: JSON.parse(String(r.compliance_result_json)),
    complianceStatus: String(r.compliance_status) as CoiRequestRecord["complianceStatus"],
    workflowStatus: String(r.workflow_status) as CoiRequestRecord["workflowStatus"],
    certificateNumber: r.certificate_number ? String(r.certificate_number) : null,
    issuedAt: r.issued_at ? String(r.issued_at) : null,
    createdAt: String(r.created_at),
  }));
}

export function getCoiRequestById(id: string): CoiRequestRecord | null {
  const all = listCoiRequests();
  return all.find((r) => r.id === id) ?? null;
}

export function listAuditLogs(limit = 20): AuditLogRecord[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?`)
    .all(limit) as Array<Record<string, string>>;
  return rows.map((r) => ({
    id: r.id,
    entityType: r.entity_type as AuditLogRecord["entityType"],
    entityId: r.entity_id,
    action: r.action,
    actor: r.actor,
    details: r.details,
    createdAt: r.created_at,
  }));
}

export interface PilotLeadRecord {
  id: string;
  agencyName: string;
  contactName: string;
  email: string;
  practice: string;
  teamSize: string;
  notes: string;
  createdAt: string;
}

export function listPilotLeads(): PilotLeadRecord[] {
  const db = getDb();
  const rows = db.prepare(`SELECT * FROM pilot_leads ORDER BY created_at DESC`).all() as Array<Record<string, string>>;
  return rows.map((r) => ({
    id: r.id,
    agencyName: r.agency_name,
    contactName: r.contact_name,
    email: r.email,
    practice: r.practice,
    teamSize: r.team_size,
    notes: r.notes,
    createdAt: r.created_at,
  }));
}

export function createPilotLead(input: {
  agencyName: string;
  contactName: string;
  email: string;
  practice: string;
  teamSize: string;
  notes?: string;
}): PilotLeadRecord {
  const db = getDb();
  const id = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO pilot_leads (id, agency_name, contact_name, email, practice, team_size, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, input.agencyName, input.contactName, input.email, input.practice, input.teamSize, input.notes || "", now);
  return {
    id,
    agencyName: input.agencyName,
    contactName: input.contactName,
    email: input.email,
    practice: input.practice,
    teamSize: input.teamSize,
    notes: input.notes || "",
    createdAt: now,
  };
}
