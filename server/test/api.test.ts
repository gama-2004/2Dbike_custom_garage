/*
 * API の結合テスト。本物の MySQL にテスト用のデータベース(<DB_NAME>_test)を作り直して使う。
 * MySQL につながらないときは飛ばす。
 */
import bcrypt from 'bcryptjs';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { CatalogJson, PartDefinition } from '../../web/src/catalog/definition';
import { BUILTIN, buildVehicle } from '../../web/src/catalog/fromCatalog';
import { totalPrice } from '../../web/src/logic/price';
import { createApp } from '../src/app';
import { syncBuiltinParts, upgradeSchema } from '../src/catalogRepo';
import { type PartAi, type GenerateOptions, type RequestInput } from '../src/partAi';
import { toDefinition } from '../../web/src/catalog/aiAnswer';
import { validatePartDefinition } from '../../web/src/catalog/definition';
import { config } from '../src/config';
import { createPool, exec, type Db } from '../src/db';
import { initDatabase } from '../src/initDb';

const DB = `${config.db.database}_test`;
const sample = <T,>(name: string) => JSON.parse(readFileSync(new URL(`../../web/public/samples/${name}`, import.meta.url), 'utf8')) as T;
const OWNER = '11111111-2222-4333-8444-555555555555';
const OTHER = '99999999-2222-4333-8444-555555555555';

let reachable = true;
try {
  const p = createPool('mysql');
  await p.query('SELECT 1');
  await p.end();
} catch {
  reachable = false;
  console.warn('MySQL につながらないので、API のテストを飛ばします');
}

/** 本物の AI の代わり(呼ばれた内容を覚えて、決まったパーツを返す) */
const aiCalls: { input: RequestInput; opts?: GenerateOptions }[] = [];
const fakeAi: PartAi = {
  model: 'fake',
  async generate(catalog, input, opts) {
    aiCalls.push({ input, opts });
    const definition = toDefinition(catalog, {
      slot_code: input.slot_code ?? 'exhaust', slot_name: '', code: 'aiexhaust', name: 'AIマフラー', weight_diff_kg: -1.23, price_yen: 98000,
      svg: '<rect x="280" y="300" width="90" height="24" rx="10" fill="{{accent}}"/>', svg_front: '', svg_rear: '<ellipse cx="456" cy="318" rx="16" ry="14" fill="#222"/>', memo: 'テスト',
    });
    return { definition, errors: validatePartDefinition(definition, catalog), memo: 'テスト', model: 'fake' };
  },
};

describe.skipIf(!reachable)('API', () => {
  let db: Db;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    await initDatabase({ database: DB, reset: true, admin: { login_id: 'admin', name: '管理者', password: 'admin-pass-1234' } });
    db = createPool(DB);
    await exec(db, 'INSERT INTO T_admins (login_id, password_hash, name) VALUES (?, ?, ?)', ['locktest', await bcrypt.hash('right-password', 4), 'ロック確認']);
    app = createApp({ db, sessionSecret: 'test-secret', ai: fakeAi });
  });
  afterAll(async () => {
    await db?.end();
  });

  const login = async () => {
    const agent = request.agent(app);
    await agent.post('/api/admin/login').send({ login_id: 'admin', password: 'admin-pass-1234' }).expect(200);
    return agent;
  };

  test('組み込みパーツの反映: DB にないパーツを足し、組み込みパーツの価格を定義どおりに直す', async () => {
    expect(await syncBuiltinParts(db)).toEqual({ added: 0, updated: 0 });
    // 古いデータベースのつもりで、パーツを1つ消し、別のパーツの価格を古い値にしておく
    const engineRow = `FROM T_parts p JOIN T_part_slots s ON s.slot_id = p.slot_id JOIN T_vehicles v ON v.vehicle_id = s.vehicle_id
                        WHERE v.vehicle_code = 'V002' AND s.slot_code = 'engine'`;
    await exec(db, `DELETE p ${engineRow} AND p.part_code = 'gunmetal'`);
    await exec(db, `UPDATE T_parts p JOIN T_part_slots s ON s.slot_id = p.slot_id JOIN T_vehicles v ON v.vehicle_id = s.vehicle_id
                     SET p.price_yen = 1 WHERE v.vehicle_code = 'V002' AND s.slot_code = 'engine' AND p.part_code = 'gold'`);
    expect(await syncBuiltinParts(db)).toEqual({ added: 1, updated: 1 });
    const engine = ((await request(app).get('/api/vehicles/V002/catalog')).body as CatalogJson).slots.find((s) => s.code === 'engine')!;
    expect(engine.parts.map((p) => p.code)).toContain('gunmetal');
    expect(engine.parts.find((p) => p.code === 'gold')!.price_yen).toBe(BUILTIN.american.prices.engine.gold);
    expect(await syncBuiltinParts(db)).toEqual({ added: 0, updated: 0 });
  });

  test('稼働確認', async () => {
    await request(app).get('/api/health').expect(200, { ok: true, db: true });
    await request(app).get('/api/nothing').expect(404);
  });

  test.each([['V001', 'supersport'], ['V002', 'american']] as const)('%s のカタログを DB から読んで描くと、組み込みの車両と同じになる', async (code, r) => {
    const { body } = await request(app).get(`/api/vehicles/${code}/catalog`).expect(200);
    const v = buildVehicle(body as CatalogJson);
    const b = BUILTIN[r];
    expect(v.defaults).toEqual(b.defaults);
    expect(v.presets.map((p) => p.name)).toEqual(b.presets.map((p) => p.name));
    for (const p of b.presets) {
      const s = { ...b.defaults, ...p.spec };
      expect(v.draw(s)).toBe(b.draw(s));
      expect(v.sheet(s)).toEqual(b.sheet(s));
      expect(totalPrice(v, s)).toBe(totalPrice(b, s));
      // プリセットは DB では全部入りの仕様になるが、適用した結果は同じ
      expect({ ...v.defaults, ...v.presets[b.presets.indexOf(p)].spec }).toEqual(s);
    }
  });

  describe('保存仕様', () => {
    test('利用者キーがないと使えない', async () => {
      await request(app).get('/api/builds').expect(400);
    });

    test('保存・一覧・呼出・名前の変更・削除。他の人の分は見えない', async () => {
      const spec = { ...BUILTIN.supersport.defaults, cowl: 'naked', exhaust: 'slipon', main: '#123abc', lower: 7, zekken: true, number: 5 };
      const created = await request(app).post('/api/builds').set('X-Owner-Key', OWNER)
        .send({ vehicle_code: 'V001', name: '', style_name: 'ストリートファイター', spec }).expect(201);
      expect(created.body).toMatchObject({ vehicle_code: 'V001', name: 'ビルド #1', style_name: 'ストリートファイター' });
      expect(created.body.spec).toEqual({ ...spec, main: '#123abc' });
      const id = created.body.id;
      expect((await request(app).get('/api/builds').set('X-Owner-Key', OWNER).expect(200)).body).toHaveLength(1);
      expect((await request(app).get('/api/builds').set('X-Owner-Key', OTHER).expect(200)).body).toHaveLength(0);
      await request(app).get(`/api/builds/${id}`).set('X-Owner-Key', OTHER).expect(404);
      await request(app).patch(`/api/builds/${id}`).set('X-Owner-Key', OWNER).send({ name: '通勤カスタム' }).expect(200);
      expect((await request(app).get(`/api/builds/${id}`).set('X-Owner-Key', OWNER)).body.name).toBe('通勤カスタム');
      await request(app).delete(`/api/builds/${id}`).set('X-Owner-Key', OTHER).expect(404);
      await request(app).delete(`/api/builds/${id}`).set('X-Owner-Key', OWNER).expect(204);
      expect((await request(app).get('/api/builds').set('X-Owner-Key', OWNER)).body).toHaveLength(0);
    });

    test('無いパーツや壊れた色は、標準に直して保存する', async () => {
      const { body } = await request(app).post('/api/builds').set('X-Owner-Key', OTHER)
        .send({ vehicle_code: 'V002', name: 'x', spec: { tank: 'nothing', main: 'red', lower: 999 } }).expect(201);
      expect(body.spec.tank).toBe('teardrop');
      expect(body.spec.main).toBe('#141416');
      expect(body.spec.lower).toBe(20);
    });

    test('1人50件まで', async () => {
      const owner = '22222222-2222-4333-8444-555555555555';
      for (let i = 0; i < 50; i++) {
        await request(app).post('/api/builds').set('X-Owner-Key', owner).send({ vehicle_code: 'V001', name: `#${i}`, spec: {} }).expect(201);
      }
      const r = await request(app).post('/api/builds').set('X-Owner-Key', owner).send({ vehicle_code: 'V001', name: 'over', spec: {} }).expect(400);
      expect(r.body.error.message).toContain('上限は50件');
    });
  });

  describe('管理者', () => {
    test('ログインしていないと、管理用の API は使えない', async () => {
      await request(app).get('/api/admin/me').expect(200, 'null');
      await request(app).post('/api/admin/vehicles').send({}).expect(401);
    });

    test('パスワードが違うと入れず、5回続けて間違えると15分ロックする', async () => {
      for (let i = 0; i < 4; i++) {
        const r = await request(app).post('/api/admin/login').send({ login_id: 'locktest', password: 'wrong' }).expect(401);
        expect(r.body.error.message).toBe('ログインIDまたはパスワードが違います。');
      }
      await request(app).post('/api/admin/login').send({ login_id: 'locktest', password: 'wrong' }).expect(401);
      const locked = await request(app).post('/api/admin/login').send({ login_id: 'locktest', password: 'right-password' }).expect(423);
      expect(locked.body.error.code).toBe('LOCKED');
      await request(app).post('/api/admin/login').send({ login_id: 'nobody', password: 'x' }).expect(401);
    });

    test('ログイン・ログアウト', async () => {
      const agent = await login();
      expect((await agent.get('/api/admin/me')).body).toEqual({ login_id: 'admin', name: '管理者' });
      await agent.post('/api/admin/logout').send({}).expect(200);
      expect((await agent.get('/api/admin/me')).body).toBeNull();
    });

    test('ベース車両追加: 検証・登録・重複・上書き', async () => {
      const agent = await login();
      const def = sample<CatalogJson>('vehicle-naked.json');
      const bad = await agent.post('/api/admin/vehicles').send({ ...def, slots: [] }).expect(400);
      expect(bad.body.error.details).toContain('slots: 部位が1つもありません');
      await agent.post('/api/admin/vehicles').send(def).expect(201);
      expect((await request(app).get('/api/vehicles')).body.map((v: { code: string }) => v.code)).toEqual(['V001', 'V002', 'V003']);
      const dup = await agent.post('/api/admin/vehicles').send(def).expect(409);
      expect(dup.body.error.code).toBe('DUPLICATE');

      const { body } = await request(app).get('/api/vehicles/V003/catalog').expect(200);
      expect(body.slots.map((s: { code: string }) => s.code)).toEqual(def.slots.map((s) => s.code));
      expect(body.constraints).toEqual(def.constraints);
      const v = buildVehicle(body);
      expect(v.draw(v.defaults)).toBe(buildVehicle(def).draw(buildVehicle(def).defaults));

      // ラウンドタンクを使って保存してから、そのタンクを消して上書きする
      const saved = await request(app).post('/api/builds').set('X-Owner-Key', OWNER).send({ vehicle_code: 'V003', name: 'naked', spec: { ...def.defaultSpec, tank: 'angular' } }).expect(201);
      const def2 = structuredClone(def);
      def2.vehicle.name = 'ネイキッド改';
      def2.slots[0].parts = def2.slots[0].parts.filter((p) => p.code !== 'angular');
      def2.presets = def2.presets.filter((p) => p.spec.tank !== 'angular');
      await agent.post('/api/admin/vehicles?overwrite=true').send(def2).expect(201);
      const after = (await request(app).get('/api/vehicles/V003/catalog')).body as CatalogJson;
      expect(after.vehicle.name).toBe('ネイキッド改');
      expect(after.slots[0].parts.map((p) => p.code)).toEqual(['round']);
      // 保存した仕様は消えず、もう無いパーツのコードのまま読める(画面で標準に置き換える)
      expect((await request(app).get(`/api/builds/${saved.body.id}`).set('X-Owner-Key', OWNER)).body.spec.tank).toBe('angular');
      // 組み込みの車両は上書きできない
      const builtin = await agent.post('/api/admin/vehicles?overwrite=true').send({ ...def, vehicle: { ...def.vehicle, code: 'V001' } }).expect(409);
      expect(builtin.body.error.message).toContain('組み込み');
    });

    test('パーツ追加: 組み込みの車両に、描画データ付きのパーツと制約を足す', async () => {
      const agent = await login();
      const part = sample<PartDefinition>('part-supersport-exhaust.json');
      const { body } = await agent.post('/api/admin/vehicles/V001/parts').send(part).expect(201);
      const v = buildVehicle(body);
      expect(v.parts.exhaust.options.map((o) => o[0])).toContain('dualblack');
      expect(v.draw({ ...v.defaults, exhaust: 'dualblack' })).toContain('#1d1e21');
      // 背面の図(svg_rear)も保存され、背面に重なる
      expect(body.slots.find((s: { code: string }) => s.code === 'exhaust').parts.find((p: { code: string }) => p.code === 'dualblack').svg_rear).toBe(part.part.svg_rear);
      expect(v.drawView!({ ...v.defaults, exhaust: 'dualblack' }, 'rear')).toContain('<ellipse cx="386"');
      expect(v.constraints.some((c) => c.when.value === 'dualblack')).toBe(true);
      expect((await agent.post('/api/admin/vehicles/V001/parts').send(part).expect(409)).body.error.code).toBe('DUPLICATE');
      await agent.post('/api/admin/vehicles/V001/parts?overwrite=true').send({ ...part, part: { ...part.part, price_yen: 150000 }, constraints: [] }).expect(201);
      const again = buildVehicle((await request(app).get('/api/vehicles/V001/catalog')).body);
      expect(again.prices.exhaust.dualblack).toBe(150000);

      // 新しい部位を作ると、標準仕様にそのパーツが付く
      const side: PartDefinition = { slot: { code: 'sidebag', name: 'サイドバッグ' }, part: { code: 'leather', name: 'レザー', weight_diff_kg: 3, price_yen: 38000, svg: '<rect x="250" y="220" width="60" height="40" fill="{{seatColor}}"/>' } };
      const withSide = buildVehicle((await agent.post('/api/admin/vehicles/V001/parts').send(side).expect(201)).body);
      expect(withSide.defaults.sidebag).toBe('leather');
      const bad = await agent.post('/api/admin/vehicles/V001/parts').send({ ...side, part: { ...side.part, code: 'x2', svg: '<script>alert(1)</script>' } }).expect(400);
      expect(bad.body.error.details[0]).toContain('script');
      await agent.post('/api/admin/vehicles/V999/parts').send(side).expect(404);
    });
  });

  describe('パーツの申請', () => {
    const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

    test('利用者が申請し、管理者が AI で作って登録すると「追加済み」になる', async () => {
      const user = request(app);
      await user.post('/api/part-requests').send({ vehicle_code: 'V001', title: 'x' }).expect(400);
      const bad = await user.post('/api/part-requests').set('X-Owner-Key', OWNER).send({ vehicle_code: 'V001', title: '', description: '' }).expect(400);
      expect(bad.body.error.details.length).toBe(2);
      const { body: created } = await user.post('/api/part-requests').set('X-Owner-Key', OWNER)
        .send({ vehicle_code: 'V001', slot_code: 'exhaust', title: '短いアップマフラー', description: 'シートの下から短く出る、黒いマフラー', image: PNG }).expect(201);
      expect(created).toMatchObject({ status: 'OPEN', has_image: true, slot_code: 'exhaust', vehicle_name: 'スーパースポーツ' });
      // 本人のぶんだけ見える
      expect((await user.get('/api/part-requests').set('X-Owner-Key', OWNER)).body.map((r: { id: number }) => r.id)).toContain(created.id);
      expect((await user.get('/api/part-requests').set('X-Owner-Key', OTHER)).body).toEqual([]);
      // 管理者だけが一覧・画像・AI を使える
      await user.get('/api/admin/part-requests').expect(401);
      await user.post(`/api/admin/part-requests/${created.id}/generate`).send({}).expect(401);
      const admin = await login();
      const list = (await admin.get('/api/admin/part-requests?status=OPEN').expect(200)).body;
      expect(list.ai).toEqual({ model: 'fake' });
      expect(list.requests[0].id).toBe(created.id);
      const img = await admin.get(`/api/admin/part-requests/${created.id}/image`).expect(200);
      expect(img.headers['content-type']).toBe('image/png');
      const prompt = (await admin.get(`/api/admin/part-requests/${created.id}/prompt`).expect(200)).body;
      expect(prompt.text).toContain('短いアップマフラー');
      expect(prompt.text).toContain('<g data-part="exhaust">');
      expect(prompt.text).toContain('slot_code, slot_name, code');

      const gen = (await admin.post(`/api/admin/part-requests/${created.id}/generate`)
        .send({ instruction: 'もっと短く', images: [{ label: '今の図(右側面)', data: PNG }] }).expect(200)).body;
      expect(gen.errors).toEqual([]);
      expect(gen.definition.part).toMatchObject({ code: 'aiexhaust', weight_diff_kg: -1.2 });
      expect(gen.definition.part.svg_front).toBeUndefined();
      const call = aiCalls.at(-1)!;
      expect(call.input.image?.media_type).toBe('image/png');
      expect(call.opts).toMatchObject({ instruction: 'もっと短く', images: [{ label: '今の図(右側面)' }] });

      await admin.post(`/api/admin/vehicles/V001/parts?request=${created.id}&note=${encodeURIComponent('追加しました')}`).send(gen.definition).expect(201);
      const mine = (await user.get('/api/part-requests').set('X-Owner-Key', OWNER)).body.find((r: { id: number }) => r.id === created.id);
      expect(mine).toMatchObject({ status: 'DONE', done_slot: 'exhaust', done_part: 'aiexhaust', admin_note: '追加しました' });
      // 同じコードはもうあるので、次に作ると番号が付く
      const again = (await admin.post(`/api/admin/part-requests/${created.id}/generate`).send({}).expect(200)).body;
      expect(again.definition.part.code).toBe('aiexhaust2');
    });

    test('見送る・別の車両の申請では登録しない・受付中の上限', async () => {
      const admin = await login();
      const { body: r } = await request(app).post('/api/part-requests').set('X-Owner-Key', OTHER).send({ vehicle_code: 'V002', title: 'ロケット', description: '空を飛ぶ' }).expect(201);
      expect((await admin.patch(`/api/admin/part-requests/${r.id}`).send({ status: 'REJECTED', admin_note: 'バイクの部品として描けないため' }).expect(200)).body)
        .toMatchObject({ status: 'REJECTED', admin_note: 'バイクの部品として描けないため' });
      await admin.patch(`/api/admin/part-requests/${r.id}`).send({ status: 'DONE' }).expect(400);
      const side: PartDefinition = { slot: { code: 'exhaust' }, part: { code: 'zz1', name: 'Z', weight_diff_kg: 0, price_yen: 1, svg: '<rect x="1" y="1" width="2" height="2"/>' } };
      await admin.post(`/api/admin/vehicles/V001/parts?request=${r.id}`).send(side).expect(400);
      // 失敗したら、パーツも追加されていない
      expect(((await request(app).get('/api/vehicles/V001/catalog')).body as CatalogJson).slots.find((s) => s.code === 'exhaust')!.parts.some((p) => p.code === 'zz1')).toBe(false);
      await admin.get('/api/admin/part-requests/99999/image').expect(404);
      for (let i = 0; i < 10; i++) await request(app).post('/api/part-requests').set('X-Owner-Key', OTHER).send({ vehicle_code: 'V002', title: `t${i}`, description: 'd' });
      const over = await request(app).post('/api/part-requests').set('X-Owner-Key', OTHER).send({ vehicle_code: 'V002', title: 'over', description: 'd' }).expect(400);
      expect(over.body.error.message).toContain('10件');
    });

    test('AI がないサーバーでは、作る API は 503(指示文は使える)', async () => {
      const noAi = createApp({ db, sessionSecret: 'test-secret' });
      const agent = request.agent(noAi);
      await agent.post('/api/admin/login').send({ login_id: 'admin', password: 'admin-pass-1234' }).expect(200);
      const id = (await agent.get('/api/admin/part-requests').expect(200)).body.requests[0].id;
      expect((await agent.get('/api/admin/part-requests')).body.ai).toBeNull();
      expect((await agent.post(`/api/admin/part-requests/${id}/generate`).send({}).expect(503)).body.error.code).toBe('AI_UNAVAILABLE');
      await agent.get(`/api/admin/part-requests/${id}/prompt`).expect(200);
    });
  });

  test('古いデータベース(正面・背面の列や申請のテーブルがない)に、起動時に足す', async () => {
    await exec(db, 'ALTER TABLE T_parts DROP COLUMN svg_rear, DROP COLUMN svg_front');
    await exec(db, 'DROP TABLE T_part_requests');
    expect(await upgradeSchema(db)).toEqual(['T_parts.svg_front', 'T_parts.svg_rear', 'T_part_requests']);
    expect(await upgradeSchema(db)).toEqual([]);
    await request(app).get('/api/vehicles/V001/catalog').expect(200);
  });
});
