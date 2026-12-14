import React, { useId } from 'react';
import { garmentImagePath, getWardrobeItemById } from '../utils/wardrobeData';

// Small illustrations use the actual fabric colors, even in the outfit cards.
function CottonPreview({ item, className }) {
  const id = useId();
  const vest = item.id.startsWith('vest_');
  const socks = item.id.startsWith('socks_');
  const outline = vest
    ? 'M34 5 L42 7 C42 32 58 32 58 7 L66 5 Q66 29 76 36 L79 92 Q50 98 21 92 L24 36 Q34 29 34 5Z'
    : socks
      ? 'M40 8H75V53Q83 71 62 76L27 91C14 94 5 78 19 71L40 56Z'
      : 'M14 21 Q50 24 86 21 L94 78 L54 80 L50 61 L46 80 L6 78Z';
  const draw = path => <path d={path} fill="none" stroke="#221d2d" strokeOpacity=".24" strokeWidth="1.3" />;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#211124" stopOpacity=".23" />
          <stop offset=".21" stopColor="white" stopOpacity=".13" />
          <stop offset=".37" stopOpacity=".12" />
          <stop offset=".53" stopColor="white" stopOpacity=".1" />
          <stop offset=".83" stopOpacity=".08" />
          <stop offset="1" stopOpacity=".24" />
        </linearGradient>
        <pattern id={id + '-weave'} width={vest || socks ? 3 : 12} height="12" patternUnits="userSpaceOnUse">
          <path d={item.pattern === 2 ? 'M1 0V12 M0 1H12' : 'M1 0V12'} stroke="white"
            strokeOpacity={item.pattern ? .45 : .18} strokeWidth={item.pattern === 2 ? 1.7 : .8} />
        </pattern>
        <g id={id + '-piece'}>
          <path fill={item.color} d={outline} stroke="#33152f" strokeOpacity=".19" />
          <path d={outline} fill={'url(#' + id + '-weave)'} />
          <path d={outline} fill={'url(#' + id + ')'} />
          {vest ? <>
            {draw('M39 7 C38 37 62 37 61 7 M32 8 Q30 27 23 33 M68 8 Q70 27 77 33 M22 88 Q50 94 78 88')}
            <path d="M28 43L34 85L39 57 M70 42L62 86L74 78" fill="#321e24" opacity=".07" />
          </> : socks ? <>
            {draw('M40 18H75 M25 67L38 86 M61 76Q56 59 75 53')}
            <path d="M40 13H75" stroke="#241226" strokeOpacity=".15" strokeWidth="8" />
          </> : <>
            <path d="M14 21Q50 24 86 21L87 31Q50 34 13 31Z" fill="#202133" />
            <rect x="45" y="25" width="10" height="4" rx="1" fill="#fdf4e1" />
            {draw('M8 74L45 76 M55 76L92 74 M44 32V53Q50 55 56 53V32')}
            <path d="M24 32L15 66L29 47 M75 32L86 65L72 50" fill="#211c34" opacity=".15" />
          </>}
        </g>
      </defs>
      {socks && <use href={'#' + id + '-piece'} transform="translate(22 1) scale(.98)" />}
      <use href={'#' + id + '-piece'} />
    </svg>
  );
}

export default function GarmentPreview({ item, className = 'garment-preview' }) {
  if (item.pieces) {
    return (
      <span className={className + ' outfit-preview'} aria-hidden="true">
        {Object.entries(item.pieces).map(([slot, id]) => (
          <GarmentPreview key={slot} item={getWardrobeItemById(id)} className={'outfit-' + slot} />
        ))}
      </span>
    );
  }
  const src = garmentImagePath(item);
  if (!src) {
    return <CottonPreview item={item} className={className} />;
  }
  const lilac = item.id === 'tshirt_original';
  return (
    <img className={className} src={src}
      data-tone={lilac ? 'lilac' : undefined} alt="" />
  );
}
