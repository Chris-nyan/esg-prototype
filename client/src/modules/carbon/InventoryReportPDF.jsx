import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';

// Sarabun (OFL) covers Thai and Latin; bundled in /public/fonts so the report never depends on a CDN.
// The server build points globalThis.__RECYGLO_FONT_DIR__ at its own copy of the fonts.
const FONT_DIR = globalThis.__RECYGLO_FONT_DIR__ || '/fonts';
Font.register({
  family: 'SarabunCarbon',
  fonts: [
    { src: `${FONT_DIR}/Sarabun-Regular.ttf`, fontWeight: 400 },
    { src: `${FONT_DIR}/Sarabun-Bold.ttf`, fontWeight: 700 },
  ],
});
// Line breaking for Thai/Korean/Myanmar comes from the platform's global hyphenation callback
// (components/layout/ReportPDFDocument.jsx); not overridden here so ESG PDFs keep their behaviour.

// ISO 14064-1:2018 categories for GHG Protocol Scope 3 categories.
const ISO_CAT = { 1: 4, 2: 4, 3: 4, 4: 3, 5: 4, 6: 3, 7: 3, 8: 4, 9: 3, 10: 5, 11: 5, 12: 5, 13: 5, 14: 6, 15: 6 };

const L = {
  en: {
    title: 'Greenhouse Gas Inventory Report', period: 'Reporting period', prepared: 'Prepared with the RecyGlo ESG Platform carbon module', standards: 'Prepared in line with ISO 14064-1:2018 and the GHG Protocol Corporate Standard',
    s1: '1. Organization and boundaries', org: 'Organization', approach: 'Consolidation approach', base: 'Base year', none: 'Not set', entities: 'Entities', ownership: 'ownership', sites: 'Sites included',
    s2: '2. GHG emissions summary', cat1: 'Category 1 / Scope 1 – Direct emissions', cat2: 'Category 2 / Scope 2 – Indirect emissions from imported energy (location-based)', total: 'Total (Scope 1 + 2)', unit: 'tCO2e',
    gas: 'Direct emissions by gas', bysource: 'By emission source', bysite: 'By site', intensity: 'Emission intensity', per: 'per', equity: 'Figures adjusted for equity share.',
    s3: '3. Indirect emissions significance (Scope 3 screening)', s3note: 'Scope 3 / ISO categories 3–6 are not quantified in this inventory. The assessment of relevance is disclosed below.', cat: 'Category', iso: 'ISO 14064-1', relevant: 'Relevant', yes: 'Yes', no: 'No', reason: 'Reason',
    s4: '4. Quantification methodology', method: 'Emissions = activity data × emission factor × global warming potential (GWP). Fuel quantities are converted to energy using net calorific values and typical densities; refrigerant emissions are estimated from quantities refilled (screening method); electricity uses the location-based method.', gwp: 'GWP values', factors: 'Emission factors used', review: 'awaiting expert review',
    s5: '5. Data quality and uncertainty', completeness: 'Completeness of screened sources', measured: 'Measured data', estimated: 'Estimated data', records: 'activity records', uncertainty: 'Uncertainty is assessed qualitatively. Main contributors: estimated months, typical fuel densities, refrigerant screening method and default emission factors.',
    s6: '6. Verification', status: 'Verification status', notver: 'Not verified', generated: 'Generated', scope1: 'Scope 1', scope2: 'Scope 2', tonnes: 'tonnes',
    src_stationary_fuel: 'Fuel – boilers & generators', src_mobile_fuel: 'Fuel – company vehicles', src_refrigerant: 'Refrigerants & fugitive gases', src_electricity: 'Purchased electricity',
    operational_control: 'Operational control', financial_control: 'Financial control', equity_share: 'Equity share',
    s3c: ['Purchased goods & services', 'Capital goods', 'Fuel- & energy-related activities', 'Upstream transport & distribution', 'Waste generated in operations', 'Business travel', 'Employee commuting', 'Upstream leased assets', 'Downstream transport & distribution', 'Processing of sold products', 'Use of sold products', 'End-of-life of sold products', 'Downstream leased assets', 'Franchises', 'Investments'],
  },
  th: {
    title: 'รายงานบัญชีก๊าซเรือนกระจกขององค์กร', period: 'ช่วงเวลาที่รายงาน', prepared: 'จัดทำด้วยโมดูลคาร์บอนของ RecyGlo ESG Platform', standards: 'จัดทำตามแนวทาง ISO 14064-1:2018 และ GHG Protocol Corporate Standard',
    s1: '1. องค์กรและขอบเขต', org: 'องค์กร', approach: 'แนวทางการรวมข้อมูล', base: 'ปีฐาน', none: 'ยังไม่กำหนด', entities: 'นิติบุคคล', ownership: 'สัดส่วนการถือหุ้น', sites: 'สถานที่ที่รวมในขอบเขต',
    s2: '2. สรุปการปล่อยก๊าซเรือนกระจก', cat1: 'ประเภทที่ 1 / ขอบเขต 1 – การปล่อยทางตรง', cat2: 'ประเภทที่ 2 / ขอบเขต 2 – การปล่อยทางอ้อมจากพลังงานที่ซื้อ (location-based)', total: 'รวม (ขอบเขต 1 + 2)', unit: 'tCO2e',
    gas: 'การปล่อยทางตรงแยกตามชนิดก๊าซ', bysource: 'แยกตามแหล่งปล่อย', bysite: 'แยกตามสถานที่', intensity: 'ความเข้มข้นการปล่อย', per: 'ต่อ', equity: 'ตัวเลขปรับตามสัดส่วนการถือหุ้นแล้ว',
    s3: '3. นัยสำคัญของการปล่อยทางอ้อม (การคัดกรองขอบเขต 3)', s3note: 'บัญชีนี้ยังไม่คำนวณขอบเขต 3 / ISO ประเภทที่ 3–6 ผลการประเมินความเกี่ยวข้องเปิดเผยดังนี้', cat: 'ประเภท', iso: 'ISO 14064-1', relevant: 'เกี่ยวข้อง', yes: 'ใช่', no: 'ไม่', reason: 'เหตุผล',
    s4: '4. วิธีการคำนวณ', method: 'การปล่อย = ข้อมูลกิจกรรม × ค่าแฟกเตอร์การปล่อย × ศักยภาพในการทำให้โลกร้อน (GWP) ปริมาณเชื้อเพลิงแปลงเป็นพลังงานด้วยค่าความร้อนสุทธิและความหนาแน่นทั่วไป การปล่อยสารทำความเย็นประมาณจากปริมาณที่เติม และไฟฟ้าใช้วิธี location-based', gwp: 'ค่า GWP', factors: 'ค่าแฟกเตอร์การปล่อยที่ใช้', review: 'รอผู้เชี่ยวชาญตรวจสอบ',
    s5: '5. คุณภาพข้อมูลและความไม่แน่นอน', completeness: 'ความครบถ้วนของแหล่งปล่อยที่คัดกรอง', measured: 'ข้อมูลที่วัดจริง', estimated: 'ข้อมูลประมาณการ', records: 'รายการข้อมูลกิจกรรม', uncertainty: 'ประเมินความไม่แน่นอนเชิงคุณภาพ ปัจจัยหลัก ได้แก่ เดือนที่ใช้ค่าประมาณ ความหนาแน่นเชื้อเพลิงทั่วไป วิธีคัดกรองสารทำความเย็น และค่าแฟกเตอร์มาตรฐาน',
    s6: '6. การทวนสอบ', status: 'สถานะการทวนสอบ', notver: 'ยังไม่ทวนสอบ', generated: 'จัดทำเมื่อ', scope1: 'ขอบเขต 1', scope2: 'ขอบเขต 2', tonnes: 'ตัน',
    src_stationary_fuel: 'เชื้อเพลิง – หม้อไอน้ำและเครื่องกำเนิดไฟฟ้า', src_mobile_fuel: 'เชื้อเพลิง – ยานพาหนะของบริษัท', src_refrigerant: 'สารทำความเย็นและก๊าซรั่วไหล', src_electricity: 'ไฟฟ้าที่ซื้อ',
    operational_control: 'การควบคุมการดำเนินงาน', financial_control: 'การควบคุมทางการเงิน', equity_share: 'สัดส่วนการถือหุ้น',
    s3c: ['สินค้าและบริการที่ซื้อ', 'สินค้าทุน', 'กิจกรรมด้านเชื้อเพลิงและพลังงาน', 'การขนส่งและกระจายสินค้าต้นน้ำ', 'ของเสียจากการดำเนินงาน', 'การเดินทางเพื่อธุรกิจ', 'การเดินทางของพนักงาน', 'สินทรัพย์ที่เช่าต้นน้ำ', 'การขนส่งและกระจายสินค้าปลายน้ำ', 'การแปรรูปผลิตภัณฑ์ที่ขาย', 'การใช้ผลิตภัณฑ์ที่ขาย', 'การจัดการซากผลิตภัณฑ์ที่ขาย', 'สินทรัพย์ที่ให้เช่าปลายน้ำ', 'แฟรนไชส์', 'การลงทุน'],
  },
};

const C = { ink: '#13261e', muted: '#55665e', line: '#d5e0da', brand: '#1F4335', band: '#eef6f0' };
const s = StyleSheet.create({
  page: { fontFamily: 'SarabunCarbon', fontSize: 10, color: C.ink, paddingTop: 40, paddingBottom: 48, paddingHorizontal: 44, lineHeight: 1.45 },
  cover: { borderBottomWidth: 3, borderBottomColor: C.brand, paddingBottom: 14, marginBottom: 18 },
  title: { fontSize: 22, fontWeight: 700, color: C.brand, lineHeight: 1.5 }, // tall Thai glyphs need room
  sub: { fontSize: 11, color: C.muted, marginTop: 6 },
  h2: { fontSize: 13, fontWeight: 700, color: C.brand, marginTop: 16, marginBottom: 6 },
  p: { marginBottom: 6 },
  muted: { color: C.muted, fontSize: 9 },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: C.line, paddingVertical: 4 },
  headRow: { flexDirection: 'row', backgroundColor: C.band, paddingVertical: 4, fontWeight: 700 },
  cellL: { flex: 3, paddingRight: 6 },
  cellR: { flex: 1, textAlign: 'right' },
  kpis: { flexDirection: 'row', gap: 8, marginVertical: 6 },
  kpi: { flex: 1, borderWidth: 0.5, borderColor: C.line, borderRadius: 4, padding: 8 },
  kpiVal: { fontSize: 16, fontWeight: 700 },
  footer: { position: 'absolute', bottom: 20, left: 44, right: 44, fontSize: 8, color: C.muted, flexDirection: 'row', justifyContent: 'space-between' },
});

const t2 = (kg) => (kg / 1000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const Table = ({ head, rows }) => (
  <View>
    <View style={s.headRow}><Text style={s.cellL}>{head[0]}</Text>{head.slice(1).map((h) => <Text key={h} style={s.cellR}>{h}</Text>)}</View>
    {rows.map((r, i) => <View key={i} style={s.row} wrap={false}><Text style={s.cellL}>{r[0]}</Text>{r.slice(1).map((c, j) => <Text key={j} style={s.cellR}>{c}</Text>)}</View>)}
  </View>
);

const InventoryReportPDF = ({ lang = 'en', companyName, inventory, summary, sites, entities, checks }) => {
  const T = L[lang] || L.en;
  const sm = summary;
  const period = `${new Date(inventory.periodStart).toISOString().slice(0, 10)} – ${new Date(inventory.periodEnd).toISOString().slice(0, 10)}`;
  const scr = inventory.screening || { sites: {}, scope3: {} };
  const total = sm.byScope[1] + sm.byScope[2];
  const measuredPct = sm.activityCount ? Math.round((sm.measuredCount / sm.activityCount) * 100) : 0;

  return (
    <Document title={`${T.title} ${inventory.year}`} author={companyName}>
      <Page size="A4" style={s.page}>
        <View style={s.cover}>
          <Text style={s.title}>{T.title}</Text>
          <Text style={s.sub}>{companyName} · {T.period}: {period}</Text>
          <Text style={s.muted}>{T.standards}</Text>
        </View>

        <Text style={s.h2}>{T.s1}</Text>
        <Text style={s.p}>{T.org}: {companyName}</Text>
        <Text style={s.p}>{T.approach}: {T[inventory.boundary] || inventory.boundary}</Text>
        <Text style={s.p}>{T.base}: {inventory.baseYear || T.none}{inventory.baseYearNote ? ` – ${inventory.baseYearNote}` : ''}</Text>
        {entities.length > 0 && <Text style={s.p}>{T.entities}: {entities.map((e) => `${e.name} (${T.ownership} ${e.ownershipPct}%)`).join('; ')}</Text>}
        <Text style={s.p}>{T.sites}: {sites.filter((x) => x.isActive || sm.bySite.some((b) => b.key === x.id)).map((x) => x.name).join(', ')}</Text>

        <Text style={s.h2}>{T.s2}</Text>
        <View style={s.kpis}>
          <View style={s.kpi}><Text style={s.muted}>{T.total}</Text><Text style={s.kpiVal}>{t2(total)} {T.unit}</Text></View>
          <View style={s.kpi}><Text style={s.muted}>{T.scope1}</Text><Text style={s.kpiVal}>{t2(sm.byScope[1])}</Text></View>
          <View style={s.kpi}><Text style={s.muted}>{T.scope2}</Text><Text style={s.kpiVal}>{t2(sm.byScope[2])}</Text></View>
        </View>
        {sm.consolidation?.equityAdjusted && <Text style={s.muted}>{T.equity}</Text>}
        <Table head={['', T.unit]} rows={[[T.cat1, t2(sm.byScope[1])], [T.cat2, t2(sm.byScope[2])], [T.total, t2(total)]]} />
        <Text style={[s.p, { marginTop: 8, fontWeight: 700 }]}>{T.gas}</Text>
        <Table head={['', T.tonnes, T.unit]} rows={[
          ['CO2', t2(sm.byGas.co2Kg), t2(sm.byGas.co2Kg)],
          ['CH4', t2(sm.byGas.ch4Kg), t2(sm.byGas.ch4Kg * 28)],
          ['N2O', t2(sm.byGas.n2oKg), t2(sm.byGas.n2oKg * 265)],
          ['HFCs / SF6', '–', t2(sm.byGas.hfcCo2eKg)],
        ]} />
        <Text style={[s.p, { marginTop: 8, fontWeight: 700 }]}>{T.bysource}</Text>
        <Table head={['', T.unit]} rows={sm.bySource.map((r) => [T[`src_${r.key}`] || r.key, t2(r.kg)])} />
        <Text style={[s.p, { marginTop: 8, fontWeight: 700 }]}>{T.bysite}</Text>
        <Table head={['', T.unit]} rows={sm.bySite.map((r) => [r.label, t2(r.kg)])} />
        {sm.intensity && <Text style={[s.p, { marginTop: 8 }]}>{T.intensity}: {sm.intensity.tPerUnit.toLocaleString('en-US', { maximumFractionDigits: 4 })} {T.unit} {T.per} {sm.intensity.label}</Text>}

        <Text style={s.h2} break>{T.s3}</Text>
        <Text style={s.p}>{T.s3note}</Text>
        <Table head={[T.cat, T.iso, T.relevant]} rows={T.s3c.map((name, i) => {
          const v = scr.scope3?.[String(i + 1)];
          return [`${i + 1}. ${name}${v?.reason ? ` – ${v.reason}` : ''}`, `Cat. ${ISO_CAT[i + 1]}`, v?.relevant ? T.yes : T.no];
        })} />

        <Text style={s.h2}>{T.s4}</Text>
        <Text style={s.p}>{T.method}</Text>
        <Text style={s.p}>{T.gwp}: IPCC {inventory.gwpSet} (100-year) – CO2 = 1, CH4 = 28, N2O = 265.</Text>
        <Text style={[s.p, { fontWeight: 700 }]}>{T.factors}</Text>
        {sm.factorsUsed.map((f, i) => <Text key={i} style={s.p}>• {f.key}{f.region && f.region !== 'GLOBAL' && f.region !== 'site' ? ` (${f.region})` : ''}: {f.source}{f.version && f.version !== '-' ? ` – v${f.version}` : ''}{f.needsReview ? ` [${T.review}]` : ''}</Text>)}

        <Text style={s.h2}>{T.s5}</Text>
        {checks && <Text style={s.p}>{T.completeness}: {checks.completenessPct}%</Text>}
        <Text style={s.p}>{T.measured}: {measuredPct}% · {T.estimated}: {100 - measuredPct}% ({sm.activityCount} {T.records})</Text>
        <Text style={s.p}>{T.uncertainty}</Text>

        <Text style={s.h2}>{T.s6}</Text>
        <Text style={s.p}>{T.status}: {inventory.verification || T.notver}</Text>

        <View style={s.footer} fixed>
          <Text>{T.prepared} · {T.generated} {new Date().toISOString().slice(0, 10)}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};

export default InventoryReportPDF;
