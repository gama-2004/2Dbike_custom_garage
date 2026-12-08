import { useEffect, useMemo, useState } from 'react';
import { useCatalog } from '../catalog';
import { BikeSvg } from '../components/BikeSvg';
import { totalPrice, yen } from '../logic/price';
import { navigate } from '../router';
import { useGarage } from '../store/garage';

/** 大きな図を切り替える間隔(ミリ秒) */
const SLIDE_MS = 4000;
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** トップの大きな図。おすすめのカスタム例を数秒ごとに切り替える(マウスを乗せている間と、一時停止中は止まる) */
function HeroBikes() {
  const vehicles = useCatalog((c) => c.vehicles);
  const ids = useCatalog((c) => c.ids);
  const slides = useMemo(() => {
    const list = ids.flatMap((id) =>
      vehicles[id].presets.slice(1).map((p) => ({ key: `${id}-${p.name}`, vehicle: vehicles[id], name: p.name, spec: { ...vehicles[id].defaults, ...p.spec } })),
    );
    if (list.length) return list;
    const v = vehicles[ids[0]];
    return [{ key: v.id, vehicle: v, name: 'ノーマル', spec: v.defaults }];
  }, [ids, vehicles]);
  const [index, setIndex] = useState(0);
  // 動きを減らす設定の人には、最初から止めておく
  const [paused, setPaused] = useState(reducedMotion);
  const [holding, setHolding] = useState(false);
  const at = index % slides.length;

  useEffect(() => {
    if (paused || holding || slides.length < 2) return;
    const t = setTimeout(() => setIndex((n) => (n + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, paused, holding, slides.length]);

  const cur = slides[at];
  return (
    <div className="hero-show" onMouseEnter={() => setHolding(true)} onMouseLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)} onBlur={() => setHolding(false)}>
      <div className="hero-stack">
        {slides.map((s, i) => (
          <div key={s.key} className="hero-slide" data-active={i === at}>
            <BikeSvg vehicle={s.vehicle} spec={s.spec} className="hero-bike" label={i === at ? `カスタム例: ${s.vehicle.label} ${s.name}` : undefined} />
          </div>
        ))}
      </div>
      <div className="hero-ctrl">
        <p className="hero-caption" aria-live={paused ? 'polite' : 'off'}>{cur.vehicle.label}・{cur.name}</p>
        {slides.length > 1 && (
          <div className="hero-dots" role="group" aria-label="カスタム例を選ぶ">
            {slides.map((s, i) => (
              <button key={s.key} type="button" aria-label={`${s.vehicle.label} ${s.name}`} aria-current={i === at} onClick={() => setIndex(i)} />
            ))}
            <button type="button" className="hero-pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
              {paused ? '▶ 再生' : '❚❚ 一時停止'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** トップページ: サイトの概要、車種選択への入口、おすすめのカスタム例 */
export function TopPage() {
  const loadBuild = useGarage((st) => st.loadBuild);
  const vehicles = useCatalog((c) => c.vehicles);
  const ids = useCatalog((c) => c.ids);
  return (
    <div className="page">
      <section className="hero panel">
        <div className="hero-text">
          <p className="eyebrow">2D BIKE CUSTOMIZER</p>
          <h1>あなただけのカスタムを、<br />シミュレーション。</h1>
          <p>ベース車両を選んで、マフラーやハンドル、ホイール、塗装を組み替えると、仕上がりの見た目と変更点、参考価格がすぐにわかります。実車を改造する前のイメージづくりに。</p>
          <div className="hero-actions">
            <button type="button" className="btn primary lg" onClick={() => navigate('select')}>車種を選んで始める</button>
            <button type="button" className="btn lg" onClick={() => navigate('custom')}>続きからカスタム</button>
          </div>
        </div>
        <HeroBikes />
      </section>

      <h2 className="section-title">おすすめのカスタム例</h2>
      <div className="card-grid">
        {ids.flatMap((id) =>
          vehicles[id].presets.slice(1).map((p) => {
            const v = vehicles[id];
            const spec = { ...v.defaults, ...p.spec };
            return (
              <button key={`${id}-${p.name}`} type="button" className="card" onClick={() => { loadBuild(id, p.spec); navigate('custom'); }}>
                <BikeSvg vehicle={v} spec={spec} className="card-thumb" />
                <span className="card-title">{p.name}</span>
                <span className="card-meta">{v.label}・{yen(totalPrice(v, spec))}</span>
              </button>
            );
          }),
        )}
      </div>

      <h2 className="section-title">使い方</h2>
      <ol className="steps">
        <li><b>車種を選ぶ</b><span>スーパースポーツやアメリカンなどから、カスタムの土台を選びます。</span></li>
        <li><b>パーツと色を組み替える</b><span>部位ごとにパーツを選ぶと、図と合計金額がすぐに変わります。車体をクリックしても選べます。</span></li>
        <li><b>比べて、保存する</b><span>ノーマルと並べて変更点を確かめ、気に入った組み方はマイページに保存できます。</span></li>
      </ol>
    </div>
  );
}
