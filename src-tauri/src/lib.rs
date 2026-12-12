mod backup;
mod db;
mod models;

use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use chrono::{Datelike, Duration, NaiveDate, Utc};
use models::*;
use rusqlite::{params, Connection};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Manager, State};
use uuid::Uuid;

pub struct AppState {
    pub db: Mutex<Connection>,
    pub db_path: PathBuf,
    pub attachments_dir: PathBuf,
    pub default_backup_dir: PathBuf,
}

fn now_iso() -> String {
    Utc::now().to_rfc3339()
}

fn today_ymd() -> String {
    Utc::now().format("%Y-%m-%d").to_string()
}

#[tauri::command]
fn get_doctor_profile(state: State<AppState>) -> Result<DoctorProfile, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.query_row(
        "SELECT id, doctor_name, specialty, clinic_name, phone, address, header_note, logo_base64,
                language, auto_backup_enabled, auto_backup_path, auto_backup_keep_count,
                cloud_backup_enabled, cloud_endpoint, updated_at
         FROM doctor_profile WHERE id = 1",
        [],
        |row| {
            let bp: String = row.get(10)?;
            Ok(DoctorProfile {
                id: row.get(0)?,
                doctor_name: row.get(1)?,
                specialty: row.get(2)?,
                clinic_name: row.get(3)?,
                phone: row.get(4)?,
                address: row.get(5)?,
                header_note: row.get(6)?,
                logo_base64: row.get(7)?,
                language: row.get(8)?,
                auto_backup_enabled: row.get::<_, i64>(9)? != 0,
                auto_backup_path: if bp.is_empty() {
                    state.default_backup_dir.to_string_lossy().to_string()
                } else {
                    bp
                },
                auto_backup_keep_count: row.get(11)?,
                cloud_backup_enabled: row.get::<_, i64>(12)? != 0,
                cloud_endpoint: row.get(13)?,
                updated_at: row.get(14)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
fn update_doctor_profile(state: State<AppState>, profile: DoctorProfile) -> Result<DoctorProfile, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let now = now_iso();
    conn.execute(
        "UPDATE doctor_profile
         SET doctor_name = ?1, specialty = ?2, clinic_name = ?3, phone = ?4, address = ?5,
             header_note = ?6, logo_base64 = ?7, language = ?8, auto_backup_enabled = ?9,
             auto_backup_path = ?10, auto_backup_keep_count = ?11, cloud_backup_enabled = ?12,
             cloud_endpoint = ?13, updated_at = ?14
         WHERE id = 1",
        params![
            profile.doctor_name,
            profile.specialty,
            profile.clinic_name,
            profile.phone,
            profile.address,
            profile.header_note,
            profile.logo_base64,
            profile.language,
            if profile.auto_backup_enabled { 1 } else { 0 },
            profile.auto_backup_path,
            profile.auto_backup_keep_count.max(1),
            if profile.cloud_backup_enabled { 1 } else { 0 },
            profile.cloud_endpoint,
            now
        ],
    )
    .map_err(|e| e.to_string())?;
    drop(conn);
    get_doctor_profile(state)
}

#[tauri::command]
fn get_dashboard_stats(state: State<AppState>, months: i64) -> Result<DashboardStats, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let months_clamped = months.clamp(1, 12);
    let end_date = Utc::now().date_naive();
    let start_date = end_date - Duration::days(months_clamped * 30);
    let start_str = start_date.format("%Y-%m-%d").to_string();

    let total_patients: i64 = conn
        .query_row("SELECT COUNT(*) FROM patients", [], |r| r.get(0))
        .unwrap_or(0);
    let total_visits: i64 = conn
        .query_row("SELECT COUNT(*) FROM visits", [], |r| r.get(0))
        .unwrap_or(0);
    let total_procedures: i64 = conn
        .query_row("SELECT COUNT(*) FROM procedures", [], |r| r.get(0))
        .unwrap_or(0);
    let total_prescriptions: i64 = conn
        .query_row("SELECT COUNT(*) FROM prescriptions", [], |r| r.get(0))
        .unwrap_or(0);

    let visits_in_period: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM visits WHERE visit_date >= ?1",
            params![start_str],
            |r| r.get(0),
        )
        .unwrap_or(0);

    let unique_patients_in_period: i64 = conn
        .query_row(
            "SELECT COUNT(DISTINCT patient_id) FROM visits WHERE visit_date >= ?1",
            params![start_str],
            |r| r.get(0),
        )
        .unwrap_or(0);

    let mut stmt = conn
        .prepare(
            "SELECT visit_date, COUNT(*) as v_count, COUNT(DISTINCT patient_id) as p_count
             FROM visits
             WHERE visit_date >= ?1
             GROUP BY visit_date
             ORDER BY visit_date ASC",
        )
        .map_err(|e| e.to_string())?;

    let mut map = std::collections::HashMap::<String, (i64, i64)>::new();
    let rows = stmt
        .query_map(params![start_str], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, i64>(1)?,
                r.get::<_, i64>(2)?,
            ))
        })
        .map_err(|e| e.to_string())?;
    for r in rows.flatten() {
        map.insert(r.0, (r.1, r.2));
    }

    let mut series = Vec::new();
    let mut cur = start_date;
    while cur <= end_date {
        let key = cur.format("%Y-%m-%d").to_string();
        let (v, p) = map.get(&key).copied().unwrap_or((0, 0));
        series.push(DashboardPoint {
            date: key,
            visits: v,
            unique_patients: p,
        });
        cur += Duration::days(1);
    }

    let mut recent_stmt = conn
        .prepare(
            "SELECT v.id, v.patient_id, p.full_name, v.visit_date, v.note, v.created_at, v.updated_at,
                    (SELECT COUNT(*) FROM procedures pr WHERE pr.visit_id = v.id),
                    (SELECT COUNT(*) FROM prescriptions ps WHERE ps.visit_id = v.id)
             FROM visits v
             JOIN patients p ON p.id = v.patient_id
             ORDER BY v.visit_date DESC, v.created_at DESC
             LIMIT 8",
        )
        .map_err(|e| e.to_string())?;

    let recent_visits = recent_stmt
        .query_map([], |r| {
            Ok(Visit {
                id: r.get(0)?,
                patient_id: r.get(1)?,
                patient_name: Some(r.get(2)?),
                visit_date: r.get(3)?,
                note: r.get(4)?,
                created_at: r.get(5)?,
                updated_at: r.get(6)?,
                procedures_count: Some(r.get(7)?),
                prescriptions_count: Some(r.get(8)?),
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(DashboardStats {
        total_patients,
        total_visits,
        visits_in_period,
        unique_patients_in_period,
        total_procedures,
        total_prescriptions,
        series,
        recent_visits,
    })
}

fn resolve_birth_fields(age: Option<i32>, birth_date: Option<String>) -> (Option<i32>, Option<String>, bool) {
    let current_year = Utc::now().year();
    if let Some(dob) = birth_date.filter(|s| !s.trim().is_empty()) {
        if let Ok(parsed) = NaiveDate::parse_from_str(dob.trim(), "%Y-%m-%d") {
            return (Some(parsed.year()), Some(dob), false);
        }
    }
    if let Some(a) = age.filter(|&v| v >= 0 && v <= 130) {
        return (Some(current_year - a), None, true);
    }
    (None, None, false)
}

#[tauri::command]
fn list_patients(state: State<AppState>, query: Option<String>) -> Result<Vec<Patient>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let q = query.unwrap_or_default().trim().to_string();
    let sql = if q.is_empty() {
        "SELECT p.id, p.full_name, p.birth_year, p.birth_date, p.is_birth_year_estimated,
                p.gender, p.phone, p.address, p.notes, p.created_at, p.updated_at,
                (SELECT COUNT(*) FROM visits v WHERE v.patient_id = p.id),
                (SELECT MAX(v.visit_date) FROM visits v WHERE v.patient_id = p.id)
         FROM patients p
         ORDER BY p.updated_at DESC
         LIMIT 200"
    } else {
        "SELECT p.id, p.full_name, p.birth_year, p.birth_date, p.is_birth_year_estimated,
                p.gender, p.phone, p.address, p.notes, p.created_at, p.updated_at,
                (SELECT COUNT(*) FROM visits v WHERE v.patient_id = p.id),
                (SELECT MAX(v.visit_date) FROM visits v WHERE v.patient_id = p.id)
         FROM patients p
         WHERE p.full_name LIKE ?1 OR p.phone LIKE ?1
         ORDER BY p.full_name ASC
         LIMIT 50"
    };

    let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
    let mapper = |r: &rusqlite::Row| {
        Ok(Patient {
            id: r.get(0)?,
            full_name: r.get(1)?,
            birth_year: r.get(2)?,
            birth_date: r.get(3)?,
            is_birth_year_estimated: r.get::<_, i64>(4)? != 0,
            gender: r.get(5)?,
            phone: r.get(6)?,
            address: r.get(7)?,
            notes: r.get(8)?,
            created_at: r.get(9)?,
            updated_at: r.get(10)?,
            visit_count: Some(r.get(11)?),
            last_visit_date: r.get(12)?,
        })
    };

    let rows = if q.is_empty() {
        stmt.query_map([], mapper)
    } else {
        let pattern = format!("%{q}%");
        stmt.query_map(params![pattern], mapper)
    }
    .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(|r| r.ok()).collect())
}

#[tauri::command]
fn get_patient(state: State<AppState>, id: String) -> Result<Patient, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.query_row(
        "SELECT p.id, p.full_name, p.birth_year, p.birth_date, p.is_birth_year_estimated,
                p.gender, p.phone, p.address, p.notes, p.created_at, p.updated_at,
                (SELECT COUNT(*) FROM visits v WHERE v.patient_id = p.id),
                (SELECT MAX(v.visit_date) FROM visits v WHERE v.patient_id = p.id)
         FROM patients p WHERE p.id = ?1",
        params![id],
        |r| {
            Ok(Patient {
                id: r.get(0)?,
                full_name: r.get(1)?,
                birth_year: r.get(2)?,
                birth_date: r.get(3)?,
                is_birth_year_estimated: r.get::<_, i64>(4)? != 0,
                gender: r.get(5)?,
                phone: r.get(6)?,
                address: r.get(7)?,
                notes: r.get(8)?,
                created_at: r.get(9)?,
                updated_at: r.get(10)?,
                visit_count: Some(r.get(11)?),
                last_visit_date: r.get(12)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
fn create_patient(state: State<AppState>, input: CreatePatientInput) -> Result<Patient, String> {
    let name = input.full_name.trim().to_string();
    if name.is_empty() {
        return Err("Patient name is required".to_string());
    }
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let (birth_year, birth_date, is_est) = resolve_birth_fields(input.age, input.birth_date);

    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO patients (id, full_name, birth_year, birth_date, is_birth_year_estimated, gender, phone, address, notes, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10)",
        params![
            id,
            name,
            birth_year,
            birth_date,
            if is_est { 1 } else { 0 },
            input.gender.unwrap_or_default(),
            input.phone.unwrap_or_default(),
            input.address.unwrap_or_default(),
            input.notes.unwrap_or_default(),
            now
        ],
    )
    .map_err(|e| e.to_string())?;
    drop(conn);
    get_patient(state, id)
}

#[tauri::command]
fn update_patient(state: State<AppState>, input: UpdatePatientInput) -> Result<Patient, String> {
    let name = input.full_name.trim().to_string();
    if name.is_empty() {
        return Err("Patient name is required".to_string());
    }
    let now = now_iso();
    let (birth_year, birth_date, is_est) = resolve_birth_fields(input.age, input.birth_date);
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE patients
         SET full_name = ?1, birth_year = ?2, birth_date = ?3, is_birth_year_estimated = ?4,
             gender = ?5, phone = ?6, address = ?7, notes = ?8, updated_at = ?9
         WHERE id = ?10",
        params![
            name,
            birth_year,
            birth_date,
            if is_est { 1 } else { 0 },
            input.gender.unwrap_or_default(),
            input.phone.unwrap_or_default(),
            input.address.unwrap_or_default(),
            input.notes.unwrap_or_default(),
            now,
            input.id
        ],
    )
    .map_err(|e| e.to_string())?;
    drop(conn);
    get_patient(state, input.id)
}

#[tauri::command]
fn delete_patient(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM patients WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_visits(state: State<AppState>, patient_id: Option<String>) -> Result<Vec<Visit>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mapper = |r: &rusqlite::Row| {
        Ok(Visit {
            id: r.get(0)?,
            patient_id: r.get(1)?,
            patient_name: Some(r.get(2)?),
            visit_date: r.get(3)?,
            note: r.get(4)?,
            created_at: r.get(5)?,
            updated_at: r.get(6)?,
            procedures_count: Some(r.get(7)?),
            prescriptions_count: Some(r.get(8)?),
        })
    };

    if let Some(pid) = patient_id.filter(|s| !s.is_empty()) {
        let mut stmt = conn
            .prepare(
                "SELECT v.id, v.patient_id, p.full_name, v.visit_date, v.note, v.created_at, v.updated_at,
                        (SELECT COUNT(*) FROM procedures pr WHERE pr.visit_id = v.id),
                        (SELECT COUNT(*) FROM prescriptions ps WHERE ps.visit_id = v.id)
                 FROM visits v JOIN patients p ON p.id = v.patient_id
                 WHERE v.patient_id = ?1
                 ORDER BY v.visit_date DESC, v.created_at DESC",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt.query_map(params![pid], mapper).map_err(|e| e.to_string())?;
        Ok(rows.filter_map(|r| r.ok()).collect())
    } else {
        let mut stmt = conn
            .prepare(
                "SELECT v.id, v.patient_id, p.full_name, v.visit_date, v.note, v.created_at, v.updated_at,
                        (SELECT COUNT(*) FROM procedures pr WHERE pr.visit_id = v.id),
                        (SELECT COUNT(*) FROM prescriptions ps WHERE ps.visit_id = v.id)
                 FROM visits v JOIN patients p ON p.id = v.patient_id
                 ORDER BY v.visit_date DESC, v.created_at DESC
                 LIMIT 150",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt.query_map([], mapper).map_err(|e| e.to_string())?;
        Ok(rows.filter_map(|r| r.ok()).collect())
    }
}

#[tauri::command]
fn create_visit(
    state: State<AppState>,
    patient_id: String,
    visit_date: Option<String>,
    note: Option<String>,
) -> Result<Visit, String> {
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let vdate = visit_date
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(today_ymd);
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO visits (id, patient_id, visit_date, note, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)",
        params![id, patient_id, vdate, note.unwrap_or_default(), now],
    )
    .map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE patients SET updated_at = ?1 WHERE id = ?2",
        params![now, patient_id],
    )
    .map_err(|e| e.to_string())?;

    let pname: String = conn
        .query_row(
            "SELECT full_name FROM patients WHERE id = ?1",
            params![patient_id],
            |r| r.get(0),
        )
        .unwrap_or_default();

    Ok(Visit {
        id,
        patient_id,
        patient_name: Some(pname),
        visit_date: vdate,
        note: "".to_string(),
        created_at: now.clone(),
        updated_at: now,
        procedures_count: Some(0),
        prescriptions_count: Some(0),
    })
}

#[tauri::command]
fn update_visit(
    state: State<AppState>,
    id: String,
    visit_date: String,
    note: String,
) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE visits SET visit_date = ?1, note = ?2, updated_at = ?3 WHERE id = ?4",
        params![visit_date, note, now_iso(), id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_visit(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM visits WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_procedure_types(state: State<AppState>) -> Result<Vec<ProcedureType>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT id, name, category, default_description, is_active, sort_order
             FROM procedure_types ORDER BY sort_order ASC, name ASC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok(ProcedureType {
                id: r.get(0)?,
                name: r.get(1)?,
                category: r.get(2)?,
                default_description: r.get(3)?,
                is_active: r.get::<_, i64>(4)? != 0,
                sort_order: r.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| r.ok()).collect())
}

#[tauri::command]
fn save_procedure_type(
    state: State<AppState>,
    id: Option<String>,
    name: String,
    category: String,
    default_description: String,
    is_active: bool,
) -> Result<ProcedureType, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let final_id = id.filter(|s| !s.is_empty()).unwrap_or_else(|| Uuid::new_v4().to_string());
    let exists: bool = conn
        .query_row(
            "SELECT COUNT(*) > 0 FROM procedure_types WHERE id = ?1",
            params![final_id],
            |r| r.get(0),
        )
        .unwrap_or(false);

    if exists {
        conn.execute(
            "UPDATE procedure_types SET name = ?1, category = ?2, default_description = ?3, is_active = ?4 WHERE id = ?5",
            params![name, category, default_description, if is_active { 1 } else { 0 }, final_id],
        )
        .map_err(|e| e.to_string())?;
    } else {
        let next_order: i64 = conn
            .query_row("SELECT COALESCE(MAX(sort_order), 0) + 1 FROM procedure_types", [], |r| r.get(0))
            .unwrap_or(1);
        conn.execute(
            "INSERT INTO procedure_types (id, name, category, default_description, is_active, sort_order)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![final_id, name, category, default_description, if is_active { 1 } else { 0 }, next_order],
        )
        .map_err(|e| e.to_string())?;
    }

    Ok(ProcedureType {
        id: final_id,
        name,
        category,
        default_description,
        is_active,
        sort_order: 0,
    })
}

#[tauri::command]
fn delete_procedure_type(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM procedure_types WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn load_procedure_results(conn: &Connection, procedure_id: &str) -> Vec<ProcedureResult> {
    let mut stmt = match conn.prepare(
        "SELECT r.id, r.procedure_id, r.result_text, r.attachment_id, a.file_name, r.created_at
         FROM procedure_results r
         LEFT JOIN attachments a ON a.id = r.attachment_id
         WHERE r.procedure_id = ?1
         ORDER BY r.created_at DESC",
    ) {
        Ok(s) => s,
        Err(_) => return vec![],
    };
    stmt.query_map(params![procedure_id], |r| {
        Ok(ProcedureResult {
            id: r.get(0)?,
            procedure_id: r.get(1)?,
            result_text: r.get(2)?,
            attachment_id: r.get(3)?,
            attachment_name: r.get(4)?,
            created_at: r.get(5)?,
        })
    })
    .map(|rows| rows.filter_map(|r| r.ok()).collect())
    .unwrap_or_default()
}

#[tauri::command]
fn list_procedures(
    state: State<AppState>,
    patient_id: Option<String>,
    visit_id: Option<String>,
) -> Result<Vec<Procedure>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut query = String::from(
        "SELECT pr.id, pr.visit_id, pr.patient_id, p.full_name, pr.procedure_type_id,
                pr.procedure_type_name, pr.details, pr.created_at, pr.updated_at
         FROM procedures pr
         JOIN patients p ON p.id = pr.patient_id ",
    );
    let mut conditions = Vec::new();
    let mut bind_vals = Vec::new();
    if let Some(pid) = patient_id.filter(|s| !s.is_empty()) {
        conditions.push("pr.patient_id = ?");
        bind_vals.push(pid);
    }
    if let Some(vid) = visit_id.filter(|s| !s.is_empty()) {
        conditions.push("pr.visit_id = ?");
        bind_vals.push(vid);
    }
    if !conditions.is_empty() {
        query.push_str("WHERE ");
        query.push_str(&conditions.join(" AND "));
    }
    query.push_str(" ORDER BY pr.created_at DESC LIMIT 200");

    let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;
    let params_refs: Vec<&dyn rusqlite::ToSql> = bind_vals.iter().map(|s| s as &dyn rusqlite::ToSql).collect();
    let rows = stmt
        .query_map(params_refs.as_slice(), |r| {
            Ok(Procedure {
                id: r.get(0)?,
                visit_id: r.get(1)?,
                patient_id: r.get(2)?,
                patient_name: Some(r.get(3)?),
                procedure_type_id: r.get(4)?,
                procedure_type_name: r.get(5)?,
                details: r.get(6)?,
                created_at: r.get(7)?,
                updated_at: r.get(8)?,
                results: vec![],
            })
        })
        .map_err(|e| e.to_string())?;

    let mut list: Vec<Procedure> = rows.filter_map(|r| r.ok()).collect();
    for p in &mut list {
        p.results = load_procedure_results(&conn, &p.id);
    }
    Ok(list)
}

#[tauri::command]
fn create_procedure(
    state: State<AppState>,
    visit_id: String,
    patient_id: String,
    procedure_type_id: Option<String>,
    procedure_type_name: String,
    details: String,
) -> Result<Procedure, String> {
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO procedures (id, visit_id, patient_id, procedure_type_id, procedure_type_name, details, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)",
        params![id, visit_id, patient_id, procedure_type_id, procedure_type_name, details, now],
    )
    .map_err(|e| e.to_string())?;
    Ok(Procedure {
        id,
        visit_id,
        patient_id,
        patient_name: None,
        procedure_type_id,
        procedure_type_name,
        details,
        created_at: now.clone(),
        updated_at: now,
        results: vec![],
    })
}

#[tauri::command]
fn delete_procedure(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM procedures WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn add_procedure_result(
    state: State<AppState>,
    procedure_id: String,
    result_text: String,
    attachment_id: Option<String>,
) -> Result<ProcedureResult, String> {
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO procedure_results (id, procedure_id, result_text, attachment_id, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![id, procedure_id, result_text, attachment_id, now],
    )
    .map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE procedures SET updated_at = ?1 WHERE id = ?2",
        params![now, procedure_id],
    )
    .map_err(|e| e.to_string())?;

    let attachment_name = if let Some(aid) = &attachment_id {
        conn.query_row(
            "SELECT file_name FROM attachments WHERE id = ?1",
            params![aid],
            |r| r.get(0),
        )
        .ok()
    } else {
        None
    };

    Ok(ProcedureResult {
        id,
        procedure_id,
        result_text,
        attachment_id,
        attachment_name,
        created_at: now,
    })
}

#[tauri::command]
fn list_prescription_templates(state: State<AppState>) -> Result<Vec<PrescriptionTemplate>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT id, title, specialty_tag, medications_json, notes, is_default, created_at, updated_at
             FROM prescription_templates ORDER BY is_default DESC, title ASC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            let meds_str: String = r.get(3)?;
            let medications: Vec<MedicationItem> =
                serde_json::from_str(&meds_str).unwrap_or_default();
            Ok(PrescriptionTemplate {
                id: r.get(0)?,
                title: r.get(1)?,
                specialty_tag: r.get(2)?,
                medications,
                notes: r.get(4)?,
                is_default: r.get::<_, i64>(5)? != 0,
                created_at: r.get(6)?,
                updated_at: r.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| r.ok()).collect())
}

#[tauri::command]
fn save_prescription_template(
    state: State<AppState>,
    id: Option<String>,
    title: String,
    specialty_tag: String,
    medications: Vec<MedicationItem>,
    notes: String,
    is_default: bool,
) -> Result<PrescriptionTemplate, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let now = now_iso();
    let final_id = id.filter(|s| !s.is_empty()).unwrap_or_else(|| Uuid::new_v4().to_string());
    let meds_json = serde_json::to_string(&medications).map_err(|e| e.to_string())?;

    if is_default {
        conn.execute("UPDATE prescription_templates SET is_default = 0", [])
            .map_err(|e| e.to_string())?;
    }

    let exists: bool = conn
        .query_row(
            "SELECT COUNT(*) > 0 FROM prescription_templates WHERE id = ?1",
            params![final_id],
            |r| r.get(0),
        )
        .unwrap_or(false);

    if exists {
        conn.execute(
            "UPDATE prescription_templates
             SET title = ?1, specialty_tag = ?2, medications_json = ?3, notes = ?4, is_default = ?5, updated_at = ?6
             WHERE id = ?7",
            params![title, specialty_tag, meds_json, notes, if is_default { 1 } else { 0 }, now, final_id],
        )
        .map_err(|e| e.to_string())?;
    } else {
        conn.execute(
            "INSERT INTO prescription_templates (id, title, specialty_tag, medications_json, notes, is_default, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)",
            params![final_id, title, specialty_tag, meds_json, notes, if is_default { 1 } else { 0 }, now],
        )
        .map_err(|e| e.to_string())?;
    }

    Ok(PrescriptionTemplate {
        id: final_id,
        title,
        specialty_tag,
        medications,
        notes,
        is_default,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
fn delete_prescription_template(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM prescription_templates WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_prescriptions(
    state: State<AppState>,
    patient_id: Option<String>,
    visit_id: Option<String>,
) -> Result<Vec<Prescription>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut query = String::from(
        "SELECT ps.id, ps.visit_id, ps.patient_id, p.full_name, ps.template_id, ps.title,
                ps.medications_json, ps.notes, ps.created_at, ps.updated_at
         FROM prescriptions ps
         JOIN patients p ON p.id = ps.patient_id ",
    );
    let mut conditions = Vec::new();
    let mut bind_vals = Vec::new();
    if let Some(pid) = patient_id.filter(|s| !s.is_empty()) {
        conditions.push("ps.patient_id = ?");
        bind_vals.push(pid);
    }
    if let Some(vid) = visit_id.filter(|s| !s.is_empty()) {
        conditions.push("ps.visit_id = ?");
        bind_vals.push(vid);
    }
    if !conditions.is_empty() {
        query.push_str("WHERE ");
        query.push_str(&conditions.join(" AND "));
    }
    query.push_str(" ORDER BY ps.created_at DESC LIMIT 200");

    let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;
    let params_refs: Vec<&dyn rusqlite::ToSql> = bind_vals.iter().map(|s| s as &dyn rusqlite::ToSql).collect();
    let rows = stmt
        .query_map(params_refs.as_slice(), |r| {
            let meds_str: String = r.get(6)?;
            let medications: Vec<MedicationItem> =
                serde_json::from_str(&meds_str).unwrap_or_default();
            Ok(Prescription {
                id: r.get(0)?,
                visit_id: r.get(1)?,
                patient_id: r.get(2)?,
                patient_name: Some(r.get(3)?),
                template_id: r.get(4)?,
                title: r.get(5)?,
                medications,
                notes: r.get(7)?,
                created_at: r.get(8)?,
                updated_at: r.get(9)?,
            })
        })
        .map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| r.ok()).collect())
}

#[tauri::command]
fn create_prescription(
    state: State<AppState>,
    visit_id: String,
    patient_id: String,
    template_id: Option<String>,
    title: String,
    medications: Vec<MedicationItem>,
    notes: String,
) -> Result<Prescription, String> {
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let meds_json = serde_json::to_string(&medications).map_err(|e| e.to_string())?;
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO prescriptions (id, visit_id, patient_id, template_id, title, medications_json, notes, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)",
        params![id, visit_id, patient_id, template_id, title, meds_json, notes, now],
    )
    .map_err(|e| e.to_string())?;
    Ok(Prescription {
        id,
        visit_id,
        patient_id,
        patient_name: None,
        template_id,
        title,
        medications,
        notes,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
fn delete_prescription(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM prescriptions WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_attachments(
    state: State<AppState>,
    patient_id: Option<String>,
    visit_id: Option<String>,
) -> Result<Vec<Attachment>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut query = String::from(
        "SELECT id, patient_id, visit_id, procedure_id, file_name, stored_path, mime_type, size_bytes, created_at
         FROM attachments ",
    );
    let mut conditions = Vec::new();
    let mut bind_vals = Vec::new();
    if let Some(pid) = patient_id.filter(|s| !s.is_empty()) {
        conditions.push("patient_id = ?");
        bind_vals.push(pid);
    }
    if let Some(vid) = visit_id.filter(|s| !s.is_empty()) {
        conditions.push("visit_id = ?");
        bind_vals.push(vid);
    }
    if !conditions.is_empty() {
        query.push_str("WHERE ");
        query.push_str(&conditions.join(" AND "));
    }
    query.push_str(" ORDER BY created_at DESC LIMIT 200");

    let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;
    let params_refs: Vec<&dyn rusqlite::ToSql> = bind_vals.iter().map(|s| s as &dyn rusqlite::ToSql).collect();
    let rows = stmt
        .query_map(params_refs.as_slice(), |r| {
            Ok(Attachment {
                id: r.get(0)?,
                patient_id: r.get(1)?,
                visit_id: r.get(2)?,
                procedure_id: r.get(3)?,
                file_name: r.get(4)?,
                stored_path: r.get(5)?,
                mime_type: r.get(6)?,
                size_bytes: r.get(7)?,
                created_at: r.get(8)?,
            })
        })
        .map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| r.ok()).collect())
}

#[tauri::command]
fn save_attachment_bytes(
    state: State<AppState>,
    patient_id: String,
    visit_id: Option<String>,
    procedure_id: Option<String>,
    file_name: String,
    mime_type: String,
    data_base64: String,
) -> Result<Attachment, String> {
    let bytes = BASE64
        .decode(data_base64.trim())
        .map_err(|e| format!("Invalid base64 attachment: {e}"))?;
    const MAX_BYTES: usize = 25 * 1024 * 1024;
    if bytes.len() > MAX_BYTES {
        return Err("File exceeds 25 MB limit".to_string());
    }
    let ext = PathBuf::from(&file_name)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("bin")
        .to_lowercase();
    if !matches!(ext.as_str(), "pdf" | "png" | "jpg" | "jpeg" | "webp") {
        return Err("Only PDF and image files (PNG, JPG, WEBP) are allowed".to_string());
    }

    fs::create_dir_all(&state.attachments_dir).map_err(|e| e.to_string())?;
    let id = Uuid::new_v4().to_string();
    let stored_file = format!("{id}.{ext}");
    let full_path = state.attachments_dir.join(&stored_file);
    fs::write(&full_path, &bytes).map_err(|e| e.to_string())?;

    let now = now_iso();
    let size = bytes.len() as i64;
    let stored_str = full_path.to_string_lossy().to_string();
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO attachments (id, patient_id, visit_id, procedure_id, file_name, stored_path, mime_type, size_bytes, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![id, patient_id, visit_id, procedure_id, file_name, stored_str, mime_type, size, now],
    )
    .map_err(|e| e.to_string())?;

    Ok(Attachment {
        id,
        patient_id,
        visit_id,
        procedure_id,
        file_name,
        stored_path: stored_str,
        mime_type,
        size_bytes: size,
        created_at: now,
    })
}

#[tauri::command]
fn read_attachment_base64(state: State<AppState>, id: String) -> Result<String, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let stored_path: String = conn
        .query_row(
            "SELECT stored_path FROM attachments WHERE id = ?1",
            params![id],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    let bytes = fs::read(stored_path).map_err(|e| e.to_string())?;
    Ok(BASE64.encode(bytes))
}

#[tauri::command]
fn delete_attachment(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    if let Ok(path) = conn.query_row::<String, _, _>(
        "SELECT stored_path FROM attachments WHERE id = ?1",
        params![id],
        |r| r.get(0),
    ) {
        let _ = fs::remove_file(path);
    }
    conn.execute("DELETE FROM attachments WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_backups(state: State<AppState>) -> Result<Vec<BackupRecord>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT id, backup_type, file_path, size_bytes, checksum_sha256, is_encrypted, status, created_at
             FROM backup_metadata ORDER BY created_at DESC LIMIT 50",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok(BackupRecord {
                id: r.get(0)?,
                backup_type: r.get(1)?,
                file_path: r.get(2)?,
                size_bytes: r.get(3)?,
                checksum_sha256: r.get(4)?,
                is_encrypted: r.get::<_, i64>(5)? != 0,
                status: r.get(6)?,
                created_at: r.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| r.ok()).collect())
}

#[tauri::command]
fn create_local_backup(state: State<AppState>, custom_dir: Option<String>) -> Result<BackupRecord, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let target_dir = custom_dir
        .filter(|s| !s.trim().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| state.default_backup_dir.clone());
    let stamp = Utc::now().format("%Y%m%d_%H%M%S").to_string();
    let dest = target_dir.join(format!("tbib_backup_{stamp}.zip"));

    let (size, checksum) = backup::create_local_zip_backup(&conn, &state.attachments_dir, &dest)?;
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let path_str = dest.to_string_lossy().to_string();

    conn.execute(
        "INSERT INTO backup_metadata (id, backup_type, file_path, size_bytes, checksum_sha256, is_encrypted, status, created_at)
         VALUES (?1, 'local_manual', ?2, ?3, ?4, 0, 'completed', ?5)",
        params![id, path_str, size, checksum, now],
    )
    .map_err(|e| e.to_string())?;

    // Prune oldest local zip backups beyond configured keep_count
    let keep_count: usize = conn
        .query_row(
            "SELECT auto_backup_keep_count FROM doctor_profile WHERE id = 1",
            [],
            |r| r.get::<_, i64>(0),
        )
        .unwrap_or(7)
        .max(1) as usize;
    if let Ok(entries) = fs::read_dir(&target_dir) {
        let mut zips: Vec<PathBuf> = entries
            .flatten()
            .map(|e| e.path())
            .filter(|p| {
                p.file_name()
                    .and_then(|n| n.to_str())
                    .map(|n| n.starts_with("tbib_backup_") && n.ends_with(".zip"))
                    .unwrap_or(false)
            })
            .collect();
        zips.sort();
        if zips.len() > keep_count {
            let remove_n = zips.len() - keep_count;
            for old in zips.into_iter().take(remove_n) {
                let _ = fs::remove_file(old);
            }
        }
    }

    Ok(BackupRecord {
        id,
        backup_type: "local_manual".to_string(),
        file_path: path_str,
        size_bytes: size,
        checksum_sha256: checksum,
        is_encrypted: false,
        status: "completed".to_string(),
        created_at: now,
    })
}

#[tauri::command]
fn create_encrypted_cloud_backup(
    state: State<AppState>,
    passphrase: String,
    custom_dir: Option<String>,
) -> Result<BackupRecord, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let target_dir = custom_dir
        .filter(|s| !s.trim().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| state.default_backup_dir.join("encrypted"));
    let stamp = Utc::now().format("%Y%m%d_%H%M%S").to_string();
    let dest = target_dir.join(format!("tbib_cloud_{stamp}.tbib.enc"));

    let (size, checksum) =
        backup::create_encrypted_backup(&conn, &state.attachments_dir, &dest, &passphrase)?;
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let path_str = dest.to_string_lossy().to_string();

    conn.execute(
        "INSERT INTO backup_metadata (id, backup_type, file_path, size_bytes, checksum_sha256, is_encrypted, status, created_at)
         VALUES (?1, 'cloud_encrypted', ?2, ?3, ?4, 1, 'encrypted_ready', ?5)",
        params![id, path_str, size, checksum, now],
    )
    .map_err(|e| e.to_string())?;

    Ok(BackupRecord {
        id,
        backup_type: "cloud_encrypted".to_string(),
        file_path: path_str,
        size_bytes: size,
        checksum_sha256: checksum,
        is_encrypted: true,
        status: "encrypted_ready".to_string(),
        created_at: now,
    })
}

#[tauri::command]
fn list_payments(state: State<AppState>) -> Result<Vec<Payment>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT pay.id, pay.patient_id, p.full_name, pay.visit_id, pay.title, pay.amount_da,
                    pay.kind, pay.method, pay.payment_date, pay.created_at
             FROM payments pay
             LEFT JOIN patients p ON p.id = pay.patient_id
             ORDER BY pay.payment_date DESC, pay.created_at DESC
             LIMIT 300",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok(Payment {
                id: r.get(0)?,
                patient_id: r.get(1)?,
                patient_name: r.get(2)?,
                visit_id: r.get(3)?,
                title: r.get(4)?,
                amount_da: r.get(5)?,
                kind: r.get(6)?,
                method: r.get(7)?,
                payment_date: r.get(8)?,
                created_at: r.get(9)?,
            })
        })
        .map_err(|e| e.to_string())?;
    Ok(rows.filter_map(|r| r.ok()).collect())
}

#[tauri::command]
fn create_payment(
    state: State<AppState>,
    patient_id: Option<String>,
    visit_id: Option<String>,
    title: String,
    amount_da: i64,
    kind: String,
    method: String,
    payment_date: Option<String>,
) -> Result<Payment, String> {
    let id = Uuid::new_v4().to_string();
    let now = now_iso();
    let pdate = payment_date
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(today_ymd);
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO payments (id, patient_id, visit_id, title, amount_da, kind, method, payment_date, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![id, patient_id, visit_id, title, amount_da, kind, method, pdate, now],
    )
    .map_err(|e| e.to_string())?;
    let patient_name = if let Some(pid) = &patient_id {
        conn.query_row(
            "SELECT full_name FROM patients WHERE id = ?1",
            params![pid],
            |r| r.get(0),
        )
        .ok()
    } else {
        None
    };
    Ok(Payment {
        id,
        patient_id,
        patient_name,
        visit_id,
        title,
        amount_da,
        kind,
        method,
        payment_date: pdate,
        created_at: now,
    })
}

#[tauri::command]
fn delete_payment(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM payments WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn restore_from_backup(
    state: State<AppState>,
    archive_path: String,
    passphrase: Option<String>,
) -> Result<(), String> {
    let mut conn_guard = state.db.lock().map_err(|e| e.to_string())?;
    let p = PathBuf::from(&archive_path);
    if !p.exists() {
        return Err("Backup file does not exist".to_string());
    }
    // Replace DB contents safely by closing/reopening connection
    let dummy = Connection::open_in_memory().map_err(|e| e.to_string())?;
    let old_conn = std::mem::replace(&mut *conn_guard, dummy);
    drop(old_conn);

    let res = backup::restore_backup_archive(
        &p,
        passphrase.as_deref(),
        &state.db_path,
        &state.attachments_dir,
    );
    let reopened = db::init_db(&state.db_path).map_err(|e| e.to_string())?;
    *conn_guard = reopened;
    res
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to resolve app data dir");
            fs::create_dir_all(&data_dir).expect("Failed to create app data dir");
            let db_path = data_dir.join("tbib.sqlite");
            let attachments_dir = data_dir.join("attachments");
            let default_backup_dir = data_dir.join("backups");
            fs::create_dir_all(&attachments_dir).ok();
            fs::create_dir_all(&default_backup_dir).ok();

            let conn = db::init_db(&db_path).expect("Failed to initialize SQLite database");

            // Plan 1: Automatic daily local backup on startup if enabled
            if let Ok((enabled, path_str, keep_count)) = conn.query_row(
                "SELECT auto_backup_enabled, auto_backup_path, auto_backup_keep_count FROM doctor_profile WHERE id = 1",
                [],
                |r| Ok((r.get::<_, i64>(0)? != 0, r.get::<_, String>(1)?, r.get::<_, i64>(2)?)),
            ) {
                if enabled {
                    let today_prefix = Utc::now().format("%Y-%m-%d").to_string();
                    let already_today: bool = conn
                        .query_row(
                            "SELECT COUNT(*) > 0 FROM backup_metadata WHERE backup_type = 'local_auto' AND created_at LIKE ?1",
                            params![format!("{today_prefix}%")],
                            |r| r.get(0),
                        )
                        .unwrap_or(false);
                    if !already_today {
                        let target_dir = if path_str.trim().is_empty() {
                            default_backup_dir.clone()
                        } else {
                            PathBuf::from(path_str)
                        };
                        let stamp = Utc::now().format("%Y%m%d_%H%M%S").to_string();
                        let dest = target_dir.join(format!("tbib_backup_{stamp}.zip"));
                        if let Ok((size, checksum)) =
                            backup::create_local_zip_backup(&conn, &attachments_dir, &dest)
                        {
                            let _ = conn.execute(
                                "INSERT INTO backup_metadata (id, backup_type, file_path, size_bytes, checksum_sha256, is_encrypted, status, created_at)
                                 VALUES (?1, 'local_auto', ?2, ?3, ?4, 0, 'completed', ?5)",
                                params![
                                    Uuid::new_v4().to_string(),
                                    dest.to_string_lossy().to_string(),
                                    size,
                                    checksum,
                                    now_iso()
                                ],
                            );
                            let keep = keep_count.max(1) as usize;
                            if let Ok(entries) = fs::read_dir(&target_dir) {
                                let mut zips: Vec<PathBuf> = entries
                                    .flatten()
                                    .map(|e| e.path())
                                    .filter(|p| {
                                        p.file_name()
                                            .and_then(|n| n.to_str())
                                            .map(|n| n.starts_with("tbib_backup_") && n.ends_with(".zip"))
                                            .unwrap_or(false)
                                    })
                                    .collect();
                                zips.sort();
                                if zips.len() > keep {
                                    for old in zips.into_iter().take(zips.len() - keep) {
                                        let _ = fs::remove_file(old);
                                    }
                                }
                            }
                        }
                    }
                }
            }

            app.manage(AppState {
                db: Mutex::new(conn),
                db_path,
                attachments_dir,
                default_backup_dir,
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_doctor_profile,
            update_doctor_profile,
            get_dashboard_stats,
            list_patients,
            get_patient,
            create_patient,
            update_patient,
            delete_patient,
            list_visits,
            create_visit,
            update_visit,
            delete_visit,
            list_procedure_types,
            save_procedure_type,
            delete_procedure_type,
            list_procedures,
            create_procedure,
            delete_procedure,
            add_procedure_result,
            list_prescription_templates,
            save_prescription_template,
            delete_prescription_template,
            list_prescriptions,
            create_prescription,
            delete_prescription,
            list_attachments,
            save_attachment_bytes,
            read_attachment_base64,
            delete_attachment,
            list_backups,
            create_local_backup,
            create_encrypted_cloud_backup,
            restore_from_backup,
            list_payments,
            create_payment,
            delete_payment,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
