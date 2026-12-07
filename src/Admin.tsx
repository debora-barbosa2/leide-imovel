import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import './Admin.css'
const PAGE_SIZE = 10

type Property = {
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
  status: string
  sold_at: string | null
  property_images?: { image_url: string; position: number }[]
  property_videos?: { id: string; video_url: string }[]
}

type Lead = {
  id: string
  name: string | null
  phone: string
  budget: number | null
  interest: string | null
  notes: string | null
  status: string
  created_at: string
  property_id: string | null
}

type AnalyticsEvent = {
  id: string
  event_type: 'property_view' | 'interest_click'
  property_id: string | null
  created_at: string
}

type Submission = {
  id: string
  submitted_by: string
  property_data: {
    title?: string | null
    type?: string | null
    city?: string | null
    neighborhood?: string | null
    price?: number | null
    description?: string | null
    bedrooms?: number | null
    bathrooms?: number | null
    parking?: number | null
    area?: number | null
  }
  media: { type: string; url: string; caption?: string | null }[]
  status: string
  review_notes: string | null
  created_at: string
  conversation_id: string | null
}

const emptyForm = {
  title: '',
  type: 'Casa',
  city: '',
  neighborhood: '',
  address: '',
  price: '',
  description: '',
  bedrooms: '0',
  bathrooms: '0',
  parking: '0',
  area: '',
  status: 'available',
}

const money = (value: number | null | undefined) =>
  Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })

const dateTime = (value: string) =>
  new Date(value).toLocaleString('pt-BR')

const statusLabels: Record<string, string> = {
  available: 'Disponível',
  reserved: 'Reservado',
  sold: 'Vendido',
  new: 'Novo',
  contacted: 'Contatado',
  qualified: 'Qualificado',
  closed: 'Finalizado',
  spam: 'Spam',
  pending: 'Aguardando',
  approved: 'Aprovado',
  rejected: 'Rejeitado',
  correction_requested: 'Correção solicitada',
}


type NavItem = {
  id: string
  label: string
  icon: string
}

const navigation: NavItem[] = [
  { id: 'overview', label: 'Visão geral', icon: 'grid' },
  { id: 'analytics', label: 'Análises', icon: 'chart' },
  { id: 'properties', label: 'Imóveis', icon: 'house' },
  { id: 'whatsapp', label: 'Recebidos pelo WhatsApp', icon: 'message' },
  { id: 'leads', label: 'Interessados', icon: 'users' },
]

function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 6-7" /></>,
    house: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9" /><path d="M9 21v-7h6v7" /></>,
    message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.9 5a7 7 0 0 0 11.5-2" /></>,
    search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.4-4.4" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
    'chevron-left': <path d="m15 18-6-6 6-6" />,
    'chevron-right': <path d="m9 18 6-6-6-6" />,
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.grid}
    </svg>
  )
}

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [properties, setProperties] = useState<Property[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>([])

  const [activeNav, setActiveNav] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [videoFiles, setVideoFiles] = useState<File[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)

  // Controla se a seção Imóveis mostra a listagem ou o formulário.
  const [propertyView, setPropertyView] = useState<'list' | 'form'>('list')

  const [loading, setLoading] = useState(false)
  const [propertiesLoading, setPropertiesLoading] = useState(false)
  const [leadsLoading, setLeadsLoading] = useState(false)
  const [submissionsLoading, setSubmissionsLoading] = useState(false)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error' | 'info'>('info')

  const [leadSearch, setLeadSearch] = useState('')
  const [leadFilter, setLeadFilter] = useState('all')
  const [leadPage, setLeadPage] = useState(1)
  const [expandedLead, setExpandedLead] = useState<string | null>(null)
  const [analyticsPeriod, setAnalyticsPeriod] = useState('month')

  function notify(text: string, type: 'success' | 'error' | 'info' = 'info') {
    setMessage(text)
    setMessageType(type)
  }

  function getAnalyticsRange() {
    const today = new Date()
    const end = new Date(today)
    end.setHours(23, 59, 59, 999)

    let start: Date

    if (analyticsPeriod === '7d') {
      start = new Date(today)
      start.setHours(0, 0, 0, 0)
      start.setDate(start.getDate() - 6)
    } else if (analyticsPeriod === '30d') {
      start = new Date(today)
      start.setHours(0, 0, 0, 0)
      start.setDate(start.getDate() - 29)
    } else if (analyticsPeriod === 'previous') {
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      end.setTime(new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59, 999).getTime())
    } else {
      start = new Date(today.getFullYear(), today.getMonth(), 1)
      end.setTime(new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999).getTime())
    }

    return { start, end }
  }

  async function loadProperties() {
    setPropertiesLoading(true)

    const { data, error } = await supabase
      .from('properties')
     .select('*, property_images(image_url, position), property_videos(id, video_url)')
      .order('created_at', { ascending: false })

    if (error) notify('Erro ao carregar imóveis: ' + error.message, 'error')
    else setProperties((data || []) as Property[])

    setPropertiesLoading(false)
  }

  async function loadLeads() {
    setLeadsLoading(true)

    const { data, error } = await supabase
      .from('leide_leads')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) notify('Erro ao carregar interessados: ' + error.message, 'error')
    else setLeads((data || []) as Lead[])

    setLeadsLoading(false)
  }

  async function loadSubmissions() {
    setSubmissionsLoading(true)

    const { data, error } = await supabase
      .from('leide_property_submissions')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) notify('Erro ao carregar envios: ' + error.message, 'error')
    else setSubmissions((data || []) as Submission[])

    setSubmissionsLoading(false)
  }

  async function loadAnalytics() {
    setAnalyticsLoading(true)

    const { start, end } = getAnalyticsRange()

    const { data, error } = await supabase
      .from('leide_analytics')
      .select('id, event_type, property_id, created_at')
      .gte('created_at', start.toISOString())
      .lte('created_at', end.toISOString())
      .order('created_at', { ascending: false })

    if (error) notify('Erro ao carregar análises: ' + error.message, 'error')
    else setAnalyticsEvents((data || []) as AnalyticsEvent[])

    setAnalyticsLoading(false)
  }

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session)
        setCheckingSession(false)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        setSession(currentSession)

        if (!currentSession) {
          setProperties([])
          setLeads([])
          setSubmissions([])
          setAnalyticsEvents([])
        }
      },
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session) return

    loadProperties()
    loadLeads()
    loadSubmissions()
  }, [session])

  useEffect(() => {
    if (session) loadAnalytics()
  }, [session, analyticsPeriod])

  useEffect(() => {
    if (!session) return

    const sections = navigation
      .map(item => document.getElementById(item.id))
      .filter(Boolean) as HTMLElement[]

    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

      if (visible[0]) {
        const sectionId = visible[0].target.id

        // Não altera a navegação para outra seção enquanto o formulário está aberto.
        if (sectionId === 'properties' && propertyView === 'form') {
          setActiveNav('properties')
        } else {
          setActiveNav(sectionId)
        }
      }
    }, {
      rootMargin: '-20% 0px -65% 0px',
      threshold: [0, 0.2, 0.5],
    })

    sections.forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [session, propertyView])

  function navigate(id: string) {
    if (id === 'new-property') {
      clearForm()
      setPropertyView('form')
      setActiveNav('properties')

      setTimeout(() => {
        document.getElementById('properties')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }, 50)

      return
    }

    if (id === 'properties') {
      setPropertyView('list')
    }

    setActiveNav(id)

    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) notify('Não foi possível entrar. Confira seu e-mail e senha.', 'error')

    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setMessage('')
  }

  function updateField(field: string, value: string) {
    setForm(current => ({ ...current, [field]: value }))
  }

  function clearForm() {
    setEditingId(null)
    setForm(emptyForm)
    setImageFiles([])
    setVideoFiles([])
  }

  function editProperty(property: Property) {
    setEditingId(property.id)
    setImageFiles([])
    setVideoFiles([])

    setForm({
      title: property.title,
      type: property.type,
      city: property.city,
      neighborhood: property.neighborhood || '',
      address: property.address || '',
      price: String(property.price),
      description: property.description || '',
      bedrooms: String(property.bedrooms ?? 0),
      bathrooms: String(property.bathrooms ?? 0),
      parking: String(property.parking ?? 0),
      area: property.area === null ? '' : String(property.area),
      status: property.status,
    })

    setPropertyView('form')
    setActiveNav('properties')

    setTimeout(() => {
      document.getElementById('properties')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }, 50)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (loading) return

    if (!form.title.trim() || !form.city.trim() || Number(form.price) <= 0) {
      notify('Preencha o título, a cidade e um preço válido.', 'error')
      return
    }

    setLoading(true)
    notify('Salvando imóvel...', 'info')

    try {
      const existing = properties.find(item => item.id === editingId)

      const payload = {
        title: form.title.trim(),
        type: form.type,
        city: form.city.trim(),
        neighborhood: form.neighborhood.trim() || null,
        address: form.address.trim() || null,
        price: Number(form.price),
        description: form.description.trim() || null,
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        parking: Number(form.parking),
        area: form.area ? Number(form.area) : null,
        status: form.status,
        sold_at: form.status === 'sold'
          ? existing?.sold_at || new Date().toISOString()
          : null,
      }

      const result = editingId
        ? await supabase.from('properties').update(payload).eq('id', editingId).select('id').single()
        : await supabase.from('properties').insert(payload).select('id').single()

      if (result.error || !result.data) {
        throw new Error(result.error?.message || 'Imóvel não encontrado.')
      }

      const propertyId = result.data.id
      const uploadErrors: string[] = []

      for (let index = 0; index < imageFiles.length; index++) {
        const file = imageFiles[index]
        const path = `${propertyId}/${Date.now()}-${index}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`

        const { error } = await supabase.storage
          .from('property-images')
          .upload(path, file)

        if (error) {
          uploadErrors.push(`${file.name}: ${error.message}`)
          continue
        }

        const { data: publicUrl } = supabase.storage
          .from('property-images')
          .getPublicUrl(path)

        const { error: imageError } = await supabase
          .from('property_images')
          .insert({
            property_id: propertyId,
            image_url: publicUrl.publicUrl,
            position: index + 1,
          })

        if (imageError) uploadErrors.push(`${file.name}: ${imageError.message}`)
      }

      for (let index = 0; index < videoFiles.length; index++) {
        const file = videoFiles[index]

       if (!file.name.toLowerCase().endsWith('.mp4')) {
  uploadErrors.push(`${file.name}: envie o vídeo em MP4.`)
  continue
}

if (file.size > 50 * 1024 * 1024) {
  uploadErrors.push(`${file.name}: o vídeo precisa ter no máximo 50 MB.`)
  continue
}

try {
  const path = `${propertyId}/${Date.now()}-${index}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`

  notify(`Enviando vídeo ${index + 1} de ${videoFiles.length}...`, 'info')

  const { error } = await supabase.storage
    .from('property-videos')
    .upload(path, file, {
      contentType: 'video/mp4',
      upsert: false,
    })

          if (error) {
            uploadErrors.push(`${file.name}: ${error.message}`)
            continue
          }

          const { data: publicUrl } = supabase.storage
            .from('property-videos')
            .getPublicUrl(path)

          const { error: videoError } = await supabase
            .from('property_videos')
            .insert({
              property_id: propertyId,
              video_url: publicUrl.publicUrl,
            })

          if (videoError) uploadErrors.push(`${file.name}: ${videoError.message}`)
        } catch (error) {
          uploadErrors.push(`${file.name}: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
        }
      }

      await loadProperties()

      if (uploadErrors.length) {
        notify('Imóvel salvo, mas alguns arquivos falharam: ' + uploadErrors.join(' | '), 'error')
      } else {
        const wasEditing = Boolean(editingId)

        clearForm()
        setPropertyView('list')

        notify(
          wasEditing
            ? 'Imóvel atualizado com sucesso!'
            : 'Imóvel cadastrado com sucesso!',
          'success',
        )
      }
    } catch (error) {
      notify('Erro ao salvar imóvel: ' + (error instanceof Error ? error.message : 'Erro desconhecido'), 'error')
    } finally {
      setLoading(false)
    }
  }

async function deleteProperty(propertyId: string) {
  const confirmed = window.confirm(
    'Tem certeza que deseja excluir este imóvel? Essa ação não poderá ser desfeita.',
  )

  if (!confirmed) return

  setLoading(true)

  try {
    const { data, error } = await supabase
      .from('properties')
      .delete()
      .eq('id', propertyId)
      .select('id')

    if (error) {
      console.error('Erro ao excluir imóvel:', error)
      notify('Erro ao excluir imóvel: ' + error.message, 'error')
      return
    }

    if (!data || data.length === 0) {
      notify('Nenhum imóvel foi excluído. Verifique as permissões RLS.', 'error')
      return
    }

    notify('Imóvel excluído com sucesso!', 'success')
    await loadProperties()
  } finally {
    setLoading(false)
  }
}
async function deleteVideo(video: { id: string; video_url: string }) {
  if (loading) return

  const confirmed = window.confirm(
    'Tem certeza que deseja excluir este vídeo do imóvel? Essa ação não poderá ser desfeita.',
  )

  if (!confirmed) return

  const marker = '/storage/v1/object/public/property-videos/'
  const rawPath = video.video_url.includes(marker)
    ? video.video_url.split(marker)[1].split(/[?#]/)[0]
    : null

  let path: string | null = null

  if (rawPath) {
    try {
      path = decodeURIComponent(rawPath)
    } catch {
      path = rawPath
    }
  }

  setLoading(true)
  notify('Excluindo vídeo...', 'info')

  try {
    const { data, error } = await supabase
      .from('property_videos')
      .delete()
      .eq('id', video.id)
      .select('id')

    if (error || !data?.length) {
      notify('Não foi possível excluir o vídeo. Verifique as permissões do Supabase.', 'error')
      return
    }

    if (path) {
      const { error: storageError } = await supabase.storage
        .from('property-videos')
        .remove([path])

      if (storageError) {
        notify(
          'Vídeo removido do imóvel, mas não foi possível excluir o arquivo: ' +
            storageError.message,
          'error',
        )
        await loadProperties()
        return
      }
    }

    notify('Vídeo excluído com sucesso!', 'success')
    await loadProperties()
  } finally {
    setLoading(false)
  }
}
  async function approveSubmission(item: Submission) {
    if (item.status !== 'pending') {
      notify('Este envio não está mais aguardando aprovação.', 'error')
      return
    }

    const data = item.property_data || {}

    if (!data.title || !data.type || !data.city || !data.price) {
      notify('Este imóvel precisa ter título, tipo, cidade e preço.', 'error')
      return
    }

    if (!window.confirm(`Aprovar e publicar "${data.title}" no site?`)) return

    setLoading(true)

    try {
      const payload = {
        title: data.title,
        type: data.type,
        city: data.city,
        neighborhood: data.neighborhood || null,
        price: Number(data.price),
        description: data.description || null,
        bedrooms: Number(data.bedrooms || 0),
        bathrooms: Number(data.bathrooms || 0),
        parking: Number(data.parking || 0),
        area: data.area ? Number(data.area) : null,
        status: 'available',
        sold_at: null,
      }

      const { data: property, error } = await supabase
        .from('properties')
        .insert(payload)
        .select('id')
        .single()

      if (error || !property) {
        throw new Error(error?.message || 'Imóvel não criado.')
      }

      const media = Array.isArray(item.media) ? item.media : []
      const images = media.filter(file => file.type === 'image' && file.url)
      const videos = media.filter(file => file.type === 'video' && file.url)

      if (images.length) {
        const { error: imageError } = await supabase
          .from('property_images')
          .insert(images.map((image, index) => ({
            property_id: property.id,
            image_url: image.url,
            position: index + 1,
          })))

        if (imageError) throw new Error('Erro ao vincular fotos: ' + imageError.message)
      }

      if (videos.length) {
        const { error: videoError } = await supabase
          .from('property_videos')
          .insert(videos.map(video => ({
            property_id: property.id,
            video_url: video.url,
          })))

        if (videoError) throw new Error('Erro ao vincular vídeos: ' + videoError.message)
      }

      const { error: reviewError } = await supabase
        .from('leide_property_submissions')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          review_notes: `Aprovado e publicado. ID do imóvel: ${property.id}`,
        })
        .eq('id', item.id)
        .eq('status', 'pending')

      if (reviewError) {
        notify('Imóvel criado, mas o envio não foi atualizado. Verifique antes de tentar novamente: ' + reviewError.message, 'error')
      } else {
        notify('Imóvel aprovado e publicado!', 'success')
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Erro ao aprovar imóvel.', 'error')
    }

    await loadSubmissions()
    await loadProperties()
    setLoading(false)
  }

  async function reviewSubmission(item: Submission, status: 'rejected' | 'correction_requested') {
    if (item.status !== 'pending') {
      notify('Este envio não está mais aguardando aprovação.', 'error')
      return
    }

    const question = status === 'rejected'
      ? 'Por que deseja rejeitar este imóvel?'
      : 'O que precisa ser corrigido neste imóvel?'

    const notes = window.prompt(question)
    if (notes === null) return

    setLoading(true)

    const { error } = await supabase
      .from('leide_property_submissions')
      .update({
        status,
        review_notes: notes,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', item.id)
      .eq('status', 'pending')

    if (error) notify('Erro ao atualizar envio: ' + error.message, 'error')
    else notify(status === 'rejected' ? 'Envio rejeitado.' : 'Correção solicitada.', 'success')

    await loadSubmissions()
    setLoading(false)
  }

  async function updateLeadStatus(id: string, status: string) {
    const { error } = await supabase
      .from('leide_leads')
      .update({ status })
      .eq('id', id)

    if (error) notify('Erro ao atualizar interessado: ' + error.message, 'error')
    else {
      setLeads(items => items.map(lead => lead.id === id ? { ...lead, status } : lead))
      notify('Status atualizado!', 'success')
    }
  }
  async function deleteLead(leadId: string) {
  const confirmed = window.confirm(
    'Tem certeza que deseja excluir este interessado? Essa ação não poderá ser desfeita.',
  )

  if (!confirmed) return

  const { data, error } = await supabase
    .from('leide_leads')
    .delete()
    .eq('id', leadId)
    .select('id')

  if (error) {
    console.error('Erro ao excluir interessado:', error)

    notify(
      'Não foi possível excluir. Verifique as permissões do Supabase.',
      'error',
    )
    return
  }

  if (!data || data.length === 0) {
    notify(
      'Nenhum registro foi excluído. Verifique a política de exclusão (RLS) no Supabase.',
      'error',
    )
    return
  }

  if (expandedLead === leadId) {
    setExpandedLead(null)
  }

  setLeads(prev => prev.filter(lead => lead.id !== leadId))

  notify('Interessado excluído com sucesso!', 'success')

  await loadLeads()
}

  function getPropertyTitle(id: string | null) {
    if (!id) return 'Interesse geral'
    return properties.find(property => property.id === id)?.title || 'Imóvel não identificado'
  }

  function getWhatsAppLink(phone: string) {
    const digits = phone.replace(/\D/g, '')
    return 'https://wa.me/' + (digits.startsWith('55') ? digits : '55' + digits)
  }

  const pendingSubmissions = submissions.filter(item => item.status === 'pending')
  const newLeads = leads.filter(lead => lead.status === 'new').length
  const editingProperty = properties.find(property => property.id === editingId)
  const savedVideos = editingProperty?.property_videos ?? []

  const filteredLeads = useMemo(() => {
    const search = leadSearch.trim().toLowerCase()

    return leads.filter(lead => {
      const matchesSearch =
        !search ||
        (lead.name || '').toLowerCase().includes(search) ||
        (lead.phone || '').toLowerCase().includes(search) ||
        (lead.interest || '').toLowerCase().includes(search) ||
        (lead.notes || '').toLowerCase().includes(search) ||
        getPropertyTitle(lead.property_id).toLowerCase().includes(search)

      return matchesSearch && (leadFilter === 'all' || lead.status === leadFilter)
    })
  }, [leads, leadSearch, leadFilter, properties])

  const totalLeadPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE))
  const safeLeadPage = Math.min(leadPage, totalLeadPages)
  const paginatedLeads = filteredLeads.slice(
    (safeLeadPage - 1) * PAGE_SIZE,
    safeLeadPage * PAGE_SIZE,
  )

  const { start: analyticsStart, end: analyticsEnd } = getAnalyticsRange()

  const periodEvents = analyticsEvents.filter(event => {
    const d = new Date(event.created_at)
    return d >= analyticsStart && d <= analyticsEnd
  })

  const periodLeads = leads.filter(lead => {
    const d = new Date(lead.created_at)
    return d >= analyticsStart && d <= analyticsEnd
  })

  const periodSales = properties.filter(property => {
    if (property.status !== 'sold' || !property.sold_at) return false
    const d = new Date(property.sold_at)
    return d >= analyticsStart && d <= analyticsEnd
  })

  const totalViews = periodEvents.filter(event => event.event_type === 'property_view').length
  const totalClicks = periodEvents.filter(event => event.event_type === 'interest_click').length

  const chartDays = useMemo(() => {
    const result: { label: string; views: number; clicks: number }[] = []
    const current = new Date(analyticsStart)
    current.setHours(0, 0, 0, 0)

    const end = new Date(analyticsEnd)
    end.setHours(0, 0, 0, 0)

    while (current <= end) {
      const y = current.getFullYear()
      const m = current.getMonth()
      const d = current.getDate()

      const events = periodEvents.filter(event => {
        const date = new Date(event.created_at)
        return date.getFullYear() === y && date.getMonth() === m && date.getDate() === d
      })

      result.push({
        label: current.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        views: events.filter(event => event.event_type === 'property_view').length,
        clicks: events.filter(event => event.event_type === 'interest_click').length,
      })

      current.setDate(current.getDate() + 1)
    }

    return result
  }, [analyticsEvents, analyticsPeriod])

  const ranking = properties.map(property => ({
    ...property,
    views: periodEvents.filter(event => event.event_type === 'property_view' && event.property_id === property.id).length,
    clicks: periodEvents.filter(event => event.event_type === 'interest_click' && event.property_id === property.id).length,
  }))
    .filter(item => item.views || item.clicks)
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)

  const maxChartValue = Math.max(1, ...chartDays.flatMap(day => [day.views, day.clicks]))
  const maxRanking = Math.max(1, ...ranking.map(item => item.views))

  const available = properties.filter(p => p.status === 'available').length
  const reserved = properties.filter(p => p.status === 'reserved').length
  const sold = properties.filter(p => p.status === 'sold').length

  if (checkingSession) {
    return (
      <main className="admin-loading-screen">
        <div className="admin-loader" />
        <p>Verificando acesso...</p>
      </main>
    )
  }

  if (!session) {
    return (
      <main className="admin-login-page">
        <form className="admin-login" onSubmit={handleLogin}>
          <a href="/" className="admin-logo">
            leide<span>.</span>
          </a>

          <span className="admin-kicker">ÁREA RESTRITA</span>
          <h1>Bem-vinda ao painel.</h1>
          <p>Entre com suas credenciais para gerenciar os imóveis.</p>

          <label>
            E-mail
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label>
            Senha
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          {message && <div className={`admin-alert ${messageType}`}>{message}</div>}

          <button type="submit" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar no painel'}
          </button>

          <a href="/" className="admin-login-back">Voltar ao site</a>
        </form>
      </main>
    )
  }

  return (
    <main className="admin-page">
      <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <button
          type="button"
          className="admin-sidebar-toggle"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
          title={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          <Icon name={sidebarCollapsed ? 'chevron-right' : 'chevron-left'} />
        </button>

        <a href="/" className="admin-logo">
          leide<span>.</span>
          <small>IMÓVEIS · ADMIN</small>
        </a>

        <div className="admin-sidebar-label">MENU</div>

        <nav className="admin-side-nav" aria-label="Navegação administrativa">
          {navigation.map(item => (
            <button
              key={item.id}
              type="button"
              className={activeNav === item.id ? 'active' : ''}
              onClick={() => navigate(item.id)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>

              {item.id === 'whatsapp' && pendingSubmissions.length > 0 && (
                <small>{pendingSubmissions.length}</small>
              )}
            </button>
          ))}
        </nav>

        <button
          className="admin-sidebar-add"
          type="button"
          onClick={() => navigate('new-property')}
        >
          <Icon name="plus" />
          Novo imóvel
        </button>

        <div className="admin-sidebar-bottom">
          <a href="/" target="_blank" rel="noreferrer">
            <Icon name="arrow" />
            Visualizar site
          </a>

          <button type="button" onClick={handleLogout}>
            <Icon name="logout" />
            Sair da conta
          </button>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">LEIDE IMÓVEIS</span>
            <span className="admin-topbar-separator">/</span>
            <strong>
              {propertyView === 'form' && activeNav === 'properties'
                ? editingId ? 'Editar imóvel' : 'Novo imóvel'
                : navigation.find(item => item.id === activeNav)?.label || 'Administração'}
            </strong>
          </div>

          <div className="admin-topbar-right">
            <span className="admin-online-dot" />
            <span>Painel conectado</span>
          </div>
        </header>

        <div className="admin-content">
          {/* VISÃO GERAL */}
          <section id="overview" className="admin-section">
            <div className="admin-page-heading">
              <div>
                <h1>Visão geral<span>.</span></h1>
              </div>

              <button
                className="admin-primary-button"
                onClick={() => navigate('new-property')}
              >
                <Icon name="plus" />
                Cadastrar imóvel
              </button>
            </div>

            <div className="admin-section-title">
              <div>
                <h2>Resumo</h2>
              </div>

              <button
                className="admin-quiet-button"
                onClick={() => {
                  loadProperties()
                  loadLeads()
                  loadSubmissions()
                }}
              >
                <Icon name="refresh" />
                Atualizar
              </button>
            </div>

            <div className="admin-stats-grid">
              <article className="admin-stat-card">
                <div className="admin-stat-icon neutral">
                  <Icon name="house" />
                </div>
                <span>Total de imóveis</span>
                <strong>{properties.length}</strong>
              </article>

              <article className="admin-stat-card">
                <div className="admin-stat-icon green">
                  <Icon name="house" />
                </div>
                <span>Disponíveis</span>
                <strong>{available}</strong>
              </article>

              <article className="admin-stat-card">
                <div className="admin-stat-icon orange">
                  <Icon name="clock" />
                </div>
                <span>Pendentes no WhatsApp</span>
                <strong>{pendingSubmissions.length}</strong>
              </article>

              <article className="admin-stat-card">
                <div className="admin-stat-icon red">
                  <Icon name="users" />
                </div>
                <span>Novos interessados</span>
                <strong>{newLeads}</strong>
              </article>
            </div>

            {(pendingSubmissions.length > 0 || newLeads > 0) && (
              <div className="admin-panel">
                <div className="admin-section-title">
                  <div>
                    <h2>Pendências</h2>
                  </div>
                </div>

                {pendingSubmissions.length > 0 && (
                  <button
                    className="admin-quiet-button"
                    onClick={() => navigate('whatsapp')}
                  >
                    {pendingSubmissions.length} imóvel(is) aguardando aprovação
                    <Icon name="arrow" />
                  </button>
                )}

                {newLeads > 0 && (
                  <button
                    className="admin-quiet-button"
                    onClick={() => navigate('leads')}
                  >
                    {newLeads} interessado(s) aguardando atendimento
                    <Icon name="arrow" />
                  </button>
                )}
              </div>
            )}
          </section>

          {/* ANÁLISES */}
          <section id="analytics" className="admin-section">
            <div className="admin-page-heading">
              <div>
                <h1>Análises<span>.</span></h1>
              </div>

              <select
                className="admin-select"
                value={analyticsPeriod}
                onChange={e => setAnalyticsPeriod(e.target.value)}
              >
                <option value="7d">Últimos 7 dias</option>
                <option value="30d">Últimos 30 dias</option>
                <option value="month">Este mês</option>
                <option value="previous">Mês anterior</option>
              </select>
            </div>

            <div className="admin-analytics-stats">
              {[
                ['Visualizações', totalViews, 'chart'],
                ['Cliques em interesse', totalClicks, 'chart'],
                ['Novos interessados', periodLeads.length, 'users'],
                ['Imóveis vendidos', periodSales.length, 'house'],
              ].map(([label, value, icon]) => (
                <article className="admin-stat-card" key={String(label)}>
                  <div className="admin-stat-icon neutral">
                    <Icon name={String(icon)} />
                  </div>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </article>
              ))}
            </div>

            <div className="admin-analytics-layout">
              <div className="admin-panel">
                <div className="admin-section-title">
                  <div>
                    <h2>Movimento dos anúncios</h2>
                  </div>

                  <button className="admin-quiet-button" onClick={loadAnalytics}>
                    <Icon name="refresh" />
                    Atualizar
                  </button>
                </div>

                {analyticsLoading ? (
                  <div className="admin-empty">Carregando análises...</div>
                ) : periodEvents.length === 0 ? (
                  <div className="admin-empty">
                    Ainda não existem eventos registrados neste período.
                  </div>
                ) : (
                  <div className="admin-chart-scroll">
                    <div className="admin-chart">
                      {chartDays.map(day => (
                        <div className="admin-chart-column" key={day.label}>
                          <div className="admin-chart-bars">
                            <div
                              className="admin-chart-bar"
                              title={`${day.views} visualizações`}
                              style={{
                                height: `${Math.max(2, day.views / maxChartValue * 145)}px`,
                              }}
                            />
                            <div
                              className="admin-chart-bar secondary"
                              title={`${day.clicks} cliques`}
                              style={{
                                height: `${Math.max(2, day.clicks / maxChartValue * 145)}px`,
                              }}
                            />
                          </div>
                          <small>{day.label}</small>
                        </div>
                      ))}
                    </div>

                    <div className="admin-chart-legend">
                      <span><i /> Visualizações</span>
                      <span><i className="secondary" /> Cliques</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="admin-panel">
                <h2>Imóveis em destaque</h2>

                {ranking.length === 0 ? (
                  <div className="admin-empty">
                    Nenhum imóvel recebeu visualizações neste período.
                  </div>
                ) : (
                  <div className="admin-ranking">
                    {ranking.map((property, index) => (
                      <div className="admin-ranking-item" key={property.id}>
                        <span className="admin-ranking-number">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <div className="admin-ranking-content">
                          <strong>{property.title}</strong>
                          <div className="admin-ranking-track">
                            <span style={{
                              width: `${property.views / maxRanking * 100}%`,
                            }} />
                          </div>
                          <small>{property.clicks} clique(s) em interesse</small>
                        </div>

                        <b>{property.views}</b>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* IMÓVEIS */}
          <section id="properties" className="admin-section">
            {propertyView === 'list' ? (
              <>
                <div className="admin-page-heading">
                  <div>
                    <h1>Imóveis<span>.</span></h1>
                  </div>

                  <button
                    className="admin-primary-button"
                    onClick={() => navigate('new-property')}
                  >
                    <Icon name="plus" />
                    Novo imóvel
                  </button>
                </div>

                <div className="admin-property-summary">
                  <span><b>{properties.length}</b> imóveis</span>
                  <span>{available} disponíveis</span>
                  <span>{reserved} reservados</span>
                  <span>{sold} vendidos</span>
                </div>

                <div className="admin-panel">
                  <div className="admin-section-title">
                    <div>
                      <h2>Imóveis cadastrados</h2>
                    </div>

                    <button
                      className="admin-quiet-button"
                      onClick={loadProperties}
                      disabled={propertiesLoading}
                    >
                      <Icon name="refresh" />
                      Atualizar
                    </button>
                  </div>

                  {propertiesLoading ? (
                    <div className="admin-empty">Carregando imóveis...</div>
                  ) : properties.length === 0 ? (
                    <div className="admin-empty">
                      Nenhum imóvel cadastrado ainda.
                    </div>
                  ) : (
                    <div className="admin-property-grid">
                      {properties.map(property => (
                        <article className="admin-property-card" key={property.id}>
                          <div className="admin-property-image">
                            {property.property_images?.length ? (
                              <img
                                src={[...property.property_images].sort(
                                  (a, b) => a.position - b.position,
                                )[0].image_url}
                                alt={property.title}
                              />
                            ) : (
                              <div className="admin-no-image">
                                <Icon name="image" />
                                <span>Sem foto</span>
                              </div>
                            )}

                            <span className={`admin-badge status-${property.status}`}>
                              {statusLabels[property.status] || property.status}
                            </span>
                          </div>

                          <div className="admin-property-card-body">
                            <span className="admin-property-type">{property.type}</span>
                            <h3>{property.title}</h3>

                            <p>
                              {property.neighborhood
                                ? `${property.neighborhood} · `
                                : ''}
                              {property.city}
                            </p>

                            <strong className="admin-property-price">
                              {money(property.price)}
                            </strong>

                            <div className="admin-property-features">
                              <span>{property.bedrooms} quartos</span>
                              <span>{property.bathrooms} banheiros</span>
                              <span>{property.parking} vagas</span>
                              {property.area && <span>{property.area} m²</span>}
                            </div>

                            <div className="admin-property-card-actions">
                              <button
                                type="button"
                                onClick={() => editProperty(property)}
                              >
                                Editar
                              </button>

                              <button
                                type="button"
                                className="danger"
                                disabled={loading}
                                onClick={() => deleteProperty(property.id)}
                              >
                                Excluir
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="admin-page-heading">
                  <div>
                    <h1>
                      {editingId ? 'Editar imóvel' : 'Novo imóvel'}
                      <span>.</span>
                    </h1>
                  </div>

                  <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={() => {
                      clearForm()
                      setPropertyView('list')
                    }}
                  >
                    Voltar para imóveis
                  </button>
                </div>

                <form
                  id="property-form"
                  className="admin-panel admin-form"
                  onSubmit={handleSave}
                >
                  <div className="admin-section-title">
                    <div>
                      <h2>{editingId ? 'Editar informações' : 'Informações do imóvel'}</h2>
                    </div>
                  </div>

                  <div className="admin-fields">
                    <label className="field-wide">
                      Título do anúncio
                      <input
                        value={form.title}
                        onChange={e => updateField('title', e.target.value)}
                        placeholder="Ex.: Casa com pátio amplo"
                        required
                      />
                    </label>

                    <label>
                      Tipo
                      <select
                        value={form.type}
                        onChange={e => updateField('type', e.target.value)}
                      >
                        <option>Casa</option>
                        <option>Apartamento</option>
                        <option>Terreno</option>
                        <option>Comercial</option>
                        <option>Chácara</option>
                      </select>
                    </label>

                    <label>
                      Cidade
                      <input
                        value={form.city}
                        onChange={e => updateField('city', e.target.value)}
                        required
                      />
                    </label>

                    <label>
                      Bairro
                      <input
                        value={form.neighborhood}
                        onChange={e => updateField('neighborhood', e.target.value)}
                      />
                    </label>

                    <label className="field-wide">
                      Endereço exato para o mapa
                      <input
                        value={form.address}
                        onChange={e => updateField('address', e.target.value)}
                        placeholder="Ex.: Rua Exemplo, 123 - Bairro, Cidade - RS"
                      />
                      <small>Este endereço aparecerá publicamente no mapa do anúncio.</small>
                    </label>

                    <label>
                      Preço (R$)
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={form.price}
                        onChange={e => updateField('price', e.target.value)}
                        required
                      />
                    </label>

                    <label>
                      Quartos
                      <input
                        type="number"
                        min="0"
                        value={form.bedrooms}
                        onChange={e => updateField('bedrooms', e.target.value)}
                      />
                    </label>

                    <label>
                      Banheiros
                      <input
                        type="number"
                        min="0"
                        value={form.bathrooms}
                        onChange={e => updateField('bathrooms', e.target.value)}
                      />
                    </label>

                    <label>
                      Vagas
                      <input
                        type="number"
                        min="0"
                        value={form.parking}
                        onChange={e => updateField('parking', e.target.value)}
                      />
                    </label>

                    <label>
                      Área (m²)
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.area}
                        onChange={e => updateField('area', e.target.value)}
                      />
                    </label>

                    <label>
                      Situação
                      <select
                        value={form.status}
                        onChange={e => updateField('status', e.target.value)}
                      >
                        <option value="available">Disponível</option>
                        <option value="reserved">Reservado</option>
                        <option value="sold">Vendido</option>
                      </select>
                    </label>

                    <label className="field-wide">
                      Descrição
                      <textarea
                        rows={4}
                        value={form.description}
                        onChange={e => updateField('description', e.target.value)}
                        placeholder="Descreva os detalhes do imóvel..."
                      />
                    </label>

                    <label className="field-wide">
                      Fotos do imóvel
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={e => setImageFiles(Array.from(e.target.files || []))}
                      />
                      <small>
                        {imageFiles.length
                          ? `${imageFiles.length} foto(s) selecionada(s).`
                          : 'Selecione uma ou mais fotos.'}
                        {' '}As novas fotos serão adicionadas ao imóvel.
                      </small>
                    </label>

                    <label className="field-wide">
                      Vídeos do imóvel
                      <input
                        type="file"
                        accept="video/mp4"
                        multiple
                        onChange={e => setVideoFiles(Array.from(e.target.files || []))}
                      />
                      <small>
                        {videoFiles.length
                          ? `${videoFiles.length} vídeo(s) selecionado(s).`
                          : 'Selecione vídeos para enviar.'}
                        {' '}Envie vídeos em MP4 de até 50 MB.
                      </small>
                    </label>

                    {editingId && savedVideos.length > 0 && (
                      <div className="field-wide admin-saved-videos">
                        <span>Vídeos já salvos</span>

                        <div className="admin-saved-video-grid">
                          {savedVideos.map((video, index) => (
                            <div className="admin-saved-video" key={video.id}>
                              <video
                                src={video.video_url}
                                controls
                                preload="metadata"
                              />
                              <button
                                type="button"
                                className="admin-danger-button"
                                disabled={loading}
                                aria-label={`Excluir vídeo ${index + 1}`}
                                onClick={() => deleteVideo(video)}
                              >
                                Excluir vídeo
                              </button>
                            </div>
                          ))}
                        </div>

                        <small>
                          Ao excluir, o vídeo sai do anúncio e o arquivo é removido do armazenamento.
                        </small>
                      </div>
                    )}
                  </div>

                  <div className="admin-form-footer">
                    <button
                      className="admin-primary-button"
                      type="submit"
                      disabled={loading}
                    >
                      {loading
                        ? 'Salvando...'
                        : editingId
                          ? 'Salvar alterações'
                          : 'Cadastrar imóvel'}
                    </button>

                    <button
                      type="button"
                      className="admin-secondary-button"
                      onClick={() => {
                        clearForm()
                        setPropertyView('list')
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>

          {/* RECEBIDOS PELO WHATSAPP */}
          <section id="whatsapp" className="admin-section">
            <div className="admin-page-heading">
              <div>
                <h1>Recebidos pelo WhatsApp<span>.</span></h1>
              </div>

              <button
                className="admin-quiet-button"
                onClick={loadSubmissions}
                disabled={submissionsLoading}
              >
                <Icon name="refresh" />
                Atualizar
              </button>
            </div>

            <div className="admin-property-summary">
              <span><b>{pendingSubmissions.length}</b> aguardando aprovação</span>
              <span>{submissions.length} envios recebidos</span>
            </div>

            {submissionsLoading ? (
              <div className="admin-empty">Carregando envios...</div>
            ) : submissions.length === 0 ? (
              <div className="admin-empty">
                Nenhum imóvel recebido pelo WhatsApp ainda.
              </div>
            ) : (
              <div className="admin-submission-list">
                {submissions.map(item => {
                  const data = item.property_data || {}
                  const media = Array.isArray(item.media) ? item.media : []
                  const pending = item.status === 'pending'

                  return (
                    <article className="admin-panel admin-submission" key={item.id}>
                      <div className="admin-submission-header">
                        <div>
                          <h2>{data.title || 'Imóvel sem título'}</h2>
                          <p>
                            {data.type || 'Tipo não informado'} ·{' '}
                            {data.city || 'Cidade não informada'}
                            {data.neighborhood ? ` · ${data.neighborhood}` : ''}
                          </p>
                        </div>

                        <span className={`admin-badge status-${item.status}`}>
                          {statusLabels[item.status] || item.status}
                        </span>
                      </div>

                      <div className="admin-submission-data">
                        <div>
                          <small>PREÇO</small>
                          <strong>{data.price ? money(data.price) : 'Não informado'}</strong>
                        </div>
                        <div>
                          <small>QUARTOS</small>
                          <strong>{data.bedrooms ?? '—'}</strong>
                        </div>
                        <div>
                          <small>BANHEIROS</small>
                          <strong>{data.bathrooms ?? '—'}</strong>
                        </div>
                        <div>
                          <small>VAGAS</small>
                          <strong>{data.parking ?? '—'}</strong>
                        </div>
                        <div>
                          <small>ÁREA</small>
                          <strong>{data.area ? `${data.area} m²` : '—'}</strong>
                        </div>
                      </div>

                      <p className="admin-submission-description">
                        {data.description || 'Sem descrição informada.'}
                      </p>

                      <div className="admin-submission-meta">
                        <span>Enviado por: {item.submitted_by}</span>
                        <span>{dateTime(item.created_at)}</span>
                      </div>

                      {item.review_notes && (
                        <div className="admin-review-note">
                          <strong>Observação:</strong> {item.review_notes}
                        </div>
                      )}

                      <div className="admin-media-grid">
                        {media.map((file, index) => (
                          <div
                            key={`${file.url}-${index}`}
                            className="admin-media-item"
                          >
                            {file.type === 'image' ? (
                              <a href={file.url} target="_blank" rel="noreferrer">
                                <img src={file.url} alt={`Foto ${index + 1}`} />
                              </a>
                            ) : file.type === 'video' ? (
                              <video src={file.url} controls />
                            ) : null}
                          </div>
                        ))}

                        {media.length === 0 && (
                          <span className="admin-muted">
                            Nenhuma foto ou vídeo recebido.
                          </span>
                        )}
                      </div>

                      {pending && (
                        <div className="admin-submission-actions">
                          <button
                            className="admin-primary-button"
                            disabled={loading}
                            onClick={() => approveSubmission(item)}
                          >
                            Aprovar e publicar
                          </button>

                          <button
                            className="admin-secondary-button"
                            disabled={loading}
                            onClick={() => reviewSubmission(item, 'correction_requested')}
                          >
                            Solicitar correção
                          </button>

                          <button
                            className="admin-danger-button"
                            disabled={loading}
                            onClick={() => reviewSubmission(item, 'rejected')}
                          >
                            Rejeitar
                          </button>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          {/* INTERESSADOS */}
          <section id="leads" className="admin-section">
            <div className="admin-page-heading">
              <div>
                <h1>Interessados<span>.</span></h1>
              </div>

              <button
                className="admin-quiet-button"
                onClick={loadLeads}
                disabled={leadsLoading}
              >
                <Icon name="refresh" />
                Atualizar
              </button>
            </div>

            <div className="admin-panel">
              <div className="admin-lead-toolbar">
                <div className="admin-search">
                  <Icon name="search" />

                  <input
                    type="search"
                    value={leadSearch}
                    onChange={e => {
                      setLeadSearch(e.target.value)
                      setLeadPage(1)
                    }}
                    placeholder="Buscar nome, telefone ou imóvel..."
                  />
                </div>

                <select
                  className="admin-select"
                  value={leadFilter}
                  onChange={e => {
                    setLeadFilter(e.target.value)
                    setLeadPage(1)
                  }}
                >
                  <option value="all">Todos os atendimentos</option>
                  <option value="new">Novos</option>
                  <option value="contacted">Contatados</option>
                  <option value="qualified">Qualificados</option>
                  <option value="closed">Finalizados</option>
                  <option value="spam">Spam</option>
                </select>
              </div>

              {leadsLoading ? (
                <div className="admin-empty">Carregando interessados...</div>
              ) : filteredLeads.length === 0 ? (
                <div className="admin-empty">
                  Nenhum interessado encontrado.
                </div>
              ) : (
                <div className="admin-lead-list">
                  {paginatedLeads.map(lead => (
                    <article className="admin-lead-card" key={lead.id}>
                      <div className="admin-lead-card-main">
                        <div className="admin-avatar">
                          {(lead.name || '?').charAt(0).toUpperCase()}
                        </div>

                        <div className="admin-lead-info">
                          <h3>{lead.name || 'Nome não informado'}</h3>

                          <p className="admin-lead-phone">
                            {lead.phone || 'Telefone não informado'}
                          </p>

                          <div className="admin-lead-interest">
                            <small>IMÓVEL DE INTERESSE</small>
                            <strong>{getPropertyTitle(lead.property_id)}</strong>
                          </div>

                          <small className="admin-lead-date">
                            Recebido em {dateTime(lead.created_at)}
                          </small>
                        </div>
<div className="admin-lead-card-actions">
  <span className={`admin-badge status-${lead.status}`}>
    {statusLabels[lead.status] || lead.status}
  </span>

  {lead.phone && lead.phone !== 'Não informado' && (
    <a
      href={getWhatsAppLink(lead.phone)}
      target="_blank"
      rel="noreferrer"
      className="admin-whatsapp-button"
    >
      Conversar no WhatsApp
      <Icon name="arrow" />
    </a>
  )}

  <button
    type="button"
    className="admin-secondary-button"
    onClick={() => setExpandedLead(
      expandedLead === lead.id ? null : lead.id,
    )}
  >
    {expandedLead === lead.id
      ? 'Fechar detalhes'
      : 'Ver detalhes'}
  </button>

  <button
    type="button"
    className="admin-delete-button"
    onClick={() => deleteLead(lead.id)}
  >
    <Icon name="trash-2" />
    Excluir
  </button>
</div>
</div>


                      <div className="admin-lead-status-row">
                        <label>
                          Etapa do atendimento
                          <select
                            value={lead.status}
                            onChange={e => updateLeadStatus(lead.id, e.target.value)}
                          >
                            <option value="new">Novo</option>
                            <option value="contacted">Contatado</option>
                            <option value="qualified">Qualificado</option>
                            <option value="closed">Finalizado</option>
                            <option value="spam">Spam</option>
                          </select>
                        </label>
                      </div>

                      {expandedLead === lead.id && (
                        <div className="admin-lead-details">
                          <div>
                            <small>NOME</small>
                            <strong>{lead.name || 'Não informado'}</strong>
                          </div>
                          <div>
                            <small>WHATSAPP</small>
                            <strong>{lead.phone || 'Não informado'}</strong>
                          </div>
                          <div>
                            <small>INTERESSE</small>
                            <strong>{lead.interest || 'Não informado'}</strong>
                          </div>
                          <div>
                            <small>ORÇAMENTO</small>
                            <strong>
                              {lead.budget != null
                                ? money(lead.budget)
                                : 'Não informado'}
                            </strong>
                          </div>
                          <div>
                            <small>IMÓVEL</small>
                            <strong>{getPropertyTitle(lead.property_id)}</strong>
                          </div>
                          <div>
                            <small>OBSERVAÇÕES</small>
                            <strong>{lead.notes || 'Sem observações'}</strong>
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}

              {filteredLeads.length > 0 && (
                <div className="admin-pagination">
                  <span>
                    Mostrando {(safeLeadPage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safeLeadPage * PAGE_SIZE, filteredLeads.length)} de{' '}
                    {filteredLeads.length}
                  </span>

                  <div>
                    <button
                      disabled={safeLeadPage === 1}
                      onClick={() => setLeadPage(p => Math.max(1, p - 1))}
                    >
                      Anterior
                    </button>

                    <strong>{safeLeadPage} / {totalLeadPages}</strong>

                    <button
                      disabled={safeLeadPage === totalLeadPages}
                      onClick={() => setLeadPage(p => Math.min(totalLeadPages, p + 1))}
                    >
                      Próxima
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {message && (
            <div className={`admin-toast ${messageType}`} role="status">
              <span>{message}</span>
              <button
                onClick={() => setMessage('')}
                aria-label="Fechar mensagem"
              />
            </div>
          )}
        </div>
      </div>
    </main>
  )
}