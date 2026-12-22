/** Reads the text on a photo inside the browser (Tesseract). The photo is never uploaded. */
async function shrink(file: File, max = 1800): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That file could not be opened as a photo.')); i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height)); if (k === 1) return file;
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/jpeg', 0.92));
  } finally { URL.revokeObjectURL(url); }
}
export async function readPhoto(file: File, onStep: (text: string, done: number) => void): Promise<string> {
  onStep('Getting the photo ready', 0); const blob = await shrink(file);
  onStep('Loading the text reader (first time only)', 0); const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, { logger: (m: { status?: string; progress?: number }) => { if (m.status === 'recognizing text') onStep('Reading the label', m.progress ?? 0); } });
  try { return ((await worker.recognize(blob)).data.text ?? '').trim(); } finally { await worker.terminate(); }
}
