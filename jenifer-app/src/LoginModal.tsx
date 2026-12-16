// Tela de entrar com link de acesso enviado ao e-mail (Supabase Auth).
// Sem senha e sem código: a cliente digita o e-mail, recebe um link
// na caixa de entrada e toca no link para entrar já logada na loja.

import { useState } from 'react'
import { isValidEmail, supabase } from './supabase'

export default function LoginModal({
  onClose,
}: {
  onClose: () => void
  // Mantido por compatibilidade com quem abre o modal. Com o link de
  // acesso, a entrada acontece ao voltar pelo e-mail, e o App percebe
  // a sessão sozinho.
  onSignedIn?: () => void
}) {
  const [step, setStep] = useState<'email' | 'sent'>('email')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function sendLink() {
    if (!supabase) return
    if (!isValidEmail(email)) {
      setError('Digite um e-mail válido para receber o link de acesso.')
      return
    }
    setSending(true)
    setError('')
    // Volta para a mesma página depois de tocar no link. Se a pessoa
    // estava na área de pedidos da Jenifer, preserva o #pedidos.
    const redirectTo =
      window.location.origin +
      window.location.pathname +
      (window.location.hash === '#pedidos' ? '#pedidos' : '')
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true, emailRedirectTo: redirectTo },
    })
    setSending(false)
    if (sendError) {
      setError(
        'Não foi possível enviar o link agora. Confira o e-mail e tente de novo em alguns instantes.',
      )
      return
    }
    setStep('sent')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Entrar na sua conta"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-creme-50 p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-oliva-900">
            Entrar na sua conta
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg border border-oliva-300 bg-white px-3 py-2 font-bold text-oliva-800 hover:bg-oliva-100"
          >
            Fechar
          </button>
        </div>
        <p className="mt-2 text-sm text-tinta-600">
          Você entra com um link enviado ao seu e-mail, sem precisar de
          senha. Com a conta, seu pedido fica registrado na loja.
        </p>

        {step === 'email' ? (
          <div className="mt-4">
            <label className="block">
              <span className="text-sm font-bold text-oliva-900">
                Seu e-mail
              </span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Digite seu e-mail"
                autoComplete="email"
                className="mt-1 w-full rounded-lg border border-oliva-300 bg-white p-3"
              />
            </label>
            <button
              onClick={sendLink}
              disabled={sending}
              className="mt-4 w-full rounded-lg bg-oliva-600 p-3 font-bold text-white hover:bg-oliva-700 disabled:opacity-50"
            >
              {sending
                ? 'Enviando o link'
                : 'Enviar link de acesso para o meu e-mail'}
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <p
              className="rounded-lg bg-oliva-100 p-3 text-sm font-bold text-oliva-900"
              aria-live="polite"
            >
              Link enviado para {email.trim()}.
            </p>
            <p className="mt-3 text-sm text-tinta-600">
              Abra o seu e-mail neste mesmo celular ou navegador e toque no
              link de acesso para entrar na loja já logada. O link pode
              levar alguns instantes para chegar. Se não encontrar,
              confira as pastas de spam e lixo eletrônico.
            </p>
            <button
              onClick={sendLink}
              disabled={sending}
              className="mt-4 w-full rounded-lg border-2 border-oliva-600 p-3 font-bold text-oliva-700 hover:bg-oliva-100 disabled:opacity-50"
            >
              {sending ? 'Enviando o link' : 'Enviar um link novo'}
            </button>
            <button
              onClick={() => {
                setStep('email')
                setError('')
              }}
              className="mt-2 w-full p-2 text-sm font-bold text-oliva-700 underline hover:text-oliva-900"
            >
              Usar outro e-mail
            </button>
          </div>
        )}

        {error && (
          <p
            className="mt-3 rounded-lg bg-creme-200 p-3 text-sm font-bold text-oliva-900"
            aria-live="polite"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
