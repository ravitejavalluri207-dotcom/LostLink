import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';

export default function ImageUpload({ file, onChange }) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState(null);

  const handleFile = (selected) => {
    setError(null);
    if (!selected) {
      setPreviewUrl(null);
      onChange(null);
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(selected.type)) {
      setError('Please upload a JPG, PNG, or WEBP image.');
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(selected);
    onChange(selected);
  };

  const clearFile = () => {
    if (inputRef.current) inputRef.current.value = '';
    setPreviewUrl(null);
    setError(null);
    onChange(null);
  };

  return (
    <div>
      <label className="block text-sm font-semibold text-slate-800">
        Item Photograph <span className="text-xs font-normal text-slate-500">(JPG, PNG, WEBP · max 5 MB)</span>
      </label>

      {previewUrl ? (
        <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={previewUrl}
            alt="Selected item preview"
            className="h-52 w-full bg-slate-100 object-contain"
          />
          <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
            <span className="truncate">{file?.name}</span>
            <button
              type="button"
              onClick={clearFile}
              className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-100"
            >
              <X className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-2 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition hover:border-blue-400 hover:bg-blue-50/40"
        >
          <ImagePlus className="h-8 w-8 text-blue-700" />
          <span className="mt-2 text-sm font-semibold text-slate-800">Tap to upload an item photo</span>
          <span className="mt-1 text-xs text-slate-500">
            Clear photos help identify matching items faster
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => handleFile(e.target.files?.[0] || null)}
        className="hidden"
      />
      {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
