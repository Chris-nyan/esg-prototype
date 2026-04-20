import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  Font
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
  }
});

/* ================= HELPERS ================= */
// Bulletproof Auto-Detect formatting for BOTH frameworks
const formatData = (rawData = []) => {
  const map = {};

  if (!rawData || !Array.isArray(rawData)) return map;

  rawData.forEach((row) => {
    if (!row?.id) return;

    const originalId = String(row.id).trim();
    let parentId = originalId;

    // Auto-detect SASB format (has a dot, e.g., CG-BF-130a.1)
    const isSasbFormat = originalId.includes('.');

    if (isSasbFormat) {
      // Extract SASB parent ID safely
      const match = originalId.match(/^([^.]+\.\d+)/);
      if (match) parentId = match[1];
    } else {
      // GRI Format (e.g., 302-1-a)
      const parts = originalId.split("-");
      parentId = parts.length > 2 ? parts.slice(0, 2).join("-") : originalId;
    }

    // Initialize the parent in the map if it doesn't exist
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
      // Don't push the parent row as a question if it has sub-questions
      if (isParentRow && subItems.length > 1) return; 
      map[parentId].questions.push({
        id: originalId,
        text: row.title || originalId
      });
    } else {
      // GRI Logic
      if (!isParentRow || subItems.length === 1) {
        map[parentId].questions.push({
          id: originalId,
          text: row.title || originalId
        });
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
  sasbRaw = [] // Make sure this is being passed correctly from your parent pages!
}) {
  
  // Creates a master dictionary of ALL possible standards
  // This completely eliminates the need to check report.framework!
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

      {/* ================= COVER ================= */}
      <Page size="A4">
        <View style={{ position: "relative", height: "100%" }}>

          {/* BACKGROUND IMAGE */}
          {report?.coverImage && (
            <Image
              src={report.coverImage}
              style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover" }}
            />
          )}

          {/* DARK OVERLAY */}
          <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.4)" }} />

          {/* ===== DYNAMIC LAYOUTS ===== */}

          {/* LAYOUT 1 */}
          {layout === "layout-1" && (
            <View style={{ position: "absolute", bottom: 80, left: 40, right: 40, backgroundColor: "white", padding: 25, borderRadius: 8, textAlign: "center" }}>
              {report?.logoUrl && <Image src={report.logoUrl} style={{ height: 40, margin: "0 auto 15px", objectFit: "contain" }} />}
              <Text style={{ fontSize: 24, fontWeight: "bold", color: "#0f172a" }}>{report?.name}</Text>
              <Text style={{ fontSize: 12, marginTop: 8, color: "#64748b", textTransform: "uppercase", letterSpacing: 1 }}>
                Sustainability Report • {periodText}
              </Text>
            </View>
          )}

          {/* LAYOUT 2 */}
          {layout === "layout-2" && (
            <View style={{ position: "absolute", top: "35%", left: 0, right: 0, alignItems: "center" }}>
              <View style={{ backgroundColor: "white", padding: 30, width: 300, borderRadius: 8, textAlign: "center" }}>
                {report?.logoUrl && <Image src={report.logoUrl} style={{ height: 40, margin: "0 auto 15px", objectFit: "contain" }} />}
                <Text style={{ fontSize: 22, fontWeight: "bold", color: "#0f172a" }}>{report?.name}</Text>
                <Text style={{ fontSize: 10, marginTop: 8, color: "#64748b", textTransform: "uppercase", letterSpacing: 1 }}>
                  {periodText}
                </Text>
              </View>
            </View>
          )}

          {/* LAYOUT 3 */}
          {layout === "layout-3" && (
            <>
              <View style={{ position: "absolute", top: 40, left: 40, right: 40, backgroundColor: "white", padding: 15, borderRadius: 8, textAlign: "center" }}>
                {report?.logoUrl && <Image src={report.logoUrl} style={{ height: 30, margin: "0 auto", objectFit: "contain" }} />}
              </View>
              <View style={{ position: "absolute", bottom: 80, left: 40, right: 40, backgroundColor: "white", padding: 25, borderRadius: 8, textAlign: "center" }}>
                <Text style={{ fontSize: 24, fontWeight: "bold", color: "#0f172a" }}>{report?.name}</Text>
                <Text style={{ fontSize: 12, marginTop: 8, color: "#64748b", textTransform: "uppercase", letterSpacing: 1 }}>
                  {periodText}
                </Text>
              </View>
            </>
          )}

          {/* LAYOUT 4 */}
          {layout === "layout-4" && (
            <View style={{ position: "absolute", top: 60, left: 40, right: 40, backgroundColor: "white", padding: 25, borderRadius: 8, textAlign: "center" }}>
              {report?.logoUrl && <Image src={report.logoUrl} style={{ height: 40, margin: "0 auto 15px", objectFit: "contain" }} />}
              <Text style={{ fontSize: 24, fontWeight: "bold", color: "#0f172a" }}>{report?.name}</Text>
              <Text style={{ fontSize: 12, marginTop: 8, color: "#64748b", textTransform: "uppercase", letterSpacing: 1 }}>
                {periodText}
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
      </Page>

      {/* ================= TOC ================= */}
      <Page size="A4" style={styles.page}>
        <Text style={styles.headerTitle}>Table of Contents</Text>

        <View style={{ marginTop: 20 }}>
          {report?.introduction && <TocRow title="Executive Introduction" page={pages.toc + 1} />}
          <TocRow title="Material Disclosures & Metrics" page={pages.disclosuresStart} />
        </View>

        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
      </Page>

      {/* ================= INTRO ================= */}
      {report?.introduction && (
        <Page size="A4" style={styles.page}>
          <Text style={styles.headerTitle}>Executive Introduction</Text>
          <Text style={styles.text}>{report.introduction}</Text>
          <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
        </Page>
      )}

      {/* ================= DISCLOSURES ================= */}
      {report?.responses?.map((r, i) => {
        // If it can't find the disclosure, it falls back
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

            <View style={styles.table}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={styles.cellQuestion}>Reporting Requirement</Text>
                <Text style={[styles.cellAnswer, { fontWeight: "bold", color: "#334155", backgroundColor: "#f8fafc" }]}>Provided Response</Text>
              </View>

              {disclosure.questions.map((q, idx) => (
                <View key={idx} style={styles.tableRow} wrap={false}>
                  <Text style={styles.cellQuestion}>
                    {q.id} {q.text}
                  </Text>
                  <Text style={answers[idx] ? styles.cellAnswer : [styles.cellAnswer, styles.noResponse]}>
                    {answers[idx] || "No response provided for this metric."}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} fixed />
          </Page>
        );
      })}

    </Document>
  );
}