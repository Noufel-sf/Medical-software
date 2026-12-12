# Tbib — Architectural Decisions & Doctor UX Proposal

> **Project:** Tbib (Doctor Management System — Plan 1 Offline-First & Plan 2 Encrypted Backup)  
> **Stack:** Tauri v2 (Rust) · React 19 + TypeScript · Tailwind CSS v4 · Zustand · TanStack React Query · SQLite (`rusqlite` bundled)

---

## 1. Core Platform & Architecture Overview

### Desktop Shell: Tauri v2 + React vs. Rust + Slint / Electron
* **Decision:** Use **Tauri v2 + React (TypeScript) + Rust + SQLite** instead of Electron or pure Rust + Slint.
* **Why:**
  1. **Printing & Prescriptions:** HTML/CSS `@media print` gives pixel-accurate, customizable A4/A5 prescription previews with mixed **Arabic (RTL)** and **French/Latin (LTR)** drug names and clinic logos—far simpler and more flexible than generating PDFs blindly in Slint.
  2. **Lightweight Footprint:** Uses Windows WebView2 (pre-installed on Windows 10/11), avoiding Electron's ~150 MB Chromium bundle and high idle RAM.
  3. **Future Plan 3 (Cloud SaaS):** The React + TypeScript frontend can be reused almost unchanged for a future web SaaS version.
* **Dual-Runtime Adapter (`src/api/tbibApi.ts`):**
  * Automatically detects `window.__TAURI_INTERNALS__`: calls Rust `invoke(...)` commands in Tauri desktop mode, and falls back to a seeded `localStorage` store in browser preview (`npm run dev`), enabling rapid UI/UX iteration without needing the Rust binary running on every edit.

---

## 2. Feature-by-Feature Architectural Decisions

### 2.1 Onboarding & Clinic Setup (`WelcomeWizard.tsx`)
* **Decision:** 3-step split-screen wizard shown on first launch (`tbib_onboarding_completed` in `localStorage`), re-launchable anytime from Settings.
* **Why:** Doctors want to start working immediately without wading through complex configuration menus, while still setting up their prescription header (Doctor Name, Clinic Name, Logo, Algerian Phone) and Plan 1 auto-backup path once.
* **Trilingual + RTL Support (`i18n.ts`):** Supports `fr`, `ar` (`dir="rtl"` + `Cairo` font), and `en` (`dir="ltr"` + `Manrope` font).

### 2.2 Dashboard & Clinic Analytics (`DashboardView.tsx`)
* **Decision:** Dedicated SQLite aggregation query (`get_dashboard_stats`) returning both **total visits** and **unique patients** per day over a selectable `1 / 2 / 3 months` window, rendered as a **sharp BarChart** (Recharts).
* **Why:**
  * A single patient can visit multiple times, so KPIs explicitly separate `Total Patients`, `Visits (Period)`, and `Unique Patients`.
  * Switched from `AreaChart` to `BarChart` because daily clinic counts are discrete and sparse (e.g., 0–5 visits/day), where bars communicate volume cleanly without misleading spline curves.

### 2.3 Patients & Smart Age Estimation (`PatientProfileView.tsx`, `db.rs`)
* **Decision:**
  * **Age vs. Birth Date (`is_birth_year_estimated`):** When a doctor enters an approximate age (e.g., `34`), the backend computes `birth_year = current_year - age` and sets `is_birth_year_estimated = 1` without inventing a fake month/day. Displayed age updates automatically every year.
  * **3-Section Dedicated Patient Page (instead of a Modal):**
    1. **Div 1 (Top):** Inline editable Patient Info card with **Algerian phone validation** (`05/06/07` mobile + `02/03/04` landline + `+213`/`00213`) and inline red error states (`src/utils/validation.ts`).
    2. **Div 2 (Middle):** Quick clinical action bar (`Ajouter un acte`, `Ajouter une ordonnance`, `Trash`, `Joindre PDF / Image`, `Nouvelle visite`).
    3. **Div 3 (Bottom):** Patient's Visits table (`DataTableShell`) that swaps **in-place** to Visit Details on row click, keeping context unified on one screen.
  * **Row-Level Actions:** Patient Edit/Delete actions live on each row in the Patients table (`App.tsx`) rather than risking accidental deletion inside the profile header.

### 2.4 Visits & Zero-Friction Workflow (`PatientProfileView.tsx`)
* **Decision:** `Patient 1 ---- N Visits` with **all clinical fields optional** (`visit_date` defaults to today, `note` saves automatically `onBlur` with a `"Sauvegardé ✓"` micro-badge).
* **Why:** Follows *"The doctor controls the workflow, not the software."* A doctor can log a visit with just a note, just a prescription, or multiple procedures and prescriptions. Clicking `Ajouter un acte` or `Ajouter une ordonnance` auto-creates a visit if none is active and smoothly scrolls (`scrollIntoView`) straight to the form.

### 2.5 Custom Procedures & Append-Only Results (`db.rs`, `SettingsView.tsx`)
* **Decision:**
  * **Dynamic `procedure_types` table** instead of a hardcoded `Enum`, allowing any specialty (Gastroenterology, Dental, General Medicine) to add/edit/remove its own procedures.
  * **Append-only `procedure_results` table** linked optionally to `attachments`: doctors can return days later to attach a lab PDF or image result without silently overwriting previous entries.

### 2.6 Prescriptions, Templates & Printing (`PrescriptionPrintModal.tsx`, `SettingsView.tsx`)
* **Decision:**
  * **Immutable Snapshots:** When a prescription is created from a `PrescriptionTemplate`, its `title`, `medications_json`, and `notes` are copied into `prescriptions`. Editing or deleting a template later never alters historical prescriptions.
  * **Default Template Auto-Load:** Doctors can star a template as `Par défaut` in Settings; opening a new prescription pre-loads it in one click.
  * **Print Preview:** Clean A4/A5 HTML/CSS print sheet with `@media print` hiding app chrome and rendering the clinic logo, doctor header, patient name/age, and signature block.

### 2.7 Attachments (`lib.rs`, `PatientProfileView.tsx`)
* **Decision:** Files (`PDF`, `PNG`, `JPG`, `WEBP`, max 25 MB) are copied into the OS app data directory (`attachments/{uuid}.{ext}`) with metadata indexed in SQLite, rather than storing large blobs inside SQLite rows.
* **Why:** Keeps `tbib.sqlite` fast and compact while allowing inline preview inside the app.

### 2.8 Plan 1 & Plan 2 Backup & Security (`backup.rs`, `BackupSettingsView.tsx`)
* **Decision:**
  * **Plan 1 (Offline Local Auto-Backup):** On Tauri startup, if `auto_backup_enabled = true` and no `local_auto` backup exists for today, Rust executes SQLite `VACUUM INTO` (safe hot snapshot while DB is open), zips the DB + `attachments/`, logs SHA-256 metadata, and prunes old archives beyond `auto_backup_keep_count`.
  * **Plan 2 (`Backup Now` Encrypted):** Uses **Argon2id** key derivation from the doctor's passphrase + **AES-256-GCM** authenticated encryption (`TBIBENC1` format) locally before any cloud upload, ensuring zero-knowledge privacy aligned with Algerian **ANPDP** data protection requirements.

### 2.9 State Management & Design System
* **Client State (`src/store/useAppStore.ts` — Zustand):** Navigation tab, active patient/visit, collapsible sidebar (`localStorage`-persisted), onboarding state, modals, and toast queue.
* **Server / Local-DB State (`src/hooks/useTbibQueries.ts` — TanStack React Query):** Centralized `tbibKeys`, caching, and automatic invalidation across Dashboard, Patients, Visits, Procedures, Prescriptions, Attachments, Templates, and Backups.
* **Design System (`src/index.css`, `DataTableShell.tsx`, `ConfirmModal.tsx`, `Toast.tsx`):**
  * Semantic Tailwind v4 `@theme` tokens (`primary`, `primary-hover`, `primary-soft`, `canvas`, `surface`, `border`, `success`, `danger`, `warning`).
  * Sharp `0px` border radius (`rounded-none`) across all containers, buttons, inputs, and tables (circular `rounded-full` reserved strictly for avatars and step circles).
  * Reusable `DataTableShell` providing consistent **Filter**, **CSV/JSON Export**, **Sort**, and **Pagination** across all tables, plus in-app `ConfirmModal` replacing all native browser `confirm()`/`alert()` dialogs.

---

## 3. Proposal: One High-Impact UX Upgrade for the Doctor

### Proposal: **Keyboard-First "Quick-Consultation Mode" with `Save & Print` (`Ctrl+P`) & Medication Autocomplete**

#### Why the Current Flow Can Still Be Faster
Right now, during a live consultation with a patient sitting in front of the doctor, the doctor still has to:
1. Click `Ajouter une ordonnance`, scroll/focus into the medication row, type the full drug name/dosage/frequency/duration manually (if it's not in a template), click `Enregistrer`, and then click `Aperçu & Impression` → `Imprimer`.
2. Repeat manual typing for common drugs (e.g., *Amoxicilline 1g*, *Oméprazole 20mg*, *Paracétamol 1g*) across different visits.

#### What "Quick-Consultation Mode" Changes
| Aspect | Current Flow | Proposed Doctor-First Flow |
| :--- | :--- | :--- |
| **Drug Entry** | Manual typing per field or full template load | **Smart Drug Combobox**: typing `Amox...` suggests previously prescribed drugs (auto-filling dosage, frequency, duration, instructions) from local SQLite history |
| **Printing** | Save → find card → click `Print Preview` → click `Print` (4 clicks) | Single **`Enregistrer & Imprimer` (`Ctrl+Enter` / `Ctrl+P`)** button directly on the prescription form |
| **Global Search** | `LIKE %query%` on patient name & phone | **SQLite FTS5** instant search across patient names, visit notes, procedures, and prescribed medications |
| **Consultation Focus** | Full page with Div 1 + Div 2 + Div 3 stacked | Optional **Focus / Consultation Toggle** that collapses Patient Info (Div 1) into a compact 1-line sticky bar (`Amine Khelifi • ~35 ans • 0550 12 34 56`) so 100% of the screen is dedicated to the active Visit |

#### Why This Fits Tbib's Philosophy
* **Zero added clutter:** No new sidebar items, no mandatory fields—just fewer clicks and keystrokes for the two things a doctor does 30 times a day: **writing a visit note** and **printing a prescription**.
* **100% Offline:** Drug autocomplete is powered purely by the doctor's own local `prescriptions` history in SQLite, meaning it adapts automatically to *their* specialty and *their* prescribing habits from day one.
