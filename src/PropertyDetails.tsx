import { useCallback, useEffect, useMemo, useState } from 'react'
import './PropertyDetails.css'
import PropertyFeatureIcon, { type PropertyFeatureIconName } from './PropertyFeatureIcon'

// Tipos no mesmo formato do site (conferidos no Admin.tsx colado em 2026-12-07).
// `address` é opcional: hoje está nulo no Supabase, então o mapa usa
// bairro + cidade. Quando o endereço for preenchido, o mapa passa a usar
// o endereço exato sozinho, sem mexer no código.
export type PropertyDetailsData = {
  id: string
  title: string
  type: string
  city: string
  neighborhood: string | null
  address?: string | null
  price: number
  description: string | null
  bedrooms: number
  bathrooms: number
  parking: number
  area: number | null
  property_images?: { image_url: string; position: number }[]
  images?: { image_url: string; position: number }[]
  property_videos?: { video_url: string }[]
  videos?: { video_url: string }[]
}

const money = (value: number) =>
  Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })

export default function PropertyDetails({
  property,
  onInterest,
}: {
  property: PropertyDetailsData
  onInterest: () => void
}) {
  const media = useMemo(() => {
    const imageList = [...(property.property_images ?? property.images ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((img) => ({ type: 'image' as const, url: img.image_url }))
      .filter((item) => Boolean(item.url))
    const videoList = [...(property.property_videos ?? property.videos ?? [])]
      .map((video) => ({ type: 'video' as const, url: video.video_url }))
      .filter((item) => Boolean(item.url))
    return [...imageList, ...videoList]
  }, [property.property_images, property.images, property.property_videos, property.videos])
  const [index, setIndex] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  const current = media[Math.min(index, Math.max(media.length - 1, 0))]

  const prev = useCallback(
    () => media.length && setIndex((i) => (i - 1 + media.length) % media.length),
    [media.length],
  )
  const next = useCallback(
    () => media.length && setIndex((i) => (i + 1) % media.length),
    [media.length],
  )

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(false)
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, prev, next])

  const locationQuery = encodeURIComponent(
    property.address?.trim()
      ? `${property.address}, ${property.city}`
      : [property.neighborhood, property.city].filter(Boolean).join(', '),
  )
  const mapsEmbed = `https://www.google.com/maps?q=${locationQuery}&output=embed`
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${locationQuery}`


  const features: { icon: PropertyFeatureIconName; label: string; title: string }[] = [
    ...(property.type !== 'Terreno' && property.bedrooms > 0
      ? [{ icon: 'bedrooms' as const, label: `${property.bedrooms} quarto(s)`, title: 'Quartos' }]
      : []),
    ...(property.type !== 'Terreno' && property.bathrooms > 0
      ? [{ icon: 'bathrooms' as const, label: `${property.bathrooms} banheiro(s)`, title: 'Banheiros' }]
      : []),
    ...(property.type !== 'Terreno' && property.parking > 0
      ? [{ icon: 'parking' as const, label: `${property.parking} vaga(s)`, title: 'Vagas' }]
      : []),
    ...(property.area
      ? [{ icon: 'area' as const, label: `${property.area} m²`, title: 'Área' }]
      : []),
  ]

  return (
    <div className="pd">
      {/* Galeria: foto principal grande + miniaturas */}
      {media.length > 0 && current && (
        <section className="pd-gallery">
          {current.type === 'video' ? (
            <div className="pd-main pd-main-video">
              <video src={current.url} controls playsInline preload="metadata" />
              {media.length > 1 && (
                <span className="pd-counter">{index + 1} / {media.length}</span>
              )}
            </div>
          ) : (
            <button type="button" className="pd-main" onClick={() => setLightbox(true)} aria-label="Ampliar foto">
              <img src={current.url} alt={property.title} />
              {media.length > 1 && (
                <span className="pd-counter">{index + 1} / {media.length}</span>
              )}
            </button>
          )}
          {media.length > 1 && (
            <>
              <button type="button" className="pd-arrow pd-arrow-left" onClick={prev} aria-label="Foto anterior">‹</button>
              <button type="button" className="pd-arrow pd-arrow-right" onClick={next} aria-label="Próxima foto">›</button>
              <div className="pd-thumbs">
                {media.map((item, i) => (
                  <button
                    key={`${item.url}-${i}`}
                    type="button"
                    className={i === index ? 'pd-thumb pd-thumb-active' : 'pd-thumb'}
                    onClick={() => setIndex(i)}
                    aria-label={item.type === 'video' ? 'Vídeo do imóvel' : `Foto ${i + 1}`}
                  >
                    {item.type === 'video' ? (
                      <span className="pd-thumb-video">▶ Vídeo</span>
                    ) : (
                      <img src={item.url} alt="" loading="lazy" />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {media.length === 0 && (
        <div className="pd-gallery-placeholder">Fotos e vídeos deste imóvel em breve</div>
      )}

      {/* Lightbox em tela cheia */}
      {lightbox && current?.type === 'image' && (
        <div className="pd-lightbox" onClick={() => setLightbox(false)} role="dialog" aria-label="Foto ampliada">
          <img src={current.url} alt={property.title} />
          <span className="pd-lightbox-counter">{index + 1} / {media.length}</span>
          <button type="button" className="pd-arrow pd-arrow-left" onClick={(e) => { e.stopPropagation(); prev() }} aria-label="Foto anterior">‹</button>
          <button type="button" className="pd-arrow pd-arrow-right" onClick={(e) => { e.stopPropagation(); next() }} aria-label="Próxima foto">›</button>
        </div>
      )}

      {/* Título, preço e características */}
      <section className="pd-head">
        <div>
          <h1>{property.title}</h1>
          <p className="pd-place">
            {[property.type, property.neighborhood, property.city].filter(Boolean).join(' · ')}
          </p>
          {features.length > 0 && (
            <ul className="pd-features" aria-label="Características do imóvel">
              {features.map((f) => (
                <li key={f.label} title={f.title}>
                  <PropertyFeatureIcon name={f.icon} />
                  <span>{f.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="pd-buybox">
          <strong>{money(property.price)}</strong>
          <button type="button" className="pd-whatsapp" onClick={onInterest}>
            Tenho interesse neste imóvel
          </button>
        </div>
      </section>

      {/* Descrição embaixo, coluna estreita de leitura */}
      <section className="pd-section">
          <h2>Sobre este imóvel</h2>
          <p className="pd-description">{property.description || 'Entre em contato para saber mais sobre este imóvel.'}</p>
      </section>

      {/* Localização: mapa + botão GPS */}
      <section className="pd-section">
        <h2>Localização</h2>
        {property.address?.trim() && <p className="pd-address">{property.address}</p>}
        <div className="pd-map">
          <iframe title="Mapa do imóvel" src={mapsEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
        <a className="pd-gps" href={mapsLink} target="_blank" rel="noreferrer">
          Abrir no GPS
        </a>
        {!property.address?.trim() && (
          <p className="pd-map-note">Localização aproximada pela região. O endereço exato aparece aqui quando for preenchido no cadastro do imóvel.</p>
        )}
      </section>
    </div>
  )
}
