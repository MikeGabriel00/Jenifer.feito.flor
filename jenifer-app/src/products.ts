export type Product = {
  id: number
  name: string
  price: number
  category: string
  image: string
  availability: string
  description: string
  stock: number | null
}

const base =
  'https://rblmnlycyjzoxdmhejxd.supabase.co/storage/v1/object/public/product-images/34d52878-d3ff-4022-a144-62120f48d83a/'

export const products: Product[] = [
  {
    id: 1,
    name: 'Flor artesanal 1',
    price: 35,
    category: 'Flores',
    image: base + '1796218455618-l0f1s4.jpg',
    availability: 'Pronta entrega',
    description:
      'Flor artesanal feita à mão, pronta para presentear. Cada peça é preparada uma a uma e pode ter pequenas variações.',
    stock: 1,
  },
  {
    id: 2,
    name: 'Flor artesanal 2',
    price: 45,
    category: 'Flores',
    image: base + '1796218455871-lzqjta.jpg',
    availability: 'Sob encomenda',
    description:
      'Flor artesanal feita à mão depois do pedido. Cada peça é preparada uma a uma e pode ter pequenas variações.',
    stock: null,
  },
  {
    id: 3,
    name: 'Presente artesanal 1',
    price: 30,
    category: 'Presentes',
    image: base + '1796218456060-h4hw8a.jpg',
    availability: 'Pronta entrega',
    description:
      'Presente artesanal feito à mão, pronto para encantar quem recebe. Cada peça é preparada com atenção aos detalhes.',
    stock: 1,
  },
  {
    id: 4,
    name: 'Presente artesanal 2',
    price: 40,
    category: 'Presentes',
    image: base + '1796218456262-actjqk.jpg',
    availability: 'Sob encomenda',
    description:
      'Presente artesanal feito à mão depois do pedido. Cada peça é preparada com atenção aos detalhes.',
    stock: null,
  },
  {
    id: 5,
    name: 'Decoração artesanal',
    price: 32,
    category: 'Decoração',
    image: base + '1796218456595-9ve10k.jpg',
    availability: 'Pronta entrega',
    description:
      'Peça artesanal feita à mão para decorar ambientes com carinho. Cada peça é preparada com atenção aos detalhes.',
    stock: 1,
  },
  {
    id: 6,
    name: 'Presente personalizado',
    price: 50,
    category: 'Presentes',
    image: base + '1796218457093-3rv9kt.jpg',
    availability: 'Sob encomenda',
    description:
      'Presente artesanal feito sob encomenda, com os detalhes combinados com você pelo WhatsApp.',
    stock: null,
  },
]
