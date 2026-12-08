import { useState, type CSSProperties } from 'react'
import { img, type MediaKey } from '../data/content'

type Props = {
  k: MediaKey
  alt: string
  sizes?: string
  className?: string
  style?: CSSProperties
  eager?: boolean
  /** keep the photo's own aspect ratio (default true) */
  ratio?: boolean
}

/** Responsive, lazy work photo with a blurred placeholder while it loads. */
export default function Img({ k, alt, sizes, className = '', style, eager, ratio = true }: Props) {
  const m = img(k, sizes)
  const [loaded, setLoaded] = useState(false)
  return (
    <img
      src={m.src}
      srcSet={m.srcSet}
      sizes={m.sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      className={`transition-[filter] duration-700 ${loaded ? '' : 'blur-md'} ${className}`}
      style={{
        ...(ratio ? m.style : {}),
        backgroundImage: loaded ? undefined : `url(${m.lqip})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        ...style,
      }}
    />
  )
}
