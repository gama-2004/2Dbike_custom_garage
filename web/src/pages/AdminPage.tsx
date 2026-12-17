import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiError, api, type PartRequest } from '../api/client';
import { useCatalog } from '../catalog';
import { validatePartDefinition, validateVehicleDefinition, withPart, type CatalogJson, type PartDefinition } from '../catalog/definition';
import { readAnswer } from '../catalog/aiAnswer';
import { buildVehicle } from '../catalog/fromCatalog';
import type { Spec, Vehicle } from '../catalog/types';
import { BikeSvg } from '../components/BikeSvg';
import { VIEWS, drawView, hasView, type View } from '../render/views';
import { copyText, download, sheetPng, svgToPng } from '../logic/images';
import { applyRules } from '../logic/constraints';
import { navigate } from '../router';

type Admin = { login_id: string; name: string };
type Msg = { kind: 'ok' | 'err'; text: string } | null;

/** 定義ファイルを読む(1MBまで) */
async function readJson(file: File): Promise<{ data?: unknown; error?: string }> {
  if (file.size > 1024 * 1024) return { error: 'ファイルが大きすぎます(1MBまで)' };
  try {
    return { data: JSON.parse(await file.text()) };
  } catch (e) {
    return { error: `JSON として読めません: ${e instanceof Error ? e.message : ''}` };
  }
}

const errText = (e: unknown) => (e instanceof ApiError ? e.message : 'サーバーに接続できません。時間をおいてもう一度お試しください。');

/** 検証結果を、項目のまとまりごとに OK / エラーで見せる */
function CheckTable({ groups, errors, fileError }: { groups: [string, string][]; errors: string[]; fileError?: string }) {
  if (fileError) return <p className="msg err" role="alert">{fileError}</p>;
  return (
    <table className="diff check">
      <thead><tr><th>検証項目</th><th>結果</th></tr></thead>
      <tbody>
        {groups.map(([label, prefix]) => {
          const mine = errors.filter((e) => prefix.split('|').some((p) => e.startsWith(p)));
          return (
            <tr key={label}>
              <td>{label}</td>
              <td>{mine.length === 0 ? <span className="ok">OK</span> : <ul className="ng">{mine.map((e) => <li key={e}>{e}</li>)}</ul>}</td>
            </tr>
          );
        })}
        {errors.filter((e) => !groups.some(([, p]) => p.split('|').some((x) => e.startsWith(x)))).map((e) => (
          <tr key={e}><td>その他</td><td><ul className="ng"><li>{e}</li></ul></td></tr>
        ))}
      </tbody>
    </table>
  );
}

function Preview({ vehicle, spec }: { vehicle: Vehicle; spec: Vehicle['defaults'] }) {
  const [view, setView] = useState<View>('right');
  const shown = hasView(vehicle, view) ? view : 'right';
  const label = VIEWS.find((v) => v.id === shown)!.label;
  return (
    <>
      <div className="seg view-seg" role="group" aria-label="プレビューの向き" style={{ marginBottom: 8 }}>
        {VIEWS.map((v) => (
          <button key={v.id} type="button" aria-pressed={shown === v.id} disabled={!hasView(vehicle, v.id)}
            title={hasView(vehicle, v.id) ? undefined : 'この車両の図はまだありません'} onClick={() => setView(v.id)}>
            {v.label}
          </button>
        ))}
      </div>
      <div className="stage">
        <div className="style-tag"><small>Preview ・ {label}</small><b>{vehicle.styleName(spec)}</b></div>
        <BikeSvg vehicle={vehicle} spec={spec} view={shown} label={`${vehicle.label}のプレビュー(${label})`} />
      </div>
    </>
  );
}

/** 上書きの確認(W003) */
function Overwrite({ text, onYes, onNo }: { text: string; onYes: () => void; onNo: () => void }) {
  return (
    <div className="confirm danger-box" role="alertdialog" aria-label="上書きの確認">
      <span>{text}</span>
      <button type="button" className="btn danger" onClick={onYes}>はい(上書きする)</button>
      <button type="button" className="btn ghost" onClick={onNo}>いいえ</button>
    </div>
  );
}

/* ---------- SCR-05 管理者ログイン ---------- */
function Login({ onLogin }: { onLogin: (a: Admin) => void }) {
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin(await api.admin.login(id.trim(), pw));
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
      setPw('');
    }
  };
  return (
    <form className="panel login" onSubmit={submit}>
      <h1 className="page-title">管理者ログイン</h1>
      <label className="field">
        <span>ログインID</span>
        <input id="admin-login-id" className="text" autoComplete="username" maxLength={30} required value={id} onChange={(e) => setId(e.target.value)} />
      </label>
      <label className="field">
        <span>パスワード</span>
        <input id="admin-password" className="text" type="password" autoComplete="current-password" maxLength={64} required value={pw} onChange={(e) => setPw(e.target.value)} />
      </label>
      {error && <p className="msg err" role="alert">{error}</p>}
      <button type="submit" className="btn primary block" disabled={busy}>{busy ? 'ログイン中…' : 'ログイン'}</button>
      <button type="button" className="link-btn" onClick={() => navigate('top')}>利用者画面へ戻る</button>
    </form>
  );
}

/* ---------- SCR-06 ベース車両追加 ---------- */
const VEHICLE_CHECKS: [string, string][] = [
  ['JSON の形', 'ファイルの中身'],
  ['車両の情報(コード・名前・諸元・車体の描画データ)', 'vehicle'],
  ['部位とパーツ(コードの重複、描画データ)', 'slots|部位と塗装部位'],
  ['塗装部位と色', 'paints'],
  ['標準仕様(すべての部位を満たすか)', 'defaultSpec'],
  ['プリセット', 'presets'],
  ['組み合わせ制約', 'constraints'],
];

function VehicleAdd({ onDone }: { onDone: () => Promise<void> }) {
  const vehicles = useCatalog((c) => c.vehicles);
  const ids = useCatalog((c) => c.ids);
  const catalogs = useCatalog((c) => c.catalogs);
  const [file, setFile] = useState<{ name: string; data?: unknown; error?: string } | null>(null);
  const [preset, setPreset] = useState(0);
  const [msg, setMsg] = useState<Msg>(null);
  const [dup, setDup] = useState('');
  const [busy, setBusy] = useState(false);
  const errors = useMemo(() => (file?.data !== undefined ? validateVehicleDefinition(file.data) : []), [file]);
  const def = file?.data !== undefined && errors.length === 0 ? (file.data as CatalogJson) : null;
  const preview = useMemo(() => (def ? buildVehicle(def) : null), [def]);

  const load = async (name: string, f: Promise<{ data?: unknown; error?: string }>) => {
    setMsg(null);
    setDup('');
    setPreset(0);
    setFile({ name, ...(await f) });
  };
  const register = async (overwrite = false) => {
    if (!def) return;
    setBusy(true);
    setDup('');
    try {
      await api.admin.addVehicle(def, overwrite);
      await onDone();
      setMsg({ kind: 'ok', text: `登録しました。「${def.vehicle.name}(${def.vehicle.code})」が車種選択に表示されます。` });
      setFile(null);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'DUPLICATE' && !overwrite && !e.message.includes('組み込み')) setDup(e.message);
      else setMsg({ kind: 'err', text: errText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-grid">
      <div className="col">
        <section className="panel">
          <h2 className="panel-title">登録済みの車両</h2>
          <table className="diff">
            <thead><tr><th>コード</th><th>車両名</th><th>描き方</th></tr></thead>
            <tbody>
              {ids.map((id) => (
                <tr key={id}><td>{id}</td><td>{vehicles[id].label}</td><td>{catalogs[id]?.vehicle.renderer === 'template' ? '定義ファイル' : '組み込み'}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="panel">
          <h2 className="panel-title">車両定義ファイル(JSON)</h2>
          <input id="vehicle-file" type="file" accept=".json,application/json" aria-label="車両定義ファイル"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(f.name, readJson(f)); e.target.value = ''; }} />
          <p className="note">
            書き方はサンプルを見てください: <a href="samples/vehicle-naked.json" download>vehicle-naked.json</a>
            {' '}<button type="button" className="link-btn" onClick={() => void load('vehicle-naked.json(サンプル)', fetch('samples/vehicle-naked.json').then(async (r) => ({ data: await r.json() })))}>サンプルを読み込む</button>
          </p>
          {file && <p className="note">選んだファイル: {file.name}</p>}
        </section>
        {file && (
          <section className="panel">
            <h2 className="panel-title">検証結果</h2>
            <CheckTable groups={VEHICLE_CHECKS} errors={errors} fileError={file.error} />
          </section>
        )}
      </div>
      <div className="col">
        <section className="panel">
          <h2 className="panel-title">プレビュー(標準仕様{preview && preset > 0 ? `・${preview.presets[preset].name}` : ''})</h2>
          {preview ? (
            <>
              <Preview vehicle={preview} spec={{ ...preview.defaults, ...preview.presets[preset]?.spec }} />
              <div className="chips" style={{ marginTop: 8 }}>
                {preview.presets.map((p, i) => (
                  <button key={p.name} type="button" className="chip" aria-pressed={i === preset} onClick={() => setPreset(i)}>{p.name}</button>
                ))}
              </div>
            </>
          ) : (
            <p className="empty">検証に通った定義ファイルを選ぶと、ここに図が出ます。</p>
          )}
        </section>
        {dup && <Overwrite text={dup} onYes={() => void register(true)} onNo={() => setDup('')} />}
        <div className="row-end">
          <button type="button" className="btn" onClick={() => { setFile(null); setMsg(null); setDup(''); }}>取消</button>
          <button type="button" className="btn primary" disabled={!def || busy} onClick={() => void register()}>{busy ? '登録中…' : '登録'}</button>
        </div>
        {msg && <p className={`msg ${msg.kind === 'err' ? 'err' : ''}`} role="status">{msg.text}</p>}
      </div>
    </div>
  );
}

/* ---------- SCR-07 パーツ追加 ---------- */
const PART_CHECKS: [string, string][] = [
  ['JSON の形', 'ファイルの中身'],
  ['追加先の部位', 'slot'],
  ['パーツ(コード・名前・重量・価格・描画データ)', 'part'],
  ['組み合わせ制約(参照先のパーツがあるか)', 'constraints'],
];
const NEW_SLOT = '__new__';

function PartAdd({ onDone }: { onDone: () => Promise<void> }) {
  const ids = useCatalog((c) => c.ids);
  const vehicles = useCatalog((c) => c.vehicles);
  const catalogs = useCatalog((c) => c.catalogs);
  const [code, setCode] = useState(ids[0]);
  const [slotSel, setSlotSel] = useState('');
  const [newSlot, setNewSlot] = useState({ code: '', name: '' });
  const [file, setFile] = useState<{ name: string; data?: unknown; error?: string } | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [dup, setDup] = useState('');
  const [busy, setBusy] = useState(false);
  const catalog = catalogs[code];

  // ファイルを読んだら、ファイルに書いてある部位を初期値にする
  useEffect(() => {
    const s = (file?.data as PartDefinition | undefined)?.slot;
    if (!s || !catalog) return;
    if (catalog.slots.some((x) => x.code === s.code)) setSlotSel(s.code);
    else {
      setSlotSel(NEW_SLOT);
      setNewSlot({ code: String(s.code ?? ''), name: String(s.name ?? '') });
    }
  }, [file, catalog]);

  const def = useMemo((): PartDefinition | null => {
    if (!file?.data || typeof file.data !== 'object') return null;
    const raw = file.data as PartDefinition;
    const slot = slotSel === NEW_SLOT ? { code: newSlot.code.trim(), name: newSlot.name.trim() } : { code: slotSel || raw.slot?.code };
    return { ...raw, slot };
  }, [file, slotSel, newSlot]);
  // 同じコードのパーツは、エラーにせず「上書きしますか?」を出す
  const errors = useMemo(() => (def && catalog ? validatePartDefinition(def, catalog, true) : file?.data !== undefined && !def ? ['ファイルの中身が JSON のオブジェクトになっていません'] : []), [def, catalog, file]);
  const ok = !!def && !!catalog && errors.length === 0;
  const existing = ok ? catalog!.slots.find((x) => x.code === def!.slot.code)?.parts.find((p) => p.code === def!.part.code) : undefined;
  const preview = useMemo(() => {
    if (!ok) return null;
    const v = buildVehicle(withPart(catalog!, def!));
    return { v, spec: applyRules(v, { ...v.defaults, [def!.slot.code]: def!.part.code }).spec };
  }, [ok, catalog, def]);

  const load = async (name: string, f: Promise<{ data?: unknown; error?: string }>) => {
    setMsg(null);
    setDup('');
    setFile({ name, ...(await f) });
  };
  const register = async (overwrite = false) => {
    if (!ok || !def) return;
    if (existing && !overwrite) {
      setDup(`この部位にはもう「${existing.name}(${existing.code})」があります。上書きしますか?`);
      return;
    }
    setBusy(true);
    setDup('');
    try {
      await api.admin.addPart(code, def, overwrite);
      await onDone();
      setMsg({ kind: 'ok', text: `登録しました。「${vehicles[code]?.label}」の部位「${catalog?.slots.find((s) => s.code === def.slot.code)?.name ?? def.slot.name}」に「${def.part.name}」が増えました。` });
      setFile(null);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'DUPLICATE' && !overwrite) setDup(`${e.message}。上書きしますか?`);
      else setMsg({ kind: 'err', text: errText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-grid">
      <div className="col">
        <section className="panel">
          <h2 className="panel-title">追加先</h2>
          <label className="field">
            <span>対象の車両</span>
            <select id="part-vehicle" className="text" value={code} onChange={(e) => { setCode(e.target.value); setSlotSel(''); }}>
              {ids.map((id) => <option key={id} value={id}>{id} {vehicles[id].label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>部位</span>
            <select id="part-slot" className="text" value={slotSel} onChange={(e) => setSlotSel(e.target.value)}>
              <option value="">(ファイルに書いた部位)</option>
              {catalog?.slots.map((s) => <option key={s.code} value={s.code}>{s.code} {s.name}</option>)}
              <option value={NEW_SLOT}>新しい部位…</option>
            </select>
          </label>
          {slotSel === NEW_SLOT && (
            <div className="inline">
              <label className="field"><span>部位コード</span><input id="new-slot-code" className="text" maxLength={20} value={newSlot.code} onChange={(e) => setNewSlot({ ...newSlot, code: e.target.value })} /></label>
              <label className="field"><span>部位名</span><input id="new-slot-name" className="text" maxLength={30} value={newSlot.name} onChange={(e) => setNewSlot({ ...newSlot, name: e.target.value })} /></label>
            </div>
          )}
        </section>
        <section className="panel">
          <h2 className="panel-title">パーツ定義ファイル(JSON)</h2>
          <input id="part-file" type="file" accept=".json,application/json" aria-label="パーツ定義ファイル"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(f.name, readJson(f)); e.target.value = ''; }} />
          <p className="note">
            書き方はサンプルを見てください: <a href="samples/part-supersport-exhaust.json" download>part-supersport-exhaust.json</a>(スーパースポーツ用)
            {' '}<button type="button" className="link-btn" onClick={() => { setCode('V001'); void load('part-supersport-exhaust.json(サンプル)', fetch('samples/part-supersport-exhaust.json').then(async (r) => ({ data: await r.json() }))); }}>サンプルを読み込む</button>
          </p>
          <p className="note">
            正面・背面の図があるスーパースポーツでは、<code>svg_front</code>(正面から見た図)と <code>svg_rear</code>(背面から見た図)も書けます(なくても登録できます)。
            書かなかった向きでは、そのパーツは描かれません。
          </p>
          {file && <p className="note">選んだファイル: {file.name}</p>}
        </section>
        {file && (
          <section className="panel">
            <h2 className="panel-title">検証結果</h2>
            <CheckTable groups={PART_CHECKS} errors={errors} fileError={file.error} />
            {existing && <p className="note">同じコードのパーツ「{existing.name}」があります。登録すると上書きの確認が出ます。</p>}
          </section>
        )}
      </div>
      <div className="col">
        <section className="panel">
          <h2 className="panel-title">プレビュー(標準仕様にこのパーツを付けた図)</h2>
          {preview ? <Preview vehicle={preview.v} spec={preview.spec} /> : <p className="empty">検証に通ったパーツ定義ファイルを選ぶと、ここに図が出ます。</p>}
        </section>
        {dup && <Overwrite text={dup} onYes={() => void register(true)} onNo={() => setDup('')} />}
        <div className="row-end">
          <button type="button" className="btn" onClick={() => { setFile(null); setMsg(null); setDup(''); }}>取消</button>
          <button type="button" className="btn primary" disabled={!ok || busy} onClick={() => void register()}>{busy ? '登録中…' : '登録'}</button>
        </div>
        {msg && <p className={`msg ${msg.kind === 'err' ? 'err' : ''}`} role="status">{msg.text}</p>}
      </div>
    </div>
  );
}

/* ---------- パーツの申請(利用者の申請 → AI で作る → 確かめて登録) ---------- */
const REQ_STATUS: Record<PartRequest['status'], string> = { OPEN: '受付中', DONE: '追加済み', REJECTED: '見送り' };
const REQ_FILTERS: [string, string][] = [['OPEN', '受付中'], ['DONE', '追加済み'], ['REJECTED', '見送り'], ['', 'すべて']];
const shortDate = (s: string) => new Date(s).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/** AI に見せる図(PNG)。前回の案があれば、それを付けた図 */
async function viewImages(v: Vehicle, spec: Spec, prefix: string) {
  const out: { label: string; data: string }[] = [];
  for (const x of VIEWS) {
    if (x.id === 'left' || !hasView(v, x.id)) continue;
    out.push({ label: `${prefix}(${x.label})`, data: await svgToPng(drawView(v, spec, x.id)) });
  }
  return out;
}

function PartRequests({ onDone }: { onDone: () => Promise<void> }) {
  const catalogs = useCatalog((c) => c.catalogs);
  const [filter, setFilter] = useState('OPEN');
  const [data, setData] = useState<{ ai: { model: string } | null; requests: PartRequest[] } | null>(null);
  const [selId, setSelId] = useState<number | null>(null);
  const [json, setJson] = useState('');
  const [memo, setMemo] = useState('');
  const [instruction, setInstruction] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'' | 'ai' | 'save' | 'reject' | 'copy'>('');
  const [msg, setMsg] = useState<Msg>(null);
  /** 自動でコピーできなかったときに見せる指示文 */
  const [manual, setManual] = useState('');

  const refresh = async (f = filter) => {
    try {
      setData(await api.admin.requests.list(f));
    } catch (e) {
      setMsg({ kind: 'err', text: errText(e) });
    }
  };
  useEffect(() => {
    void refresh(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const sel = data?.requests.find((r) => r.id === selId) ?? null;
  const catalog = sel ? catalogs[sel.vehicle_code] : undefined;
  const choose = (r: PartRequest) => {
    setSelId(r.id);
    setJson('');
    setMemo('');
    setInstruction('');
    setNote(r.admin_note ?? '');
    setMsg(null);
    setManual('');
  };

  // 貼り付け・AI の答え(JSON)を読んで検証する。claude.ai の答えの形(slot_code など)なら、パーツ定義の形に直して読む
  const parsed = useMemo(() => (json.trim() ? readAnswer(json, catalog) : null), [json, catalog]);
  const errors = useMemo(() => (parsed?.data !== undefined && catalog ? validatePartDefinition(parsed.data, catalog) : []), [parsed, catalog]);
  const def = parsed?.data !== undefined && catalog && errors.length === 0 ? (parsed.data as PartDefinition) : null;
  const preview = useMemo(() => {
    if (!def || !catalog) return null;
    const v = buildVehicle(withPart(catalog, def));
    return { v, spec: applyRules(v, { ...v.defaults, [def.slot.code]: def.part.code }).spec };
  }, [def, catalog]);

  const generate = async () => {
    if (!sel || !catalog) return;
    setBusy('ai');
    setMsg(null);
    try {
      const base = buildVehicle(catalog);
      const images = preview ? await viewImages(preview.v, preview.spec, '前回の案を付けた図') : await viewImages(base, base.defaults, '今の標準仕様の図');
      const r = await api.admin.requests.generate(sel.id, { instruction: instruction.trim() || undefined, previous: def ?? undefined, images });
      setJson(JSON.stringify(r.definition, null, 2));
      setMemo(r.memo);
      setMsg(r.errors.length ? { kind: 'err', text: '作りましたが、検証で引っかかりました。指示を足して作り直すか、JSON を直してください。' } : { kind: 'ok', text: `作りました(${r.model})。図を確かめて、よければ登録してください。` });
    } catch (e) {
      setMsg({ kind: 'err', text: errText(e) });
    } finally {
      setBusy('');
    }
  };
  const copyPrompt = async () => {
    if (!sel) return;
    setBusy('copy');
    setManual('');
    try {
      const { text } = await api.admin.requests.prompt(sel.id);
      if (await copyText(text)) setMsg({ kind: 'ok', text: '指示文をコピーしました。claude.ai の新しいチャットに貼ってください。' });
      else {
        setManual(text);
        setMsg({ kind: 'err', text: '自動でコピーできませんでした。下の欄の文を全部選んで(Ctrl+A)、コピー(Ctrl+C)してください。' });
      }
    } catch (e) {
      setMsg({ kind: 'err', text: errText(e) });
    } finally {
      setBusy('');
    }
  };
  /** claude.ai に添付する図(標準の図。案があれば、それを付けた図も)を1枚の PNG で保存する */
  const saveViews = async () => {
    if (!sel || !catalog) return;
    const base = buildVehicle(catalog);
    const items: { label: string; inner: string }[] = [];
    for (const [v, spec, prefix] of [[base, base.defaults, '標準'], ...(preview ? [[preview.v, preview.spec, '今の案']] : [])] as [Vehicle, Spec, string][]) {
      for (const x of VIEWS) if (x.id !== 'left' && hasView(v, x.id)) items.push({ label: `${prefix}(${x.label})`, inner: drawView(v, spec, x.id) });
    }
    download(await sheetPng(items), `request-${sel.id}-${preview ? 'draft' : 'base'}.png`);
  };
  const register = async () => {
    if (!sel || !def) return;
    setBusy('save');
    setMsg(null);
    try {
      await api.admin.addPart(sel.vehicle_code, def, false, { id: sel.id, note: note.trim() });
      await onDone();
      setMsg({ kind: 'ok', text: `登録しました。「${sel.vehicle_name}」に「${def.part.name}」が増え、申請は「追加済み」になりました。` });
      setJson('');
      setSelId(null);
      await refresh();
    } catch (e) {
      setMsg({ kind: 'err', text: errText(e) });
    } finally {
      setBusy('');
    }
  };
  const reject = async (status: 'OPEN' | 'REJECTED') => {
    if (!sel) return;
    if (status === 'REJECTED' && !note.trim()) return setMsg({ kind: 'err', text: '見送るときは、利用者へのひとこと(理由)を書いてください' });
    setBusy('reject');
    try {
      await api.admin.requests.update(sel.id, status, note.trim());
      setMsg({ kind: 'ok', text: status === 'REJECTED' ? '見送りにしました' : '受付中に戻しました' });
      setSelId(null);
      await refresh();
    } catch (e) {
      setMsg({ kind: 'err', text: errText(e) });
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="admin-grid">
      <div className="col">
        <section className="panel">
          <h2 className="panel-title">届いた申請</h2>
          <div className="chips">
            {REQ_FILTERS.map(([f, label]) => (
              <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => { setFilter(f); setSelId(null); }}>{label}</button>
            ))}
          </div>
          <p className="note">
            {data?.ai
              ? `AI: サーバーから直接使えます(${data.ai.model}、1回ごとに料金がかかります)。お金をかけないときは「指示文をコピー」で claude.ai を使えます。`
              : 'AI: 「指示文をコピー」→ claude.ai に貼る → 答えを貼る、の手順で作ります(お金はかかりません)。'}
          </p>
          {!data ? <p className="empty">読み込んでいます…</p> : data.requests.length === 0 ? <p className="empty">この状態の申請はありません。</p> : (
            <ul className="req-list">
              {data.requests.map((r) => (
                <li key={r.id}>
                  <button type="button" className="req-item" aria-pressed={r.id === selId} onClick={() => choose(r)}>
                    <span className={`req-status ${r.status.toLowerCase()}`}>{REQ_STATUS[r.status]}</span>
                    <b>{r.title}</b>
                    <small>#{r.id} ・ {r.vehicle_name} ・ {r.slot_code ?? 'おまかせ'}{r.has_image ? ' ・ 画像あり' : ''} ・ {shortDate(r.created_at)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        {sel && (
          <section className="panel">
            <h2 className="panel-title">申請 #{sel.id}「{sel.title}」</h2>
            <table className="diff">
              <tbody>
                <tr><th>車両</th><td>{sel.vehicle_name}({sel.vehicle_code})</td></tr>
                <tr><th>部位</th><td>{sel.slot_code ? `${catalog?.slots.find((x) => x.code === sel.slot_code)?.name ?? ''}(${sel.slot_code})` : 'おまかせ'}</td></tr>
                <tr><th>状態</th><td>{REQ_STATUS[sel.status]}{sel.done_part ? `(${sel.done_slot}.${sel.done_part})` : ''}</td></tr>
                <tr><th>申請日時</th><td>{shortDate(sel.created_at)}</td></tr>
              </tbody>
            </table>
            <p className="req-desc">{sel.description}</p>
            {sel.has_image && <img className="req-image" src={api.admin.requests.imageUrl(sel.id)} alt="利用者の参考画像" />}
          </section>
        )}
        {sel && (
          <section className="panel">
            <h2 className="panel-title">AI で作る</h2>
            {!data?.ai && (
              <ol className="howto">
                <li>「指示文をコピー」を押す</li>
                <li>
                  <a href="https://claude.ai/new" target="_blank" rel="noopener">claude.ai ↗</a> で新しいチャットを開き、貼り付ける。
                  {sel.has_image ? '「参考画像を保存」した画像と、' : ''}「バイクの図を保存」した画像も添付して送る
                </li>
                <li>返ってきた答え(<code>{'{'}</code> から <code>{'}'}</code> まで。まわりの文ごとでもよい)を、下の「パーツ定義」の欄に貼る</li>
                <li>直したいときは、同じチャットで「もっと短く」などと頼み、新しい答えを貼り直す。今の案の図を見せたいときは、もう一度「バイクの図を保存」して添付する</li>
              </ol>
            )}
            {!data?.ai && <p className="note">claude.ai の無料プラン・有料プランの範囲で使えるので、このアプリ側でお金はかかりません。</p>}
            <div className="row-end wrap">
              {sel.has_image && <button type="button" className="btn" onClick={() => download(api.admin.requests.imageUrl(sel.id), `request-${sel.id}-ref`)}>参考画像を保存</button>}
              <button type="button" className="btn" disabled={!catalog} onClick={() => void saveViews()}>バイクの図を保存</button>
              <button type="button" className={data?.ai ? 'btn' : 'btn primary'} disabled={!!busy} onClick={() => void copyPrompt()}>{busy === 'copy' ? 'コピー中…' : '指示文をコピー'}</button>
            </div>
            {manual && <textarea className="text mono" rows={6} readOnly value={manual} onFocus={(e) => e.currentTarget.select()} aria-label="指示文" />}
            {data?.ai && (
              <>
                <label className="field">
                  <span>AI への指示(なくてもよい。作り直すときは直してほしい点を書く)</span>
                  <textarea id="req-instruction" className="text" rows={3} maxLength={1000} placeholder="例: もっと短く。先端を銀色に。" value={instruction} onChange={(e) => setInstruction(e.target.value)} />
                </label>
                <div className="row-end">
                  <button type="button" className="btn primary" disabled={!!busy || !catalog} onClick={() => void generate()}>
                    {busy === 'ai' ? 'AI が作っています…(数分かかることがあります)' : def ? 'この案を直して作り直す(有料)' : 'AIで作る(有料)'}
                  </button>
                </div>
              </>
            )}
            <label className="field">
              <span>パーツ定義(JSON)。AI の答えを貼るか、「AIで作る」の結果がここに入ります。手で直すこともできます</span>
              <textarea id="req-json" className="text mono" rows={8} spellCheck={false} value={json} onChange={(e) => setJson(e.target.value)} />
            </label>
            {(parsed?.memo ?? memo) && <p className="note">AI のメモ: {parsed?.memo ?? memo}</p>}
            {parsed && <CheckTable groups={PART_CHECKS} errors={errors} fileError={parsed.error} />}
          </section>
        )}
      </div>
      <div className="col">
        <section className="panel">
          <h2 className="panel-title">プレビュー(標準仕様にこのパーツを付けた図)</h2>
          {preview ? <Preview vehicle={preview.v} spec={preview.spec} /> : <p className="empty">申請を選んで AI で作ると、ここに図が出ます。</p>}
        </section>
        {msg && <p className={`msg${msg.kind === 'err' ? ' err' : ''}`} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</p>}
        {sel && (
          <section className="panel">
            <label className="field">
              <span>利用者へのひとこと(申請一覧に出ます。見送るときは理由を書く)</span>
              <input id="req-note" className="text" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <div className="row-end">
              {sel.status === 'OPEN'
                ? <button type="button" className="btn danger" disabled={!!busy} onClick={() => void reject('REJECTED')}>見送る</button>
                : <button type="button" className="btn" disabled={!!busy} onClick={() => void reject('OPEN')}>受付中に戻す</button>}
              <button type="button" className="btn primary" disabled={!def || !!busy} onClick={() => void register()}>{busy === 'save' ? '登録中…' : '登録して追加済みにする'}</button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

type Tab = 'vehicle' | 'part' | 'request';

/** 管理者用のヘッダー。利用者画面へのメニューは置かず、利用者画面は別のタブで開く */
function AdminHeader({ admin, tab, onTab, onLogout }: { admin?: Admin | null; tab?: Tab; onTab?: (t: Tab) => void; onLogout?: () => void }) {
  return (
    <header className="app-header admin-header">
      <span className="logo">
        Bike Customizer<small>2Dカスタムガレージ</small>
      </span>
      <span className="admin-badge">管理画面</span>
      {admin && tab && onTab && (
        <nav aria-label="管理メニュー" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'vehicle'} onClick={() => onTab('vehicle')}>ベース車両追加</button>
          <button type="button" role="tab" aria-selected={tab === 'part'} onClick={() => onTab('part')}>パーツ追加</button>
          <button type="button" role="tab" aria-selected={tab === 'request'} onClick={() => onTab('request')}>パーツ申請</button>
        </nav>
      )}
      <div className="admin-tools">
        <a className="admin-link" href="./#top" target="_blank" rel="noopener">利用者画面を開く ↗</a>
        {admin && (
          <>
            <span className="admin-user">{admin.name}({admin.login_id})</span>
            <button type="button" className="btn" onClick={onLogout}>ログアウト</button>
          </>
        )}
      </div>
    </header>
  );
}

/** 管理画面(/admin): ログイン(SCR-05)、ベース車両追加(SCR-06)、パーツ追加(SCR-07)、パーツ申請 */
export function AdminPage() {
  const source = useCatalog((c) => c.source);
  const reload = useCatalog((c) => c.load);
  const [admin, setAdmin] = useState<Admin | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>('vehicle');

  useEffect(() => {
    if (source !== 'api') return;
    api.admin.me().then(setAdmin, () => setAdmin(null));
  }, [source]);

  const logout = async () => {
    await api.admin.logout().catch(() => undefined);
    setAdmin(null);
  };

  let body;
  if (source === 'loading') body = <div className="page"><p className="empty">サーバーに接続しています…</p></div>;
  else if (source === 'builtin') {
    body = (
      <div className="page">
        <section className="panel empty-box">
          <h1 className="page-title">管理画面</h1>
          <p>管理画面は、サーバー(server フォルダ)とデータベースが動いているときだけ使えます。いまはサーバーに接続できないため、組み込みの2車種だけで動いています。</p>
          <p>サーバーを起動してから、このページを開き直してください(手順は README の「サーバーとデータベース」)。</p>
          <button type="button" className="btn" onClick={() => navigate('top')}>利用者画面へ戻る</button>
        </section>
      </div>
    );
  } else if (admin === undefined) body = <div className="page"><p className="empty">確認しています…</p></div>;
  else if (admin === null) body = <div className="page"><Login onLogin={setAdmin} /></div>;
  else {
    body = (
      <div className="page wide">
        <h1 className="page-title">{{ vehicle: 'ベース車両追加', part: 'パーツ追加', request: 'パーツ申請' }[tab]}</h1>
        {tab === 'vehicle' && <VehicleAdd onDone={reload} />}
        {tab === 'part' && <PartAdd onDone={reload} />}
        {tab === 'request' && <PartRequests onDone={reload} />}
      </div>
    );
  }
  return (
    <>
      <AdminHeader admin={admin} tab={tab} onTab={setTab} onLogout={() => void logout()} />
      <main className="app-main">{body}</main>
    </>
  );
}
