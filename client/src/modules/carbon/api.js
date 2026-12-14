import axios from 'axios';

const BASE = `${import.meta.env.VITE_API_URL}/api/carbon`;

export const carbonApi = {
  status: () => axios.get(`${BASE}/status`).then((r) => r.data),
  factors: () => axios.get(`${BASE}/factors`).then((r) => r.data),
  sites: () => axios.get(`${BASE}/sites`).then((r) => r.data),
  createSite: (body) => axios.post(`${BASE}/sites`, body).then((r) => r.data),
  updateSite: (id, body) => axios.patch(`${BASE}/sites/${id}`, body).then((r) => r.data),
  deleteSite: (id) => axios.delete(`${BASE}/sites/${id}`).then((r) => r.data),
  inventories: () => axios.get(`${BASE}/inventories`).then((r) => r.data),
  createInventory: (body) => axios.post(`${BASE}/inventories`, body).then((r) => r.data),
  inventory: (id) => axios.get(`${BASE}/inventories/${id}`).then((r) => r.data),
  updateInventory: (id, body) => axios.patch(`${BASE}/inventories/${id}`, body).then((r) => r.data),
  lock: (id) => axios.post(`${BASE}/inventories/${id}/lock`).then((r) => r.data),
  unlock: (id, reason) => axios.post(`${BASE}/inventories/${id}/unlock`, { reason }).then((r) => r.data),
  meta: () => axios.get(`${BASE}/meta`).then((r) => r.data),
  entities: () => axios.get(`${BASE}/entities`).then((r) => r.data),
  createEntity: (body) => axios.post(`${BASE}/entities`, body).then((r) => r.data),
  updateEntity: (id, body) => axios.patch(`${BASE}/entities/${id}`, body).then((r) => r.data),
  deleteEntity: (id) => axios.delete(`${BASE}/entities/${id}`).then((r) => r.data),
  saveScreening: (id, body) => axios.put(`${BASE}/inventories/${id}/screening`, body).then((r) => r.data),
  checks: (id) => axios.get(`${BASE}/inventories/${id}/checks`).then((r) => r.data),
  gapFill: (id, body) => axios.post(`${BASE}/inventories/${id}/gap-fill`, body).then((r) => r.data),
  importRows: (id, rows) => axios.post(`${BASE}/inventories/${id}/activities/import`, { rows }).then((r) => r.data),
  changes: (id) => axios.get(`${BASE}/inventories/${id}/changes`).then((r) => r.data),
  gri305: (id) => axios.get(`${BASE}/inventories/${id}/gri305`).then((r) => r.data),
  activities: (id) => axios.get(`${BASE}/inventories/${id}/activities`).then((r) => r.data),
  createActivity: (id, body) => axios.post(`${BASE}/inventories/${id}/activities`, body).then((r) => r.data),
  updateActivity: (actId, body) => axios.patch(`${BASE}/activities/${actId}`, body).then((r) => r.data),
  deleteActivity: (actId) => axios.delete(`${BASE}/activities/${actId}`).then((r) => r.data),
  evidenceUploadUrl: (fileType) => axios.get(`${BASE}/evidence-upload-url`, { params: { fileType } }).then((r) => r.data),
};

export const errMsg = (err, fallback) => err?.response?.data?.error || fallback;

// tCO2e with sensible precision
export const fmtT = (kg, dp) => {
  const t = (kg || 0) / 1000;
  const d = dp ?? (Math.abs(t) >= 100 ? 0 : Math.abs(t) >= 10 ? 1 : 2);
  return t.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
};

export const SOURCE_TYPES = ['stationary_fuel', 'mobile_fuel', 'refrigerant', 'electricity'];
export const SITE_TYPES = ['office', 'factory', 'warehouse', 'retail', 'fleet_depot', 'other'];
export const BOUNDARIES = ['operational_control', 'financial_control', 'equity_share'];
export const COUNTRIES = [['TH', 'Thailand'], ['MM', 'Myanmar'], ['VN', 'Vietnam'], ['MY', 'Malaysia'], ['SG', 'Singapore'], ['ID', 'Indonesia'], ['PH', 'Philippines'], ['KH', 'Cambodia'], ['LA', 'Laos'], ['KR', 'South Korea']];

// Upload straight to Cloud Storage with fetch (not axios: no login token sent to Google).
export const uploadEvidence = async (file) => {
  const { uploadUrl, publicUrl } = await carbonApi.evidenceUploadUrl(file.type);
  const put = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
  if (!put.ok) throw new Error(`Upload failed (${put.status})`);
  return publicUrl;
};
