import { OPTIMIZED_SCENE_MEDIA } from './optimizedSceneMedia';
import type { OptimizedImageSources } from './optimizedMedia';

export type ImageFetchPriority = 'auto' | 'high' | 'low';

function toSrcSet(sources: OptimizedImageSources['webp']): string {
  return sources.map(({ src, width }) => `${src} ${width}w`).join(', ');
}

interface LoadResponsiveImageOptions {
  sizes: string;
  fetchPriority?: ImageFetchPriority;
  onImageCreated?: (image: HTMLImageElement) => void;
}

/** Load an AVIF srcset first, then fall back to its WebP srcset on decode errors. */
export function loadResponsiveImage(
  assetKey: string,
  { sizes, fetchPriority = 'auto', onImageCreated }: LoadResponsiveImageOptions
): Promise<HTMLImageElement> {
  const media = OPTIMIZED_SCENE_MEDIA[assetKey];
  if (!media) {
    return Promise.reject(new Error(`No optimized image is registered for ${assetKey}`));
  }

  const sourceSets = [media.avif, media.webp].filter(
    (sources): sources is OptimizedImageSources['webp'] => Boolean(sources?.length)
  );

  return new Promise((resolve, reject) => {
    const image = new Image();
    let sourceIndex = 0;
    image.decoding = 'async';
    image.sizes = sizes;
    image.fetchPriority = fetchPriority;
    onImageCreated?.(image);

    const loadNextSourceSet = () => {
      const sources = sourceSets[sourceIndex++];
      if (!sources?.length) {
        image.onload = null;
        image.onerror = null;
        reject(new Error(`All optimized image formats failed for ${assetKey}`));
        return;
      }

      image.onload = () => {
        void image.decode().then(
          () => {
            image.onload = null;
            image.onerror = null;
            resolve(image);
          },
          () => loadNextSourceSet()
        );
      };
      image.onerror = loadNextSourceSet;
      image.srcset = toSrcSet(sources);
      image.src = sources[sources.length - 1].src;
    };

    loadNextSourceSet();
  });
}
