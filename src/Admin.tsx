import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import './Admin.css'

type Property = {
  id: string; title: string; type: string; city: string; neighborhood: string | null
  price: number; description: string | null; bedrooms: number; bathrooms: number
  parking: number; area: number | null; status: string
  property_images?: { image_url: string; position: number }[]
}
type Lead = {
  id: string; name: string; phone: string; email: string | null; message: string | null
  status: string; created_at: string; property_id: string | null
}

const emptyForm = {
  title: '', type: 'Casa', city: '', neighborhood: '', price: '', description: '',
  bedrooms: '0', bathrooms: '0', parking: '0', area: '', status: 'available',
}
const PAGE_SIZE = 10

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [properties, setProperties] = useState<Property[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [form, setForm] = useState(emptyForm)
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [leadsLoading, setLeadsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [leadSearch, setLeadSearch] = useState('')
  const [leadFilter, setLeadFilter] = useState('all')
  const [leadPage, setLeadPage] = useState(1)
  const [expandedLead, setExpandedLead] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCheckingSession(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession)
      if (!currentSession) {
        setProperties([])
        setLeads([])
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      loadProperties()
      loadLeads()
    }
  }, [session])

  async function loadProperties() {
    setLoading(true)
    const { data, error } = await supabase.from('properties')
      .select('*, property_images(image_url, position)').order('created_at', { ascending: false })
    if (error) setMessage('Erro ao carregar imóveis: ' + error.message)
    else setProperties((data || []) as Property[])
    setLoading(false)
  }

  async function loadLeads() {
    setLeadsLoading(true)
    const { data, error } = await supabase.from('leads').select('*')
      .order('created_at', { ascending: false })
    if (error) setMessage('Erro ao carregar interessados: ' + error.message)
    else setLeads((data || []) as Lead[])
    setLeadsLoading(false)
  }

  async function updateLeadStatus(id: string, status: string) {
    setMessage('')
    const { error } = await supabase.from('leads').update({ status }).eq('id', id)
    if (error) {
      setMessage('Erro ao atualizar interessado: ' + error.message)
      return
    }
    setLeads((items) => items.map((lead) => lead.id === id ? { ...lead, status } : lead))
    setMessage('Status do interessado atualizado!')
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setMessage('Não foi possível entrar. Confira seu e-mail e senha.')
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setMessage('')
  }

  function updateField(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function editProperty(property: Property) {
    setEditingId(property.id)
    setForm({
      title: property.title, type: property.type, city: property.city,
      neighborhood: property.neighborhood || '', price: String(property.price),
      description: property.description || '', bedrooms: String(property.bedrooms ?? 0),
      bathrooms: String(property.bathrooms ?? 0), parking: String(property.parking ?? 0),
      area: property.area === null ? '' : String(property.area), status: property.status,
    })
    setImageFiles([])
    setMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function clearForm() {
    setEditingId(null)
    setForm(emptyForm)
    setImageFiles([])
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    const payload = {
      title: form.title.trim(), type: form.type, city: form.city.trim(),
      neighborhood: form.neighborhood.trim() || null, price: Number(form.price),
      description: form.description.trim() || null, bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms), parking: Number(form.parking),
      area: form.area ? Number(form.area) : null, status: form.status,
    }
    const result = editingId
      ? await supabase.from('properties').update(payload).eq('id', editingId).select('id').single()
      : await supabase.from('properties').insert(payload).select('id').single()
    const { data: savedProperty, error: saveError } = result
    if (saveError || !savedProperty) {
      setMessage('Erro ao salvar imóvel: ' + (saveError?.message || 'Registro não encontrado.'))
      setLoading(false)
      return
    }

    if (imageFiles.length > 0) {
      const uploadErrors: string[] = []
      for (let index = 0; index < imageFiles.length; index++) {
        const file = imageFiles[index]
        const path = savedProperty.id + '/' + Date.now() + '-' + index + '-' +
          file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const { error: uploadError } = await supabase.storage.from('property-images').upload(path, file)
        if (uploadError) {
          uploadErrors.push(file.name + ': ' + uploadError.message)
          continue
        }
        const { data: publicUrl } = supabase.storage.from('property-images').getPublicUrl(path)
        const { error: imageError } = await supabase.from('property_images').insert({
          property_id: savedProperty.id, image_url: publicUrl.publicUrl, position: Date.now() + index,
        })
        if (imageError) uploadErrors.push(file.name + ': ' + imageError.message)
      }
      if (uploadErrors.length) {
        setMessage('Imóvel salvo, mas algumas fotos falharam: ' + uploadErrors.join(' | '))
        setLoading(false)
        await loadProperties()
        return
      }
    }
    setMessage(editingId ? 'Imóvel atualizado com sucesso!' : 'Imóvel cadastrado com sucesso!')
    clearForm()
    await loadProperties()
    setLoading(false)
  }

  async function deleteProperty(id: string) {
    if (!window.confirm('Tem certeza que deseja excluir este imóvel?')) return
    setLoading(true)
    setMessage('')
    const { error } = await supabase.from('properties').delete().eq('id', id)
    if (error) setMessage('Erro ao excluir: ' + error.message)
    else {
      setMessage('Imóvel excluído.')
      setProperties((items) => items.filter((property) => property.id !== id))
    }
    setLoading(false)
  }

  function getPropertyTitle(id: string | null) {
    if (!id) return 'Interesse geral'
    return properties.find((property) => property.id === id)?.title || 'Imóvel não identificado ou removido'
  }

  function getLeadStatus(status: string) {
    const labels: Record<string, string> = {
      new: 'Novo', contacted: 'Contatado', qualified: 'Qualificado', closed: 'Finalizado', spam: 'Spam',
    }
    return labels[status] || status
  }

  function getWhatsAppLink(phone: string) {
    const digits = phone.replace(/\D/g, '')
    return 'https://wa.me/' + (digits.startsWith('55') ? digits : '55' + digits)
  }

  const filteredLeads = leads.filter((lead) => {
    const search = leadSearch.trim().toLowerCase()
    const matchesSearch = !search || lead.name.toLowerCase().includes(search) ||
      lead.phone.toLowerCase().includes(search) || (lead.email || '').toLowerCase().includes(search) ||
      getPropertyTitle(lead.property_id).toLowerCase().includes(search)
    return matchesSearch && (leadFilter === 'all' || lead.status === leadFilter)
  })
  const totalLeadPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE))
  const safeLeadPage = Math.min(leadPage, totalLeadPages)
  const paginatedLeads = filteredLeads.slice((safeLeadPage - 1) * PAGE_SIZE, safeLeadPage * PAGE_SIZE)

  if (checkingSession) return <main className="admin-page"><p>Verificando acesso...</p></main>

  if (!session) return (
    <main className="admin-page">
      <form className="admin-login" onSubmit={handleLogin}>
        <span className="admin-kicker">LEIDE IMÓVEIS</span>
        <h1>Painel administrativo<span>.</span></h1>
        <p>Acesse sua conta para gerenciar os imóveis.</p>
        <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" /></label>
        <label>Senha<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
        {message && <p className="admin-message">{message}</p>}
        <button type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar no painel'}</button>
        <a href="/" className="admin-back">Voltar ao site</a>
      </form>
    </main>
  )

  return (
    <main className="admin-page">
      <header className="admin-header">
        <a href="/" className="admin-logo">leide<span>.</span> <small>ADMINISTRAÇÃO</small></a>
        <div><a href="/" className="admin-site-link">Ver site</a><button type="button" className="admin-logout" onClick={handleLogout}>Sair</button></div>
      </header>
      <section className="admin-main">
        <div className="admin-heading"><div><span className="admin-kicker">GERENCIAMENTO</span><h1>Painel administrativo<span>.</span></h1><p>Gerencie imóveis e acompanhe os interessados.</p></div></div>
        <div className="admin-overview">
          <article><span>Imóveis cadastrados</span><strong>{properties.length}</strong></article>
          <article><span>Interessados recebidos</span><strong>{leads.length}</strong></article>
          <article><span>Novos contatos</span><strong>{leads.filter((lead) => lead.status === 'new').length}</strong></article>
        </div>

        <form className="admin-form" onSubmit={handleSave}>
          <h2>{editingId ? 'Editar imóvel' : 'Cadastrar imóvel'}</h2>
          <div className="admin-fields">
            <label className="field-wide">Título do anúncio<input value={form.title} onChange={(e) => updateField('title', e.target.value)} placeholder="Ex.: Casa com pátio amplo" required /></label>
            <label>Tipo<select value={form.type} onChange={(e) => updateField('type', e.target.value)}><option>Casa</option><option>Apartamento</option><option>Terreno</option><option>Comercial</option><option>Chácara</option></select></label>
            <label>Cidade<input value={form.city} onChange={(e) => updateField('city', e.target.value)} required /></label>
            <label>Bairro<input value={form.neighborhood} onChange={(e) => updateField('neighborhood', e.target.value)} /></label>
            <label>Preço (R$)<input type="number" min="0" step="0.01" value={form.price} onChange={(e) => updateField('price', e.target.value)} required /></label>
            <label>Quartos<input type="number" min="0" value={form.bedrooms} onChange={(e) => updateField('bedrooms', e.target.value)} /></label>
            <label>Banheiros<input type="number" min="0" value={form.bathrooms} onChange={(e) => updateField('bathrooms', e.target.value)} /></label>
            <label>Vagas<input type="number" min="0" value={form.parking} onChange={(e) => updateField('parking', e.target.value)} /></label>
            <label>Área (m²)<input type="number" min="0" step="0.01" value={form.area} onChange={(e) => updateField('area', e.target.value)} /></label>
            <label>Situação<select value={form.status} onChange={(e) => updateField('status', e.target.value)}><option value="available">Disponível</option><option value="reserved">Reservado</option><option value="sold">Vendido</option></select></label>
            <label className="field-wide">Descrição<textarea value={form.description} onChange={(e) => updateField('description', e.target.value)} rows={4} placeholder="Descreva o imóvel..." /></label>
            <label className="field-wide">Fotos do imóvel<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setImageFiles(Array.from(e.target.files || []))} /><small>Selecione várias fotos de uma vez. As novas fotos serão adicionadas ao imóvel.{imageFiles.length > 0 && ' ' + imageFiles.length + ' foto(s) selecionada(s).'}</small></label>
          </div>
          <div className="admin-form-actions">
            <button type="submit" disabled={loading}>{loading ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Cadastrar imóvel'}</button>
            {editingId && <button type="button" className="admin-cancel" onClick={clearForm}>Cancelar edição</button>}
          </div>
        </form>

        {message && <p className="admin-message">{message}</p>}
        <section className="admin-list">
          <div className="admin-list-heading"><h2>Imóveis cadastrados</h2><button type="button" onClick={loadProperties} disabled={loading}>Atualizar lista</button></div>
          {loading && <p>Carregando...</p>}
          {!loading && properties.length === 0 && <p>Nenhum imóvel cadastrado ainda.</p>}
          {properties.map((property) => (
            <article className="admin-property" key={property.id}>
              <div><span className="admin-property-type">{property.type}</span><h3>{property.title}</h3>
                <p>{property.city}{property.neighborhood ? ' · ' + property.neighborhood : ''}{' · '}{Number(property.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}</p>
                <span className={'admin-status status-' + property.status}>{property.status === 'available' ? 'Disponível' : property.status === 'reserved' ? 'Reservado' : 'Vendido'}</span>
              </div>
              <div className="admin-property-actions"><button type="button" onClick={() => editProperty(property)}>Editar</button><button type="button" className="admin-delete" onClick={() => deleteProperty(property.id)}>Excluir</button></div>
            </article>
          ))}
        </section>

        <section className="admin-leads">
          <div className="admin-list-heading admin-leads-heading"><div><span className="admin-kicker">ATENDIMENTO</span><h2>Interessados</h2><p>Acompanhe e organize os contatos recebidos.</p></div>
            <button type="button" onClick={loadLeads} disabled={leadsLoading}>{leadsLoading ? 'Atualizando...' : 'Atualizar contatos'}</button>
          </div>
          <div className="admin-lead-stats">
            <article><span>Total de interessados</span><strong>{leads.length}</strong></article>
            <article><span>Novos contatos</span><strong>{leads.filter((lead) => lead.status === 'new').length}</strong></article>
            <article><span>Qualificados</span><strong>{leads.filter((lead) => lead.status === 'qualified').length}</strong></article>
          </div>
          <div className="admin-lead-tools">
            <input type="search" value={leadSearch} onChange={(e) => { setLeadSearch(e.target.value); setLeadPage(1) }} placeholder="Buscar por nome, telefone ou imóvel..." aria-label="Buscar interessados" />
            <select value={leadFilter} onChange={(e) => { setLeadFilter(e.target.value); setLeadPage(1) }} aria-label="Filtrar por status">
              <option value="all">Todos os atendimentos</option><option value="new">Novos</option><option value="contacted">Contatados</option><option value="qualified">Qualificados</option><option value="closed">Finalizados</option><option value="spam">Spam</option>
            </select>
          </div>
          {leadsLoading && <p>Carregando interessados...</p>}
          {!leadsLoading && leads.length === 0 && <p className="admin-leads-empty">Nenhum interessado cadastrado ainda.</p>}
          {!leadsLoading && leads.length > 0 && filteredLeads.length === 0 && <p className="admin-leads-empty">Nenhum interessado encontrado com esses filtros.</p>}
          {!leadsLoading && paginatedLeads.map((lead) => (
            <article className="admin-lead admin-lead-compact" key={lead.id}>
              <div className="admin-lead-summary">
                <div className="admin-lead-main-info"><h3>{lead.name}</h3><p>{getPropertyTitle(lead.property_id)}</p><small>Recebido em {new Date(lead.created_at).toLocaleString('pt-BR')}</small></div>
                <div className="admin-lead-actions">
                  <span className={'admin-lead-status status-' + lead.status}>{getLeadStatus(lead.status)}</span>
                  <a href={getWhatsAppLink(lead.phone)} target="_blank" rel="noreferrer" className="admin-whatsapp">WhatsApp</a>
                  <button type="button" className="admin-lead-details-button" onClick={() => setExpandedLead(expandedLead === lead.id ? null : lead.id)}>{expandedLead === lead.id ? 'Fechar detalhes' : 'Ver detalhes'}</button>
                </div>
              </div>
              <div className="admin-lead-status-control"><label>Status do atendimento<select value={lead.status} onChange={(e) => updateLeadStatus(lead.id, e.target.value)}><option value="new">Novo</option><option value="contacted">Contatado</option><option value="qualified">Qualificado</option><option value="closed">Finalizado</option><option value="spam">Spam</option></select></label></div>
              {expandedLead === lead.id && <div className="admin-lead-details">
                <p><strong>Nome:</strong> {lead.name}</p><p><strong>WhatsApp:</strong> {lead.phone}</p>
                <p><strong>E-mail:</strong> {lead.email || 'Não informado'}</p><p><strong>Imóvel:</strong> {getPropertyTitle(lead.property_id)}</p>
                <p><strong>Mensagem:</strong> {lead.message || 'Sem mensagem'}</p><p><strong>Recebido em:</strong> {new Date(lead.created_at).toLocaleString('pt-BR')}</p>
              </div>}
            </article>
          ))}
          {!leadsLoading && filteredLeads.length > 0 && <div className="admin-lead-pagination">
            <span>Mostrando {(safeLeadPage - 1) * PAGE_SIZE + 1}–{Math.min(safeLeadPage * PAGE_SIZE, filteredLeads.length)} de {filteredLeads.length} interessados</span>
            <div><button type="button" onClick={() => setLeadPage((page) => Math.max(1, page - 1))} disabled={safeLeadPage === 1}>Anterior</button><strong>{safeLeadPage} / {totalLeadPages}</strong><button type="button" onClick={() => setLeadPage((page) => Math.min(totalLeadPages, page + 1))} disabled={safeLeadPage === totalLeadPages}>Próxima</button></div>
          </div>}
        </section>
      </section>
    </main>
  )
}
