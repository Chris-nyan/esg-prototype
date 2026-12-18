import axios from 'axios';

const API = import.meta.env.VITE_API_URL;
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? String(v[k]) : m));
const n = (x) => Number(x || 0).toLocaleString('en-US');

// Ask the server what an output costs, confirm with the user, charge, then let the caller render
// the file. Re-downloading an unchanged version is free (no prompt). Returns true to proceed.
// 402 (not enough credits) is announced globally by the axios interceptor in App.jsx.
export const chargeForOutput = async ({ refType, refId, format, t }) => {
  try {
    const { data: q } = await axios.post(`${API}/api/credits/quote`, { refType, refId, format });
    if (!q.allowed && q.reason !== 'insufficient') {
      window.alert(q.reason === 'rows_over_free_limit' ? fill(t('credits.over_free_rows'), { rows: n(q.includedRows) }) : t('credits.not_in_plan'));
      return false;
    }
    if (q.cost > 0) {
      const text = fill(t(q.kind === 'report' ? 'credits.confirm_report' : 'credits.confirm_snapshot'), {
        cost: n(q.cost), rows: n(q.rows), balance: n(q.balance), after: n(Math.max(0, q.balance - q.cost)),
      });
      if (!window.confirm(text)) return false;
    }
    await axios.post(`${API}/api/credits/charge`, { refType, refId, format });
    window.dispatchEvent(new Event('billing-updated'));
    return true;
  } catch (err) {
    if (err.response?.status !== 402) window.alert(err.response?.data?.error || t('credits.error'));
    return false;
  }
};
