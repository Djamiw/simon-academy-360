// Génère le PDF d'un certificat côté navigateur (jsPDF, import dynamique).
export async function downloadCertificatePdf({ certificate, settings, academy }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297;
  const H = 210;

  const hexToRgb = (hex, fallback) => {
    const clean = String(hex || "").replace("#", "");
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const primary = hexToRgb(settings?.primary_color || academy?.primary_color, [9, 22, 18]);
  const secondary = hexToRgb(settings?.secondary_color || academy?.accent_color, [199, 154, 78]);

  doc.setFillColor(primary[0], primary[1], primary[2]);
  doc.rect(0, 0, W, H, "F");
  doc.setDrawColor(secondary[0], secondary[1], secondary[2]);
  doc.setLineWidth(1.2);
  doc.rect(10, 10, W - 20, H - 20);
  doc.setLineWidth(0.3);
  doc.rect(14, 14, W - 28, H - 28);

  doc.setTextColor(secondary[0], secondary[1], secondary[2]);
  doc.setFont("times", "bold");
  doc.setFontSize(30);
  doc.text(settings?.title || "Certificat de réussite", W / 2, 48, { align: "center" });

  doc.setTextColor(250, 246, 235);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.text("Ce certificat est décerné à", W / 2, 68, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(28);
  doc.text(certificate.student_name || certificate.user_email || "", W / 2, 88, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.text("pour avoir complété la formation", W / 2, 104, { align: "center" });
  doc.setFont("times", "italic");
  doc.setFontSize(18);
  doc.text(certificate.course_title || certificate.courseTitle || "", W / 2, 118, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const issued = certificate.issued_date
    ? new Date(certificate.issued_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : "";
  doc.text(`Délivré le ${issued} · Code : ${certificate.code || "—"}`, W / 2, 136, { align: "center" });

  doc.setFont("times", "normal");
  doc.setFontSize(12);
  doc.text(academy?.name || "", 55, 168, { align: "center" });
  doc.setFontSize(10);
  doc.text(settings?.signer_name || academy?.coach_name || "", 55, 176, { align: "center" });
  if (settings?.signer_role) doc.text(settings.signer_role, 55, 182, { align: "center" });

  const file = `certificat-${(certificate.student_name || "etudiant").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
  doc.save(file);
}