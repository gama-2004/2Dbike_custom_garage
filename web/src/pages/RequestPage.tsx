import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, api, type PartRequest } from '../api/client';
import { useCatalog } from '../catalog';
import { applyRules } from '../logic/constraints';
import { shrinkImage } from '../logic/images';
import { navigate } from '../router';
import { useGarage } from '../store/garage';

const STATUS: Record<PartRequest['status'], string> = { OPEN: '受付中', DONE: '追加済み', REJECTED: '見送り' };
const errText = (e: unknown) => (e instanceof ApiError ? [e.message, ...e.details].join(' ') : 'サーバーに接続できません。時間をおいてもう一度お試しください。');
const date = (s: string) => new Date(s).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/** パーツの申請: 「こんなパーツがほしい」を文と画像で送る。管理者が AI で作って、順に追加する */
export function RequestPage() {
  const source = useCatalog((c) => c.source);
  const ids = useCatalog((c) => c.ids);
  const vehicles = useCatalog((c) => c.vehicles);
  const reload = useCatalog((c) => c.load);
  const base = useGarage((st) => st.base);
  const loadBuild = useGarage((st) => st.loadBuild);
  const [vehicle, setVehicle] = useState(ids.includes(base) ? base : ids[0]);
  const [slot, setSlot] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [list, setList] = useState<PartRequest[] | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => api.partRequests.list().then(setList, () => setList([]));
  useEffect(() => {
    if (source !== 'api') return;
    void refresh();
    // 追加されたパーツをすぐ試せるように、カタログも読み直す
    void reload();
  }, [source]);

  if (source !== 'api') {
    return (
      <div className="page">
        <h1 className="page-title">パーツ申請</h1>
        <section className="panel empty-box">
          <p>{source === 'loading' ? 'サーバーに接続しています…' : 'パーツの申請は、サーバーが動いているときだけ使えます。いまはサーバーに接続できません。'}</p>
        </section>
      </div>
    );
  }

  const v = vehicles[vehicle];
  const pickImage = async (f: File) => {
    setMsg(null);
    if (!f.type.startsWith('image/')) return setMsg({ kind: 'err', text: '画像ファイルを選んでください' });
    try {
      setImage(await shrinkImage(f));
    } catch {
      setMsg({ kind: 'err', text: 'この画像は読み込めませんでした。JPEG か PNG にしてください' });
    }
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api.partRequests.create({ vehicle_code: vehicle, slot_code: slot || null, title: title.trim(), description: description.trim(), image });
      setMsg({ kind: 'ok', text: '申請を送りました。管理者がパーツを作って追加すると、下の一覧が「追加済み」になります。' });
      setTitle('');
      setDescription('');
      setImage(null);
      await refresh();
    } catch (err) {
      setMsg({ kind: 'err', text: errText(err) });
    } finally {
      setBusy(false);
    }
  };
  const tryPart = (r: PartRequest) => {
    const tv = vehicles[r.vehicle_code];
    if (!tv || !r.done_slot || !r.done_part) return;
    loadBuild(r.vehicle_code, applyRules(tv, { ...tv.defaults, [r.done_slot]: r.done_part }).spec);
    navigate('custom');
  };

  return (
    <div className="page">
      <h1 className="page-title">パーツ申請</h1>
      <p className="lead">ほしいパーツを文と画像で送ってください。管理者が AI を使ってパーツを作り、届いた順に追加します。実在のメーカーのロゴやデザインはそのまま使わず、似た雰囲気のオリジナルにします。</p>
      <div className="admin-grid">
        <form className="panel request-form" onSubmit={submit}>
          <h2 className="panel-title">申請する</h2>
          <label className="field">
            <span>車両</span>
            <select id="req-vehicle" className="text" value={vehicle} onChange={(e) => { setVehicle(e.target.value); setSlot(''); }}>
              {ids.map((id) => <option key={id} value={id}>{vehicles[id].label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>部位</span>
            <select id="req-slot" className="text" value={slot} onChange={(e) => setSlot(e.target.value)}>
              <option value="">おまかせ</option>
              {v && Object.entries(v.parts).map(([code, p]) => <option key={code} value={code}>{p.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>ほしいパーツ(ひとことで)</span>
            <input id="req-title" className="text" required maxLength={50} placeholder="例: 2本出しのショートマフラー" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>くわしく(形・色・付ける場所など)</span>
            <textarea id="req-desc" className="text" required maxLength={1000} rows={5} placeholder="例: シートの下から左右に1本ずつ、短く上向きに出る。黒で、先だけ銀色。" value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="field">
            <span>参考画像(なくてもよい)</span>
            <input id="req-image" type="file" accept="image/*" aria-label="参考画像" onChange={(e) => { const f = e.target.files?.[0]; if (f) void pickImage(f); e.target.value = ''; }} />
            {image && (
              <div className="req-thumb">
                <img src={image} alt="選んだ参考画像" />
                <button type="button" className="link-btn" onClick={() => setImage(null)}>画像を外す</button>
              </div>
            )}
          </div>
          {msg && <p className={`msg${msg.kind === 'err' ? ' err' : ''}`} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</p>}
          <div className="row-end">
            <button type="submit" className="btn primary" disabled={busy}>{busy ? '送っています…' : '申請を送る'}</button>
          </div>
        </form>
        <section className="panel">
          <h2 className="panel-title">送った申請</h2>
          <p className="note">このブラウザから送った申請だけが見えます。</p>
          {list === null ? <p className="empty">読み込んでいます…</p> : list.length === 0 ? <p className="empty">まだ申請はありません。</p> : (
            <ul className="req-list">
              {list.map((r) => (
                <li key={r.id}>
                  <div className="req-head">
                    <span className={`req-status ${r.status.toLowerCase()}`}>{STATUS[r.status]}</span>
                    <b>{r.title}</b>
                    <small>{r.vehicle_name} ・ {date(r.created_at)}</small>
                  </div>
                  {r.admin_note && <p className="note">管理者より: {r.admin_note}</p>}
                  {r.status === 'DONE' && vehicles[r.vehicle_code]?.parts[r.done_slot ?? '']?.options.some(([c]) => c === r.done_part) && (
                    <button type="button" className="btn" onClick={() => tryPart(r)}>カスタム画面で試す</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
