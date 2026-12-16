import type { ImgHTMLAttributes } from 'react';
import { OPTIMIZED_MEDIA } from '../utils/optimizedMedia';
import type { OptimizedImageVariant } from '../utils/optimizedMedia';

interface OptimizedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> {
  asset: string;
  sizes: string;
}

function toSrcSet(variants: OptimizedImageVariant[]): string {
  return variants.map(({ src, width }) => `${src} ${width}w`).join(', ');
}

export function OptimizedImage({
  asset,
  sizes,
  loading = 'lazy',
  decoding = 'async',
  ...imageProps
}: OptimizedImageProps) {
  const media = OPTIMIZED_MEDIA[asset];
  if (!media) {
    return <img {...imageProps} src={asset} loading={loading} decoding={decoding} />;
  }

  const fallback = media.webp[media.webp.length - 1]?.src ?? asset;

  return (
    <picture className="block w-full">
      {media.avif && (
        <source type="image/avif" srcSet={toSrcSet(media.avif)} sizes={sizes} />
      )}
      <source type="image/webp" srcSet={toSrcSet(media.webp)} sizes={sizes} />
      <img
        {...imageProps}
        src={fallback}
        sizes={sizes}
        loading={loading}
        decoding={decoding}
      />
    </picture>
  );
}
