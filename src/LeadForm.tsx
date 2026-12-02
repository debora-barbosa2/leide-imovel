
import { useState } from 'react'
import { supabase } from './lib/supabase'

type LeadFormProps = {
  propertyId?: string
  propertyTitle?: string
}

export default function LeadForm({
  propertyId,
  propertyTitle
}: LeadFormProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFeedback('')

    if (!name.trim() || !phone.trim()) {
      setFeedback('Preencha seu nome e WhatsApp.')
      return
    }

    setLoading(true)

    const { error } = await supabase.from('leads').insert({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      property_id: propertyId || null,
      message: message.trim() || null,
      source: 'website',
      status: 'new'
    })

    setLoading(false)

    if (error) {
      console.error(error)
      setFeedback('Não foi possível enviar. Tente novamente.')
      return
    }

    setFeedback('Contato enviado com sucesso!')
    setName('')
    setPhone('')
    setEmail('')
    setMessage('')
  }

  return (
    <form className="lead-form" onSubmit={handleSubmit}>
      <h2>Tenho interesse</h2>

      {propertyTitle && <p>Imóvel: {propertyTitle}</p>}

      <label>Nome completo *</label>
      <input
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Seu nome"
        required
      />

      <label>WhatsApp *</label>
      <input
        value={phone}
        onChange={e => setPhone(e.target.value)}
        placeholder="(51) 99999-9999"
        required
      />

      <label>E-mail</label>
      <input
        type="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        placeholder="seuemail@email.com"
      />

      <label>Mensagem</label>
      <textarea
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder="Conte um pouco sobre o que procura..."
      />

      <button type="submit" disabled={loading}>
        {loading ? 'Enviando...' : 'Enviar interesse'}
      </button>

      {feedback && <p role="status">{feedback}</p>}
    </form>
  )
}
