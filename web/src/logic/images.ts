/* 画像の下ごしらえ(申請の参考画像を縮める・バイクの図を PNG にする) */

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('画像を読み込めませんでした'));
    img.src = src;
  });

/** 写真を長い辺 max px までに縮めて、JPEG の data URL にする(送る量を減らす) */
export async function shrinkImage(file: File, max = 1280): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** バイクの図(800×440 の SVG の中身)を、白い背景の PNG の data URL にする(AI に見せる) */
export async function svgToPng(inner: string): Promise<string> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 440" width="800" height="440"><rect width="800" height="440" fill="#ffffff"/>${inner}</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 440;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** いくつかの図を縦に並べた1枚の PNG(claude.ai に添付するとき、1枚で済むように) */
export async function sheetPng(items: { label: string; inner: string }[]): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 440 * items.length;
  const ctx = canvas.getContext('2d')!;
  for (const [i, it] of items.entries()) {
    const img = await loadImage(await svgToPng(it.inner));
    ctx.drawImage(img, 0, 440 * i);
    ctx.fillStyle = '#16202e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(it.label, 16, 440 * i + 30);
    if (i > 0) ctx.fillRect(0, 440 * i, 800, 2);
  }
  return canvas.toDataURL('image/png');
}

/** data URL や URL を、ファイルとして保存させる */
export function download(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * 文字をクリップボードにコピーする。http で開いた画面(ほかの PC から IP アドレスで開いたとき)では
 * navigator.clipboard が使えないので、昔ながらの方法も試す。どちらもだめなら false
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 下の方法を試す */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
