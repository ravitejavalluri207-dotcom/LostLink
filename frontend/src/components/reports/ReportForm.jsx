import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, MapPin, Send } from 'lucide-react';
import ImageUpload from './ImageUpload';
import LocationMap from './LocationMap';
import { createReport } from '../../services/api';

const CATEGORIES = [
  'Backpack / Bag',
  'Bottle / Tumbler',
  'Electronics',
  'Wallet / Purse',
  'Keys / Access Card',
  'ID / Documents',
  'Eyewear',
  'Clothing / Accessories',
  'Other',
];

const LOCATION_PRESETS = [
  { label: 'Central Campus Library', locationType: 'campus', orgId: 'campus-main', lat: 17.4461, lng: 78.3502 },
  { label: 'Engineering Block B', locationType: 'campus', orgId: 'campus-main', lat: 17.4455, lng: 78.3489 },
  { label: 'Exhibition Plaza Main Stage', locationType: 'public', orgId: 'public-metro-hub', lat: 17.4325, lng: 78.3872 },
  { label: 'Transit Gate 3 Food Court', locationType: 'public', orgId: 'public-metro-hub', lat: 17.4331, lng: 78.3881 },
];

function defaultLocalDatetime() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export default function ReportForm({ type = 'lost' }) {
  const navigate = useNavigate();
  const isFound = type === 'found';

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [publicDescription, setPublicDescription] = useState('');
  const [privateDetails, setPrivateDetails] = useState('');
  const [locationType, setLocationType] = useState('campus');
  const [organisationId, setOrganisationId] = useState('campus-main');
  const [venueName, setVenueName] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [occurredAt, setOccurredAt] = useState(defaultLocalDatetime());
  const [imageFile, setImageFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [createdReport, setCreatedReport] = useState(null);

  const applyPreset = (preset) => {
    setLocationType(preset.locationType);
    setOrganisationId(preset.orgId);
    setVenueName(preset.label);
    setLat(String(preset.lat));
    setLng(String(preset.lng));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3 || publicDescription.trim().length < 5 || venueName.trim().length < 2) {
      setError('Please fill in a clear title, public description, and venue/location name.');
      return;
    }

    const formData = new FormData();
    formData.append('category', category);
    formData.append('title', title.trim());
    formData.append('publicDescription', publicDescription.trim());
    formData.append('locationType', locationType);
    formData.append('organisationId', organisationId);
    formData.append('venueName', venueName.trim());
    formData.append('occurredAt', new Date(occurredAt).toISOString());
    if (privateDetails.trim()) {
      formData.append('privateDetails', privateDetails.trim());
    }
    if (lat !== '' && lng !== '') {
      formData.append('lat', lat);
      formData.append('lng', lng);
    }
    if (imageFile) {
      formData.append('image', imageFile);
    }

    setSubmitting(true);
    try {
      const result = await createReport(type, formData);
      setCreatedReport(result);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdReport) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="mt-4 text-2xl font-bold text-slate-900">
          {isFound ? 'Found Report Saved' : 'Lost Report Saved'}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Report <code className="rounded bg-slate-100 px-1.5 py-0.5 text-blue-700">{createdReport.reportId}</code> is now active.
          Private verification details remain hidden from public listings.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/reports/${createdReport.reportId}`)}
            className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            View Report
          </button>
          <button
            type="button"
            onClick={() => navigate('/my-reports')}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Go to My Reports
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-slate-800">Item Title</label>
          <input
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isFound ? 'e.g., Dark Blue Backpack Found at Library' : 'e.g., Navy Blue Laptop Backpack'}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-800">
          Public Description{' '}
          <span className="text-xs font-normal text-slate-500">
            (Visible in public listings — omit serial numbers, PINs, or private marks)
          </span>
        </label>
        <textarea
          rows={3}
          required
          minLength={5}
          maxLength={1000}
          value={publicDescription}
          onChange={(e) => setPublicDescription(e.target.value)}
          placeholder="Describe general appearance, colour, brand, or broad condition without revealing secret verification marks."
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Lock className="h-4 w-4 text-blue-700" />
          <span>
            Private Verification Details{' '}
            <span className="text-xs font-normal text-slate-600">
              {isFound ? '(Recommended — kept hidden from public browse)' : '(Optional secret details you can confirm)'}
            </span>
          </span>
        </label>
        <textarea
          rows={2}
          maxLength={1000}
          value={privateDetails}
          onChange={(e) => setPrivateDetails(e.target.value)}
          placeholder="e.g., Unique sticker inside lid, initials on inner tag, contents inside pocket."
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none"
        />
      </div>

      <ImageUpload file={imageFile} onChange={setImageFile} />

      <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <MapPin className="h-4 w-4 text-teal-700" />
            Location Context
          </span>
          <div className="flex flex-wrap gap-1.5">
            {LOCATION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Area Type</label>
            <select
              value={locationType}
              onChange={(e) => {
                const nextType = e.target.value;
                setLocationType(nextType);
                setOrganisationId(nextType === 'campus' ? 'campus-main' : 'public-metro-hub');
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="campus">College Campus</option>
              <option value="public">Public Place / Event</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">Venue / Building Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              placeholder="e.g., Central Library 2nd Floor or Transit Gate 3"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Date &amp; Time</label>
            <input
              type="datetime-local"
              required
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Latitude (optional)</label>
            <input
              type="number"
              step="any"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="17.4461"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Longitude (optional)</label>
            <input
              type="number"
              step="any"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="78.3502"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <LocationMap
          lat={lat}
          lng={lng}
          onSelect={(nextLat, nextLng) => {
            setLat(nextLat);
            setLng(nextLng);
          }}
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60 sm:w-auto"
        >
          <Send className="h-4 w-4" />
          <span>{submitting ? 'Submitting Report…' : isFound ? 'Submit Found Report' : 'Submit Lost Report'}</span>
        </button>
      </div>
    </form>
  );
}
