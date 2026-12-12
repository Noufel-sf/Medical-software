use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DoctorProfile {
    pub id: i64,
    pub doctor_name: String,
    pub specialty: String,
    pub clinic_name: String,
    pub phone: String,
    pub address: String,
    pub header_note: String,
    pub logo_base64: Option<String>,
    pub language: String,
    pub auto_backup_enabled: bool,
    pub auto_backup_path: String,
    pub auto_backup_keep_count: i64,
    pub cloud_backup_enabled: bool,
    pub cloud_endpoint: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Patient {
    pub id: String,
    pub full_name: String,
    pub birth_year: Option<i32>,
    pub birth_date: Option<String>,
    pub is_birth_year_estimated: bool,
    pub gender: String,
    pub phone: String,
    pub address: String,
    pub notes: String,
    pub created_at: String,
    pub updated_at: String,
    pub visit_count: Option<i64>,
    pub last_visit_date: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreatePatientInput {
    pub full_name: String,
    pub age: Option<i32>,
    pub birth_date: Option<String>,
    pub gender: Option<String>,
    pub phone: Option<String>,
    pub address: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdatePatientInput {
    pub id: String,
    pub full_name: String,
    pub age: Option<i32>,
    pub birth_date: Option<String>,
    pub gender: Option<String>,
    pub phone: Option<String>,
    pub address: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Visit {
    pub id: String,
    pub patient_id: String,
    pub patient_name: Option<String>,
    pub visit_date: String,
    pub note: String,
    pub created_at: String,
    pub updated_at: String,
    pub procedures_count: Option<i64>,
    pub prescriptions_count: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcedureType {
    pub id: String,
    pub name: String,
    pub category: String,
    pub default_description: String,
    pub is_active: bool,
    pub sort_order: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcedureResult {
    pub id: String,
    pub procedure_id: String,
    pub result_text: String,
    pub attachment_id: Option<String>,
    pub attachment_name: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Procedure {
    pub id: String,
    pub visit_id: String,
    pub patient_id: String,
    pub patient_name: Option<String>,
    pub procedure_type_id: Option<String>,
    pub procedure_type_name: String,
    pub details: String,
    pub created_at: String,
    pub updated_at: String,
    pub results: Vec<ProcedureResult>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MedicationItem {
    pub name: String,
    pub dosage: String,
    pub frequency: String,
    pub duration: String,
    pub instructions: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrescriptionTemplate {
    pub id: String,
    pub title: String,
    pub specialty_tag: String,
    pub medications: Vec<MedicationItem>,
    pub notes: String,
    pub is_default: bool,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Prescription {
    pub id: String,
    pub visit_id: String,
    pub patient_id: String,
    pub patient_name: Option<String>,
    pub template_id: Option<String>,
    pub title: String,
    pub medications: Vec<MedicationItem>,
    pub notes: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Attachment {
    pub id: String,
    pub patient_id: String,
    pub visit_id: Option<String>,
    pub procedure_id: Option<String>,
    pub file_name: String,
    pub stored_path: String,
    pub mime_type: String,
    pub size_bytes: i64,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardPoint {
    pub date: String,
    pub visits: i64,
    pub unique_patients: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardStats {
    pub total_patients: i64,
    pub total_visits: i64,
    pub visits_in_period: i64,
    pub unique_patients_in_period: i64,
    pub total_procedures: i64,
    pub total_prescriptions: i64,
    pub series: Vec<DashboardPoint>,
    pub recent_visits: Vec<Visit>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupRecord {
    pub id: String,
    pub backup_type: String,
    pub file_path: String,
    pub size_bytes: i64,
    pub checksum_sha256: String,
    pub is_encrypted: bool,
    pub status: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Payment {
    pub id: String,
    pub patient_id: Option<String>,
    pub patient_name: Option<String>,
    pub visit_id: Option<String>,
    pub title: String,
    pub amount_da: i64,
    pub kind: String,
    pub method: String,
    pub payment_date: String,
    pub created_at: String,
}
