
import { useEffect, useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import Admin from './Admin'


const WHATSAPP_NUMBER = '5551985255054'
const LEIDE_PHOTO_URL =
  'https://watowpzuhbdxwmhuoews.supabase.co/storage/v1/object/public/property-images/leide-profile.jpeg'
const ADMIN_URL = '/admin'

type Property = {
  id: string
  type: string
  title: string
  city: string
  neighborhood: string | null
  price: number
  description: string | null
  bedrooms: number
  bathrooms: number
  parking: number
  area: number | null
  images: { image_url: string; position: number }[]
  videos: { video_url: string }[]
}

function App() {
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedType, setSelectedType] = useState('Todos')
  const [selectedCity, setSelectedCity] = useState('Todas')
  const [maxPrice, setMaxPrice] = useState('')
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)
  const [activeMediaIndex, setActiveMediaIndex] = useState(0)
  const [showInterestForm, setShowInterestForm] = useState(false)
  const [interestName, setInterestName] = useState('')
  const [interestPhone, setInterestPhone] = useState('')
  const [interestSubmitting, setInterestSubmitting] = useState(false)

  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const whatsappButton = (
  <a
    href={`https://wa.me/${WHATSAPP_NUMBER}`}
    target="_blank"
    rel="noopener noreferrer"
    className="whatsapp-float"
    aria-label="Fale conosco pelo WhatsApp"
    title="Fale conosco pelo WhatsApp"
  >
    <svg
      viewBox="0 0 32 32"
      width="30"
      height="30"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16 .5A15.5 15.5 0 0 0 2.7 24l-2 7.3 7.5-2A15.5 15.5 0 1 0 16 .5Zm0 28.3a12.7 12.7 0 0 1-6.5-1.8l-.5-.3-4.4 1.2 1.2-4.3-.3-.5A12.7 12.7 0 1 1 16 28.8Zm7-9.5c-.4-.2-2.2-1.1-2.6-1.2-.3-.1-.6-.2-.8.2-.3.4-1 1.2-1.2 1.4-.2.2-.4.3-.8.1-.4-.2-1.6-.6-3-1.9-1.1-1-1.9-2.2-2.1-2.6-.2-.4 0-.6.2-.8l.6-.7c.2-.2.2-.4.4-.6.1-.2 0-.5 0-.7-.1-.2-.8-2-1.1-2.7-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.4-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.5c.2.2 2.4 3.7 5.8 5.1.8.4 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 2.2-.9 2.5-1.8.3-.9.3-1.6.2-1.8-.1-.2-.3-.3-.7-.5Z" />
    </svg>
  </a>
)

  // CARREGA OS IMÓVEIS DISPONÍVEIS
  useEffect(() => {
    async function loadProperties() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('properties')
        .select(`
          *,
          images:property_images(image_url, position),
          videos:property_videos(video_url)
        `)
        .eq('status', 'available')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Erro ao carregar imóveis:', error)
        setError('Não foi possível carregar os imóveis. Tente novamente.')
        setProperties([])
      } else {
        const formattedData = (data || []).map((property) => ({
          ...property,
          images: [...(property.images || [])].sort(
            (a, b) => a.position - b.position
          ),
          videos: property.videos || [],
        }))

        setProperties(formattedData as Property[])
      }

      setLoading(false)
    }

    loadProperties()
  }, [])

  // REGISTRA VISUALIZAÇÃO DE UM IMÓVEL
 // REGISTRA VISUALIZAÇÃO DE UM IMÓVEL
useEffect(() => {
  const propertyId = selectedProperty?.id

  if (!propertyId) return

  async function registerView() {
    const { error } = await supabase
      .from('leide_analytics')
      .insert({
        event_type: 'property_view',
        property_id: propertyId,
      })

    if (error) {
      console.error('Erro ao registrar visualização:', error)
    }
  }

  registerView()
}, [selectedProperty])

  if (path.startsWith('/admin')) {
    return <Admin />
  }

  const formatPrice = (price: number) =>
    Number(price).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    })

  const getLocation = (property: Property) =>
    [property.neighborhood, property.city, 'RS']
      .filter(Boolean)
      .join(' · ')

  const getImage = (property: Property) =>
    property.images?.[0]?.image_url || null

  const selectedMedia = selectedProperty
    ? [
        ...(selectedProperty.images || []).map((image) => ({
          type: 'image' as const,
          url: image.image_url,
        })),
        ...(selectedProperty.videos || []).map((video) => ({
          type: 'video' as const,
          url: video.video_url,
        })),
      ]
    : []

  function openProperty(property: Property) {
    setActiveMediaIndex(0)
    setSelectedProperty(property)
  }

  function changeMedia(direction: number) {
    setActiveMediaIndex((current) => {
      if (selectedMedia.length === 0) return 0

      return (
        (current + direction + selectedMedia.length) %
        selectedMedia.length
      )
    })
  }


  const cities = Array.from(
    new Set(properties.map((property) => property.city).filter(Boolean))
  ).sort()

  const filteredProperties = properties.filter((property) => {
    const matchesType =
      selectedType === 'Todos' || property.type === selectedType

    const matchesCity =
      selectedCity === 'Todas' || property.city === selectedCity

    const searchableText = [
      property.title,
      property.city,
      property.neighborhood || '',
      property.type,
    ]
      .join(' ')
      .toLowerCase()

    const matchesSearch = searchableText.includes(search.toLowerCase())

    const matchesPrice =
      maxPrice === '' || property.price <= Number(maxPrice)

    return matchesType && matchesCity && matchesSearch && matchesPrice
  })

  // REGISTRA INTERESSE E ENVIA PARA O WHATSAPP
  async function handlePropertyInterest(property: Property) {
    if (interestSubmitting) return

    const cleanPhone = interestPhone.replace(/\D/g, '')

    if (cleanPhone.length < 10) {
      alert('Informe um número de WhatsApp válido com DDD.')
      return
    }

    setInterestSubmitting(true)

    const whatsappMessage = [
      `Olá! Meu nome é ${interestName.trim()}.`,
      'Tenho interesse neste imóvel anunciado no site da Leide Imóveis.',
      '',
      `Imóvel: ${property.title}`,
      `Localização: ${getLocation(property)}`,
      `Valor: ${formatPrice(property.price)}`,
      `Meu WhatsApp: ${interestPhone}`,
    ].join('\n')

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      whatsappMessage
    )}`

    // ABRE O WHATSAPP DURANTE A AÇÃO DO USUÁRIO
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer')

    // REGISTRA O CLIQUE NAS ANÁLISES
    const { error: analyticsError } = await supabase
      .from('leide_analytics')
      .insert({
        event_type: 'interest_click',
        property_id: property.id,
      })

    if (analyticsError) {
      console.error('Erro ao registrar clique:', analyticsError)
    }

    // REGISTRA O INTERESSADO NO PAINEL ADMINISTRATIVO
    const { error } = await supabase.from('leide_leads').insert({
      name: interestName.trim(),
      phone: cleanPhone,
      property_id: property.id,
      interest: `Interesse no imóvel: ${property.title}`,
      notes: `Localização: ${getLocation(property)} | Valor: ${formatPrice(property.price)}`,
      status: 'new',
    })

    setInterestSubmitting(false)

    if (error) {
      console.error('Erro ao registrar interesse:', error)
      alert(`Não foi possível registrar o interesse: ${error.message}`)
      return
    }

    setShowInterestForm(false)
    setInterestName('')
    setInterestPhone('')

    alert('Interesse registrado com sucesso!')
  }

  function openWhatsApp(message: string) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  function PropertyCard({
    property,
    index,
  }: {
    property: Property
    index: number
  }) {
    return (
      <article className="property-card">
        <button
          type="button"
          className="property-card-image-button"
          onClick={() => openProperty(property)}
          aria-label={`Ver detalhes de ${property.title}`}
        >
          <div className="property-image">
            {getImage(property) ? (
              <img src={getImage(property)!} alt={property.title} />
            ) : (
              <div className="property-image-placeholder">
                <span>FOTOS EM BREVE</span>
              </div>
            )}

            <span className="property-number">
              {String(index + 1).padStart(2, '0')}
            </span>

            <span className="property-sale-tag">À VENDA</span>
          </div>
        </button>

        <div className="property-info">
          <span className="property-type">{property.type}</span>
          <h3>{property.title}</h3>
          <p className="property-location">{getLocation(property)}</p>

          <strong className="property-price">
            {formatPrice(property.price)}
          </strong>

          <div className="property-details">
            {property.type !== 'Terreno' && (
              <>
                <span>{property.bedrooms ?? 0} quartos</span>
                <span>{property.bathrooms ?? 0} banheiros</span>
                <span>{property.parking ?? 0} vagas</span>
              </>
            )}

            {property.area ? <span>{property.area} m²</span> : null}
          </div>

          <button
            type="button"
            className="property-link"
            onClick={() => openProperty(property)}
          >
            Ver detalhes <span>↗</span>
          </button>
        </div>
      </article>
    )
  }

  const header = (
    <header className="header">
      <a href="/" className="brand" aria-label="Leide Imóveis - página inicial">
        <svg viewBox="0 0 44 36" fill="none" aria-hidden="true">
          <path d="M3 18L22 3L41 18" stroke="currentColor" strokeWidth="2.5" />
          <path d="M9 16V32H35V16" stroke="currentColor" strokeWidth="2.5" />
          <path d="M18 32V22H26V32" stroke="#D92332" strokeWidth="2.5" />
        </svg>

        <span>
          leide<span className="brand-red">.</span>
          <small>IMÓVEIS</small>
        </span>
      </a>

      <nav className="navigation" aria-label="Navegação principal">
        <a className={path === '/' ? 'active' : ''} href="/">
          Início
        </a>

        <a className={path === '/comprar' ? 'active' : ''} href="/comprar">
          Comprar imóvel
        </a>

        <a className={path === '/anunciar' ? 'active' : ''} href="/anunciar">
          Anuncie seu imóvel
        </a>

        <a className={path === '/sobre' ? 'active' : ''} href="/sobre">
          Sobre a empresa
        </a>
      </nav>

      <a href="/contato" className="header-contact">
        Contato <span>↗</span>
      </a>
    </header>
  )

  const footer = (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand-block">
          <a href="/" className="footer-brand">
            leide<span>.</span>
            <small>IMÓVEIS</small>
          </a>

          <p>Seu próximo capítulo começa aqui.</p>
        </div>

        <div className="footer-column">
          <h3>Navegação</h3>
          <a href="/">Início</a>
          <a href="/comprar">Comprar imóvel</a>
          <a href="/anunciar">Anuncie seu imóvel</a>
          <a href="/sobre">Sobre a empresa</a>
          <a href={ADMIN_URL} className="admin-link">
            Área administrativa
          </a>
        </div>

        <div className="footer-column">
          <h3>Atendimento</h3>
          <a href="/contato">Fale conosco</a>

          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>

          <a
            href="https://www.facebook.com/isleidecorretora/?locale=pt_BR"
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>

          <a
            href="https://www.instagram.com/leidegomesfreitas/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 Leide Imóveis. Todos os direitos reservados.</span>
        <a href="/contato">Entre em contato</a>
      </div>
    </footer>
  )

  // PÁGINA DE DETALHES DO IMÓVEL
  if (selectedProperty) {
    return (
      <main>
        {header}

        <div className="detail-topbar">
          <button
            className="back-button"
            onClick={() => {
              setSelectedProperty(null)
              setActiveMediaIndex(0)
              setShowInterestForm(false)
            }}
          >
            ← Voltar aos imóveis
          </button>

          <span>LEIDE IMÓVEIS · VENDA</span>
        </div>

        <section className="detail-page">
          <div className="detail-gallery">
            {selectedMedia.length > 0 ? (
              <>
                <div className="detail-carousel-main">
                  {selectedMedia[activeMediaIndex]?.type === 'image' ? (
                    <img
                      src={selectedMedia[activeMediaIndex].url}
                      alt={`${selectedProperty.title} - mídia ${activeMediaIndex + 1}`}
                    />
                  ) : (
                    <video
                      key={selectedMedia[activeMediaIndex].url}
                      src={selectedMedia[activeMediaIndex].url}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label={`${selectedProperty.title} - vídeo ${activeMediaIndex + 1}`}
                    />
                  )}

                  {selectedMedia.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="detail-carousel-arrow detail-carousel-prev"
                        onClick={() => changeMedia(-1)}
                        aria-label="Mídia anterior"
                      >
                        ‹
                      </button>

                      <button
                        type="button"
                        className="detail-carousel-arrow detail-carousel-next"
                        onClick={() => changeMedia(1)}
                        aria-label="Próxima mídia"
                      >
                        ›
                      </button>

                      <span className="detail-carousel-counter">
                        {activeMediaIndex + 1} / {selectedMedia.length}
                      </span>
                    </>
                  )}
                </div>

                {selectedMedia.length > 1 && (
                  <div className="detail-carousel-thumbnails">
                    {selectedMedia.map((media, index) => (
                      <button
                        key={media.url}
                        type="button"
                        className={
                          activeMediaIndex === index
                            ? 'detail-carousel-thumb active'
                            : 'detail-carousel-thumb'
                        }
                        onClick={() => setActiveMediaIndex(index)}
                        aria-label={`Ver mídia ${index + 1}`}
                      >
                        {media.type === 'image' ? (
                          <img src={media.url} alt="" />
                        ) : (
                          <span className="detail-video-thumb">▶ Vídeo</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="detail-gallery-placeholder">
                Fotos e vídeos deste imóvel em breve
              </div>
            )}
          </div>

          <div className="detail-content">
            <span className="property-type">{selectedProperty.type}</span>

            <h1>{selectedProperty.title}</h1>

            <p className="detail-location">
              {getLocation(selectedProperty)}
            </p>

            <strong className="detail-price">
              {formatPrice(selectedProperty.price)}
            </strong>

            <p className="detail-description">
              {selectedProperty.description ||
                'Entre em contato para saber mais sobre este imóvel.'}
            </p>

            <div className="detail-features">
              {selectedProperty.type !== 'Terreno' && (
                <>
                  <div>
                    <strong>{selectedProperty.bedrooms ?? 0}</strong>
                    <span>Quartos</span>
                  </div>

                  <div>
                    <strong>{selectedProperty.bathrooms ?? 0}</strong>
                    <span>Banheiros</span>
                  </div>

                  <div>
                    <strong>{selectedProperty.parking ?? 0}</strong>
                    <span>Vagas</span>
                  </div>
                </>
              )}

              <div>
                <strong>
                  {selectedProperty.area
                    ? `${selectedProperty.area} m²`
                    : '—'}
                </strong>
                <span>Área</span>
              </div>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={() => setShowInterestForm(true)}
            >
              Tenho interesse neste imóvel <span>↗</span>
            </button>

            {showInterestForm && (
              <div className="interest-modal-overlay">
                <form
                  className="interest-modal"
                  onSubmit={(event) => {
                    event.preventDefault()
                    handlePropertyInterest(selectedProperty)
                  }}
                >
                  <button
                    type="button"
                    className="interest-modal-close"
                    onClick={() => setShowInterestForm(false)}
                    aria-label="Fechar formulário"
                  >
                    ×
                  </button>

                  <span className="section-index">LEIDE IMÓVEIS</span>

                  <h2>Vamos conversar?</h2>

                  <p>
                    Informe seus dados para que a Leide possa identificar seu
                    interesse e continuar o atendimento.
                  </p>

                  <label>
                    Seu nome
                    <input
                      type="text"
                      value={interestName}
                      onChange={(event) => setInterestName(event.target.value)}
                      placeholder="Digite seu nome"
                      required
                      minLength={2}
                    />
                  </label>

                  <label>
                    Seu WhatsApp com DDD
                    <input
                      type="tel"
                      value={interestPhone}
                      onChange={(event) => setInterestPhone(event.target.value)}
                      placeholder="Ex.: (51) 99999-9999"
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={interestSubmitting}
                  >
                    {interestSubmitting
                      ? 'Enviando...'
                      : 'Enviar e continuar pelo WhatsApp'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>

        {footer}
        {whatsappButton}
      </main>
    )
  }

  // PÁGINA SOBRE
  if (path === '/sobre') {
    return (
      <main>
        {header}

        <section className="page-banner">
          <span className="section-index">LEIDE IMÓVEIS</span>
          <h1>Sobre a empresa</h1>
          <p>Conheça quem acompanha você na busca pelo seu próximo imóvel.</p>
        </section>

        <section className="about-page-section">
          <div className="about-page-photo-wrap">
            <img
              src={LEIDE_PHOTO_URL}
              alt="Leide, responsável pela Leide Imóveis"
              className="about-page-photo"
            />
          </div>

          <div className="about-page-copy">
            <span className="eyebrow">PRAZER, SOU A LEIDE</span>

            <h2>
              Mais do que encontrar um imóvel,
              <span> é acompanhar uma nova etapa.</span>
            </h2>

            <p>
              A Leide Imóveis acredita que encontrar um imóvel é uma decisão
              importante. Por isso, o atendimento é conduzido com atenção,
              transparência e cuidado em cada etapa da negociação.
            </p>

            <p>
              Nosso objetivo é ajudar você a encontrar uma opção que faça
              sentido para suas necessidades, seus planos e seu momento de vida.
            </p>

            <button
              className="primary-button"
              onClick={() =>
                openWhatsApp(
                  'Olá, Leide! Gostaria de conhecer melhor a imobiliária.'
                )
              }
            >
              Converse com a Leide <span>↗</span>
            </button>
          </div>
        </section>

        <section className="about-values">
          <div>
            <span>01</span>
            <h3>Atendimento próximo</h3>
            <p>Uma conversa clara e atenta às necessidades de cada cliente.</p>
          </div>

          <div>
            <span>02</span>
            <h3>Transparência</h3>
            <p>Informações apresentadas com clareza durante a negociação.</p>
          </div>

          <div>
            <span>03</span>
            <h3>Acompanhamento</h3>
            <p>Suporte ao cliente durante as etapas de escolha e compra.</p>
          </div>
        </section>

        {footer}
        {whatsappButton}
      </main>
    )
  }

  // PÁGINA ANUNCIAR
  if (path === '/anunciar') {
    return (
      <main>
        {header}

        <section className="page-banner">
          <span className="section-index">PROPRIETÁRIOS</span>
          <h1>Anuncie seu imóvel</h1>
          <p>Está pensando em vender? Entre em contato com a Leide Imóveis.</p>
        </section>

        <section className="announce-section">
          <div className="announce-card">
            <span className="announce-number">01 — FALE COM A GENTE</span>

            <h2>Seu imóvel pode ser o próximo anunciado.</h2>

            <p>
              Conte um pouco sobre o imóvel que deseja vender. A Leide poderá
              conversar com você para conhecer os detalhes e orientar os
              próximos passos.
            </p>

            <button
              className="primary-button"
              onClick={() =>
                openWhatsApp(
                  'Olá! Gostaria de anunciar meu imóvel para venda na Leide Imóveis. Como podemos começar?'
                )
              }
            >
              Quero anunciar meu imóvel <span>↗</span>
            </button>
          </div>

          <div className="announce-side">
            <h3>Como começar?</h3>

            <ol>
              <li>Entre em contato pelo WhatsApp.</li>
              <li>Envie as informações e fotos do imóvel.</li>
              <li>Aguarde o retorno para alinhar os próximos passos.</li>
            </ol>
          </div>
        </section>

        {footer}
        {whatsappButton}
      </main>
    )
  }

  // PÁGINA CONTATO
  if (path === '/contato') {
    return (
      <main>
        {header}

        <section className="page-banner">
          <span className="section-index">ATENDIMENTO</span>
          <h1>Entre em contato</h1>
          <p>
            Estamos disponíveis para conversar sobre sua busca ou venda de
            imóvel.
          </p>
        </section>

        <section className="contact-section">
          <div className="contact-card">
            <span>FALE DIRETAMENTE</span>
            <h2>WhatsApp</h2>
            <p>
              Converse com a Leide para tirar dúvidas ou falar sobre um imóvel.
            </p>

            <a
              className="primary-button"
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                'Olá, Leide! Acessei o site da Leide Imóveis e gostaria de conversar.'
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              Abrir WhatsApp <span>↗</span>
            </a>
          </div>

          <div className="contact-card contact-card-dark">
            <span>ENCONTRE SEU IMÓVEL</span>
            <h2>Comprar</h2>
            <p>Veja os imóveis disponíveis para venda no catálogo.</p>

            <a className="primary-button" href="/comprar">
              Ver imóveis <span>↗</span>
            </a>
          </div>
        </section>

        {footer}
        {whatsappButton}
      </main>
    )
  }

  // PÁGINA COMPRAR
  if (path === '/comprar') {
    return (
      <main>
        {header}

        <section className="page-banner">
          <span className="section-index">LEIDE IMÓVEIS · VENDA</span>
          <h1>Imóveis à venda</h1>
          <p>Encontre opções e descubra qual combina com seus planos.</p>
        </section>

        <section className="catalog-section">
          <div className="catalog-filters">
            <label className="search-input">
              <span>Buscar por imóvel, bairro ou cidade</span>
              <input
                type="text"
                placeholder="Ex.: casa em Gravataí"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <label className="search-select">
              <span>Tipo de imóvel</span>
              <select
                value={selectedType}
                onChange={(event) => setSelectedType(event.target.value)}
              >
                <option>Todos</option>
                <option>Casa</option>
                <option>Apartamento</option>
                <option>Terreno</option>
              </select>
            </label>

            <label className="search-select">
              <span>Cidade</span>
              <select
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
              >
                <option value="Todas">Todas</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>

            <label className="search-select">
              <span>Preço máximo</span>
              <select
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              >
                <option value="">Sem limite</option>
                <option value="150000">Até R$ 150 mil</option>
                <option value="250000">Até R$ 250 mil</option>
                <option value="400000">Até R$ 400 mil</option>
                <option value="600000">Até R$ 600 mil</option>
                <option value="1000000">Até R$ 1 milhão</option>
              </select>
            </label>
          </div>

          <div className="catalog-heading">
            <div>
              <span className="section-index">CATÁLOGO</span>
              <h2>Encontre seu imóvel</h2>
            </div>

            <span>{filteredProperties.length} imóvel(is) encontrado(s)</span>
          </div>

          {loading ? (
            <p className="empty-result">Carregando imóveis...</p>
          ) : error ? (
            <p className="empty-result">{error}</p>
          ) : (
            <div className="property-grid">
              {filteredProperties.map((property, index) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  index={index}
                />
              ))}

              {filteredProperties.length === 0 && (
                <p className="empty-result">
                  Nenhum imóvel encontrado com esses filtros.
                </p>
              )}
            </div>
          )}
        </section>

        {footer}
        {whatsappButton}
      </main>
    )
  }

  // PÁGINA INICIAL
  return (
    <main>
      {header}

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            LEIDE IMÓVEIS · VENDA
          </div>

          <h1>
            O próximo
            <br />
            capítulo da
            <br />
            sua história<span className="brand-red">.</span>
          </h1>

          <p>
            Por trás de cada imóvel existe um sonho e eu estou aqui para te
            ajudar. Vamos encontrar o seu?
          </p>

          <a href="/comprar" className="primary-button">
            Encontre seu imóvel <span>↗</span>
          </a>

          <div className="hero-note">
            <span className="note-number">01</span>
            <span>SEU NOVO COMEÇO PODE ESTAR AQUI</span>
          </div>
        </div>

        <div className="hero-visual">
  <div className="hero-image hero-logo-container">
    <img
  src="/alto-padrao.jfif"
  alt="Leide Imóveis"
  className="hero-main-logo"
/>
  </div>


          <div className="image-label">
            <span>LEIDE IMÓVEIS</span>
            <span>ESPAÇOS, HISTÓRIAS E POSSIBILIDADES.</span>
          </div>

          <div className="hero-stamp">
            SEU LUGAR
            <br />
            EXISTE.
          </div>
        </div>
      </section>

      <section className="home-search-section">
        <div className="home-search-heading">
          <span className="section-index">ENCONTRE SEU IMÓVEL</span>
          <h2>O que você procura?</h2>
        </div>

        <div className="home-search-controls">
          <label className="search-input">
            <span>Imóvel, bairro ou cidade</span>
            <input
              type="text"
              placeholder="Digite sua busca"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <label className="search-select">
            <span>Tipo de imóvel</span>
            <select
              value={selectedType}
              onChange={(event) => setSelectedType(event.target.value)}
            >
              <option>Todos</option>
              <option>Casa</option>
              <option>Apartamento</option>
              <option>Terreno</option>
            </select>
          </label>

          <a
            href="/comprar"
            className="search-button"
            onClick={() => {
              sessionStorage.setItem('leide-search', search)
              sessionStorage.setItem('leide-type', selectedType)
            }}
          >
            ↗
          </a>
        </div>
      </section>

      <section className="properties-section" id="imoveis">
        <div className="section-top">
          <div>
            <span className="section-index">IMÓVEIS DISPONÍVEIS</span>

            <h2>
              Encontre seu
              <br />
              próximo <span>endereço.</span>
            </h2>
          </div>

          <div className="section-top-action">
            <p>Confira algumas das opções disponíveis para venda.</p>
            <a href="/comprar" className="text-link">
              Ver todos os imóveis ↗
            </a>
          </div>
        </div>

        {loading ? (
          <p className="empty-result">Carregando imóveis...</p>
        ) : error ? (
          <p className="empty-result">{error}</p>
        ) : (
          <div className="property-grid">
            {filteredProperties.slice(0, 6).map((property, index) => (
              <PropertyCard
                key={property.id}
                property={property}
                index={index}
              />
            ))}

            {filteredProperties.length === 0 && (
              <p className="empty-result">
                {properties.length === 0
                  ? 'Em breve, novos imóveis estarão disponíveis.'
                  : 'Nenhum resultado. Tente outra busca.'}
              </p>
            )}
          </div>
        )}

        <div className="center-action">
          <a href="/comprar" className="outline-button">
            Explorar todos os imóveis <span>↗</span>
          </a>
        </div>
      </section>

      <section className="home-announce">
        <div>
          <span className="section-index">PARA PROPRIETÁRIOS</span>
          <h2>Está pensando em vender seu imóvel?</h2>
          <p>
            Entre em contato e converse com a Leide sobre os próximos passos.
          </p>
        </div>

        <a href="/anunciar" className="light-button">
          Quero anunciar <span>↗</span>
        </a>
      </section>

      {footer}
      {whatsappButton}
    </main>
  )
}

export default App
