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
      <label className="block text-sm font-medium text-slate-200">
        Item Photograph <span className="text-xs font-normal text-slate-400">(JPG, PNG, WEBP · max 5 MB)</span>
      </label>

      {previewUrl ? (
        <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-700 bg-[#111827]">
          <img
            src={previewUrl}
            alt="Selected item preview"
            className="h-52 w-full object-contain bg-slate-950/60"
          />
          <div className="flex items-center justify-between border-t border-slate-800 px-3 py-2 text-xs text-slate-300">
            <span className="truncate">{file?.name}</span>
            <button
              type="button"
              onClick={clearFile}
              className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2.5 py-1 font-medium text-rose-200 hover:bg-rose-500/25"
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
          className="mt-2 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#111827]/70 px-6 py-8 text-center transition hover:border-[#22D3EE]/60 hover:bg-[#111827]"
        >
          <ImagePlus className="h-8 w-8 text-[#22D3EE]" />
          <span className="mt-2 text-sm font-medium text-slate-200">Tap to upload an item photo</span>
          <span className="mt-1 text-xs text-slate-400">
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
      {error && <p className="mt-1.5 text-xs text-rose-300">{error}</p>}
    </div>
  );
}
