// Frete da Jenifer Feito Flor.
//
// CEP de origem dos pedidos: 13972-294 (Itapira, SP).
// Embalagens variadas, a partir de 20 cm. Peso e medidas variam
// por peça, por isso o valor final do frete é confirmado com a
// cliente conforme o CEP de destino e o tamanho da embalagem.
//
// Valores informados pela loja: frete na região de Itapira a
// partir de R$ 50,00. Para as cidades de fora, o frete não tem
// valor fixo: é calculado e confirmado com a cliente, conforme o
// CEP e o tamanho da embalagem (a partir de 20 cm). A retirada
// é gratuita.
//
// Como ajustar: edite SHIPPING_ZONES. Cada zona tem o início do
// CEP de destino (cepPrefix), o preço inicial e o prazo.
// O CEP de destino é usado só para calcular o frete. A cidade e a
// UF mostradas na tela vêm da API pública ViaCEP e nenhum dado
// pessoal é enviado para ela.

export const ORIGIN_CEP = '13972-294'

export type ShippingMethod = 'retirada' | 'local' | 'envio'

export type ShippingOption = {
  id: ShippingMethod
  label: string
  price: number | null
  deadline: string
}

export type ShippingZone = {
  cepPrefix: string
  label: string
  price: number | null
  deadline: string
}

export const SHIPPING_EXAMPLE_NOTE =
  'Frete na região de Itapira a partir de R$ 50,00. Para outras cidades, o valor é calculado e confirmado com você antes de fechar.'

// Zonas de frete. O início do CEP de destino define a zona.
// Itapira e região usam o prefixo 139 e custam a partir de
// R$ 50,00. São Paulo usa 0 e 1 e as cidades mais longes usam
// os demais prefixos, e nessas o preço é null, ou seja, o valor
// é calculado e confirmado com a cliente. A retirada é sempre grátis.
export const SHIPPING_ZONES: ShippingZone[] = [
  {
    cepPrefix: '139',
    label: 'Entrega na região de Itapira',
    price: 50,
    deadline: 'Prazo a confirmar com a loja',
  },
  {
    cepPrefix: '0',
    label: 'Entrega em São Paulo',
    price: null,
    deadline: 'Valor a calcular',
  },
  {
    cepPrefix: '1',
    label: 'Entrega em São Paulo',
    price: null,
    deadline: 'Valor a calcular',
  },
  {
    cepPrefix: '',
    label: 'Envio para outras cidades',
    price: null,
    deadline: 'Valor a calcular',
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
  const zone = SHIPPING_ZONES.find((item) =>
    item.cepPrefix === '' ? true : cepDigits.startsWith(item.cepPrefix),
  )
  if (!zone) return null
  const method: ShippingMethod =
    zone.cepPrefix === '139' ? 'local' : 'envio'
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
