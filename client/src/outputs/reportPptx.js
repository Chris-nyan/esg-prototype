// ESG report as PowerPoint (16:9, one reporting requirement per slide).
// Used by the report preview (slide preview) and by the server, which builds the file.
import pptxgen from 'pptxgenjs';

export const PPTX_THEMES = {
  corporate: { bg: 'F8FAFC', title: '0F172A', text: '1E293B', accent: '2563EB', subtext: '64748B', boxBg: 'F1F5F9' },
  modern: { bg: 'FFFFFF', title: '064E3B', text: '1F2937', accent: '10B981', subtext: '059669', boxBg: 'ECFDF5' },
  minimalist: { bg: 'FFFFFF', title: '111827', text: '3F3F46', accent: '52525B', subtext: '9CA3AF', boxBg: 'F4F4F5' },
};

const AUDIENCE_LABELS = {
  internal: 'Internal Stakeholder Report',
  compliance: 'Compliance Report',
  external: 'External ESG Disclosure',
};

export const themeFor = (layout) => PPTX_THEMES[layout] || PPTX_THEMES.corporate;
export const audienceLabel = (audience) => AUDIENCE_LABELS[audience] || 'Sustainability Report';

// Responses sorted by disclosure id (the order used by the PDF and the slides).
export const sortedResponses = (report) => [...(report?.responses || [])].sort((a, b) => a.disclosureId.localeCompare(b.disclosureId));

// One entry per question (= one slide).
export const flattenSlides = (responses, disclosureMap) => {
  const slides = [];
  responses.forEach((resp) => {
    const disclosure = disclosureMap[resp.disclosureId] || { title: 'Requirement', questions: [] };
    const answers = resp.answer?.split('\n\n') || [];
    disclosure.questions.forEach((q, idx) => {
      slides.push({
        disclosureId: resp.disclosureId,
        disclosureTitle: disclosure.title,
        questionLabel: q.label,
        questionTitle: q.title,
        subQuestion: q.subQuestion,
        answer: resp.isOmitted ? `[OMITTED] Reason: ${resp.omissionReason}` : (answers[idx]?.trim() || 'No response provided.'),
        isOmitted: resp.isOmitted,
      });
    });
  });
  return slides;
};

// Returns a pptxgenjs presentation; the caller writes it (browser file or Node buffer).
export const buildReportPptx = ({ report, disclosureMap, audience = 'compliance', pptxLayout = 'corporate' }) => {
  const theme = themeFor(pptxLayout);
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9';

  pres.defineSlideMaster({
    title: 'RECYGLO_MASTER',
    background: { color: theme.bg },
    objects: [
      { rect: { x: 0, y: 0, w: '100%', h: 0.1, fill: { color: theme.accent } } },
      { text: { text: '© RecyGlo ESG Intel Platform', options: { x: 0.5, y: '94%', fontSize: 9, color: theme.subtext } } },
      { text: { text: report.name, options: { x: 3.5, y: '94%', w: 3, align: 'center', fontSize: 9, color: theme.subtext } } },
      { text: { text: 'Slide ', options: { x: '92%', y: '94%', fontSize: 9, color: theme.subtext } } },
    ],
  });

  // 1. Title slide
  const titleSlide = pres.addSlide({ masterName: 'RECYGLO_MASTER' });
  titleSlide.addShape(pres.ShapeType.rect, { x: 0.5, y: 2.2, w: 0.1, h: 1.5, fill: { color: theme.accent } });
  titleSlide.addText(audienceLabel(audience).toUpperCase(), { x: 0.8, y: 2.4, fontSize: 14, color: theme.accent, bold: true, charSpacing: 3 });
  titleSlide.addText(report.name, { x: 0.8, y: 2.8, w: 8, fontSize: 44, bold: true, color: theme.title });
  titleSlide.addText(`Framework: ${report.framework?.toUpperCase() || 'Standard'}`, { x: 0.8, y: 3.9, fontSize: 14, color: theme.subtext });

  // 2. Introduction
  if (report.introduction) {
    const introSlide = pres.addSlide({ masterName: 'RECYGLO_MASTER' });
    introSlide.addText('Executive Introduction', { x: 0.5, y: 0.6, fontSize: 32, bold: true, color: theme.title });
    introSlide.addText(report.introduction, { x: 0.5, y: 1.4, w: 9, h: 5.2, fontSize: 14, color: theme.text, valign: 'top', autoPaged: true, lineSpacing: 22 });
  }

  // 3. One slide per question
  flattenSlides(sortedResponses(report), disclosureMap).forEach((item) => {
    const s = pres.addSlide({ masterName: 'RECYGLO_MASTER' });
    s.addText(`${item.disclosureId}: ${item.disclosureTitle}`, { x: 0.5, y: 0.4, w: 9, fontSize: 20, bold: true, color: theme.accent });
    const rows = [
      [
        { text: 'Reporting Requirement', options: { fill: theme.accent, color: 'FFFFFF', bold: true, fontSize: 12, margin: 8 } },
        { text: 'Provided Response', options: { fill: theme.accent, color: 'FFFFFF', bold: true, fontSize: 12, margin: 8 } },
      ],
      [
        {
          text: [
            { text: `Requirement ${item.questionLabel}\n\n`, options: { bold: true, fontSize: 11, color: theme.title } },
            { text: item.questionTitle, options: { fontSize: 10, color: theme.text } },
            { text: item.subQuestion ? `\n\n(Breakdown: ${item.subQuestion.replace(/\\n/g, ', ')})` : '', options: { fontSize: 9, italic: true, color: theme.subtext } },
          ],
          options: { fill: theme.boxBg, valign: 'top', margin: 12 },
        },
        { text: item.answer, options: { fontSize: 11, color: theme.text, valign: 'top', margin: 12, lineSpacing: 18 } },
      ],
    ];
    s.addTable(rows, { x: 0.5, y: 1.1, w: 9, border: { pt: 0.5, color: 'CBD5E1' }, colW: [3.2, 5.8], autoPage: true });
  });

  return pres;
};
