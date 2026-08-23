import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Send, MessageSquare, Search } from 'lucide-react'
import { getGtMessages, createGtMessage } from '../../api/groomingtime'
import type { GtClient, GtMessage, MessageChannel, MessageDirection } from '../../types'

const CHANNEL_LABELS: Record<MessageChannel, string> = {
  whatsapp: 'WhatsApp', sms: 'SMS', phone: 'Telefone', email: 'E-mail', in_person: 'Presencial', other: 'Outro',
}

function MessageBubble({ msg }: { msg: GtMessage }) {
  const outbound = msg.direction === 'outbound'
  return (
    <div className={`flex ${outbound ? 'justify-end' : 'justify-start'}`}>
      <div
        className="max-w-[80%] px-3 py-2 text-sm"
        style={{
          borderRadius: '2px',
          background: outbound ? '#1B4FFF' : '#F2F2F2',
          color: outbound ? '#fff' : '#111',
        }}
      >
        <p>{msg.body}</p>
        <p className={`text-[10px] mt-1 ${outbound ? 'text-white/70' : 'text-ink-300'}`}>
          {CHANNEL_LABELS[msg.channel]} · {msg.sender_name} · {new Date(msg.created_at).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}

interface ComposeForm {
  channel: MessageChannel
  direction: MessageDirection
  body: string
}

export default function MessagesPanel({ clients }: { clients: GtClient[] }) {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const filtered = search
    ? clients.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search))
    : clients

  const selected = clients.find((c) => c.id === selectedId) ?? null

  const { data: messages = [] } = useQuery({
    queryKey: ['gt-messages', selectedId],
    queryFn: () => getGtMessages(selectedId!),
    enabled: !!selectedId,
  })

  const { register, handleSubmit, reset } = useForm<ComposeForm>({
    defaultValues: { channel: 'whatsapp', direction: 'outbound', body: '' },
  })

  const send = useMutation({
    mutationFn: (d: ComposeForm) => createGtMessage({ client: selectedId!, ...d }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gt-messages', selectedId] })
      reset({ channel: 'whatsapp', direction: 'outbound', body: '' })
    },
  })

  return (
    <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 h-[560px]">
      {/* Client list */}
      <div className="card flex flex-col overflow-hidden">
        <div className="p-3 border-b border-ink-100">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-300" />
            <input className="input pl-7 text-sm" placeholder="Procurar..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-xs text-ink-300 text-center py-6">Nenhum cliente.</p>
          ) : filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className="w-full text-left px-3 py-2.5 text-sm border-b border-ink-100 last:border-b-0 transition-colors"
              style={{ background: selectedId === c.id ? '#EEF2FF' : 'transparent' }}
            >
              <p className="font-medium text-ink-900 truncate">{c.name}</p>
              <p className="text-xs text-ink-500 truncate">{c.phone}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Thread */}
      <div className="card flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex items-center justify-center text-ink-300 text-sm gap-2">
            <MessageSquare size={16} /> Selecione um cliente para ver o histórico de mensagens.
          </div>
        ) : (
          <>
            <div className="p-3 border-b border-ink-100">
              <p className="text-sm font-semibold text-ink-900">{selected.name}</p>
              <p className="text-xs text-ink-500">{selected.phone}{selected.email ? ` · ${selected.email}` : ''}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {messages.length === 0 ? (
                <p className="text-xs text-ink-300 text-center py-6">Sem mensagens registadas com este cliente ainda.</p>
              ) : [...messages].reverse().map((m) => <MessageBubble key={m.id} msg={m} />)}
            </div>
            <form
              onSubmit={handleSubmit((d) => send.mutate(d))}
              className="p-3 border-t border-ink-100 flex gap-2 items-end flex-wrap"
            >
              <select className="input w-32 text-sm" {...register('channel')}>
                {Object.entries(CHANNEL_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <select className="input w-28 text-sm" {...register('direction')}>
                <option value="outbound">Enviada</option>
                <option value="inbound">Recebida</option>
              </select>
              <input
                className="input flex-1 min-w-32 text-sm"
                placeholder="Escrever mensagem..."
                {...register('body', { required: true })}
              />
              <button type="submit" disabled={send.isPending} className="btn-primary px-3">
                <Send size={14} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
