/**
 * Injects Cloudinary on-the-fly transformations (format auto, quality auto, width limit).
 * Automatically delivers modern WebP/AVIF and compressed images at the appropriate size.
 */
export function getOptimizedCloudinaryUrl(
    url: string | null | undefined,
    options: { width?: number; quality?: string } = {}
): string | null {
    if (!url) return null;
    if (!url.includes('res.cloudinary.com')) return url;

    // Avoid duplicate transformations if already applied
    if (url.includes('/image/upload/f_auto') || url.includes('/image/upload/q_auto')) {
        return url;
    }

    const { width, quality = 'auto' } = options;
    const transforms = ['f_auto', `q_${quality}`];
    if (width) {
        transforms.push(`w_${width}`, 'c_limit');
    }

    return url.replace('/image/upload/', `/image/upload/${transforms.join(',')}/`);
}
