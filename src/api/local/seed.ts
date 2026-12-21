import type { LocalSwaggerDb } from "./db";

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export function createSeedSwaggerDb(): LocalSwaggerDb {
  const now = new Date().toISOString();
  const doctorId = "doc-seed-0001-0000-0000-000000000001";
  const tpl1Id = "tpl-seed-0001-0000-0000-000000000001";
  const tpl2Id = "tpl-seed-0002-0000-0000-000000000002";

  const ot1Id = "ot-seed-0001-0000-0000-000000000001";
  const ot2Id = "ot-seed-0002-0000-0000-000000000002";
  const ot3Id = "ot-seed-0003-0000-0000-000000000003";
  const ot4Id = "ot-seed-0004-0000-0000-000000000004";
  const ot5Id = "ot-seed-0005-0000-0000-000000000005";

  const p1Id = "pat-seed-0001-0000-0000-000000000001";
  const p2Id = "pat-seed-0002-0000-0000-000000000002";
  const p3Id = "pat-seed-0003-0000-0000-000000000003";
  const p4Id = "pat-seed-0004-0000-0000-000000000004";

  const v1Id = "vis-seed-0001-0000-0000-000000000001";
  const v2Id = "vis-seed-0002-0000-0000-000000000002";
  const v3Id = "vis-seed-0003-0000-0000-000000000003";
  const v4Id = "vis-seed-0004-0000-0000-000000000004";
  const v5Id = "vis-seed-0005-0000-0000-000000000005";

  const op1Id = "op-seed-0001-0000-0000-000000000001";
  const op2Id = "op-seed-0002-0000-0000-000000000002";
  const op3Id = "op-seed-0003-0000-0000-000000000003";

  const up1Id = "up-seed-0001-0000-0000-000000000001";
  const up2Id = "up-seed-0002-0000-0000-000000000002";
  const up3Id = "up-seed-0003-0000-0000-000000000003";

  return {
    doctors: [
      {
        id: doctorId,
        createdAt: daysAgoIso(60),
        updatedAt: now,
        fullName: "Dr. Amine Benali",
        email: "dr.benali@clinic.com",
        specialty: "Gastroenterology",
        phone: "+213555123456",
        clinicAddress: "12 Rue Didouche Mourad, Algiers",
        defaultPrescriptionTemplateId: tpl1Id,
        _password: "StrongPass123!",
      },
    ],
    currentDoctorId: doctorId,
    prescriptionTemplates: [
      {
        id: tpl1Id,
        createdAt: daysAgoIso(45),
        updatedAt: daysAgoIso(10),
        name: "Modern Minimalist Clinic Header",
        headerConfig: {
          clinicName: "Cabinet Dr. Benali",
          doctorTitle: "Gastroenterologist",
          accentColor: "#0F766E",
          showDate: true,
          showPatientAge: true,
        },
        footerConfig: {
          address: "12 Rue Didouche Mourad, Algiers",
          phone: "+213555123456",
          signatureLabel: "Doctor Signature & Stamp",
        },
        isDefault: true,
        doctorId,
      },
      {
        id: tpl2Id,
        createdAt: daysAgoIso(30),
        updatedAt: daysAgoIso(30),
        name: "Compact A5 Prescription",
        headerConfig: {
          clinicName: "Cabinet Dr. Benali",
          doctorTitle: "Médecine Générale",
          accentColor: "#2563EB",
          showDate: true,
          showPatientAge: true,
        },
        footerConfig: {
          address: "12 Rue Didouche Mourad, Algiers",
          phone: "+213555123456",
          signatureLabel: "Cachet & Signature",
        },
        isDefault: false,
        doctorId,
      },
    ],
    operationTypes: [
      { id: ot1Id, createdAt: daysAgoIso(60), updatedAt: daysAgoIso(60), name: "Consultation", doctorId: null },
      { id: ot2Id, createdAt: daysAgoIso(60), updatedAt: daysAgoIso(60), name: "Gastroscopy", doctorId: null },
      { id: ot3Id, createdAt: daysAgoIso(60), updatedAt: daysAgoIso(60), name: "Colonoscopy", doctorId: null },
      { id: ot4Id, createdAt: daysAgoIso(40), updatedAt: daysAgoIso(40), name: "Abdominal Ultrasound", doctorId },
      { id: ot5Id, createdAt: daysAgoIso(20), updatedAt: daysAgoIso(20), name: "Helicobacter Test", doctorId },
    ],
    patients: [
      {
        id: p1Id,
        createdAt: daysAgoIso(28),
        updatedAt: daysAgoIso(1),
        firstName: "Karim",
        lastName: "Bensalem",
        phone: "0550123456",
        gender: "M",
        birthYear: 1989,
        notes: "No known drug allergies.",
      },
      {
        id: p2Id,
        createdAt: daysAgoIso(20),
        updatedAt: daysAgoIso(3),
        firstName: "Meriem",
        lastName: "Boudiaf",
        phone: "0661457890",
        gender: "F",
        birthYear: 1994,
        notes: "History of mild gastritis.",
      },
      {
        id: p3Id,
        createdAt: daysAgoIso(14),
        updatedAt: daysAgoIso(5),
        firstName: "Yacine",
        lastName: "Khelifi",
        phone: "0770987654",
        gender: "M",
        birthYear: 1978,
        notes: "Follow-up every 6 months.",
      },
      {
        id: p4Id,
        createdAt: daysAgoIso(7),
        updatedAt: daysAgoIso(7),
        firstName: "Nadia",
        lastName: "Haddad",
        phone: "0558334455",
        gender: "F",
        birthYear: 2001,
        notes: null,
      },
    ],
    visits: [
      {
        id: v1Id,
        createdAt: daysAgoIso(0),
        updatedAt: daysAgoIso(0),
        visitDate: daysAgoIso(0),
        visitNote: "Mild epigastric pain for 3 days.",
        patientId: p1Id,
        doctorId,
      },
      {
        id: v2Id,
        createdAt: daysAgoIso(2),
        updatedAt: daysAgoIso(2),
        visitDate: daysAgoIso(2),
        visitNote: "Post-treatment checkup, symptoms improved.",
        patientId: p2Id,
        doctorId,
      },
      {
        id: v3Id,
        createdAt: daysAgoIso(5),
        updatedAt: daysAgoIso(5),
        visitDate: daysAgoIso(5),
        visitNote: "Routine colonoscopy screening.",
        patientId: p3Id,
        doctorId,
      },
      {
        id: v4Id,
        createdAt: daysAgoIso(9),
        updatedAt: daysAgoIso(9),
        visitDate: daysAgoIso(9),
        visitNote: "First consultation.",
        patientId: p4Id,
        doctorId,
      },
      {
        id: v5Id,
        createdAt: daysAgoIso(15),
        updatedAt: daysAgoIso(15),
        visitDate: daysAgoIso(15),
        visitNote: "Initial gastroscopy workup.",
        patientId: p1Id,
        doctorId,
      },
    ],
    uploads: [
      {
        id: up1Id,
        createdAt: daysAgoIso(1),
        updatedAt: daysAgoIso(1),
        userId: doctorId,
        operationId: op1Id,
        publicId: "tbib/results/gastroscopy_karim",
        secureUrl: "https://res.cloudinary.com/demo/image/upload/gastroscopy_karim.pdf",
        resourceType: "raw",
        format: "pdf",
        originalFilename: "gastroscopy_report.pdf",
        contentType: "application/pdf",
        fileSize: 245760,
        status: "COMPLETED",
      },
      {
        id: up2Id,
        createdAt: daysAgoIso(5),
        updatedAt: daysAgoIso(5),
        userId: doctorId,
        operationId: op2Id,
        publicId: "tbib/results/colonoscopy_yacine",
        secureUrl: "https://res.cloudinary.com/demo/image/upload/colonoscopy_yacine.jpg",
        resourceType: "image",
        format: "jpg",
        originalFilename: "colonoscopy_image.jpg",
        contentType: "image/jpeg",
        fileSize: 512000,
        status: "COMPLETED",
      },
      {
        id: up3Id,
        createdAt: daysAgoIso(2),
        updatedAt: daysAgoIso(2),
        userId: doctorId,
        operationId: null,
        publicId: "tbib/results/abandoned_temp",
        secureUrl: null,
        resourceType: null,
        format: null,
        originalFilename: "abandoned_scan.png",
        contentType: "image/png",
        fileSize: 102400,
        status: "PENDING",
      },
    ],
    operations: [
      {
        id: op1Id,
        createdAt: daysAgoIso(0),
        updatedAt: daysAgoIso(0),
        notes: "Upper GI gastroscopy performed under local anesthesia.",
        resultFileIds: [up1Id],
        visitId: v1Id,
        patientId: p1Id,
        operationTypeId: ot2Id,
      },
      {
        id: op2Id,
        createdAt: daysAgoIso(5),
        updatedAt: daysAgoIso(5),
        notes: "Normal colonic mucosa observed.",
        resultFileIds: [up2Id],
        visitId: v3Id,
        patientId: p3Id,
        operationTypeId: ot3Id,
      },
      {
        id: op3Id,
        createdAt: daysAgoIso(9),
        updatedAt: daysAgoIso(9),
        notes: "Abdominal ultrasound - liver and gallbladder normal.",
        resultFileIds: [],
        visitId: v4Id,
        patientId: p4Id,
        operationTypeId: ot4Id,
      },
    ],
    prescriptions: [
      {
        id: "rx-seed-0001-0000-0000-000000000001",
        createdAt: daysAgoIso(0),
        updatedAt: daysAgoIso(0),
        medications: [
          {
            name: "Omeprazole 20mg",
            dosage: "1 capsule",
            frequency: "1x/day",
            duration: "14 days",
            instructions: "Before breakfast",
          },
          {
            name: "Gaviscon Suspension",
            dosage: "1 sachet",
            frequency: "3x/day",
            duration: "10 days",
            instructions: "After meals",
          },
        ],
        notes: "Avoid spicy food and NSAIDs.",
        visitId: v1Id,
        templateId: tpl1Id,
      },
      {
        id: "rx-seed-0002-0000-0000-000000000002",
        createdAt: daysAgoIso(2),
        updatedAt: daysAgoIso(2),
        medications: [
          {
            name: "Esomeprazole 40mg",
            dosage: "1 tablet",
            frequency: "1x/day",
            duration: "7 days",
            instructions: "In the morning",
          },
        ],
        notes: "Follow up if pain returns.",
        visitId: v2Id,
        templateId: tpl1Id,
      },
      {
        id: "rx-seed-0003-0000-0000-000000000003",
        createdAt: daysAgoIso(9),
        updatedAt: daysAgoIso(9),
        medications: [
          {
            name: "Paracetamol 1g",
            dosage: "1 tablet",
            frequency: "max 3x/day",
            duration: "5 days",
            instructions: "If pain, every 6 hours",
          },
        ],
        notes: "Stay hydrated.",
        visitId: v4Id,
        templateId: tpl2Id,
      },
    ],
  };
}
