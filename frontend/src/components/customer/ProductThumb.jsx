import { useState } from 'react';
import { assetUrl } from '../../utils/assetUrl';

const TONES = [
  'from-blue-100 to-blue-200 text-blue-600',
  'from-emerald-100 to-emerald-200 text-emerald-600',
  'from-amber-100 to-amber-200 text-amber-600',
  'from-rose-100 to-rose-200 text-rose-600',
  'from-violet-100 to-violet-200 text-violet-600',
  'from-cyan-100 to-cyan-200 text-cyan-600',
];

const toneFor = (text = '') => {
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
};

const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || '?';

export default function ProductThumb({ src, name, className = '', textSize = 'text-4xl' }) {
  const [failed, setFailed] = useState(false);
  const url = assetUrl(src);

  if (!url || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br font-semibold ${toneFor(name)} ${textSize} ${className}`}
      >
        {initialsOf(name)}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-contain ${className}`}
    />
  );
}