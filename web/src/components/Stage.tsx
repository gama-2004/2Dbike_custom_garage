import { useRef, useState, type PointerEvent } from 'react';
import { TILT_LAYERS, snapTheta, thetaFor, tiltBrightness, turnFromDrag, viewAt } from '../logic/tilt';
import { VIEWS, hasView } from '../render/views';
import { BACKGROUNDS, useBackground, type BackgroundId } from '../store/background';
import { useCurrent, useGarage } from '../store/garage';
import { BikeSvg } from './BikeSvg';

const ZOOMS = [1, 1.25, 1.5, 2];

/** 中央: 2D表示。ノーマル/カスタムの切り替え、向き、拡大、下におすすめのカスタム */
export function Stage({ onPart }: { onPart: (sectionId: string) => void }) {
  const { vehicle, spec } = useCurrent();
  const applyPreset = useGarage((st) => st.applyPreset);
  const randomize = useGarage((st) => st.randomize);
  const [view, setView] = useState<'normal' | 'custom'>('custom');
  const [zoom, setZoom] = useState(0);
  const { bg, setBg } = useBackground();

  // 疑似3D: ボタンか、図を左右にドラッグして向きを変える。ドラッグしたあとのクリックは、パーツの選択にしない
  const views = VIEWS.filter((v) => hasView(vehicle, v.id)).map((v) => v.id);
  const [theta, setTheta] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const { view: facing, local } = viewAt(theta, views);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, start: theta, moved: false };
    dragged.current = false;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true;
      dragged.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    if (d.moved) setTheta(turnFromDrag(d.start, dx));
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
    setTheta((t) => snapTheta(t));
  };

  const shown = view === 'normal' ? vehicle.defaults : spec;
  const z = ZOOMS[zoom];
  // 拡大したときは車体の中央を中心にする(側面図はエンジンのあたり)
  const w = 800 / z, h = 440 / z;
  const side = facing === 'right' || facing === 'left';
  const viewBox = `${(800 - w) / 2 + (side ? (facing === 'left' ? -20 : 20) * (z - 1) : 0)} ${(440 - h) / 2 + 10 * (z - 1)} ${w} ${h}`;
  const active = vehicle.presets.findIndex((p) => {
    const f = { ...vehicle.defaults, ...p.spec };
    return Object.keys(f).every((k) => f[k] === spec[k]);
  });
  const facingLabel = VIEWS.find((v) => v.id === facing)!.label;

  return (
    <section className="panel stage-panel" aria-label="2D表示">
      <div className="toolbar">
        <div className="seg" role="group" aria-label="表示">
          <button type="button" aria-pressed={view === 'normal'} onClick={() => setView('normal')}>ノーマル</button>
          <button type="button" aria-pressed={view === 'custom'} onClick={() => setView('custom')}>カスタム</button>
        </div>
        <div className="seg view-seg" role="group" aria-label="向き">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={facing === v.id} disabled={!views.includes(v.id)}
              title={views.includes(v.id) ? undefined : 'この車両の図はまだありません'} onClick={() => setTheta(thetaFor(v.id, theta, views))}>
              {v.label}
            </button>
          ))}
        </div>
        <div className="tool-right">
          <label className="select bg-select">
            背景
            <select value={bg} onChange={(e) => setBg(e.target.value as BackgroundId)}>
              {BACKGROUNDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
          </label>
          <button type="button" className="icon-btn" aria-label="縮小" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>−</button>
          <span className="zoom-val">{Math.round(z * 100)}%</span>
          <button type="button" className="icon-btn" aria-label="拡大" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>＋</button>
          <button type="button" className="btn" onClick={() => randomize()}>おまかせ組み</button>
        </div>
      </div>
      <div className="stage" data-bg={bg}>
        <div className="style-tag">
          <small>{view === 'normal' ? 'Normal' : 'Style'} ・ {facingLabel}</small>
          <b>{vehicle.styleName(shown)}</b>
        </div>
        {view === 'custom' && <div className="hint">パーツをクリックで編集 ／ 左右にドラッグで回転</div>}
        <div
          className={`tilt${dragging ? ' dragging' : ''}`}
          style={{ transform: `rotateY(${local}deg)` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {/* 厚み: 傾けているあいだだけ、同じ図を少しずつ奥へ暗くして重ねる */}
          {local !== 0 && TILT_LAYERS.map((l) => (
            <BikeSvg key={l.depth} vehicle={vehicle} spec={shown} view={facing} viewBox={viewBox} className="tilt-back"
              style={{ transform: `translateZ(${-l.depth}px)`, filter: `brightness(${l.brightness})` }} />
          ))}
          <BikeSvg
            vehicle={vehicle}
            spec={shown}
            view={facing}
            viewBox={viewBox}
            style={local ? { filter: `brightness(${tiltBrightness(local)})` } : undefined}
            label={`${view === 'normal' ? `${vehicle.label}(ノーマル)` : vehicle.aria}(${facingLabel})`}
            onPart={view === 'custom' ? (part) => {
              if (dragged.current) { dragged.current = false; return; }
              if (vehicle.partMap[part]) onPart(vehicle.partMap[part]);
            } : undefined}
          />
        </div>
      </div>
      <div className="strip-head">おすすめのカスタム</div>
      <div className="strip" role="group" aria-label="おすすめのカスタム">
        {vehicle.presets.map((p, i) => (
          <button key={p.name} type="button" className="strip-item" aria-pressed={i === active} onClick={() => { applyPreset(i); setView('custom'); }}>
            <BikeSvg vehicle={vehicle} spec={{ ...vehicle.defaults, ...p.spec }} className="strip-thumb" />
            <span>{p.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
