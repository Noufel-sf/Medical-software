use rusqlite::{params, Connection, Result};
use std::path::PathBuf;

pub fn init_db(db_path: &PathBuf) -> Result<Connection> {
    let conn = Connection::open(db_path)?;
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS doctor_profile (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            doctor_name TEXT NOT NULL DEFAULT 'Dr. Ahmed Benali',
            specialty TEXT NOT NULL DEFAULT 'Médecine Générale',
            clinic_name TEXT NOT NULL DEFAULT 'Cabinet Médical',
            phone TEXT NOT NULL DEFAULT '',
            address TEXT NOT NULL DEFAULT '',
            header_note TEXT NOT NULL DEFAULT '',
            logo_base64 TEXT,
            language TEXT NOT NULL DEFAULT 'fr',
            auto_backup_enabled INTEGER NOT NULL DEFAULT 1,
            auto_backup_path TEXT NOT NULL DEFAULT '',
            auto_backup_keep_count INTEGER NOT NULL DEFAULT 7,
            cloud_backup_enabled INTEGER NOT NULL DEFAULT 0,
            cloud_endpoint TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS patients (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            birth_year INTEGER,
            birth_date TEXT,
            is_birth_year_estimated INTEGER NOT NULL DEFAULT 0,
            gender TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL DEFAULT '',
            address TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_patients_name ON patients(full_name);

        CREATE TABLE IF NOT EXISTS visits (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
            visit_date TEXT NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_visits_patient ON visits(patient_id);
        CREATE INDEX IF NOT EXISTS idx_visits_date ON visits(visit_date);

        CREATE TABLE IF NOT EXISTS procedure_types (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT '',
            default_description TEXT NOT NULL DEFAULT '',
            is_active INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS attachments (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
            visit_id TEXT REFERENCES visits(id) ON DELETE SET NULL,
            procedure_id TEXT,
            file_name TEXT NOT NULL,
            stored_path TEXT NOT NULL,
            mime_type TEXT NOT NULL,
            size_bytes INTEGER NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS procedures (
            id TEXT PRIMARY KEY,
            visit_id TEXT NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
            patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
            procedure_type_id TEXT REFERENCES procedure_types(id) ON DELETE SET NULL,
            procedure_type_name TEXT NOT NULL,
            details TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS procedure_results (
            id TEXT PRIMARY KEY,
            procedure_id TEXT NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
            result_text TEXT NOT NULL DEFAULT '',
            attachment_id TEXT REFERENCES attachments(id) ON DELETE SET NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS prescription_templates (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            specialty_tag TEXT NOT NULL DEFAULT '',
            medications_json TEXT NOT NULL DEFAULT '[]',
            notes TEXT NOT NULL DEFAULT '',
            is_default INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS prescriptions (
            id TEXT PRIMARY KEY,
            visit_id TEXT NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
            patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
            template_id TEXT,
            title TEXT NOT NULL,
            medications_json TEXT NOT NULL DEFAULT '[]',
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS backup_metadata (
            id TEXT PRIMARY KEY,
            backup_type TEXT NOT NULL,
            file_path TEXT NOT NULL,
            size_bytes INTEGER NOT NULL,
            checksum_sha256 TEXT NOT NULL,
            is_encrypted INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS payments (
            id TEXT PRIMARY KEY,
            patient_id TEXT REFERENCES patients(id) ON DELETE SET NULL,
            visit_id TEXT REFERENCES visits(id) ON DELETE SET NULL,
            title TEXT NOT NULL,
            amount_da INTEGER NOT NULL,
            kind TEXT NOT NULL DEFAULT 'income',
            method TEXT NOT NULL DEFAULT 'Espèces',
            payment_date TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
        ",
    )?;

    let now = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT OR IGNORE INTO doctor_profile (id, updated_at) VALUES (1, ?1)",
        params![now],
    )?;

    let count: i64 = conn.query_row("SELECT COUNT(*) FROM procedure_types", [], |r| r.get(0))?;
    if count == 0 {
        let defaults = [
            ("proc-type-1", "Consultation", "Général", "Examen clinique standard", 1),
            ("proc-type-2", "Fibroscopy", "Gastro-entérologie", "Endoscopie digestive haute", 2),
            ("proc-type-3", "Colonoscopy", "Gastro-entérologie", "Endoscopie digestive basse", 3),
            ("proc-type-4", "Dental Filling", "Dentaire", "Obturation / Soin carie", 4),
            ("proc-type-5", "Tooth Extraction", "Dentaire", "Extraction dentaire", 5),
            ("proc-type-6", "Échographie", "Imagerie", "Examen échographique", 6),
        ];
        for (id, name, cat, desc, order) in defaults {
            conn.execute(
                "INSERT INTO procedure_types (id, name, category, default_description, is_active, sort_order) VALUES (?1, ?2, ?3, ?4, 1, ?5)",
                params![id, name, cat, desc, order],
            )?;
        }
    }

    let tpl_count: i64 = conn.query_row("SELECT COUNT(*) FROM prescription_templates", [], |r| r.get(0))?;
    if tpl_count == 0 {
        let sample_meds = serde_json::json!([
            {
                "name": "Amoxicilline 1g",
                "dosage": "1 comprimé",
                "frequency": "2 fois / jour",
                "duration": "7 jours",
                "instructions": "Pendant les repas"
            },
            {
                "name": "Paracétamol 1g",
                "dosage": "1 comprimé",
                "frequency": "Si douleur / fièvre (max 3x/j)",
                "duration": "5 jours",
                "instructions": "Espacer les prises de 6h"
            }
        ])
        .to_string();
        conn.execute(
            "INSERT INTO prescription_templates (id, title, specialty_tag, medications_json, notes, is_default, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?6)",
            params![
                "tpl-default-1",
                "Ordonnance Standard (Infection / Douleur)",
                "Général",
                sample_meds,
                "Boire beaucoup d'eau. Consulter si aggravation.",
                now
            ],
        )?;
    }

    Ok(conn)
}
