// Entry for the server-side file builders (bundled by scripts/build-renderers.mjs into
// server/src/renderers/renderers.cjs). The server builds every paid output itself, so a
// file is only ever produced after its credits are charged.
import './serverFontDir';
import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import ReportPDFDocument from '@/components/layout/ReportPDFDocument';
import InventoryReportPDF from '@/modules/carbon/InventoryReportPDF';
import { carbonT } from '@/modules/carbon/i18n';
import { buildReportPptx, sortedResponses } from './reportPptx';
import { carbonWorkbook, surveyWorkbook, dataHubWorkbook, writeXlsx } from './workbooks';

export const renderReportPdf = ({ report, disclosureMap }) =>
  renderToBuffer(<ReportPDFDocument report={report} expectedDisclosures={sortedResponses(report)} disclosureMap={disclosureMap} />);

export const renderReportPptx = ({ report, disclosureMap, audience, pptxLayout }) =>
  buildReportPptx({ report, disclosureMap, audience, pptxLayout }).write({ outputType: 'nodebuffer' });

export const renderCarbonPdf = ({ lang, companyName, inventory, sites, entities, checks }) =>
  renderToBuffer(<InventoryReportPDF lang={lang} companyName={companyName} inventory={inventory} summary={inventory.summary} sites={sites} entities={entities} checks={checks} />);

export const renderCarbonXlsx = (data) => writeXlsx(carbonWorkbook({ ...data, t: carbonT(data.lang || 'en') }));
export const renderSurveyXlsx = (data) => writeXlsx(surveyWorkbook(data));
export const renderDataHubXlsx = (data) => writeXlsx(dataHubWorkbook(data));
