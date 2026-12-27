<p align="center"><a href="#bugs-e-prs"><img src="https://img.shields.io/badge/%F0%9F%90%9E%20Bugs%20e%20PRs-leia%20antes-ef4444?style=for-the-badge" alt="Bugs e PRs: leia antes"></a></p>

<div align="center">

<img src=".github/imagens/mascote.png" width="150" alt="Mascote da X-Nota" />

# X-Nota

**Dá nota pro seu post do X antes de você postar.**

Extensão para Chrome que usa os pesos públicos do [algoritmo do X](https://github.com/xai-org/x-algorithm) e a IA que você já tem. Ela não publica, não curte e não segue ninguém. Grátis e aberta.

[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-22c55e?style=flat-square)](./LICENSE)
[![Chrome 122+](https://img.shields.io/badge/chrome-122%2B-3b82f6?style=flat-square&logo=googlechrome&logoColor=white)](#instalação-rápida)
[![Sem build](https://img.shields.io/badge/javascript-sem%20build-f7df1e?style=flat-square&logo=javascript&logoColor=black)](#mexer-no-código)
[![IA](https://img.shields.io/badge/IA-Grok%20%2B%20Claude%20%2B%20OpenAI%20%2B%20gr%C3%A1tis-0b69c7?style=flat-square)](#conectar-a-ia)

<br />

<a href="#instalação-rápida"><img src="https://img.shields.io/badge/%E2%AC%87%20Como%20instalar-0b69c7?style=for-the-badge" alt="Como instalar" height="44" /></a>
&nbsp;
<a href="https://x.com/intent/follow?screen_name=mongarde"><img src="https://img.shields.io/badge/Siga%20no%20X-000000?style=for-the-badge&logo=x&logoColor=white" alt="Seguir @mongarde no X" height="44" /></a>

<br /><br />

<img src=".github/imagens/capa.jpg" alt="Seu post presta? Veja antes de postar" width="100%" />

</div>

## Quem fez

[X @mongarde](https://x.com/mongarde) · [Instagram @mongarde_](https://instagram.com/mongarde_) · [YouTube @mongarde](https://www.youtube.com/@mongarde)

## Pedágio

A X-Nota é de graça. O pedágio é [seguir o @mongarde no X](https://x.com/intent/follow?screen_name=mongarde).

## Instalação rápida

1. Clique em **Code**, **Download ZIP**, e extraia.
2. Abra o **`COMECE-AQUI.html`**. Ele mostra onde clicar, passo a passo.

Prefere direto? Em `chrome://extensions`, ligue o **Modo do desenvolvedor**, clique em **Carregar sem compactação** e escolha a pasta que você extraiu (`x-nota-main`) ou a `extensao`, que fica dentro dela. As duas funcionam.

**Achou complicado?** Mande para a sua IA o link do [algoritmo do X](https://github.com/xai-org/x-algorithm) e peça para ela julgar o seu post. O pedido pronto está no fim do guia.

## Telas

| O que está ruim e como fica | O que segura o seu perfil |
| --- | --- |
| <img src=".github/imagens/correcoes.png" alt="Nota do rascunho com correções para aplicar" /> | <img src=".github/imagens/perfil.png" alt="Análise do perfil" /> |
| **O que postar** | **Primeira vez** |
| <img src=".github/imagens/ideias.png" alt="Ideias de post na caixa vazia do X" /> | <img src=".github/imagens/primeira-vez.png" alt="Três passos para começar" /> |

Os posts e os números das imagens são inventados.

## O que faz

- **Nota do rascunho.** A IA estima quanto muda a chance de cada ação (responder, copiar o link, denunciar...) e a extensão faz a conta com os pesos do X. 50 é um post normal.
- **Primeira vez.** Ao instalar, abre uma página com três passos. O @ vem do menu do X, sem digitar. Clique na caixa de post, toque em Começar e a extensão leva você ao seu perfil para a primeira análise. Dá para usar de graça, sem chave.
- **O que postar.** Com o perfil lido, clique na caixa vazia do X: vêm ideias para quem já te segue, ideias para furar a bolha e o que saiu dos posts que você mandou aprender. Com o Grok Bot elas são pedidas sozinhas, uma vez por dia, quando você abre o X. Dá para desligar em Conexão.
- **Correções.** O trecho ruim, como fica e um botão para aplicar, uma por uma ou todas. Se você escrever mais e analisar de novo, a IA sabe o que já sugeriu e não critica o que você aceitou. Tudo do seu jeito, com as regras do [Humanizer](https://github.com/blader/humanizer).
- **Analisar o perfil.** Abra o seu perfil no X e peça. Funciona com qualquer IA: ela mostra o que te segura e o que funciona.
- **Aprender com qualquer post.** Toque no mascote na barra do post, seu ou de outra pessoa, no feed ou aberto. Veja por que ele foi bem ou mal e receba dois rascunhos no seu jeito. Artigos também funcionam. O que já foi analisado fica guardado na extensão e reaparece na hora, mesmo depois de fechar o Chrome. Remover a extensão apaga tudo. Pode tocar em vários seguidos: três são lidos ao mesmo tempo e os outros esperam na fila. A seta no alto da extensão a deixa aberta ao lado do X, com o Placar se atualizando sozinho. Ele ordena os posts analisados pelas curtidas, respostas e reposts, com o peso público de cada um.
- **Lições.** Cada post ensina até 3 regras, e a IA diz se combinam com você. Você guarda as que quiser. No rascunho entram no máximo 2, só as que ele ainda não usa. Duas que se contradizem esperam a sua escolha. A que não serve em 12 rascunhos seguidos, ou que não rendeu em 3 posts seus, dorme.
- **Do que o post é feito.** A análise considera link, YouTube, hashtag, marcação, palavrão, pedido de engajamento, foto, GIF, vídeo, enquete, post citado e aviso do X, e separa o que está no código do X do que é opinião.
- **Alcance.** Avisa quando as curtidas dos seus últimos posts despencam e leva à página do próprio X que mostra se a sua conta foi marcada.
- **Placar.** Compara a nota prevista com o resultado e ajusta a nota depois de 5 posts.
- **Atualização.** Consulta o repositório do X uma vez por dia. Peso novo entra sozinho. Sinal novo é explicado sozinho pela IA conectada, e dá para desfazer. Previsão antiga é refeita com os pesos novos antes de entrar no Placar. Se o formato inteiro mudar, a nota segue na última versão válida e a extensão gera um pedido de conserto para o Claude Code, o Codex ou outra IA.

## Conectar a IA

**API oficial (recomendado).** Crie uma chave em [console.x.ai](https://console.x.ai) e cole na extensão. O uso é cobrado na sua conta: além dos tokens, a xAI cobra pelos posts lidos na busca ([preços](https://docs.x.ai/developers/pricing)). Claude e OpenAI também funcionam, mas só o Grok lê posts do X.

**Sem chave.** A extensão copia o pedido, abre o Grok, o ChatGPT, o Claude ou o Gemini, e você cola a resposta de volta. Só o Grok busca seus posts sozinho. Para os outros, role o seu perfil até passarem uns 10 posts.

**Grok Bot, sem chave da API.** Um clique no X, e a nota volta sozinha. Quando você para de digitar por 4 segundos, o rascunho já é enviado ao bot, no máximo três vezes por rascunho. Dá para desligar em Conexão. Precisa de um bot que aceite webhook e consiga enviar HTTP POST, e de uma caixa postal sua no Cloudflare:

1. Instale o [Node](https://nodejs.org) e crie uma conta grátis no [Cloudflare](https://dash.cloudflare.com/sign-up).
2. No terminal, dentro da pasta `caixa-do-bot`, rode `npx wrangler deploy`. O navegador abre para você entrar e autorizar. Guarde o link que termina em `workers.dev`: é o endereço da caixa postal.
3. Rode `npx wrangler secret put SENHA` e invente uma senha de 20 caracteres ou mais.
4. Na extensão, toque na seta do alto para ela ficar aberta. Em Conexão, escolha Grok Bot, cole o endereço da caixa postal e toque em Copiar instrução para o bot.
5. No bot, crie uma rotina disparada por webhook com essa instrução. Ele mostra um endereço, em POST to, e um token.
6. Preencha os quatro campos e toque em Conectar:

| Campo | De onde vem |
|---|---|
| Endereço do webhook | o POST to da rotina do bot |
| Endereço da caixa postal | o link workers.dev do passo 2 |
| Senha da caixa postal | a que você inventou no passo 3 |
| Token do webhook | o token da rotina do bot |

O rascunho vai direto para o bot. A caixa só guarda a resposta, por até 10 minutos, e apaga quando a extensão lê. Cada pessoa usa a própria caixa.

Depois de conectar, a extensão não mostra mais chave, senha nem endereço, então dá para gravar a tela. A chave fica guardada no seu navegador, sem criptografia própria, e só é enviada para a IA escolhida. O rascunho, a foto dele e os posts que você mandar analisar também vão para essa IA.

## O que ela não sabe

- A nota é uma estimativa. O X usa um modelo treinado com o histórico de cada leitor, e isso não é público.
- As chances de base de cada ação são estimativas deste projeto. O X publica os pesos, não as chances.
- Os pesos multiplicam a chance prevista, não a contagem. Uma denúncia não anula centenas de curtidas.
- A foto só é vista pela IA conectada por chave. No Grok Bot e no modo sem chave ela lê o texto e é avisada de que não viu a imagem. De vídeo, vai um quadro.
- A extensão não detecta shadowban. Queda de curtidas é um sinal, e quem confirma a marca é o X, em um relatório que hoje exige conta com mais de 1 ano.
- O X não mostra link copiado, DM nem tempo de leitura. Nesses pontos a explicação é hipótese.

## Risco

As [regras do X](https://docs.x.com/developer-guidelines) proíbem raspagem e automação fora da API. Esta extensão não automatiza nada, mas lê e altera a página aberta no seu navegador. Use por sua conta. Este projeto não tem ligação com o X nem com a xAI.

## Mexer no código

JavaScript puro, sem build. Tudo fica em `extensao`. Teste com `node extensao/tests/metricas.mjs`.

## Bugs e PRs

Este projeto não recebe issues nem pull requests. Quer mudar alguma coisa? Faça um fork e deixe do seu jeito.

## Licença

[MIT](./LICENSE). O Humanizer é de Siqi Chen, também MIT, com a licença em `extensao/humanizer/`.
