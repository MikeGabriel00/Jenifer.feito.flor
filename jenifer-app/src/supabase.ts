// Integração com o Supabase: login da cliente por link de acesso
// enviado ao e-mail, perfil com nome e telefone, e pedidos salvos
// na tabela orders.
//
// As chaves vêm das variáveis de ambiente do Vercel:
// VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.
// A anon key é pública por desenho do Supabase. Quem protege os
// dados são as políticas de RLS criadas em supabase/setup.sql.
// Nunca coloque a service role key aqui nem em variável VITE_.
//
// Se as variáveis não estiverem configuradas, supabase fica null e
// a loja continua funcionando como vitrine, com aviso no carrinho
// de que os pedidos online estão sendo ativados.

import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient, User } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined

export const supabaseConfigured = Boolean(
  supabaseUrl?.trim() && supabaseAnonKey?.trim(),
)

// Retorno pelo link de acesso: o Supabase devolve a pessoa para a
// loja com os dados da sessão no fim do endereço, depois do #.
// Se ela estava na área de pedidos, o endereço de retorno guarda o
// #pedidos antes dos dados da sessão, e aqui a gente separa as duas
// coisas para o supabase-js conseguir ler a sessão. Se o link
// estiver vencido, o retorno traz o erro, que fica guardado para o
// App mostrar um aviso amigável pedindo um link novo.
const AUTH_ERROR_KEY = 'jenifer-feito-flor:erro-login'
const AUTH_RETURN_HASH_KEY = 'jenifer-feito-flor:voltar-para'

function normalizeAuthReturnUrl() {
  if (typeof window === 'undefined') return
  const hash = window.location.hash
  if (!hash.includes('access_token=') && !hash.includes('error=')) return
  const secondHash = hash.indexOf('#', 1)
  const intendedHash = secondHash > 0 ? hash.slice(0, secondHash) : ''
  const authParams = secondHash > 0 ? hash.slice(secondHash + 1) : hash.slice(1)
  const params = new URLSearchParams(authParams)
  const base = window.location.pathname + window.location.search
  try {
    if (params.get('error') || params.get('error_description')) {
      window.sessionStorage.setItem(AUTH_ERROR_KEY, 'link-vencido')
      if (intendedHash) {
        window.sessionStorage.setItem(AUTH_RETURN_HASH_KEY, intendedHash)
      }
      window.history.replaceState(null, '', base + intendedHash)
      return
    }
    if (intendedHash) {
      window.sessionStorage.setItem(AUTH_RETURN_HASH_KEY, intendedHash)
      window.history.replaceState(null, '', `${base}#${authParams}`)
    }
  } catch {
    // Sem sessionStorage, o login continua funcionando. Só o aviso
    // de link vencido e a volta para #pedidos podem se perder.
  }
}

normalizeAuthReturnUrl()

// Lê uma única vez o resultado do retorno pelo link de acesso.
export function consumeAuthReturn(): {
  linkExpired: boolean
  returnHash: string
} {
  try {
    const linkExpired =
      window.sessionStorage.getItem(AUTH_ERROR_KEY) === 'link-vencido'
    const returnHash =
      window.sessionStorage.getItem(AUTH_RETURN_HASH_KEY) ?? ''
    window.sessionStorage.removeItem(AUTH_ERROR_KEY)
    window.sessionStorage.removeItem(AUTH_RETURN_HASH_KEY)
    return { linkExpired, returnHash }
  } catch {
    return { linkExpired: false, returnHash: '' }
  }
}

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(supabaseUrl!.trim(), supabaseAnonKey!.trim(), {
      auth: {
        // Detecta a sessão ao voltar pelo link do e-mail e mantém a
        // pessoa logada nas próximas visitas.
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null

export type { User }

export type Profile = {
  id: string
  name: string
  phone: string
  email: string
}

export type OrderItem = {
  product_id: number
  name: string
  quantity: number
  price: number
}

export type OrderStatus =
  | 'novo'
  | 'confirmado'
  | 'em produção'
  | 'enviado'
  | 'entregue'
  | 'cancelado'

export const ORDER_STATUSES: OrderStatus[] = [
  'novo',
  'confirmado',
  'em produção',
  'enviado',
  'entregue',
  'cancelado',
]

export type Order = {
  id: number
  created_at: string
  user_id: string
  customer_name: string
  customer_phone: string
  customer_email: string
  items: OrderItem[]
  subtotal: number
  coupon_code: string | null
  discount: number
  shipping_label: string
  shipping_price: number | null
  total: number
  delivery_type: string
  cep: string | null
  street: string | null
  address_number: string | null
  complement: string | null
  district: string | null
  city: string | null
  uf: string | null
  needed_date: string | null
  notes: string | null
  status: OrderStatus
}

// Telefone celular brasileiro: DDD com 2 números e celular com
// 9 números começando com 9. Aceita com ou sem o 55 do país.
export function phoneDigits(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 13 && digits.startsWith('55')) return digits.slice(2)
  return digits
}

export function isValidPhone(value: string): boolean {
  const digits = phoneDigits(value)
  return digits.length === 11 && digits[2] === '9'
}

export function formatPhone(value: string): string {
  const digits = phoneDigits(value).slice(0, 11)
  if (digits.length <= 2) return digits
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}
