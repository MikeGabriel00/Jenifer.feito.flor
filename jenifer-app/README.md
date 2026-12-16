# Jenifer Feito Flor

Loja virtual em React + TypeScript + Vite. A cliente entra com um
link de acesso enviado ao e-mail, cadastra nome e telefone e faz o pedido
no próprio site. O pedido fica salvo no Supabase e a Jenifer
recebe um aviso por e-mail a cada pedido novo. O WhatsApp continua
no site apenas como contato para dúvidas.

Enquanto as variáveis do Supabase não estiverem configuradas, o
site funciona como vitrine e o carrinho avisa que os pedidos
online estão sendo ativados.

## Como rodar

```sh
cd jenifer-app
npm install
npm run dev
```

Para conferir o build:

```sh
npm run build
```

## Ligar login e pedidos (Supabase + Vercel)

### 1. Criar as tabelas no Supabase

1. Abra `supabase/setup.sql` e troque `EMAIL_DA_JENIFER` pelo
   e-mail que a Jenifer vai usar para entrar na área de pedidos.
   São duas políticas marcadas com "TROQUE AQUI".
2. No painel do Supabase, abra **SQL Editor**, cole o arquivo
   inteiro e clique em **Run**.
3. Isso cria as tabelas `profiles` e `orders` com segurança por
   linha (RLS): cada cliente só vê o próprio perfil e os próprios
   pedidos, e só o e-mail da Jenifer vê e atualiza todos os pedidos.

### 2. Ativar o login por link de acesso no e-mail

1. No painel do Supabase, abra **Authentication**, depois
   **Providers** e confirme que **Email** está ativado.
2. O login usa o link de acesso do modelo padrão **Magic Link**:
   a cliente digita o e-mail no site, recebe o link na caixa de
   entrada e toca nele para entrar já logada, sem senha e sem
   código para digitar. Não precisa editar o modelo de e-mail.
   No plano gratuito, editar o modelo exige SMTP próprio, então o
   texto do e-mail é o padrão do Supabase.
3. Em **Authentication**, **URL Configuration**, confira os
   endereços de retorno, senão o link do e-mail não volta para a
   loja logado:
   - **Site URL**: `https://jenifer-feito-flor.vercel.app`
   - **Redirect URLs**: adicione
     `https://jenifer-feito-flor.vercel.app/**` e, para testar
     local, `http://localhost:5173/**`
4. Opcional, recomendado quando der: configurar um SMTP próprio
   em **Authentication**, **SMTP Settings**, para os e-mails de
   acesso saírem com o nome da loja e sem o limite do serviço
   gratuito de e-mail do Supabase.

### 3. Variáveis de ambiente no Vercel

No projeto do Vercel, em **Settings**, **Environment Variables**,
adicione as duas variáveis abaixo. Os valores estão no painel do
Supabase, em **Settings**, **API**: a URL do projeto e a chave
`anon` pública.

```sh
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
```

Depois de salvar, faça um novo deploy para o site passar a usar
as variáveis. Nunca coloque a chave `service_role` no Vercel nem
em variável que comece com `VITE_`: ela ignora a segurança das
tabelas e não pode ir para o navegador.

Para testar local, copie `.env.example` para `.env.local` e
preencha os mesmos valores.

### 4. Aviso de pedido novo por e-mail (Resend + webhook)

1. Crie uma conta gratuita no Resend (resend.com) e gere uma
   chave de API. Sem domínio verificado, o Resend só envia para o
   e-mail dono da conta, então crie a conta com o mesmo e-mail da
   Jenifer que vai receber os avisos. Com domínio verificado
   depois, dá para enviar de um endereço da loja.
2. Publique a função `supabase/functions/notificar-pedido` no
   Supabase. Pelo painel: **Edge Functions**, **Deploy a new
   function**, nome `notificar-pedido`, cole o conteúdo de
   `index.ts`. Ou pela CLI: `supabase functions deploy notificar-pedido`.
3. Nas variáveis da função (**Edge Functions**, **Secrets**),
   configure:
   - `RESEND_API_KEY`: a chave gerada no Resend.
   - `JENIFER_EMAIL`: e-mail que recebe o aviso de pedido novo.
   - `WEBHOOK_SECRET`: uma senha inventada por vocês, para só o
     webhook conseguir chamar a função.
   - `RESEND_FROM` (opcional): remetente verificado no Resend,
     por exemplo `Jenifer Feito Flor <pedidos@seudominio.com.br>`.
4. Crie o webhook que chama a função a cada pedido novo: no
   painel do Supabase, **Database**, **Webhooks**, **Create a new
   hook**:
   - Tabela: `orders`
   - Evento: apenas `Insert`
   - Tipo: **Supabase Edge Functions**, função `notificar-pedido`
   - Cabeçalho extra: `x-webhook-secret` com o mesmo valor de
     `WEBHOOK_SECRET`
5. Faça um pedido de teste no site e confira se o e-mail de aviso
   chegou para a Jenifer.

### 5. Área de pedidos da Jenifer

A Jenifer acessa a área de pedidos pelo endereço da loja com
`#pedidos` no fim:

```text
https://jenifer-feito-flor.vercel.app/#pedidos
```

Ela entra com o e-mail dela usando o link de acesso que chega na
caixa de entrada, o mesmo e-mail configurado no `setup.sql`. Ao
tocar no link, ela volta direto para a área de pedidos. Lá ela vê
todos os pedidos, do mais novo para o mais antigo, com cliente,
telefone, itens, endereço e total, e muda o status de cada
pedido: novo, confirmado, em produção, enviado, entregue ou
cancelado.

O pagamento ainda não é dentro do site. A Jenifer combina o
pagamento com a cliente pelo telefone cadastrado no pedido.

## WhatsApp de contato

O número de contato que aparece no rodapé está em
`src/config.ts`, na constante `WHATSAPP_NUMBER`. Ele serve para
dúvidas. Os pedidos são feitos no site, com login.

## Frete por CEP

A tabela de frete está em `src/shipping.ts`, na constante
`SHIPPING_ZONES`. Frete na região de Itapira a partir de
R$ 50,00, retirada grátis e outras cidades com valor a calcular,
confirmado com a cliente antes de fechar.

A cidade e a UF do CEP digitado são buscadas na API pública
ViaCEP. Nenhum dado pessoal é enviado para ela.
