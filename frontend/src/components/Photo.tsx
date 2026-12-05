import Image, { type ImageProps } from 'next/image'

/** Pixabay photos stay on Pixabay. The browser loads that link; we do not copy the file. */
export function Photo(props: ImageProps) {
  const src = typeof props.src === 'string' ? props.src : ''
  return <Image {...props} unoptimized={props.unoptimized || src.startsWith('https://cdn.pixabay.com/')} />
}
