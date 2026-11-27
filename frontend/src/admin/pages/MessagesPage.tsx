import { Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ButtonAnchor } from '../../components/ui/Button'
import type { ContactMessage } from '../adminApi'
import { useAuth } from '../auth'
import { ErrorNote, Loading, fmtDateTime } from '../ui'
import { cn } from '../../lib/cn'

export default function MessagesPage() {
  const { api, handleError } = useAuth()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [messages, setMessages] = useState<ContactMessage[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!api) return
    setMessages(null)
    api
      .messages(unreadOnly)
      .then((r) => setMessages(r.messages))
      .catch((e) => setError(handleError(e)))
  }, [api, unreadOnly, handleError])

  const toggle = async (m: ContactMessage) => {
    if (!api) return
    try {
      const r = await api.markMessage(m.id, !m.isRead)
      setMessages((list) => list?.map((x) => (x.id === m.id ? r.message : x)) ?? null)
    } catch (e) {
      setError(handleError(e))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Messages</h1>
        <label className="inline-flex items-center gap-2 font-bold text-navy-900">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="h-4 w-4 accent-navy-900" />
          Unread only
        </label>
      </div>
      {error && <ErrorNote message={error} />}
      {!messages && !error && <Loading />}
      {messages && messages.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-ink-faint ring-1 ring-line">No messages yet.</p>}
      <ul className="space-y-3">
        {messages?.map((m) => (
          <li key={m.id} className={cn('rounded-2xl bg-white p-5 ring-1', m.isRead ? 'ring-line' : 'ring-2 ring-sunset-500')}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-extrabold text-navy-900">
                  {m.name} <span className="font-normal text-ink-soft">— {m.subject}</span>
                </p>
                <p className="text-sm text-ink-soft">
                  {m.email}
                  {m.phone ? `, ${m.phone}` : ''}
                </p>
              </div>
              <p className="text-xs text-ink-faint">{fmtDateTime(m.createdAt)}</p>
            </div>
            <p className="mt-3 whitespace-pre-line">{m.message}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonAnchor
                size="sm"
                variant="secondary"
                href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                icon={<Mail className="h-4 w-4" aria-hidden="true" />}
              >
                Reply by email
              </ButtonAnchor>
              <Button size="sm" variant="outline" onClick={() => toggle(m)}>
                Mark as {m.isRead ? 'unread' : 'read'}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
