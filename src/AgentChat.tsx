
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabase'
import './AgentChat.css'

type ChatMessage = {
  role: 'user' | 'model'
  text: string
}

type HistoryResponse = {
  conversation_id: string | null
  messages: ChatMessage[]
}

type SendResponse = {
  answer: string
  conversation_id: string
}

const SESSION_KEY = 'leide_agent_session_id'
const WHATSAPP_NUMBER = '5551985255054'

const WELCOME_MESSAGE: ChatMessage = {
  role: 'model',
  text: 'Olá! Seja bem-vindo à Leide Imóveis. Você deseja comprar um imóvel ou anunciar um imóvel para venda?',
}

function getSessionId(): string {
  const savedSession = localStorage.getItem(SESSION_KEY)

  if (
    savedSession &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(savedSession)
  ) {
    return savedSession
  }

  const newSession = crypto.randomUUID()
  localStorage.setItem(SESSION_KEY, newSession)

  return newSession
}

function WhatsAppLink({ text }: { text: string }) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Olá, Leide! Vim pelo site da Leide Imóveis. ${text}`,
  )}`

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="agent-whatsapp-link"
    >
      <span>Conversar com a Leide pelo WhatsApp</span>
    </a>
  )
}

export default function AgentChat() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [sessionId] = useState<string>(() => getSessionId())

  const [messages, setMessages] = useState<ChatMessage[]>([
    WELCOME_MESSAGE,
  ])

  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadHistory() {
      try {
        const { data, error } = await supabase.functions.invoke(
          'leide-assistant',
          {
            body: {
              action: 'history',
              session_id: sessionId,
            },
          },
        )

        if (error) throw error

        const historyData = data as HistoryResponse

        if (
          !cancelled &&
          Array.isArray(historyData?.messages) &&
          historyData.messages.length > 0
        ) {
          const validMessages = historyData.messages.filter(
            (item) =>
              (item.role === 'user' || item.role === 'model') &&
              typeof item.text === 'string',
          )

          setMessages(validMessages)
        }
      } catch (error) {
        console.error('Erro ao recuperar histórico:', error)
      } finally {
        if (!cancelled) {
          setLoadingHistory(false)
        }
      }
    }

    loadHistory()

    return () => {
      cancelled = true
    }
  }, [sessionId])

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const text = message.trim()

    if (!text || loading || loadingHistory) return

    setMessages((current) => [
      ...current,
      { role: 'user', text },
    ])

    setMessage('')
    setLoading(true)

    try {
      const { data, error } = await supabase.functions.invoke(
        'leide-assistant',
        {
          body: {
            message: text,
            session_id: sessionId,
          },
        },
      )

      if (error) throw error

      const response = data as SendResponse

      if (!response?.answer) {
        throw new Error('Resposta vazia do consultor.')
      }

      setMessages((current) => [
        ...current,
        {
          role: 'model',
          text: response.answer,
        },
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
              <strong>
                leide<span>.</span> IMÓVEIS
              </strong>
              <small>Consultor virtual</small>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar atendimento"
            >
              ×
            </button>
          </header>

          <div className="agent-chat-messages">
            {loadingHistory && (
              <div className="agent-message assistant">
                Recuperando conversa...
              </div>
            )}

            {!loadingHistory &&
              messages.map((item, index) => (
                <div
                  key={index}
                  className={`agent-message ${
                    item.role === 'user' ? 'user' : 'assistant'
                  }`}
                >
                  <p>{item.text}</p>

                  {item.role === 'model' &&
                    /(whatsapp|falar com a leide|conversar com a leide|encaminhar.*equipe)/i.test(item.text) && (
                      <WhatsAppLink text="Gostaria de atendimento sobre um imóvel." />
                    )}
                </div>
              ))}

            {loading && (
              <div className="agent-message assistant">
                Consultor está digitando...
              </div>
            )}
          </div>

          <form
            onSubmit={sendMessage}
            className="agent-chat-form"
          >
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Digite sua mensagem..."
              disabled={loading || loadingHistory}
            />

            <button
              type="submit"
              disabled={
                loading ||
                loadingHistory ||
                !message.trim()
              }
            >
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
