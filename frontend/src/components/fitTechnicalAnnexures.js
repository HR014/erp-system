const fitSteps = [
  { font: '12px', padding: '4px' },
  { font: '11.5px', padding: '3.5px' },
  { font: '11px', padding: '3px' },
  { font: '10.5px', padding: '2.5px' },
  { font: '10px', padding: '1.5px' },
  { font: '10px', padding: '1.5px', image: '72mm' },
  { font: '10px', padding: '1.5px', image: '60mm' },
  { font: '10px', padding: '1.5px', image: '48mm' },
  { font: '10px', padding: '1.5px', image: '38mm' }
];

function applyFit(page, step) {
  const properties = {
    '--technical-fit-font': step?.font,
    '--technical-fit-padding': step?.padding,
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
    const pageLimit = 274 * 96 / 25.4;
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
