import { useState } from 'react';

const brandingFields = [
  { key: 'website', label: 'Website', maxLength: 255 },
  { key: 'taxRegistration', label: 'Tax or business registration number', maxLength: 255 },
  { key: 'introduction', label: 'Company introduction', maxLength: 3000, rows: 5 }
];

const contactFields = [
  { key: 'address', label: 'Office address', maxLength: 1000, rows: 2 },
  { key: 'email', label: 'Company email', maxLength: 255, type: 'email' },
  { key: 'phone', label: 'Company phone', maxLength: 255, type: 'tel' }
];

export default function CompanyBrandingFields({ profile, onChange, includeContact = false }) {
  const [imageError, setImageError] = useState('');

  function selectLetterhead(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImageError('');

    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 320000) {
      setImageError('Choose a PNG or JPEG image up to 320 KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => onChange({ letterhead: reader.result });
    reader.onerror = () => setImageError('The letterhead image could not be read.');
    reader.readAsDataURL(file);
  }

  return (
    <details className="form-group" open={!includeContact || undefined}>
      <summary>Quotation branding (optional)</summary>
      <p>Upload your letterhead and add company details for quotations. The template uses a text letterhead and a sample introduction until you supply your own.</p>
      {[...(includeContact ? contactFields : []), ...brandingFields].map(({ key, label, maxLength, rows, type }) => {
        const props = {
          className: 'input-field',
          maxLength,
          value: profile[key] || '',
          onChange: (event) => onChange({ [key]: event.target.value })
        };
        return (
          <label className="form-group" key={key}>
            {label}
            {rows ? <textarea {...props} rows={rows} /> : <input {...props} type={type || 'text'} />}
          </label>
        );
      })}
      <label className="form-group">
        Letterhead image (PNG or JPEG, up to 320 KB)
        <input type="file" className="input-field" accept="image/png,image/jpeg" onChange={selectLetterhead} />
      </label>
      {imageError && <p role="alert">{imageError}</p>}
      {profile.letterhead && (
        <div className="form-group">
          <img src={profile.letterhead} alt="Current company letterhead" style={{ display: 'block', maxWidth: '100%', maxHeight: 100, objectFit: 'contain' }} />
          <button type="button" className="btn-secondary" onClick={() => onChange({ letterhead: '' })}>
            Remove Letterhead
          </button>
        </div>
      )}
    </details>
  );
}
