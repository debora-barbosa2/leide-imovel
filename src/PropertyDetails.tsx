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
  onMoreInfo,
  onScheduleVisit,
}: {
  property: PropertyDetailsData
  onMoreInfo: () => void
  onScheduleVisit: () => void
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
      <section className="pd-hero">
        <div className="pd-hero-inner">
          <div className="pd-gallery-column">
            {media.length > 0 && current ? (
              <section className="pd-gallery" aria-label="Fotos e vídeos do imóvel">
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
                  </>
                )}
              </section>
            ) : (
              <div className="pd-gallery-placeholder">Fotos e vídeos deste imóvel em breve</div>
            )}

            {media.length > 1 && (
              <div className="pd-thumbs" aria-label="Miniaturas do imóvel">
                {media.map((item, i) => (
                  <button
                    key={`${item.url}-${i}`}
                    type="button"
                    className={i === index ? 'pd-thumb pd-thumb-active' : 'pd-thumb'}
                    onClick={() => setIndex(i)}
                    aria-label={item.type === 'video' ? 'Vídeo do imóvel' : `Foto ${i + 1}`}
                    aria-current={i === index ? 'true' : undefined}
                  >
                    {item.type === 'video' ? (
                      <span className="pd-thumb-video">▶ Vídeo</span>
                    ) : (
                      <img src={item.url} alt="" loading="lazy" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="pd-card" aria-label="Resumo e contato do imóvel">
            <div className="pd-card-price">
              <span>Valor de venda</span>
              <strong>{money(property.price)}</strong>
            </div>

            <div className="pd-card-body">
              <p className="pd-place">
                {[property.neighborhood, property.city].filter(Boolean).join(' · ')}
              </p>
              <p className="pd-type">{property.type}</p>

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

              <div className="pd-actions">
                <button type="button" className="pd-action pd-action-secondary" onClick={onMoreInfo}>
                  Mais informações
                </button>
                <button type="button" className="pd-action pd-action-secondary" onClick={onScheduleVisit}>
                  Agendar visita
                </button>
                <button type="button" className="pd-action pd-action-whatsapp" onClick={onMoreInfo}>
                  Enviar WhatsApp
                </button>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {lightbox && current?.type === 'image' && (
        <div className="pd-lightbox" onClick={() => setLightbox(false)} role="dialog" aria-label="Foto ampliada">
          <img src={current.url} alt={property.title} />
          <span className="pd-lightbox-counter">{index + 1} / {media.length}</span>
          <button type="button" className="pd-arrow pd-arrow-left" onClick={(e) => { e.stopPropagation(); prev() }} aria-label="Foto anterior">‹</button>
          <button type="button" className="pd-arrow pd-arrow-right" onClick={(e) => { e.stopPropagation(); next() }} aria-label="Próxima foto">›</button>
        </div>
      )}

      <div className="pd-content">
        <section className="pd-section pd-description-section">
          <span className="pd-eyebrow">{[property.type, property.neighborhood, property.city].filter(Boolean).join(' · ')}</span>
          <h1>{property.title}</h1>
          <h2>Sobre este imóvel</h2>
          <p className="pd-description">{property.description || 'Entre em contato pelo WhatsApp para saber mais sobre este imóvel.'}</p>
        </section>

        <section className="pd-section pd-location-section">
          <div className="pd-location-heading">
            <div>
              <span className="pd-eyebrow">ONDE FICA</span>
              <h2>Localização</h2>
              {property.address?.trim() ? (
                <p className="pd-address">{property.address}</p>
              ) : (
                <p className="pd-address">{[property.neighborhood, property.city].filter(Boolean).join(' · ')}</p>
              )}
            </div>
            <a className="pd-gps" href={mapsLink} target="_blank" rel="noreferrer">
              Abrir no GPS
            </a>
          </div>
          <div className="pd-map">
            <iframe title="Mapa do imóvel" src={mapsEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
          {!property.address?.trim() && (
            <p className="pd-map-note">Localização aproximada pela região. O endereço exato aparece aqui quando for preenchido no cadastro do imóvel.</p>
          )}
        </section>
      </div>

      <div className="pd-mobile-actions" aria-label="Contato rápido pelo WhatsApp">
        <button type="button" onClick={onMoreInfo}>Mais informações</button>
        <button type="button" className="pd-mobile-whatsapp" onClick={onScheduleVisit}>Agendar visita</button>
      </div>
    </div>
  )
}
