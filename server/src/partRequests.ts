/* パーツの申請(利用者が送る → 管理者が AI で作って追加する)の読み書き */
import { RE } from '../../web/src/catalog/definition';
import { exec, one, rows, type Conn } from './db';
import { badRequest, notFound } from './errors';
import { parseDataUrl, type ImageType, type RequestInput } from './partAi';

export type RequestStatus = 'OPEN' | 'DONE' | 'REJECTED';

/** 画面に返す形(画像そのものは別の API で返す) */
export interface PartRequest {
  id: number;
  vehicle_code: string;
  vehicle_name: string;
  slot_code: string | null;
  title: string;
  description: string;
  has_image: boolean;
  status: RequestStatus;
  done_slot: string | null;
  done_part: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

/** 1人が同時に出せる受付中の申請の数 */
export const MAX_OPEN = 10;
/** 参考画像の大きさの上限(画面で縮めてから送る) */
export const MAX_IMAGE_BYTES = 1024 * 1024;

const SELECT = `SELECT r.request_id, v.vehicle_code, v.name AS vehicle_name, r.slot_code, r.title, r.description, r.image IS NOT NULL AS has_image,
    r.status, r.done_slot, r.done_part, r.admin_note, r.created_at, r.updated_at
  FROM T_part_requests r JOIN T_vehicles v ON v.vehicle_id = r.vehicle_id`;

interface Row {
  request_id: number;
  vehicle_code: string;
  vehicle_name: string;
  slot_code: string | null;
  title: string;
  description: string;
  has_image: number;
  status: RequestStatus;
  done_slot: string | null;
  done_part: string | null;
  admin_note: string | null;
  created_at: Date;
  updated_at: Date;
}

const toRequest = (r: Row): PartRequest => ({
  id: r.request_id,
  vehicle_code: r.vehicle_code,
  vehicle_name: r.vehicle_name,
  slot_code: r.slot_code,
  title: r.title,
  description: r.description,
  has_image: !!r.has_image,
  status: r.status,
  done_slot: r.done_slot,
  done_part: r.done_part,
  admin_note: r.admin_note,
  created_at: new Date(r.created_at).toISOString(),
  updated_at: new Date(r.updated_at).toISOString(),
});

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** 申請を受け付ける(SCR-利用者「パーツ申請」) */
export async function createRequest(c: Conn, owner: string, body: Record<string, unknown>): Promise<PartRequest> {
  const errors: string[] = [];
  const title = text(body.title);
  const description = text(body.description);
  const slot = text(body.slot_code) || null;
  if (!title || title.length > 50) errors.push('ほしいパーツを1〜50文字で入れてください');
  if (!description || description.length > 1000) errors.push('くわしい説明を1〜1000文字で入れてください');
  if (slot && !RE.code.test(slot)) errors.push('部位の選び方が正しくありません');
  let image: { type: ImageType; bytes: Buffer } | null = null;
  if (body.image !== undefined && body.image !== null && body.image !== '') {
    const d = typeof body.image === 'string' ? parseDataUrl(body.image) : null;
    if (!d) errors.push('参考画像は JPEG・PNG・WebP・GIF にしてください');
    else {
      const bytes = Buffer.from(d.data, 'base64');
      if (bytes.length > MAX_IMAGE_BYTES) errors.push('参考画像が大きすぎます(1MBまで)');
      else image = { type: d.media_type, bytes };
    }
  }
  const v = await one<{ vehicle_id: number }>(c, 'SELECT vehicle_id FROM T_vehicles WHERE vehicle_code = ? AND is_active = 1', [text(body.vehicle_code)]);
  if (!v) errors.push('車両を選んでください');
  if (errors.length) throw badRequest('申請の内容を確かめてください', errors);
  const open = (await one<{ n: number }>(c, "SELECT COUNT(*) AS n FROM T_part_requests WHERE owner_key = ? AND status = 'OPEN'", [owner]))!.n;
  if (open >= MAX_OPEN) throw badRequest(`受付中の申請が${MAX_OPEN}件あります。追加されるか見送られるまで、お待ちください。`);
  const r = await exec(c, 'INSERT INTO T_part_requests (owner_key, vehicle_id, slot_code, title, description, image, image_type) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [owner, v!.vehicle_id, slot, title, description, image?.bytes ?? null, image?.type ?? null]);
  return (await getRequest(c, r.insertId))!;
}

export async function getRequest(c: Conn, id: number): Promise<PartRequest | undefined> {
  const r = await one<Row>(c, `${SELECT} WHERE r.request_id = ?`, [id]);
  return r && toRequest(r);
}

export async function listOwnRequests(c: Conn, owner: string): Promise<PartRequest[]> {
  return (await rows<Row>(c, `${SELECT} WHERE r.owner_key = ? ORDER BY r.created_at DESC, r.request_id DESC LIMIT 50`, [owner])).map(toRequest);
}

/** 管理者向けの一覧。受付中を古い順(届いた順)に先に出す */
export async function listRequests(c: Conn, status?: string): Promise<PartRequest[]> {
  const where = status === 'OPEN' || status === 'DONE' || status === 'REJECTED' ? 'WHERE r.status = ?' : '';
  return (await rows<Row>(c, `${SELECT} ${where} ORDER BY r.status = 'OPEN' DESC, CASE WHEN r.status = 'OPEN' THEN r.created_at END ASC, r.updated_at DESC LIMIT 200`, where ? [status] : [])).map(toRequest);
}

export async function requestImage(c: Conn, id: number): Promise<{ type: ImageType; bytes: Buffer } | undefined> {
  const r = await one<{ image: Buffer | null; image_type: ImageType | null }>(c, 'SELECT image, image_type FROM T_part_requests WHERE request_id = ?', [id]);
  return r?.image && r.image_type ? { type: r.image_type, bytes: r.image } : undefined;
}

/** AI に渡す申請の中身 */
export async function requestInput(c: Conn, id: number): Promise<{ request: PartRequest; input: RequestInput }> {
  const request = await getRequest(c, id);
  if (!request) throw notFound('申請が見つかりません');
  const img = request.has_image ? await requestImage(c, id) : undefined;
  return {
    request,
    input: {
      title: request.title,
      description: request.description,
      slot_code: request.slot_code,
      image: img ? { media_type: img.type, data: img.bytes.toString('base64') } : null,
    },
  };
}

/** 見送る・受付に戻す */
export async function updateRequest(c: Conn, id: number, body: Record<string, unknown>): Promise<PartRequest> {
  const status = body.status;
  if (status !== 'OPEN' && status !== 'REJECTED') throw badRequest('状態は OPEN か REJECTED にしてください');
  const note = text(body.admin_note);
  if (note.length > 200) throw badRequest('ひとことは200文字以内にしてください');
  if (!(await getRequest(c, id))) throw notFound('申請が見つかりません');
  await exec(c, 'UPDATE T_part_requests SET status = ?, admin_note = ?, done_slot = NULL, done_part = NULL WHERE request_id = ?', [status, note || null, id]);
  return (await getRequest(c, id))!;
}

/** パーツを追加したら、申請を「追加済み」にする */
export async function markDone(c: Conn, id: number, vehicleCode: string, slot: string, part: string, note: string | null) {
  const r = await getRequest(c, id);
  if (!r) throw notFound('申請が見つかりません');
  if (r.vehicle_code !== vehicleCode) throw badRequest(`この申請は ${r.vehicle_code} の申請です`);
  await exec(c, "UPDATE T_part_requests SET status = 'DONE', done_slot = ?, done_part = ?, admin_note = ? WHERE request_id = ?", [slot, part, note, id]);
}
