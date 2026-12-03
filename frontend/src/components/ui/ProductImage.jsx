import { Package } from 'lucide-react';
import { assetUrl } from '../../utils/assetUrl';

export default function ProductImage({ src, alt, className = '', iconSize = 40 }) {
  const url = assetUrl(src);

  if (!url) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-300 ${className}`}>
        <Package size={iconSize} />
      </div>
    );
  }

  return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}