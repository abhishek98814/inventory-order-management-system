import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { assetUrl } from '../../utils/assetUrl';

export default function ProductImage({ src, alt = '', className = '', iconSize = 24 }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const url = src && !failed ? assetUrl(src) : null;

  if (!url) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`}>
        <Package size={iconSize} />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}