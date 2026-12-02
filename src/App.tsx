
import { useEffect, useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import Admin from './Admin'
import LeadForm from './LeadForm'
import './LeadForm.css'
import AgentChat from './AgentChat'
const WHATSAPP_NUMBER = '5551989642361'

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
}

function App() {
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedType, setSelectedType] = useState('Todos')
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)

  useEffect(() => {
    async function loadProperties() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('properties')
        .select('*, images:property_images(image_url, position)')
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
            (a, b) => a.position - b.position,
          ),
        }))

        setProperties(formattedData as Property[])
      }

      setLoading(false)
    }

    loadProperties()
  }, [])

  if (window.location.pathname.startsWith('/admin')) {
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
    property.images?.[0]?.image_url ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85'

  const filteredProperties = properties.filter((property) => {
    const matchesType =
      selectedType === 'Todos' || property.type === selectedType

    const searchableText = [
      property.title,
      property.city,
      property.neighborhood || '',
      property.type,
    ].join(' ').toLowerCase()

    return matchesType && searchableText.includes(search.toLowerCase())
  })

  const whatsappLink = (property: Property) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      `Olá! Tenho interesse no imóvel "${property.title}", localizado em ${getLocation(property)}, anunciado por ${formatPrice(property.price)}. Gostaria de mais informações.`,
    )}`

  if (selectedProperty) {
    return (
      <main>
      <header className="header">
  <a
    href="/"
    className="brand"
    onClick={(event) => {
      event.preventDefault()
      setSelectedProperty(null)
    }}
  >
    <span>
      leide<span className="brand-red">.</span>
      <small>IMÓVEIS</small>
    </span>
  </a>

          <button
            className="back-button"
            onClick={() => setSelectedProperty(null)}
          >
            ← Voltar aos imóveis
          </button>
        </header>

        <section className="detail-page">
          <div className="detail-gallery">
            {selectedProperty.images?.length > 0 ? (
              selectedProperty.images.map((image, index) => (
                <div className="detail-gallery-item" key={image.image_url}>
                  <img
                    src={image.image_url}
                    alt={`${selectedProperty.title} - foto ${index + 1}`}
                  />
                </div>
              ))
            ) : (
              <div className="detail-gallery-item">
                <img
                  src={getImage(selectedProperty)}
                  alt={selectedProperty.title}
                />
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

            <a
              href={whatsappLink(selectedProperty)}
              className="primary-button"
              target="_blank"
              rel="noopener noreferrer"
            >
              Tenho interesse neste imóvel ↗
            </a>
          </div>
        </section>
        <section className="lead-section">
  <LeadForm
    propertyId={selectedProperty.id}
    propertyTitle={selectedProperty.title}
  />
</section>
      </main>
    )
  }

  return (
    <main>
      <header className="header">
        <a href="#" className="brand">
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

        <nav className="navigation">
          <a href="#inicio">Início</a>
          <a href="#imoveis">Imóveis</a>
          <a href="#sobre">Sobre nós</a>
        </nav>

        <a href="#contato" className="header-contact">
          Fale conosco <span>↗</span>
        </a>
      </header>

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
            Cada pessoa tem um lugar que combina com sua história.
            Vamos encontrar o seu?
          </p>

          <a href="#imoveis" className="primary-button">
            Encontre seu imóvel <span>↗</span>
          </a>

          <div className="hero-note">
            <span className="note-number">01</span>
            <span>SEU NOVO COMEÇO PODE ESTAR AQUI</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=90"
              alt="Residência contemporânea"
            />
          </div>
          <div className="image-label">
            <span>01 / 03</span>
            <span>ESPAÇOS, HISTÓRIAS E POSSIBILIDADES.</span>
          </div>
          <div className="hero-stamp">
            SEU LUGAR<br />EXISTE.
          </div>
        </div>
      </section>

      <section className="search-section" aria-label="Buscar imóveis">
        <div className="search-heading">
          <span className="section-index">01 — BUSCA</span>
          <span>Vamos começar por onde?</span>
        </div>

        <div className="search-controls">
          <label className="search-input">
            <span>O que você procura?</span>
            <input
              type="text"
              placeholder="Digite tipo, bairro ou cidade"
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

          <a href="#imoveis" className="search-button">↗</a>
        </div>
      </section>

      <section className="properties-section" id="imoveis">
        <div className="section-top">
          <div>
            <span className="section-index">02 — POSSIBILIDADES</span>
            <h2>
              Um lugar para<br />cada <span>história.</span>
            </h2>
          </div>
          <p>
            Não importa o tamanho do imóvel.
            O que importa é o que ele pode representar para você.
          </p>
        </div>

        {loading ? (
          <p className="empty-result">Carregando imóveis...</p>
        ) : error ? (
          <p className="empty-result">{error}</p>
        ) : (
          <div className="property-grid">
            {filteredProperties.map((property, index) => (
              <article
                className="property-card"
                key={property.id}
                onClick={() => setSelectedProperty(property)}
                style={{ cursor: 'pointer' }}
              >
                <div className="property-image">
                  <img src={getImage(property)} alt={property.title} />
                  <span className="property-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="property-info">
                  <span className="property-type">{property.type}</span>
                  <h3>{property.title}</h3>
                  <p>{getLocation(property)}</p>
                  <strong className="property-price">
                    {formatPrice(property.price)}
                  </strong>

                  <p className="property-details">
                    {property.type === 'Terreno'
                      ? `${property.area || '—'} m²`
                      : `${property.bedrooms ?? 0} quartos · ${property.bathrooms ?? 0} banheiros · ${property.parking ?? 0} vagas`}
                  </p>

                  <button
                    className="property-link"
                    onClick={(event) => {
                      event.stopPropagation()
                      setSelectedProperty(property)
                    }}
                  >
                    Ver detalhes ↗
                  </button>
                </div>
              </article>
            ))}

            {filteredProperties.length === 0 && (
              <p className="empty-result">
                {properties.length === 0
                  ? 'Em breve, novos imóveis estarão disponíveis.'
                  : 'Nenhum resultado. Tente outro termo ou tipo.'}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="about-section" id="sobre">
        <span className="section-index">03 — NOSSA ESSÊNCIA</span>
        <div className="about-content">
          <h2>
            Mais que encontrar<br />um imóvel. Encontrar<br /><span>um lugar.</span>
          </h2>
          <p>
            Acreditamos que cada conquista começa com uma escolha.
            Estamos aqui para ajudar você a encontrar o espaço
            que faz sentido para sua vida.
          </p>
        </div>
      </section>

      <footer className="footer" id="contato">
        <div className="footer-brand">
          leide<span>.</span>
          <small>IMÓVEIS</small>
        </div>
        <div>
          <span>SEU PRÓXIMO CAPÍTULO COMEÇA AQUI.</span>
          <a href="#inicio">Voltar ao início ↑</a>
        </div>
        <p>© 2026 Leide Imóveis. Todos os direitos reservados.</p>
      </footer>
        <AgentChat />
    </main>
  )
}

export default App
