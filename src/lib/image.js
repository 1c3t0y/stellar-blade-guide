/** Opens an image file: URL, size and a tiny gray thumbnail (16 x 16) that identifies it. null if it can't be read. */
export async function readImage(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const g = c.getContext('2d');
    // In two steps: shrinking a large picture straight to 16 px only looks at a few of its pixels.
    const m = document.createElement('canvas');
    m.width = m.height = 256;
    const mg = m.getContext('2d');
    mg.imageSmoothingQuality = g.imageSmoothingQuality = 'high';
    mg.drawImage(img, 0, 0, 256, 256);
    g.drawImage(m, 0, 0, 16, 16);
    const d = g.getImageData(0, 0, 16, 16).data;
    let huella = '';
    for (let i = 0; i < d.length; i += 4) huella += Math.round((d[i] + d[i + 1] + d[i + 2]) / 3).toString(16).padStart(2, '0');
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('no size');
    return { url, w: img.naturalWidth, h: img.naturalHeight, huella };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}
