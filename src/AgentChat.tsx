
import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabase'
import './AgentChat.css'

type ChatMessage = {
  role: 'user' | 'model'
  text: string
}

export default function AgentChat() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Olá! Seja bem-vindo à Leide Imóveis. Você deseja comprar um imóvel ou anunciar um imóvel para venda?',
    },
  ])
  const [loading, setLoading] = useState(false)

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const text = message.trim()
    if (!text || loading) return

    const history = messages.map((item) => ({
      role: item.role,
      parts: [{ text: item.text }],
    }))

    setMessages((current) => [...current, { role: 'user', text }])
    setMessage('')
    setLoading(true)

    try {
      const { data, error } = await supabase.functions.invoke(
        'leide-assistant',
        {
          body: {
            message: text,
            history,
          },
        },
      )

      if (error) throw error
      if (!data?.answer) throw new Error('Resposta vazia do consultor.')

      setMessages((current) => [
        ...current,
        { role: 'model', text: data.answer },
      ])
    } catch (error) {
      console.error('Erro no consultor:', error)

      setMessages((current) => [
        ...current,
        {
          role: 'model',
          text: 'Desculpe, estou com uma dificuldade para responder agora. Tente novamente em instantes.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="agent-chat">
      {open && (
        <section className="agent-chat-window">
          <header className="agent-chat-header">
            <div>
              <strong>leide<span>.</span> IMÓVEIS</strong>
              <small>Consultor virtual</small>
            </div>

            <button type="button" onClick={() => setOpen(false)}>
              ×
            </button>
          </header>

          <div className="agent-chat-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`agent-message ${item.role === 'user' ? 'user' : 'assistant'}`}
              >
                {item.text}
              </div>
            ))}

            {loading && (
              <div className="agent-message assistant">
                Consultor está digitando...
              </div>
            )}
          </div>

          <form onSubmit={sendMessage} className="agent-chat-form">
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Digite sua mensagem..."
              disabled={loading}
            />

            <button type="submit" disabled={loading || !message.trim()}>
              Enviar
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="agent-chat-toggle"
        onClick={() => setOpen((current) => !current)}
      >
        {open ? '×' : 'Falar com consultor'}
      </button>
    </div>
  )
}
