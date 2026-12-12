// Frete da Jenifer Feito Flor.
//
// ATENÇÃO: os valores e prazos abaixo são EXEMPLOS para ajustar.
// Antes de publicar a loja com envio para outras cidades, a Jenifer
// precisa preencher a tabela com os valores reais, usando o CEP de
// origem, o peso e as medidas das embalagens e os preços dos
// Correios ou da transportadora. Enquanto os valores forem de
// exemplo, o site avisa isso e o frete é confirmado pelo WhatsApp.
//
// Como ajustar: edite SHIPPING_ZONES. Cada zona tem os dois
// primeiros dígitos do CEP de destino (prefixo), o preço e o prazo.
// O CEP de destino é usado só para calcular o frete. A cidade e a
// UF mostradas na tela vêm da API pública ViaCEP e nenhum dado
// pessoal é enviado para ela.

export type ShippingMethod = 'retirada' | 'local' | 'envio'

export type ShippingOption = {
  id: ShippingMethod
  label: string
  price: number
  deadline: string
}

export type ShippingZone = {
  prefixStart: number
  prefixEnd: number
  label: string
  price: number
  deadline: string
}

export const SHIPPING_EXAMPLE_NOTE =
  'Valores de frete de exemplo. O valor e o prazo são confirmados pelo WhatsApp.'

// Zonas de exemplo. Os dois primeiros dígitos do CEP definem a zona.
// Exemplo: CEP 13900-000 tem prefixo 13 e cai na primeira zona.
export const SHIPPING_ZONES: ShippingZone[] = [
  {
    prefixStart: 13,
    prefixEnd: 13,
    label: 'Entrega local',
    price: 12.9,
    deadline: '1 a 3 dias úteis',
  },
  {
    prefixStart: 10,
    prefixEnd: 19,
    label: 'Entrega em São Paulo',
    price: 19.9,
    deadline: '2 a 5 dias úteis',
  },
  {
    prefixStart: 20,
    prefixEnd: 99,
    label: 'Envio para outras cidades',
    price: 29.9,
    deadline: '4 a 10 dias úteis',
  },
]

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function isValidCep(value: string): boolean {
  return onlyDigits(value).length === 8
}

export function formatCep(value: string): string {
  const digits = onlyDigits(value).slice(0, 8)
  if (digits.length <= 5) return digits
  return `${digits.slice(0, 5)}-${digits.slice(5)}`
}

// Retorna as opções de frete para um CEP. A retirada é sempre
// gratuita e não precisa de CEP. Se o CEP não estiver em nenhuma
// zona da tabela, retorna null e o frete fica para combinar.
export function getShippingOptions(
  cepDigits: string,
): ShippingOption[] | null {
  if (!isValidCep(cepDigits)) return null
  const prefix = Number(cepDigits.slice(0, 2))
  const zone = SHIPPING_ZONES.find(
    (item) => prefix >= item.prefixStart && prefix <= item.prefixEnd,
  )
  if (!zone) return null
  const method: ShippingMethod = zone.prefixStart === 13 ? 'local' : 'envio'
  return [
    { id: 'retirada', label: 'Retirada', price: 0, deadline: 'Combinar retirada' },
    { id: method, label: zone.label, price: zone.price, deadline: zone.deadline },
  ]
}

export type CepInfo = {
  city: string
  uf: string
}

// Busca cidade e UF de um CEP na API pública ViaCEP. Não envia
// nenhum dado pessoal, só o CEP digitado. Retorna null se não achar.
export async function fetchCepInfo(cepDigits: string): Promise<CepInfo | null> {
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cepDigits}/json/`)
    if (!response.ok) return null
    const data: unknown = await response.json()
    if (typeof data !== 'object' || data === null) return null
    const record = data as { localidade?: unknown; uf?: unknown; erro?: unknown }
    if (record.erro) return null
    if (typeof record.localidade !== 'string' || typeof record.uf !== 'string') {
      return null
    }
    return { city: record.localidade, uf: record.uf }
  } catch {
    return null
  }
}
