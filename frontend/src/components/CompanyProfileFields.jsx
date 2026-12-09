import CompanyBrandingFields from './CompanyBrandingFields';

const fields = [
  { key: 'name', label: 'Company name', required: true },
  { key: 'city', label: 'City' },
  { key: 'email', label: 'Company email', type: 'email' },
  { key: 'phone', label: 'Company phone', type: 'tel' }
];

export default function CompanyProfileFields({ profile, onChange, newCompany = false }) {
  return (
    <>
      <label className="form-group">
        Company code
        <input className="input-field" value={profile.code || ''} readOnly={!newCompany}
          required={newCompany} maxLength={255} onChange={(event) => onChange({ code: event.target.value })} />
      </label>
      <div className="form-row-2">
        {fields.map(({ key, label, required, type }) => (
          <label className="form-group" key={key}>
            {label}
            <input className="input-field" type={type || 'text'} required={required}
              maxLength={255} value={profile[key] || ''}
              onChange={(event) => onChange({ [key]: event.target.value })} />
          </label>
        ))}
      </div>
      <label className="form-group">
        Office address
        <textarea className="input-field" rows={3} maxLength={1000} value={profile.address || ''}
          onChange={(event) => onChange({ address: event.target.value })} />
      </label>
      <CompanyBrandingFields profile={profile} onChange={onChange} />
    </>
  );
}
