import { useId, useMemo, type CSSProperties, type MouseEvent } from 'react';
import type { Spec, Vehicle } from '../catalog/types';
import { drawView, type View } from '../render/views';

/** 1枚の画面に図が何枚あっても、切り抜き・模様・グラデーションの id がぶつからないようにする */
export const scopeIds = (svg: string, prefix: string) => svg.replace(/(id="|url\(#)(\w+)/g, `$1${prefix}$2`);

/** 車両図。viewBox を変えると一部分(サムネイル)だけを表示できる */
export function BikeSvg({ vehicle, spec, view = 'right', viewBox = '0 0 800 440', label, className, style, onPart }: {
  vehicle: Vehicle;
  spec: Spec;
  /** 向き(右側面・正面・左側面・背面) */
  view?: View;
  viewBox?: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** 図の部位がクリックされたとき(data-part の値) */
  onPart?: (part: string) => void;
}) {
  const prefix = useId().replace(/[^\w]/g, '');
  const html = useMemo(() => scopeIds(drawView(vehicle, spec, view), prefix), [vehicle, spec, view, prefix]);
  const onClick = onPart
    ? (e: MouseEvent<SVGSVGElement>) => {
        const part = (e.target as Element).closest('[data-part]')?.getAttribute('data-part');
        if (part) onPart(part);
      }
    : undefined;
  return (
    <svg
      className={view === 'left' ? `${className ?? ''} view-left`.trim() : className}
      style={style}
      viewBox={viewBox}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onClick={onClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
