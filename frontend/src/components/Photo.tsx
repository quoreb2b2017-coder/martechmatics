import Image, { type ImageProps } from 'next/image'

/**
 * Every photo goes through the Next.js image optimizer, Pixabay links
 * included, so readers get a resized WebP or AVIF instead of the full file.
 */
export function Photo(props: ImageProps) {
  return <Image {...props} />
}
