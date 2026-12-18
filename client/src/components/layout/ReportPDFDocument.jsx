import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  Link,
  Font
} from "@react-pdf/renderer";

// =========================================================
// REGISTER INTERNATIONAL FONTS
// =========================================================
Font.register({
  family: "Roboto",
  fonts: [
    { src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf", fontWeight: 400 },
    { src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf", fontWeight: 700 }
  ]
});

Font.register({
  family: "Sarabun", // Thai
  fonts: [
    { src: "https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-Regular.ttf", fontWeight: 400 },
    { src: "https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-Bold.ttf", fontWeight: 700 }
  ]
});

Font.register({
  family: "NanumGothic", // Korean
  fonts: [
    { src: "https://raw.githubusercontent.com/google/fonts/main/ofl/nanumgothic/NanumGothic-Regular.ttf", fontWeight: 400 },
    { src: "https://raw.githubusercontent.com/google/fonts/main/ofl/nanumgothic/NanumGothic-Bold.ttf", fontWeight: 700 }
  ]
});

Font.register({
  family: "Padauk", // Myanmar
  fonts: [
    { src: "https://raw.githubusercontent.com/google/fonts/main/ofl/padauk/Padauk-Regular.ttf", fontWeight: 400 },
    { src: "https://raw.githubusercontent.com/google/fonts/main/ofl/padauk/Padauk-Bold.ttf", fontWeight: 700 }
  ]
});

// =========================================================
// 🔥 ZERO-WIDTH SPACE INJECTOR
// =========================================================
Font.registerHyphenationCallback((word) => {
  if (word.match(/[\u0E00-\u0E7F\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F\u1000-\u109F]/)) {
    return Array.from(word);
  }
  return [word];
});

const wrapAsianText = (text) => {
  if (typeof text !== 'string') return text;
  if (/[\u0E00-\u0E7F\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F\u1000-\u109F]/.test(text)) {
    return text.split('').join('\u200B');
  }
  return text;
};

// =========================================================
// UI TRANSLATOR FOR ALL 6 LANGUAGES
// =========================================================
const translations = {
  en: { report: "Sustainability Report", toc: "Table of Contents", intro: "Executive Introduction", req: "Reporting Requirement", resp: "Provided Response", breakdown: "Breakdown", omit: "Requirement Omitted", reason: "Reason", noResp: "No response provided.", evidence: "Supporting Evidence", viewDoc: "View Document", page: "Page", of: "of", indexTitle: "ESG Reporting Index", colStandard: "Disclosure", colContent: "Requirement", colStatus: "Status", colExp: "Explanation if Not Reported", colPage: "Page", link: "Go to Page", statusReported: "Reported", statusOmitted: "Omitted", appendix: "Appendix" },
  th: { report: "รายงานความยั่งยืน", toc: "สารบัญ", intro: "บทนำผู้บริหาร", req: "ข้อกำหนดการรายงาน", resp: "การตอบกลับที่ให้ไว้", breakdown: "รายละเอียด", omit: "ละเว้นข้อกำหนด", reason: "เหตุผล", noResp: "ไม่มีการตอบกลับ", evidence: "หลักฐานและเอกสารแนบ", viewDoc: "ดูเอกสาร", page: "หน้า", of: "จาก", indexTitle: "ดัชนีการรายงาน ESG", colStandard: "ข้อกำหนด", colContent: "เนื้อหา", colStatus: "สถานะ", colExp: "คำอธิบายหากไม่ได้รายงาน", colPage: "หน้า", link: "ไปที่หน้า", statusReported: "รายงานแล้ว", statusOmitted: "ละเว้น", appendix: "ภาคผนวก" },
  ko: { report: "지속가능경영 보고서", toc: "목차", intro: "경영진 요약", req: "보고 요구사항", resp: "제공된 답변", breakdown: "세부 항목", omit: "요구사항 생략됨", reason: "사유", noResp: "답변이 제공되지 않았습니다.", evidence: "증빙 자료", viewDoc: "문서 보기", page: "페이지", of: "/", indexTitle: "ESG 보고 지수", colStandard: "공개 항목", colContent: "요구사항", colStatus: "상태", colExp: "미보고 사유", colPage: "페이지", link: "페이지로 이동", statusReported: "보고됨", statusOmitted: "생략됨", appendix: "부록" },
  vi: { report: "Báo cáo Bền vững", toc: "Mục lục", intro: "Giới thiệu Chung", req: "Yêu cầu Báo cáo", resp: "Phản hồi", breakdown: "Chi tiết", omit: "Bỏ qua yêu cầu", reason: "Lý do", noResp: "Không có phản hồi.", evidence: "Bằng chứng & Tài liệu", viewDoc: "Xem Tài liệu", page: "Trang", of: "/", indexTitle: "Chỉ số Báo cáo ESG", colStandard: "Chỉ tiêu", colContent: "Yêu cầu", colStatus: "Trạng thái", colExp: "Giải thích nếu không báo cáo", colPage: "Trang", link: "Đi tới Trang", statusReported: "Đã báo cáo", statusOmitted: "Đã bỏ qua", appendix: "Phụ lục" },
  ms: { report: "Laporan Kelestarian", toc: "Isi Kandungan", intro: "Pengenalan Eksekutif", req: "Keperluan Pelaporan", resp: "Maklum Balas", breakdown: "Pecahan", omit: "Keperluan Diabaikan", reason: "Sebab", noResp: "Tiada maklum balas disediakan.", evidence: "Bukti Sokongan", viewDoc: "Lihat Dokumen", page: "Muka Surat", of: "daripada", indexTitle: "Indeks Pelaporan ESG", colStandard: "Pendedahan", colContent: "Keperluan", colStatus: "Status", colExp: "Penjelasan jika Tidak Dilaporkan", colPage: "Muka Surat", link: "Pergi ke Muka Surat", statusReported: "Dilaporkan", statusOmitted: "Diabaikan", appendix: "Lampiran" },
  my: { report: "ရေရှည်တည်တံ့ခိုင်မြဲရေး အစီရင်ခံစာ", toc: "မာတိကာ", intro: "မိတ်ဆက်", req: "အစီရင်ခံခြင်း လိုအပ်ချက်", resp: "တုံ့ပြန်ချက်", breakdown: "အသေးစိတ်", omit: "ချန်လှပ်ထားသည်", reason: "အကြောင်းပြချက်", noResp: "တုံ့ပြန်ချက် မရှိပါ။", evidence: "အထောက်အထားများ", viewDoc: "စာရွက်စာတမ်းကြည့်ရန်", page: "စာမျက်နှာ", of: "/", indexTitle: "ESG အစီရင်ခံခြင်း အညွှန်း", colStandard: "ထုတ်ဖော်ချက်", colContent: "လိုအပ်ချက်", colStatus: "အခြေအနေ", colExp: "မဖော်ပြပါက ရှင်းလင်းချက်", colPage: "စာမျက်နှာ", link: "စာမျက်နှာသို့ သွားရန်", statusReported: "အစီရင်ခံထားသည်", statusOmitted: "ချန်လှပ်ထားသည်", appendix: "နောက်ဆက်တွဲ" }
};

/* ================= UPGRADED PROFESSIONAL STYLES ================= */
const styles = StyleSheet.create({
  page: { padding: 50, position: "relative", backgroundColor: "#ffffff" },
  coverPage: { position: "relative", height: "100%", backgroundColor: "#0f172a" },
  coverBox: { backgroundColor: "rgba(255, 255, 255, 0.95)", padding: 30, borderRadius: 12, textAlign: "center", alignItems: "center" },
  coverLogo: { height: 45, marginBottom: 15, objectFit: "contain" },
  coverTitleDark: { fontSize: 26, fontWeight: 700, color: "#0f172a", marginBottom: 8, textAlign: "center" },
  coverSubtitleDark: { fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 1, textAlign: "center" },
  
  footer: { position: "absolute", bottom: 25, left: 50, right: 50, fontSize: 9, color: "#64748b", textAlign: "right", borderTop: "1px solid #e2e8f0", paddingTop: 10 },
  headerTitle: { fontSize: 24, fontWeight: 700, color: "#0f172a", marginBottom: 20, paddingBottom: 12, borderBottom: "2px solid #0f172a", textAlign: "center" },
  headerTitleLeft: { fontSize: 24, fontWeight: 700, color: "#0f172a", marginBottom: 20, paddingBottom: 12, borderBottom: "1px solid #cbd5e1" },
  text: { fontSize: 11, lineHeight: 1.8, color: "#334155", marginBottom: 10, textAlign: "justify" },
  
  // Data Table Styling
  table: { display: "table", width: "100%", marginTop: 10, borderTop: "1px solid #cbd5e1", borderLeft: "1px solid #cbd5e1", borderRight: "1px solid #cbd5e1" },
  tableRow: { flexDirection: "row", borderBottom: "1px solid #cbd5e1", width: "100%" },
  tableHeader: { backgroundColor: "#f1f5f9" },
  cellQuestion: { width: "35%", maxWidth: "35%", padding: 12, borderRight: "1px solid #cbd5e1", backgroundColor: "#f8fafc", flexShrink: 1 },
  cellQuestionLabel: { fontSize: 8, color: "#475569", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 },
  cellQuestionTitle: { fontSize: 10, color: "#0f172a", fontWeight: 700, lineHeight: 1.4 },
  cellQuestionSub: { fontSize: 9, color: "#64748b", marginTop: 6, lineHeight: 1.4 },
  cellAnswer: { width: "65%", maxWidth: "65%", padding: 14, fontSize: 10, color: "#1e293b", lineHeight: 1.6, flexShrink: 1 },
  
  noResponse: { color: "#94a3b8" }, 
  omitBox: { marginTop: 8, padding: 10, backgroundColor: "#f8fafc", borderLeft: "3px solid #ef4444" },
  omitBadge: { fontSize: 9, fontWeight: 700, color: "#ef4444", textTransform: "uppercase", marginBottom: 4 },
  omitReason: { fontSize: 10, color: "#475569" }, 
  
  // Appendix Evidence Styles
  evidenceSection: { marginTop: 15, marginBottom: 20, padding: 15, backgroundColor: "#f8fafc", borderLeft: "3px solid #3b82f6", borderRadius: 4 },
  evidenceTitle: { fontSize: 11, fontWeight: 700, color: "#0f172a", marginBottom: 10 },
  evidenceGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  evidenceItem: { width: "48%", marginBottom: 8 },
  evidenceImage: { width: "100%", height: 140, objectFit: "cover", border: "1px solid #cbd5e1", borderRadius: 4 },
  fileLinkBox: { padding: 12, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: 4, flexDirection: "row", alignItems: "center" },
  fileLinkText: { fontSize: 9, color: "#3b82f6", textDecoration: "none", fontWeight: 700 },

  // 🔥 NEW: Table of Contents Table Styles (Matching your requested image)
  tocTable: { display: "table", width: "100%", marginTop: 10, borderTop: "1px solid #0f172a", borderLeft: "1px solid #0f172a", borderRight: "1px solid #0f172a" },
  tocHeaderRow: { flexDirection: "row", backgroundColor: "#cbd5e1", borderBottom: "1px solid #0f172a" },
  tocRow: { flexDirection: "row", borderBottom: "1px solid #0f172a", backgroundColor: "#e2e8f0" },
  tocCol1: { width: "20%", padding: 10, fontSize: 10, borderRight: "1px solid #0f172a", fontWeight: 700, color: "#0f172a" },
  tocCol2: { width: "65%", padding: 10, fontSize: 10, borderRight: "1px solid #0f172a", color: "#334155" },
  tocCol3: { width: "15%", padding: 10, fontSize: 10, textAlign: "center" },

  // ESG Reporting Index Styles
  idxTable: { display: "table", width: "100%", marginTop: 10, border: "1px solid #cbd5e1", borderRadius: 4 },
  idxHeaderRow: { flexDirection: "row", backgroundColor: "#0f172a", borderBottom: "1px solid #cbd5e1" },
  idxRow: { flexDirection: "row", borderBottom: "1px solid #cbd5e1", backgroundColor: "#ffffff" },
  idxCol1: { width: "12%", padding: 8, fontSize: 9, borderRight: "1px solid #cbd5e1" },
  idxCol2: { width: "30%", padding: 8, fontSize: 9, borderRight: "1px solid #cbd5e1" },
  idxCol3: { width: "15%", padding: 8, fontSize: 9, borderRight: "1px solid #cbd5e1", textAlign: "center" },
  idxCol4: { width: "13%", padding: 8, fontSize: 9, borderRight: "1px solid #cbd5e1", textAlign: "center" },
  idxCol5: { width: "30%", padding: 8, fontSize: 9 }
});

/* ================= HELPERS ================= */
const formatData = (rawData = [], frameworkType = 'gri') => {
  const map = {};
  if (!rawData || !Array.isArray(rawData)) return map;

  rawData.forEach((row) => {
    const dId = row.id || row.standardCode || row["Standard Code"];
    if (!dId) return;

    const rowId = String(dId).trim();
    let parentId = rowId;

    if (frameworkType === "sasb") {
      const match = rowId.match(/^([^.]+\.\d+)/);
      if (match) parentId = match[1];
    } else if (row.group !== undefined) {
      const parts = rowId.split('-');
      if (parts.length > 2) parentId = parts.slice(0, 2).join('-');
    }

    if (!map[parentId]) {
      map[parentId] = { id: parentId, title: row.disclosure || row.title || row.topic || parentId, questions: [] };
    }

    map[parentId].questions.push({
      label: row.question || row.id || dId,
      title: row.title || row.disclosure || row.question || dId,
      subQuestion: row.subQuestion || row["Sub-question"] || ""
    });
  });

  Object.keys(map).forEach(key => {
     const uniqueQs = [];
     const seenLabels = new Set();
     map[key].questions.forEach(q => {
         if(!seenLabels.has(q.label)) {
             seenLabels.add(q.label);
             uniqueQs.push(q);
         }
     });
     map[key].questions = uniqueQs;
  });

  return map;
};

/* ================= COMPONENT ================= */
export default function ReportPDFDocument({
  report,
  expectedDisclosures = [], 
  universalRaw = [],
  topicRaw = [],
  sasbRaw = [],
  disclosureMap: precomputedMap = null, // server passes a prebuilt lookup instead of the raw rows
  watermark = null, // e.g. "PREVIEW": stamped on every page of the in-app preview
}) {
  
  const disclosureMap = precomputedMap || {
    ...formatData(universalRaw, 'gri'),
    ...formatData(topicRaw, 'gri'),
    ...formatData(sasbRaw, 'sasb')
  };
  const mark = watermark ? (
    <Text fixed style={{ position: 'absolute', top: 360, left: 40, right: 40, textAlign: 'center', fontSize: 96, color: '#94a3b8', opacity: 0.25, transform: 'rotate(-35deg)', fontFamily: 'Roboto', fontWeight: 700 }}>{watermark}</Text>
  ) : null;

  const periodText = `${report?.periodFrom ? new Date(report.periodFrom).toLocaleDateString() : ""} - ${report?.periodTo ? new Date(report.periodTo).toLocaleDateString() : ""}`;

  const langCode = report?.language || 'en';
  const t = (key) => translations[langCode]?.[key] || translations['en'][key];

  const combinedText = JSON.stringify(report) + JSON.stringify(expectedDisclosures);
  let docFont = 'Roboto';
  if (/[\u0E00-\u0E7F]/.test(combinedText)) docFont = 'Sarabun'; 
  else if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(combinedText)) docFont = 'NanumGothic';
  else if (/[\u1000-\u109F]/.test(combinedText)) docFont = 'Padauk'; 

  const selectedLayout = report?.coverLayout || "layout-1";
  const hasEvidence = expectedDisclosures.some(r => r.evidenceUrls && r.evidenceUrls.length > 0);

  const renderCoverLayout = () => {
    const titleText = report?.name || t('report');
    const subText = `${t('report')} • ${periodText}`;

    switch (selectedLayout) {
      case "layout-2": 
        return (
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, justifyContent: "center", alignItems: "center", padding: 40 }}>
            <View style={{ ...styles.coverBox, width: "100%" }}>
              {report?.logoUrl && <Image src={report.logoUrl} style={styles.coverLogo} />}
              <Text style={{ ...styles.coverTitleDark, fontFamily: docFont }}>{wrapAsianText(titleText)}</Text>
              <Text style={{ ...styles.coverSubtitleDark, fontFamily: docFont }}>{wrapAsianText(subText)}</Text>
            </View>
          </View>
        );
      case "layout-3": 
        return (
          <View style={{ position: "absolute", bottom: 40, left: 40, right: 40, alignItems: "center" }}>
            {report?.logoUrl && (
              <View style={{ backgroundColor: "rgba(255, 255, 255, 0.95)", padding: 15, borderRadius: 8, marginBottom: 15 }}>
                <Image src={report.logoUrl} style={{ height: 40, objectFit: "contain" }} />
              </View>
            )}
            <View style={{ ...styles.coverBox, width: "100%" }}>
              <Text style={{ ...styles.coverTitleDark, fontFamily: docFont }}>{wrapAsianText(titleText)}</Text>
              <Text style={{ ...styles.coverSubtitleDark, fontFamily: docFont }}>{wrapAsianText(subText)}</Text>
            </View>
          </View>
        );
      case "layout-4": 
        return (
          <View style={{ ...styles.coverBox, position: "absolute", top: 40, left: 40, right: 40 }}>
            {report?.logoUrl && <Image src={report.logoUrl} style={styles.coverLogo} />}
            <Text style={{ ...styles.coverTitleDark, fontFamily: docFont }}>{wrapAsianText(titleText)}</Text>
            <Text style={{ ...styles.coverSubtitleDark, fontFamily: docFont }}>{wrapAsianText(subText)}</Text>
          </View>
        );
      case "layout-1": 
      default:
        return (
          <View style={{ ...styles.coverBox, position: "absolute", bottom: 40, left: 40, right: 40 }}>
            {report?.logoUrl && <Image src={report.logoUrl} style={styles.coverLogo} />}
            <Text style={{ ...styles.coverTitleDark, fontFamily: docFont }}>{wrapAsianText(titleText)}</Text>
            <Text style={{ ...styles.coverSubtitleDark, fontFamily: docFont }}>{wrapAsianText(subText)}</Text>
          </View>
        );
    }
  };

  const tocTitle = report?.framework ? `${report.framework.toUpperCase()} Contents` : t('toc');

  return (
    <Document>
      {/* 1. COVER PAGE */}
      <Page size="A4" style={{ ...styles.coverPage, fontFamily: docFont }}>
        {mark}
        <View style={{ position: "relative", height: "100%" }}>
          {report?.coverImage && <Image src={report.coverImage} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover" }} />}
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(15, 23, 42, 0.4)" }} />
          {renderCoverLayout()}
        </View>
      </Page>

      {/* 2. 🔥 IMPROVED TABLE OF CONTENTS (GRID TABLE LAYOUT) */}
      {expectedDisclosures.length > 0 && (
        <Page size="A4" style={{ ...styles.page, fontFamily: docFont }}>
        {mark}
          <Text style={{ ...styles.headerTitle, fontFamily: docFont }}>{wrapAsianText(tocTitle)}</Text>
          
          <View style={styles.tocTable}>
            {/* Header Row */}
            <View style={styles.tocHeaderRow} wrap={false}>
              <Text style={{ ...styles.tocCol1, textAlign: "center" }}>{wrapAsianText(t('colStandard'))}</Text>
              <Text style={{ ...styles.tocCol2, textAlign: "center", fontWeight: 700, color: "#0f172a" }}>{wrapAsianText("Content")}</Text>
              <Text style={{ ...styles.tocCol3, textAlign: "center", fontWeight: 700, color: "#0f172a" }}>{wrapAsianText("Page")}</Text>
            </View>

            {/* Intro Row */}
            {report?.introduction && (
              <View style={styles.tocRow} wrap={false}>
                <Text style={styles.tocCol1}>-</Text>
                <Text style={styles.tocCol2}>{wrapAsianText(t('intro'))}</Text>
                <View style={styles.tocCol3}>
                  <Link src="#intro-section" style={{ color: "#2563eb", textDecoration: "none", fontFamily: docFont }}>
                    {wrapAsianText(t('link'))}
                  </Link>
                </View>
              </View>
            )}

            {/* Data Rows */}
            {expectedDisclosures.map((r, i) => {
              const dId = String(r.disclosureId).trim();
              const dTitle = disclosureMap[dId]?.title || "Requirement";
              return (
                <View key={`toc-${i}`} style={styles.tocRow} wrap={false}>
                  <Text style={styles.tocCol1}>{wrapAsianText(dId)}</Text>
                  <Text style={styles.tocCol2}>{wrapAsianText(dTitle)}</Text>
                  <View style={styles.tocCol3}>
                    <Link src={`#desc-${dId}`} style={{ color: "#2563eb", textDecoration: "none", fontFamily: docFont }}>
                      {wrapAsianText(t('link'))}
                    </Link>
                  </View>
                </View>
              );
            })}

            {/* Appendix Row */}
            {hasEvidence && (
              <View style={styles.tocRow} wrap={false}>
                <Text style={styles.tocCol1}>-</Text>
                <Text style={styles.tocCol2}>{wrapAsianText(`Appendix: ${t('evidence')}`)}</Text>
                <View style={styles.tocCol3}>
                  <Link src="#appendix-section" style={{ color: "#2563eb", textDecoration: "none", fontFamily: docFont }}>
                    {wrapAsianText(t('link'))}
                  </Link>
                </View>
              </View>
            )}

          </View>
          <Text style={{ ...styles.footer, fontFamily: docFont }} render={({ pageNumber, totalPages }) => `${t('page')} ${pageNumber} ${t('of')} ${totalPages}`} fixed />
        </Page>
      )}

      {/* 3. EXECUTIVE INTRODUCTION */}
      {report?.introduction && (
        <Page size="A4" style={{ ...styles.page, fontFamily: docFont }}>
        {mark}
          <View id="intro-section">
            <Text style={{ ...styles.headerTitleLeft, fontFamily: docFont }}>{wrapAsianText(t('intro'))}</Text>
          </View>
          <Text style={{ ...styles.text, fontFamily: docFont }}>{wrapAsianText(report.introduction)}</Text>
          <Text style={{ ...styles.footer, fontFamily: docFont }} render={({ pageNumber, totalPages }) => `${t('page')} ${pageNumber} ${t('of')} ${totalPages}`} fixed />
        </Page>
      )}

      {/* 4. ESG REPORTING INDEX (5 Columns) */}
      {expectedDisclosures.length > 0 && (
        <Page size="A4" style={{ ...styles.page, fontFamily: docFont }}>
        {mark}
          <Text style={{ ...styles.headerTitleLeft, fontFamily: docFont }}>{wrapAsianText(t('indexTitle'))}</Text>
          <Text style={{ ...styles.text, fontFamily: docFont, color: "#64748b" }}>
            {wrapAsianText("This index outlines the disclosures reported by the organization and their current reporting status.")}
          </Text>

          <View style={styles.idxTable}>
            <View style={styles.idxHeaderRow} wrap={false}>
              <Text style={{ ...styles.idxCol1, color: "#ffffff", fontWeight: 700, fontFamily: docFont }}>{wrapAsianText(t('colStandard'))}</Text>
              <Text style={{ ...styles.idxCol2, color: "#ffffff", fontWeight: 700, fontFamily: docFont }}>{wrapAsianText(t('colContent'))}</Text>
              <Text style={{ ...styles.idxCol3, color: "#ffffff", fontWeight: 700, fontFamily: docFont }}>{wrapAsianText(t('colStatus'))}</Text>
              <Text style={{ ...styles.idxCol4, color: "#ffffff", fontWeight: 700, fontFamily: docFont }}>{wrapAsianText(t('colPage'))}</Text>
              <Text style={{ ...styles.idxCol5, color: "#ffffff", fontWeight: 700, fontFamily: docFont }}>{wrapAsianText(t('colExp'))}</Text>
            </View>

            {expectedDisclosures.map((r, i) => {
              const dId = String(r.disclosureId).trim();
              const dTitle = disclosureMap[dId]?.title || "Requirement";
              const isOmitted = r.isOmitted;
              const statusColor = isOmitted ? "#ef4444" : "#059669"; 

              return (
                <View key={`idx-${i}`} style={styles.idxRow} wrap={false}>
                  <Text style={{ ...styles.idxCol1, fontFamily: docFont, fontWeight: 700 }}>{wrapAsianText(dId)}</Text>
                  <Text style={{ ...styles.idxCol2, fontFamily: docFont }}>{wrapAsianText(dTitle)}</Text>
                  <Text style={{ ...styles.idxCol3, fontFamily: docFont, color: statusColor, fontWeight: 700 }}>
                    {wrapAsianText(isOmitted ? t('statusOmitted') : t('statusReported'))}
                  </Text>
                  <View style={styles.idxCol4}>
                    <Link src={`#desc-${dId}`} style={{ color: "#3b82f6", textDecoration: "none", fontFamily: docFont }}>
                      {wrapAsianText(t('link'))}
                    </Link>
                  </View>
                  <Text style={{ ...styles.idxCol5, fontFamily: docFont, color: "#64748b" }}>
                    {wrapAsianText(isOmitted ? (r.omissionReason || "-") : "-")}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={{ ...styles.footer, fontFamily: docFont }} render={({ pageNumber, totalPages }) => `${t('page')} ${pageNumber} ${t('of')} ${totalPages}`} fixed />
        </Page>
      )}

      {/* 5. CORE DISCLOSURE PAGES */}
      {expectedDisclosures.map((r, i) => {
        const disclosureId = String(r.disclosureId).trim();
        const disclosure = disclosureMap[disclosureId] || { title: "Requirement", questions: [{ label: disclosureId, title: "Metric", subQuestion: "" }] };
        const answers = r.answer?.split("\n\n") || [];

        return (
          <Page key={i} size="A4" style={{ ...styles.page, fontFamily: docFont }} wrap>
        {mark}
            <View id={`desc-${disclosureId}`}>
               <Text style={{ ...styles.headerTitleLeft, fontFamily: docFont }}>{disclosureId}: {wrapAsianText(disclosure.title)}</Text>
            </View>
            
            <View style={styles.table}>
              <View style={{ ...styles.tableRow, ...styles.tableHeader }} wrap={false}>
                <Text style={{ ...styles.cellQuestion, fontFamily: docFont, fontWeight: 700 }}>{wrapAsianText(t('req'))}</Text>
                <Text style={{ ...styles.cellAnswer, fontFamily: docFont, fontWeight: 700 }}>{wrapAsianText(t('resp'))}</Text>
              </View>

              {disclosure.questions.map((q, idx) => {
                const isOmitted = r.isOmitted;
                const reason = r.omissionReason;
                const ansText = answers[idx]?.trim();

                return (
                  <View key={idx} style={styles.tableRow} wrap={false}>
                    <View style={styles.cellQuestion}>
                       <Text style={{ ...styles.cellQuestionLabel, fontFamily: docFont }}>{wrapAsianText(t('req'))} {wrapAsianText(q.label)}</Text>
                       <Text style={{ ...styles.cellQuestionTitle, fontFamily: docFont }}>{wrapAsianText(q.title)}</Text>
                       {q.subQuestion && (
                         <Text style={{ ...styles.cellQuestionSub, fontFamily: docFont }}>{wrapAsianText(t('breakdown'))}: {wrapAsianText(q.subQuestion.replace(/\\n/g, ', '))}</Text>
                       )}
                    </View>

                    <View style={styles.cellAnswer}>
                      {isOmitted ? (
                        <View style={styles.omitBox}>
                          <Text style={{ ...styles.omitBadge, fontFamily: docFont }}>{wrapAsianText(t('omit'))}</Text>
                          <Text style={{ ...styles.omitReason, fontFamily: docFont }}>{wrapAsianText(t('reason'))}: {wrapAsianText(reason || t('noResp'))}</Text>
                        </View>
                      ) : (
                        <Text style={{ ...styles.cellAnswer, ...(ansText ? {} : styles.noResponse), fontFamily: docFont, padding: 0 }}>
                          {ansText ? wrapAsianText(ansText) : wrapAsianText(t('noResp'))}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>

            <Text style={{ ...styles.footer, fontFamily: docFont }} render={({ pageNumber, totalPages }) => `${t('page')} ${pageNumber} ${t('of')} ${totalPages}`} fixed />
          </Page>
        );
      })}

      {/* 6. APPENDIX PAGE FOR EVIDENCE DOCUMENTS */}
      {hasEvidence && (
        <Page size="A4" style={{ ...styles.page, fontFamily: docFont }} wrap>
        {mark}
          <View id="appendix-section">
            <Text style={{ ...styles.headerTitleLeft, fontFamily: docFont }}>
              {wrapAsianText(`Appendix: ${t('evidence')}`)}
            </Text>
          </View>

          {expectedDisclosures.map((r, i) => {
            if (!r.evidenceUrls || r.evidenceUrls.length === 0) return null;
            const disclosureId = String(r.disclosureId).trim();
            const disclosure = disclosureMap[disclosureId] || { title: "Requirement" };

            return (
              <View key={`appendix-${i}`} style={styles.evidenceSection} wrap={false}>
                <Link src={`#desc-${disclosureId}`} style={{ textDecoration: "none" }}>
                  <Text style={{ ...styles.evidenceTitle, fontFamily: docFont, color: "#2563eb" }}>
                    {wrapAsianText(`${t('req')}: ${disclosureId} - ${disclosure.title} (${t('link')})`)}
                  </Text>
                </Link>

                <View style={styles.evidenceGrid}>
                  {r.evidenceUrls.map((url, idx) => {
                    const isImage = url.toLowerCase().match(/\.(jpeg|jpg|gif|png|webp)$/);
                    return (
                      <View key={idx} style={styles.evidenceItem}>
                        {isImage ? (
                          <Image src={url} style={styles.evidenceImage} />
                        ) : (
                          <View style={styles.fileLinkBox}>
                            <Link src={url} style={{ ...styles.fileLinkText, fontFamily: docFont }}>
                              {wrapAsianText(t('viewDoc'))} {idx + 1}
                            </Link>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}

          <Text style={{ ...styles.footer, fontFamily: docFont }} render={({ pageNumber, totalPages }) => `${t('page')} ${pageNumber} ${t('of')} ${totalPages}`} fixed />
        </Page>
      )}

    </Document>
  );
}