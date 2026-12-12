
export type Product = {
  id: number
    name: string
      price: number
        category: string
          image: string
            availability: string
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
                                          },
                                            {
                                                id: 2,
                                                    name: 'Flor artesanal 2',
                                                        price: 45,
                                                            category: 'Flores',
                                                                image: base + '1796218455871-lzqjta.jpg',
                                                                    availability: 'Sob encomenda',
                                                                      },
                                                                        {
                                                                            id: 3,
                                                                                name: 'Presente artesanal 1',
                                                                                    price: 30,
                                                                                        category: 'Presentes',
                                                                                            image: base + '1796218456060-h4hw8a.jpg',
                                                                                                availability: 'Pronta entrega',
                                                                                                  },
                                                                                                    {
                                                                                                        id: 4,
                                                                                                            name: 'Presente artesanal 2',
                                                                                                                price: 40,
                                                                                                                    category: 'Presentes',
                                                                                                                        image: base + '1796218456262-actjqk.jpg',
                                                                                                                            availability: 'Sob encomenda',
                                                                                                                              },
                                                                                                                                {
                                                                                                                                    id: 5,
                                                                                                                                        name: 'Decoração artesanal',
                                                                                                                                            price: 32,
                                                                                                                                                category: 'Decoração',
                                                                                                                                                    image: base + '1796218456595-9ve10k.jpg',
                                                                                                                                                        availability: 'Pronta entrega',
                                                                                                                                                          },
                                                                                                                                                            {
                                                                                                                                                                id: 6,
                                                                                                                                                                    name: 'Presente personalizado',
                                                                                                                                                                        price: 50,
                                                                                                                                                                            category: 'Presentes',
                                                                                                                                                                                image: base + '1796218457093-3rv9kt.jpg',
                                                                                                                                                                                    availability: 'Sob encomenda',
                                                                                                                                                                                      },
                                                                                                                                                                                      ]
                                                                                                                                                                                      