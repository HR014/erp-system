const fitSteps = [
  { font: '11.5px', padding: '3.5px', line: '1.3' },
  { font: '11px', padding: '3px', line: '1.25' },
  { font: '10.5px', padding: '2.5px', line: '1.22' },
  { font: '10px', padding: '2px', line: '1.2' },
  { font: '10px', padding: '1.5px', line: '1.18', image: '68mm' },
  { font: '9.5px', padding: '1.5px', line: '1.16', image: '56mm' },
  { font: '9.5px', padding: '1px', line: '1.14', image: '44mm' },
  { font: '9px', padding: '1px', line: '1.12', image: '34mm' },
  { font: '8.5px', padding: '1px', line: '1.1', image: '28mm' }
];

function applyFit(page, step) {
  const properties = {
    '--technical-fit-font': step?.font,
    '--technical-fit-padding': step?.padding,
    '--technical-fit-line': step?.line,
    '--technical-fit-image': step?.image
  };
  for (const [name, value] of Object.entries(properties)) {
    if (value) page.style.setProperty(name, value);
    else page.style.removeProperty(name);
  }
}

export function fitTechnicalAnnexures(source, target = source) {
  const measurement = source.cloneNode(true);
  measurement.classList.add('quotation-pdf', 'quotation-measure');
  const sourceImages = source.querySelectorAll('img');
  measurement.querySelectorAll('img').forEach((image, index) => {
    const original = sourceImages[index];
    if (original.naturalWidth && original.naturalHeight) {
      image.style.aspectRatio = original.naturalWidth + ' / ' + original.naturalHeight;
    }
  });

  document.body.append(measurement);
  try {
    const targetPages = target.querySelectorAll('.print-tech-page');
    const pageLimit = 272 * 96 / 25.4;
    measurement.querySelectorAll('.print-tech-page').forEach((page, index) => {
      let fit = null;
      applyFit(page, fit);
      for (const step of fitSteps) {
        if (page.getBoundingClientRect().height <= pageLimit) break;
        fit = step;
        applyFit(page, fit);
      }
      if (targetPages[index]) applyFit(targetPages[index], fit);
    });
  } finally {
    measurement.remove();
  }
}
