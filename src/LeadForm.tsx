
import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabase'

type LeadFormProps = {
  propertyId?: string
  propertyTitle?: string
  whatsappNumber: string
}

export default function LeadForm({
  propertyId,
  propertyTitle,
  whatsappNumber,
}: LeadFormProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFeedback('')

    if (!name.trim() || !phone.trim()) {
      setFeedback('Preencha seu nome e WhatsApp.')
      return
    }

    setLoading(true)

    const leadMessage = [
      propertyTitle ? `Imóvel de interesse: ${propertyTitle}` : '',
      message.trim(),
    ]
      .filter(Boolean)
      .join('\n\n')

    const { error } = await supabase.from('leide_leads').insert({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      property_id: propertyId || null,
      message: leadMessage || null,
      status: 'new',
    })

    setLoading(false)

    if (error) {
      console.error('Erro ao cadastrar interessado:', error)
      setFeedback('Não foi possível registrar seu interesse. Tente novamente.')
      return
    }

    const digits = whatsappNumber.replace(/\D/g, '')
    const formattedNumber = digits.startsWith('55')
      ? digits
      : `55${digits}`

    const whatsappMessage = [
      'Olá! Acabei de demonstrar interesse pelo site da Leide Imóveis.',
      `Meu nome: ${name.trim()}`,
      `Meu WhatsApp: ${phone.trim()}`,
      propertyTitle ? `Imóvel: ${propertyTitle}` : '',
      message.trim() ? `Mensagem: ${message.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')

    const whatsappUrl = `https://wa.me/${formattedNumber}?text=${encodeURIComponent(
      whatsappMessage,
    )}`

    window.location.href = whatsappUrl
  }

  return (
    <form id="lead-form" className="lead-form" onSubmit={handleSubmit}>
      <h2>Tenho interesse</h2>

      {propertyTitle && <p>Imóvel: {propertyTitle}</p>}

      <label>Nome completo *</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Seu nome"
        required
      />

      <label>WhatsApp *</label>
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="(51) 99999-9999"
        required
      />

      <label>E-mail</label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="seuemail@email.com"
      />

      <label>Mensagem</label>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Conte um pouco sobre o que procura..."
      />

      <button type="submit" disabled={loading}>
        {loading ? 'Registrando interesse...' : 'Enviar interesse e continuar'}
      </button>

      {feedback && <p role="status">{feedback}</p>}
    </form>
  )
}
