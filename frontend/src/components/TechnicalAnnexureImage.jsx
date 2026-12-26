import { useRef, useState } from 'react';

export default function TechnicalAnnexureImage({ src, onChange, reference = '' }) {
  const latest = useRef(0);
  const [error, setError] = useState('');

  async function attach(file) {
    if (!file) return;
    const request = ++latest.current;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      return;
    }

    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      if (request === latest.current) onChange(canvas.toDataURL('image/jpeg', 0.84));
    } catch {
      if (request === latest.current) setError('Could not read this image. Try a PNG or JPEG.');
    } finally {
      bitmap?.close();
    }
  }

  return (
    <div className="annexure-image-input" tabIndex={0} aria-label="Technical annexure image drop and paste area"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        attach(event.dataTransfer.files[0]);
      }}
      onPaste={(event) => {
        const image = Array.from(event.clipboardData.files).find((file) => file.type.startsWith('image/'));
        if (image) {
          event.preventDefault();
          attach(image);
        }
      }}>
      {reference && src !== reference && (
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
          <img src={reference} alt="Hoist reference" style={{ width: '60px', height: '72px', objectFit: 'contain', background: '#fff', borderRadius: '6px' }} />
          <button type="button" className="btn-secondary" onClick={() => {
            latest.current++;
            setError('');
            onChange(reference);
          }}>{src ? 'Use Hoist Image Instead' : 'Keep Hoist Image'}</button>
        </div>
      )}
      <label className="form-label">
        Image below this technical sheet
        <input className="input-field" type="file" accept="image/*" onChange={(event) => {
          attach(event.target.files[0]);
          event.target.value = '';
        }} />
      </label>
      <small>Drop an image or click here and paste a screenshot.</small>
      {error && <div role="alert">{error}</div>}
      {src && (
        <div>
          <img className="annexure-image-thumbnail" src={src} alt="Attached technical annexure" />
          <button type="button" className="btn-secondary" onClick={() => {
            latest.current++;
            setError('');
            onChange('');
          }}>Remove Image</button>
        </div>
      )}
    </div>
  );
}
