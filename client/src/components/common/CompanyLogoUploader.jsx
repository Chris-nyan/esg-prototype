import React, { useRef, useState } from 'react';
import axios from 'axios';
import { ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = import.meta.env.VITE_API_URL;
const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];

// Upload / replace / remove a company logo (shown in the client sidebar).
// basePath: '/api/company' (company admin, own company) or '/api/admin/companies/<id>' (super admin).
const CompanyLogoUploader = ({ basePath, logoUrl, onChange, labels = {} }) => {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const L = {
    title: 'Company logo',
    hint: 'Shown in the sidebar for everyone in this company. PNG, JPG, SVG or WebP, up to 2 MB. A wide logo on a transparent background works best.',
    upload: 'Upload logo',
    replace: 'Replace',
    remove: 'Remove',
    tooBig: 'The file is larger than 2 MB.',
    badType: 'Please choose a PNG, JPG, SVG or WebP image.',
    failed: 'Upload failed. Please try again.',
    ...labels,
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!TYPES.includes(file.type)) return setError(L.badType);
    if (file.size > MAX_BYTES) return setError(L.tooBig);

    setBusy(true);
    setError('');
    try {
      const { data } = await axios.get(`${API}${basePath}/logo-upload-url`, { params: { fileType: file.type } });
      // Direct upload to Cloud Storage. fetch (not axios) so the global interceptor doesn't add our
      // Bearer token — the signed URL is the credential and GCS rejects a second Authorization.
      const put = await fetch(data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
      if (!put.ok) throw new Error(`Storage upload failed (${put.status})`);
      const saved = await axios.patch(`${API}${basePath}/logo`, { logoUrl: data.publicUrl });
      onChange?.(saved.data.logoUrl);
    } catch (err) {
      setError(err.response?.data?.error || L.failed);
    } finally {
      setBusy(false);
    }
  };

  const removeLogo = async () => {
    setBusy(true);
    setError('');
    try {
      await axios.patch(`${API}${basePath}/logo`, { logoUrl: null });
      onChange?.(null);
    } catch (err) {
      setError(err.response?.data?.error || L.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-5">
      <div className="h-20 w-48 shrink-0 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-3">
        {logoUrl
          ? <img src={logoUrl} alt="Company logo" className="max-h-full max-w-full object-contain" />
          : <ImageIcon className="h-8 w-8 text-slate-300 dark:text-slate-600" />}
      </div>
      <div className="flex-1 space-y-2">
        <p className="font-semibold text-slate-900 dark:text-slate-100">{L.title}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">{L.hint}</p>
        <div className="flex gap-2 pt-1">
          <input ref={inputRef} type="file" accept={TYPES.join(',')} className="hidden" onChange={handleFile} />
          <Button type="button" size="sm" className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white" disabled={busy} onClick={() => inputRef.current?.click()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
            {logoUrl ? L.replace : L.upload}
          </Button>
          {logoUrl && (
            <Button type="button" size="sm" variant="outline" className="rounded-lg" disabled={busy} onClick={removeLogo}>
              <Trash2 className="h-4 w-4 mr-2" />{L.remove}
            </Button>
          )}
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
    </div>
  );
};

export default CompanyLogoUploader;
