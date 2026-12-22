const techFitSteps = [
  { font: '11.5px', padding: '3.5px', line: '1.3' },
  { font: '11px', padding: '3px', line: '1.25' },
  { font: '10.5px', padding: '2.5px', line: '1.22' },
  { font: '10px', padding: '2px', line: '1.2' },
  { font: '10px', padding: '1.5px', line: '1.18', image: '68mm' },
  { font: '9.5px', padding: '1.5px', line: '1.16', image: '56mm' },
  { font: '9.5px', padding: '1px', line: '1.14', image: '44mm' },
  { font: '9px', padding: '1px', line: '1.12', image: '34mm' },
  { font: '8.5px', padding: '1px', line: '1.1', image: '28mm' },
  { font: '8.5px', padding: '0.8px', line: '1.08', image: '22mm' },
  { font: '8px', padding: '0.5px', line: '1.05', image: '18mm', zoom: '0.96' },
  { font: '8px', padding: '0.5px', line: '1.05', image: '16mm', zoom: '0.91' },
  { font: '7.5px', padding: '0.4px', line: '1.02', image: '14mm', zoom: '0.86' },
];

const commercialFitSteps = [
  { font: '11.5px', padding: '3.5px', line: '1.28' },
  { font: '11px', padding: '3px', line: '1.24' },
  { font: '10.5px', padding: '2.5px', line: '1.2' },
  { font: '10px', padding: '2px', line: '1.16' },
  { font: '9.5px', padding: '1.5px', line: '1.14' },
  { font: '9px', padding: '1px', line: '1.1', zoom: '0.95' },
  { font: '8.5px', padding: '1px', line: '1.08', zoom: '0.90' },
  { font: '8.5px', padding: '1px', line: '1.06', zoom: '0.85' },
];

const generalFitSteps = [
  { zoom: '0.96' },
  { zoom: '0.92' },
  { zoom: '0.88' },
  { zoom: '0.84' },
];

function applyFit(page, step, prefix = 'technical') {
  const properties = {
    [`--${prefix}-fit-font`]: step?.font,
    [`--${prefix}-fit-padding`]: step?.padding,
    [`--${prefix}-fit-line`]: step?.line,
    ...(prefix === 'technical' ? { '--technical-fit-image': step?.image } : {}),
  };
  for (const [name, value] of Object.entries(properties)) {
    if (value) page.style.setProperty(name, value);
    else page.style.removeProperty(name);
  }
  if (step?.zoom) page.style.zoom = step.zoom;
  else page.style.removeProperty('zoom');
}

export function fitTechnicalAnnexures(source, target = source) {
  const measurement = source.cloneNode(true);
  measurement.classList.add('quotation-pdf', 'quotation-measure');
  measurement.querySelectorAll('.no-print, .quotation-page-num').forEach((el) => el.remove());
  const sourceImages = source.querySelectorAll('img');
  measurement.querySelectorAll('img').forEach((image, index) => {
    const original = sourceImages[index];
    if (original && original.naturalWidth && original.naturalHeight) {
      image.style.aspectRatio = original.naturalWidth + ' / ' + original.naturalHeight;
    }
  });

  document.body.append(measurement);
  try {
    const pageLimit = (252 * 96) / 25.4;
    const fitGroup = (selector, steps, prefix) => {
      const targetPages = target.querySelectorAll(selector);
      measurement.querySelectorAll(selector).forEach((page, index) => {
        let fit = null;
        applyFit(page, fit, prefix);
        for (const step of steps) {
          if (page.getBoundingClientRect().height <= pageLimit) break;
          fit = step;
          applyFit(page, fit, prefix);
        }
        if (targetPages[index]) applyFit(targetPages[index], fit, prefix);
      });
    };
    fitGroup('.print-tech-page', techFitSteps, 'technical');
    fitGroup('.print-commercial-page', commercialFitSteps, 'commercial');
    fitGroup('.print-terms-page', generalFitSteps, 'general');
    fitGroup('.print-main-offer-page', generalFitSteps, 'general');
  } finally {
    measurement.remove();
  }
}
