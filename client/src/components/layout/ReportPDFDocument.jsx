import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  Link
} from "@react-pdf/renderer";

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  page: { 
    padding: 40, 
    position: "relative",
    backgroundColor: "#ffffff",
    fontFamily: "Helvetica"
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    fontSize: 9,
    color: "#94a3b8",
    textAlign: "center",
    borderTop: "1px solid #f1f5f9",
    paddingTop: 10
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 15,
    borderBottom: "2px solid #2563eb",
    paddingBottom: 10
  },
  text: { 
    fontSize: 11, 
    lineHeight: 1.6, 
    color: "#475569",
    marginBottom: 10 
  },
  table: {
    display: "table",
    width: "100%",
    marginTop: 15,
    border: "1px solid #e2e8f0",
    borderRadius: 4,
    overflow: "hidden"
  },
  tableRow: { 
    flexDirection: "row",
    borderBottom: "1px solid #e2e8f0"
  },
  tableHeader: {
    backgroundColor: "#f8fafc",
    borderBottom: "2px solid #e2e8f0",
  },
  cellQuestion: {
    width: "35%",
    padding: 10,
    borderRight: "1px solid #e2e8f0",
    fontSize: 10,
    color: "#334155",
    fontWeight: "bold",
    backgroundColor: "#f8fafc"
  },
  cellAnswer: {
    width: "65%",
    padding: 10,
    fontSize: 10,
    color: "#0f172a",
    lineHeight: 1.5
  },
  noResponse: {
    color: "#94a3b8",
    fontStyle: "italic"
  },
  /* --- Omission Styles --- */
  omitBox: {
    marginTop: 10,
    padding: 12,
    backgroundColor: "#fef2f2", // Light red background
    border: "1px solid #fecaca",
    borderRadius: 6
  },
  omitBadge: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#b91c1c",
    textTransform: "uppercase",
    marginBottom: 4
  },
  omitReason: {
    fontSize: 10,
    color: "#7f1d1d",
    fontStyle: "italic"
  },
  /* --- Evidence Styles --- */
  evidenceSection: {
    marginTop: 20,
    padding: 15,
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    border: "1px solid #e2e8f0"
  },
  evidenceTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 1
  },
  evidenceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  evidenceItem: {
    width: "48%",
    marginBottom: 10
  },
  evidenceImage: {
    width: "100%",
    height: 150,
    objectFit: "cover",
    borderRadius: 4,
    border: "1px solid #cbd5e1"
  },
  fileLinkBox: {
    padding: 8,
    backgroundColor: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center"
  },
  fileLinkText: {
    fontSize: 9,
    color: "#2563eb",
    textDecoration: "underline"
  }
});

/* ================= HELPERS ================= */
const formatData = (rawData = []) => {
  const map = {};
  if (!rawData || !Array.isArray(rawData)) return map;

  rawData.forEach((row) => {
    if (!row?.id) return;
    const originalId = String(row.id).trim();
    let parentId = originalId;

    const isSasbFormat = originalId.includes('.');
    if (isSasbFormat) {
      const match = originalId.match(/^([^.]+\.\d+)/);
      if (match) parentId = match[1];
    } else {
      const parts = originalId.split("-");
      parentId = parts.length > 2 ? parts.slice(0, 2).join("-") : originalId;
    }

    if (!map[parentId]) {
      map[parentId] = {
        id: parentId,
        title: row.title || originalId,
        questions: []
      };
    }

    const subItems = rawData.filter(r => r.id && String(r.id).trim().startsWith(parentId));
    const isParentRow = originalId === parentId;

    if (isSasbFormat) {
      if (isParentRow && subItems.length > 1) return; 
      map[parentId].questions.push({ id: originalId, text: row.title || originalId });
    } else {
      if (!isParentRow || subItems.length === 1) {
        map[parentId].questions.push({ id: originalId, text: row.title || originalId });
      }
    }
  });
  return map;
};

const TocRow = ({ title, page }) => (
  <View style={{ flexDirection: "row", marginBottom: 8, alignItems: "flex-end" }}>
    <Text style={{ fontSize: 12, color: "#334155", fontWeight: "bold" }}>{title}</Text>
    <Text style={{ flex: 1, marginHorizontal: 8, color: "#cbd5e1", fontSize: 10, letterSpacing: 2 }}>
      .......................................................................................................
    </Text>
    <Text style={{ fontSize: 12, color: "#2563eb", fontWeight: "bold" }}>{page}</Text>
  </View>
);

/* ================= COMPONENT ================= */
export default function ReportPDFDocument({
  report,
  universalRaw = [],
  topicRaw = [],
  sasbRaw = []
}) {
  
  const disclosureMap = {
    ...formatData(universalRaw),
    ...formatData(topicRaw),
    ...formatData(sasbRaw)
  };

  const introPage = report?.introduction ? 1 : 0;
  const pages = {
    cover: 1,
    toc: 2,
    intro: 2 + introPage,
    disclosuresStart: 2 + introPage + 1,
  };

  const layout = report?.coverLayout || "layout-1";
  const periodText = `${report?.periodFrom ? new Date(report.periodFrom).toLocaleDateString() : ""} - ${report?.periodTo ? new Date(report.periodTo).toLocaleDateString() : ""}`;

  return (
    <Document>
      {/* 1. COVER PAGE */}
      <Page size="A4">
        <View style={{ position: "relative", height: "100%" }}>
          {report?.coverImage && (
            <Image src={report.coverImage} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover" }} />
          )}
          <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.4)" }} />
          <View style={{ position: "absolute", bottom: 80, left: 40, right: 40, backgroundColor: "white", padding: 25, borderRadius: 8, textAlign: "center" }}>
            {report?.logoUrl && <Image src={report.logoUrl} style={{ height: 40, margin: "0 auto 15px", objectFit: "contain" }} />}
            <Text style={{ fontSize: 24, fontWeight: "bold", color: "#0f172a" }}>{report?.name}</Text>
            <Text style={{ fontSize: 11, marginTop: 8, color: "#64748b", textTransform: "uppercase" }}>
              Sustainability Report • {periodText}
            </Text>
          </View>
        </View>
        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
      </Page>

      {/* 2. TABLE OF CONTENTS */}
      <Page size="A4" style={styles.page}>
        <Text style={styles.headerTitle}>Table of Contents</Text>
        <View style={{ marginTop: 20 }}>
          {report?.introduction && <TocRow title="Executive Introduction" page={pages.toc + 1} />}
          <TocRow title="Material Disclosures & Metrics" page={pages.disclosuresStart} />
        </View>
        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
      </Page>

      {/* 3. EXECUTIVE INTRODUCTION */}
      {report?.introduction && (
        <Page size="A4" style={styles.page}>
          <Text style={styles.headerTitle}>Executive Introduction</Text>
          <Text style={styles.text}>{report.introduction}</Text>
          <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
        </Page>
      )}

      {/* 4. DISCLOSURES & EVIDENCE */}
      {report?.responses?.map((r, i) => {
        const disclosure = disclosureMap[r.disclosureId] || {
          title: r.disclosureId,
          questions: [{ id: r.disclosureId, text: "Reported Metric" }]
        };

        const answers = r.answer?.split("\n\n") || [];

        return (
          <Page key={i} size="A4" style={styles.page} wrap>
            <Text style={styles.headerTitle}>
              {r.disclosureId}: {disclosure.title}
            </Text>

            {/* Response Table */}
            <View style={styles.table}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={styles.cellQuestion}>Reporting Requirement</Text>
                <Text style={[styles.cellAnswer, { fontWeight: "bold" }]}>Provided Response</Text>
              </View>

              {disclosure.questions.map((q, idx) => {
                // Find if THIS specific sub-requirement was omitted
                // We assume your report.responses array contains objects with requirementId
                const specificResponse = report.responses.find(resp => resp.disclosureId === q.id);
                const isOmitted = specificResponse?.isOmitted;
                const reason = specificResponse?.omissionReason;

                return (
                  <View key={idx} style={styles.tableRow} wrap={false}>
                    <Text style={styles.cellQuestion}>{q.id} {q.text}</Text>
                    <View style={styles.cellAnswer}>
                      {isOmitted ? (
                        <View style={styles.omitBox}>
                          <Text style={styles.omitBadge}>Requirement Omitted</Text>
                          <Text style={styles.omitReason}>Reason: {reason || "Not specified"}</Text>
                        </View>
                      ) : (
                        <Text style={answers[idx] ? {} : styles.noResponse}>
                          {answers[idx] || "No response provided."}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Evidence Gallery Section */}
            {r.evidenceUrls && r.evidenceUrls.length > 0 && (
              <View style={styles.evidenceSection} wrap={false}>
                <Text style={styles.evidenceTitle}>Supporting Evidence & Attachments</Text>
                <View style={styles.evidenceGrid}>
                  {r.evidenceUrls.map((url, idx) => {
                    const isImage = url.toLowerCase().match(/\.(jpeg|jpg|gif|png|webp)$/);
                    return (
                      <View key={idx} style={styles.evidenceItem}>
                        {isImage ? (
                          <Image src={url} style={styles.evidenceImage} />
                        ) : (
                          <View style={styles.fileLinkBox}>
                            <Link src={url} style={styles.fileLinkText}>
                              View Document Attachment {idx + 1}
                            </Link>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
          </Page>
        );
      })}
    </Document>
  );
}