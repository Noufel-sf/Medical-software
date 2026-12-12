use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::Argon2;
use rand::RngCore;
use rusqlite::Connection;
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use zip::write::SimpleFileOptions;
use zip::{ZipArchive, ZipWriter};

fn derive_key(passphrase: &str, salt: &[u8; 16]) -> Result<[u8; 32], String> {
    let mut key = [0u8; 32];
    Argon2::default()
        .hash_password_into(passphrase.as_bytes(), salt, &mut key)
        .map_err(|e| format!("Key derivation failed: {e}"))?;
    Ok(key)
}

fn add_dir_to_zip(
    zip: &mut ZipWriter<File>,
    base_dir: &Path,
    prefix: &str,
) -> Result<(), String> {
    if !base_dir.exists() {
        return Ok(());
    }
    let options = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
    for entry in fs::read_dir(base_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.is_file() {
            let name = path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("file");
            zip.start_file(format!("{prefix}/{name}"), options)
                .map_err(|e| e.to_string())?;
            let mut f = File::open(&path).map_err(|e| e.to_string())?;
            let mut buf = Vec::new();
            f.read_to_end(&mut buf).map_err(|e| e.to_string())?;
            zip.write_all(&buf).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

pub fn create_local_zip_backup(
    conn: &Connection,
    attachments_dir: &Path,
    dest_zip: &Path,
) -> Result<(i64, String), String> {
    if let Some(parent) = dest_zip.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let temp_db = dest_zip.with_extension("tmp.sqlite");
    if temp_db.exists() {
        let _ = fs::remove_file(&temp_db);
    }
    let escaped = temp_db.to_string_lossy().replace('\'', "''");
    conn.execute(&format!("VACUUM INTO '{escaped}'"), [])
        .map_err(|e| format!("SQLite snapshot failed: {e}"))?;

    let zip_file = File::create(dest_zip).map_err(|e| e.to_string())?;
    let mut zip = ZipWriter::new(zip_file);
    let options = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);

    zip.start_file("tbib.sqlite", options)
        .map_err(|e| e.to_string())?;
    let db_bytes = fs::read(&temp_db).map_err(|e| e.to_string())?;
    zip.write_all(&db_bytes).map_err(|e| e.to_string())?;

    add_dir_to_zip(&mut zip, attachments_dir, "attachments")?;
    zip.finish().map_err(|e| e.to_string())?;

    let _ = fs::remove_file(&temp_db);

    let final_bytes = fs::read(dest_zip).map_err(|e| e.to_string())?;
    let size = final_bytes.len() as i64;
    let mut hasher = Sha256::new();
    hasher.update(&final_bytes);
    let checksum = format!("{:x}", hasher.finalize());

    Ok((size, checksum))
}

pub fn create_encrypted_backup(
    conn: &Connection,
    attachments_dir: &Path,
    dest_enc: &Path,
    passphrase: &str,
) -> Result<(i64, String), String> {
    if passphrase.trim().len() < 6 {
        return Err("Passphrase must be at least 6 characters".to_string());
    }
    let temp_zip = dest_enc.with_extension("tmp.zip");
    create_local_zip_backup(conn, attachments_dir, &temp_zip)?;
    let plain = fs::read(&temp_zip).map_err(|e| e.to_string())?;
    let _ = fs::remove_file(&temp_zip);

    let mut salt = [0u8; 16];
    let mut nonce_bytes = [0u8; 12];
    rand::thread_rng().fill_bytes(&mut salt);
    rand::thread_rng().fill_bytes(&mut nonce_bytes);

    let key = derive_key(passphrase, &salt)?;
    let cipher = Aes256Gcm::new_from_slice(&key).map_err(|e| e.to_string())?;
    let nonce = Nonce::from_slice(&nonce_bytes);
    let ciphertext = cipher
        .encrypt(nonce, plain.as_ref())
        .map_err(|e| format!("Encryption failed: {e}"))?;

    // File format: MAGIC(8 bytes "TBIBENC1") + SALT(16) + NONCE(12) + CIPHERTEXT
    let mut out = Vec::with_capacity(8 + 16 + 12 + ciphertext.len());
    out.extend_from_slice(b"TBIBENC1");
    out.extend_from_slice(&salt);
    out.extend_from_slice(&nonce_bytes);
    out.extend_from_slice(&ciphertext);

    if let Some(parent) = dest_enc.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(dest_enc, &out).map_err(|e| e.to_string())?;

    let size = out.len() as i64;
    let mut hasher = Sha256::new();
    hasher.update(&out);
    let checksum = format!("{:x}", hasher.finalize());

    Ok((size, checksum))
}

pub fn restore_backup_archive(
    archive_path: &Path,
    passphrase: Option<&str>,
    target_db_path: &Path,
    target_attachments_dir: &Path,
) -> Result<(), String> {
    let raw = fs::read(archive_path).map_err(|e| e.to_string())?;
    let zip_bytes = if raw.starts_with(b"TBIBENC1") {
        let pass = passphrase.ok_or("Passphrase required for encrypted backup")?;
        if raw.len() < 36 {
            return Err("Corrupted encrypted backup file".to_string());
        }
        let mut salt = [0u8; 16];
        let mut nonce_bytes = [0u8; 12];
        salt.copy_from_slice(&raw[8..24]);
        nonce_bytes.copy_from_slice(&raw[24..36]);
        let key = derive_key(pass, &salt)?;
        let cipher = Aes256Gcm::new_from_slice(&key).map_err(|e| e.to_string())?;
        let nonce = Nonce::from_slice(&nonce_bytes);
        cipher
            .decrypt(nonce, &raw[36..])
            .map_err(|_| "Invalid passphrase or corrupted backup".to_string())?
    } else {
        raw
    };

    let temp_zip = target_db_path.with_extension("restore.zip");
    fs::write(&temp_zip, &zip_bytes).map_err(|e| e.to_string())?;

    let file = File::open(&temp_zip).map_err(|e| e.to_string())?;
    let mut archive = ZipArchive::new(file).map_err(|e| format!("Invalid backup archive: {e}"))?;

    fs::create_dir_all(target_attachments_dir).map_err(|e| e.to_string())?;

    let mut found_db = false;
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
        let name = entry.name().to_string();
        if name == "tbib.sqlite" {
            let mut buf = Vec::new();
            entry.read_to_end(&mut buf).map_err(|e| e.to_string())?;
            fs::write(target_db_path, &buf).map_err(|e| e.to_string())?;
            found_db = true;
        } else if let Some(rel) = name.strip_prefix("attachments/") {
            if !rel.is_empty() && !rel.contains("..") {
                let dest = PathBuf::from(target_attachments_dir).join(rel);
                let mut buf = Vec::new();
                entry.read_to_end(&mut buf).map_err(|e| e.to_string())?;
                fs::write(dest, &buf).map_err(|e| e.to_string())?;
            }
        }
    }

    let _ = fs::remove_file(&temp_zip);
    if !found_db {
        return Err("Backup archive does not contain tbib.sqlite".to_string());
    }
    Ok(())
}
