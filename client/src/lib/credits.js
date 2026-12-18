import axios from 'axios';

const API = import.meta.env.VITE_API_URL;
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? String(v[k]) : m));
const n = (x) => Number(x || 0).toLocaleString('en-US');

const save = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const filenameFrom = (header, fallback) => {
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header || '');
  if (star) { try { return decodeURIComponent(star[1]); } catch { /* use plain name */ } }
  const plain = /filename="([^"]+)"/i.exec(header || '');
  return plain ? plain[1] : fallback;
};

// Error bodies come back as Blobs when responseType is 'blob'.
const errorBody = async (err) => {
  const data = err.response?.data;
  if (data instanceof Blob) { try { return JSON.parse(await data.text()); } catch { return {}; } }
  return data || {};
};

// Paid downloads: ask the server for the price, confirm with the user, then the SERVER builds
// the file, charges the credits and returns it (re-downloading an unchanged version is free).
// The browser never builds paid files itself. Returns true when a file was saved.
export const downloadOutput = async ({ refType, refId, format, options, fallbackName, t }) => {
  try {
    const { data: q } = await axios.post(`${API}/api/credits/quote`, { refType, refId, format });
    if (!q.allowed && q.reason !== 'insufficient') {
      window.alert(q.reason === 'rows_over_free_limit' ? fill(t('credits.over_free_rows'), { rows: n(q.includedRows) }) : t('credits.not_in_plan'));
      return false;
    }
    if (!q.allowed) {
      window.dispatchEvent(new CustomEvent('credits-insufficient', { detail: { need: q.cost, balance: q.balance } }));
      return false;
    }
    if (q.cost > 0) {
      const text = fill(t(q.kind === 'report' ? 'credits.confirm_report' : 'credits.confirm_snapshot'), {
        cost: n(q.cost), rows: n(q.rows), balance: n(q.balance), after: n(Math.max(0, q.balance - q.cost)),
      });
      if (!window.confirm(text)) return false;
    }
    const res = await axios.post(`${API}/api/credits/output`, { refType, refId, format, options }, { responseType: 'blob' });
    save(res.data, filenameFrom(res.headers['content-disposition'], fallbackName || `download.${format}`));
    window.dispatchEvent(new Event('billing-updated'));
    return true;
  } catch (err) {
    const body = await errorBody(err);
    if (err.response?.status === 402 && body.code === 'INSUFFICIENT_CREDITS') {
      window.dispatchEvent(new CustomEvent('credits-insufficient', { detail: body }));
    } else {
      window.alert(body.error || t('credits.error'));
    }
    return false;
  }
};
