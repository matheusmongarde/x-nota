const $ = seletor => document.querySelector(seletor)
const { mascote, icone, el, segmento, capsulas, animar, surgir, contar, manterFoco, comum, cores, novoSvg } = globalThis.uiNotaX
document.head.prepend(el('style', { textContent: comum + '@media (prefers-color-scheme:dark) {.xn {' + cores.escuro + '} .xn .poco svg {color:#fff}}' }))
let dados
let escolha = ''
let editando = false
let vista = 'melhorar'
let lado = 'ajuda'
const abertos = {}

async function pedir(acao, extra = {}) {
  const resposta = await chrome.runtime.sendMessage({ ...extra, acao })
  if (!resposta) throw new Error('A extensão não respondeu. Recarregue em chrome://extensions.')
  if (!resposta.ok) throw new Error(resposta.erro)
  return resposta.valor
}

function dizer(secao, texto, erro = false) {
  const saida = $(secao + ' > output')
  saida.textContent = texto
  saida.classList.toggle('erro', erro)
}

function linha(...celulas) {
  const tr = document.createElement('tr')
  tr.append(...celulas.map(c => Object.assign(document.createElement('td'), { textContent: c })))
  return tr
}
const itens = textos => textos.map(t => Object.assign(document.createElement('li'), { textContent: t }))
const numero = n => n === null ? 'não existia' : n.toLocaleString('pt-BR', { maximumFractionDigits: 6 }).replace('-', '−')

async function fazer(botao, secao, espera, tarefa) {
  botao.disabled = true
  dizer(secao, espera)
  try {
    const texto = await tarefa()
    await carregar()
    dizer(secao, texto || '')
  } catch (erro) {
    dizer(secao, erro.message, true)
  } finally {
    botao.disabled = false
  }
}

// Sem chave: copia o pedido e recebe a resposta colada.
async function gratis(tipo, extra, caixa, secao) {
  const { chat } = dados
  await navigator.clipboard.writeText(await pedir('pedido', { tipo, dados: extra }))
  const campo = Object.assign(document.createElement('textarea'), { placeholder: 'Cole aqui a resposta inteira' })
  campo.setAttribute('aria-label', 'Resposta do ' + chat.nome)
  const abrir = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Abrir o ' + chat.nome })
  abrir.onclick = () => chrome.tabs.create({ url: chat.url })
  const ler = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Ler resposta', className: 'forte' })
  ler.onclick = () => fazer(ler, secao, 'Lendo…', async () => {
    await pedir('colar', { tipo, dados: extra, resposta: campo.value })
    caixa.hidden = true
    return 'Pronto.'
  })
  const acoes = Object.assign(document.createElement('div'), { className: 'linha' })
  acoes.append(abrir, ler)
  caixa.replaceChildren(campo, acoes)
  caixa.style.cssText = 'display:grid;gap:8px'
  caixa.hidden = false
  return 'Pedido copiado. Cole no ' + chat.nome + ', envie e traga a resposta. Se esta janela fechar, toque na seta lá em cima para ela ficar aberta ao lado do X.'
}

const modos = {
  gratis: ['Sem chave', 'A extensão copia o pedido, abre o chat e você cola a resposta de volta.', 'de graça'],
  grok: ['Grok', 'Automático. É a única API daqui que lê posts do X. O uso é cobrado na sua conta da xAI.', 'automático, chave paga'],
  claude: ['Claude', 'Automático. Aprende o seu perfil com os seus posts que passam na tela. O uso é cobrado na sua conta.', 'automático, chave paga'],
  openai: ['OpenAI', 'Automático. Aprende o seu perfil com os seus posts que passam na tela. O uso é cobrado na sua conta.', 'automático, chave paga'],
  bot: ['Grok Bot', 'Automático e sem chave da API, mas pode levar um minuto ou mais. Precisa de um bot com webhook e de uma caixa postal sua.', 'automático, para quem é técnico']
}
function mostrarIA() {
  desenhado.ia = '' // trocar de modo redesenha por fora, então a próxima leitura também redesenha
  const { conexao, provedores, chats, chat } = dados
  const modo = escolha || conexao?.provedor || 'gratis'
  const conectada = conexao?.provedor === modo
  const semChave = modo === 'gratis'
  const bot = Boolean(provedores[modo]?.bot)
  const faltaModelo = conexao && !conexao.modelo
  const aberta = !conexao || editando || faltaModelo
  $('#ia-titulo').textContent = conexao && !editando ? provedores[conexao.provedor].nome + ' conectado' : 'Escolha sua IA'
  // Conectada, a tela não mostra endereço, chave nem senha: dá para gravar sem expor nada.
  $('#ia-estado').textContent = !conexao || editando ? '' : faltaModelo ? 'Falta escolher o modelo.' : provedores[conexao.provedor].bot ? 'Endereços, token e senha estão escondidos.' : 'A chave está escondida.'
  $('#ia-estado').hidden = !$('#ia-estado').textContent
  $('#ligada').hidden = aberta
  $('#adiantar').hidden = aberta || !provedores[conexao.provedor].bot
  $('#adiantar').setAttribute('aria-checked', String(dados.ia.adiantar))
  $('#ajustar').hidden = !aberta
  manterFoco(document, () => $('#provedor').replaceChildren(...Object.entries(modos).map(([id, [nome, , resumo]]) => el('button', {
    type: 'button', atributos: { 'aria-pressed': String(id === modo), 'data-id': id, 'data-k': 'modo' + id },
    ao: () => {
      // IA que já foi conectada volta com um toque, sem colar a chave de novo.
      if (id !== conexao?.provedor && dados.opcoes.some(o => o.id === 'api:' + id)) return pedir('escolherIA', { id: 'api:' + id }).then(() => { escolha = ''; editando = false }).then(carregar).then(() => dizer('#ia', 'Agora quem analisa é ' + provedores[id].nome + '.'), erro => dizer('#ia', erro.message, true))
      escolha = id; for (const c of document.querySelectorAll('#com-chave input')) c.value = ''; dizer('#ia', ''); mostrarIA() }
  }, el('span', {}, nome), el('span', { className: 'modo' }, resumo), id === modo && icone('certo')))))
  $('#sobre-chave').textContent = modos[modo][1]
  $('#chats').hidden = !semChave
  const escolherChat = id => pedir('escolherIA', { id: 'chat:' + id })
    .then(() => { escolha = ''; editando = false }).then(carregar)
    .then(() => dizer('#ia', 'Pronto. O botão Analisar abre o ' + chats[id].nome + '.'), erro => dizer('#ia', erro.message, true))
  manterFoco(document, () => $('#chats').replaceChildren(segmento({ nome: 'chat', rotulo: 'Chat para abrir', atual: chat.id, itens: Object.entries(chats).map(([id, c]) => [id, c.nome]), aoEscolher: escolherChat })))
  $('#com-chave').hidden = semChave
  $('#cancelar').hidden = !conexao || !editando
  if (semChave) return
  $('#pegar').hidden = bot
  if (!bot) $('#pegar').href = provedores[modo].chaves
  $('#ponte').hidden = !bot
  $('#nome-chave').textContent = bot ? 'Token do webhook' : 'Chave da API'
  for (const [id, vazio] of [['webhook', 'O endereço que aparece em POST to'], ['caixa', 'https://…workers.dev'], ['senha', 'Cole a senha'], ['chave', bot ? 'Cole o token' : 'Cole a chave']]) {
    $('#' + id).placeholder = conectada ? 'Salvo e escondido' : vazio
  }
  $('#conectar').textContent = conectada ? 'Salvar' : 'Conectar'
  $('#caixa-modelo').hidden = !conectada || !conexao.modelos?.length
  if (conectada) {
    $('#modelo').replaceChildren(new Option('Escolha', ''), ...(conexao.modelos || []).map(m => new Option(m, m)))
    $('#modelo').value = conexao.modelo || ''
  }
}

const grokNaApi = () => Boolean(dados.provedores[dados.conexao?.provedor]?.busca)
// A IA escreve "padrão: exemplo com números". O número vira o destaque, o exemplo vira a legenda.
function lerPadrao(texto, i) {
  const [, titulo, exemplo] = texto.match(/^(.{8,170}?):\s+(.+)$/s) || [null, texto, '']
  const achado = exemplo.match(/(\d[\d.]*)\s+(curtidas?)/i) || exemplo.match(/(\d[\d.]*)\s+(salvamentos?|respostas?|reposts?|visualizações|visualização)/i)
  const valor = achado ? Number(achado[1].replace(/\D/g, '')) : null
  return { id: String(i), titulo, texto: exemplo, valor, unidade: achado?.[2].toLowerCase(), ordem: /curtida/i.test(achado?.[2] || '') ? valor : 0 }
}

// Um item em destaque e os outros em lista. Tocar num deles troca o destaque.
function vitrine(nome, itens, redesenhar) {
  const aberto = itens.find(p => p.id === abertos[nome]) || itens[0]
  const temNumero = aberto.valor !== null
  const grande = el('b', { className: (Math.abs(aberto.valor) >= 1000 ? 'longo ' : '') + (aberto.valor < 0 ? 'mal' : '') })
  if (temNumero) Number.isInteger(aberto.valor) ? contar(grande, aberto.valor, numero) : grande.textContent = numero(aberto.valor)
  const destaque = el('div', { className: 'destaque', atributos: { 'aria-live': 'polite' } }, temNumero && grande, temNumero && aberto.unidade && el('span', { className: 'unidade' }, aberto.unidade),
    el('strong', {}, aberto.titulo), aberto.texto && el('p', {}, aberto.texto))
  animar(destaque, [{ opacity: 0, transform: 'scale(.94)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'none' }])
  return [destaque, el('div', { className: 'lista' }, ...itens.filter(p => p !== aberto).map(p =>
    el('button', { type: 'button', atributos: { 'data-k': nome + p.id }, ao: () => { abertos[nome] = p.id; redesenhar(); $('main').scrollTo({ top: 0, behavior: 'smooth' }) } },
      el('span', {}, p.titulo), p.valor !== null && el('span', {}, numero(p.valor)))))]
}

function mostrarPerfil() {
  const { perfil, arroba, meusLidos } = dados
  const leNoX = dados.conexao ? grokNaApi() : dados.chat.id === 'grok'
  if (document.activeElement !== $('#arroba')) $('#arroba').value = arroba ? '@' + arroba : ''
  $('#perfil-titulo').textContent = perfil ? 'O que rende para @' + perfil.arroba : 'Três toques e pronto'
  $('#campo-arroba').hidden = Boolean(perfil || arroba)
  $('#aprender').textContent = (perfil ? 'Aprender de novo' : 'Ler meus posts') + (dados.conexao ? ' com ' + dados.ia.nome : ' no ' + dados.chat.nome + ' grátis')
  $('#esquecer').hidden = !perfil
  const caixa = $('#perfil-lido')
  caixa.hidden = false
  if (!perfil) {
    caixa.replaceChildren(
      el('ol', { className: 'passos' }, el('li', {}, 'Abra o seu perfil no X'), el('li', {}, leNoX ? 'Toque em Analisar perfil' : 'Role até passar 8 posts seus e toque em Analisar perfil'), el('li', {}, 'Volte e clique na caixa de post: as ideias aparecem ali')),
      el('button', { type: 'button', className: 'forte', ao: () => chrome.tabs.create({ url: 'https://x.com/' + (arroba || 'home') }) }, arroba ? 'Abrir o meu perfil' : 'Abrir o X'),
      el('p', { className: 'suave' }, dados.conexao ? 'Com ' + dados.ia.nome + '.' : 'De graça, com o ' + dados.chat.nome + ' que você já usa: a extensão leva o pedido e você cola a resposta. Em Conexão dá para deixar automático.', !leNoX && ' ' + meusLidos + ' de 8 posts seus lidos.'))
    return
  }
  // Resposta cortada pelo limite termina na última frase inteira.
  const limites = /[.!?]$/.test(perfil.limites) ? perfil.limites : perfil.limites.replace(/([.!?])\s[^.!?]*$/, '$1')
  const vistas = [['melhorar', 'Melhorar'], ['funciona', 'Funciona'], ['nao_funciona', 'Não rende'], ['voz', 'Seu jeito']].filter(([id]) => perfil[id]?.length)
  if (!vistas.some(([id]) => id === vista)) vista = vistas[0][0]
  $('#perfil-titulo').textContent = (vista === 'melhorar' ? 'O que segura @' : 'O que rende para @') + perfil.arroba
  const padroes = vista === 'voz' ? [] : perfil[vista].map(lerPadrao).sort((a, b) => b.ordem - a.ordem)
  manterFoco(document, () => caixa.replaceChildren(
    segmento({ nome: 'vista', rotulo: 'O que mostrar', atual: vista, itens: vistas, aoEscolher: id => { vista = id; mostrarPerfil(); surgir([...$('#perfil-lido .lista')?.children || []]) } }),
    ...(vista === 'voz' ? [el('p', { className: 'voz' }, perfil.voz)] : vitrine(vista, padroes, mostrarPerfil)),
    ...(vista !== 'melhorar' ? [] : [el('div', { className: 'pilha' }, el('strong', {}, dados.queda ? 'Suas curtidas caíram de ' + dados.queda.antes + ' para ' + dados.queda.depois : 'Acha que tomou shadowban?'),
      el('p', { className: 'suave' }, 'O próprio X mostra se marcou a sua conta. Várias marcas escondem você só de quem não te segue. O relatório exige conta com mais de 1 ano e 10 posts no mês anterior.'),
      el('a', { href: 'https://x.com/i/jf/under_the_hood', target: '_blank', rel: 'noopener' }, 'Ver no X se fui limitado'))]),
    el('details', {}, el('summary', {}, perfil.lidos ? perfil.lidos + ' posts lidos, segundo a IA' : 'Como foi lido'), el('p', { className: 'suave' }, limites || 'A IA não informou limites.'))))
}

function mostrarAlgoritmo() {
  const { base, receita, historico, aviso } = dados
  const link = $('#revisao')
  link.href = 'https://github.com/xai-org/x-algorithm/commit/' + base.sha
  $('#data').textContent = new Date(base.data).toLocaleDateString('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'long' })
  // Só números que estão no código do X. Nada estimado entra nesta tela.
  const pesos = Object.entries(base.pesos).map(([id, valor]) => ({ id, valor, ...globalThis.motorX.descrever(id, valor, receita) })).filter(p => p.valor && !p.fora)
    .map(p => ({ id: p.id, valor: p.valor, titulo: p.nome, unidade: 'de peso', texto: 'O X multiplica isso pela chance de cada leitor agir assim. Não é por contagem.' }))
  const daVez = pesos.filter(p => (p.valor > 0) === (lado === 'ajuda')).sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor))
  manterFoco(document, () => $('#peso').replaceChildren(
    segmento({ nome: 'lado', rotulo: 'Que pesos mostrar', atual: lado, itens: [['ajuda', 'Ajuda'], ['atrapalha', 'Atrapalha']], aoEscolher: id => { lado = id; mostrarAlgoritmo(); surgir([...$('#peso .lista').children]) } }),
    ...vitrine(lado, daVez, mostrarAlgoritmo)))
  $('#desfazer').hidden = !receita
  $('#resumo').replaceChildren(...itens(receita?.resumo || []))
  const regra = { 'regra:fora': 'Quem não segue', 'regra:repetido': 'Post repetido da conta', 'regra:piso': 'Mínimo do repetido' }
  const nome = s => regra[s] || globalThis.motorX.descrever(s, base.pesos[s], receita).nome
  $('#caixa-historico').hidden = !historico.length
  $('#historico').replaceChildren(...historico.flatMap(h => [
    ...h.mudancas.map(m => linha(h.data.slice(0, 10) + ' · ' + nome(m.sinal), numero(m.de) + ' → ' + (m.para === null ? 'removido' : numero(m.para)))),
    ...(h.formulaMudou ? [linha(h.data.slice(0, 10) + ' · Fórmula', 'mudou')] : [])
  ]))
  $('#mudanca').hidden = !aviso
  if (!aviso) return
  const falha = aviso.tipo === 'falha'
  $('#mudanca h2').textContent = falha ? 'O repositório mudou de formato' : 'O algoritmo do X mudou'
  $('#mudanca p').textContent = falha
    ? 'A nota segue na última versão válida. Abra a pasta da extensão no Claude Code, Codex ou outra IA e cole o pedido de conserto.'
    : aviso.novos?.length ? 'Há sinais novos: ' + aviso.novos.join(', ') + '. Peça para a sua IA explicar e a extensão se ajusta.' : 'A conta foi alterada. Peça para a sua IA explicar o que muda.'
  $('#interpretar').hidden = falha
  $('#interpretar').textContent = dados.conexao ? 'Atualizar com ' + dados.ia.nome : 'Atualizar grátis no ' + dados.chat.nome
}

// Tudo que a pessoa escolheu aprender. Briga aparece primeiro, porque enquanto ela não decide nenhuma das duas vale.
function mostrarLicoes() {
  const { licoes, licoesDesfaz, conexao, ia, chat } = dados
  const secao = $('#licoes')
  const mexer = (id, fazer) => pedir('mexerLicao', { id, fazer }).then(carregar).catch(erro => dizer('#licoes', erro.message, true))
  const valendo = licoes.filter(l => l.ativa && !l.briga).length
  secao.querySelector('h2').textContent = !licoes.length ? 'Nada aprendido ainda' : valendo === 1 ? '1 lição valendo' : valendo + ' lições valendo'
  secao.querySelector('p').textContent = licoes.length ? 'No rascunho entram no máximo 2 por vez, e só as que ele ainda não usa.' : 'Analise um post no X e toque em “Aprender isso” no que servir para você.'
  const pares = licoes.filter(l => l.briga && Number(l.id.slice(1)) < Number(l.briga.com.slice(1))).map(l => [l, licoes.find(o => o.id === l.briga.com)]).filter(([, b]) => b)
  manterFoco(document, () => {
    $('#brigas').replaceChildren(...pares.map(([a, b]) => el('div', { className: 'briga' }, el('strong', {}, 'Essas duas brigam'), a.briga.motivo && el('span', { className: 'suave' }, a.briga.motivo),
      ...[a, b].map(l => el('button', { type: 'button', atributos: { 'data-k': 'fica' + l.id }, ao: () => mexer(l.id, 'escolher') }, 'Fico com: ' + l.regra + (l.briga.melhor ? ' (a IA prefere esta)' : ''))),
      el('button', { type: 'button', ao: () => mexer(a.id, 'ambas') }, 'Não brigam, valem as duas'))))
    secao.querySelector('.lista').replaceChildren(...[...licoes].filter(l => !l.briga).sort((a, b) => b.ativa - a.ativa || b.quando - a.quando).map(l => el('div', { className: 'item' },
      el('button', { type: 'button', className: 'chave', atributos: { role: 'switch', 'aria-checked': String(l.ativa), 'data-k': 'liga' + l.id }, ao: () => mexer(l.id, 'ligar') },
        el('span', {}, l.regra, el('small', {}, l.dormiu && !l.ativa ? (l.dormiu === 'prova' ? 'Dormindo: você usou em 3 posts e nenhum passou do seu comum' : 'Dormindo: 12 rascunhos seguidos sem servir') : l.prova ? 'Usada em ' + l.prova.usos + (l.prova.usos === 1 ? ' post seu, ' : ' posts seus, ') + l.prova.acima + ' acima do seu comum'
          : l.serve === 'nao' ? 'Não combina com você. ' + l.motivo : 'De @' + l.arroba + ', ainda sem post seu para provar')), el('i')),
      el('button', { type: 'button', atributos: { 'aria-label': 'Apagar lição: ' + l.regra }, ao: () => mexer(l.id, 'apagar') }, icone('fechar')))))
  })
  $('#limpo').hidden = licoes.length < 2
  $('#limpo').textContent = 'Passar a limpo ' + (conexao ? 'com ' + ia.nome : 'no ' + chat.nome + ' grátis')
  $('#desfazer-licoes').hidden = !licoesDesfaz
}

const relogio = desde => { const s = Math.max(0, Math.round((Date.now() - desde) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
const linhas = new Map()
let mostrados = 0

let quem = 'todos'
let quemDesenhado = ''

// Resultado que já aconteceu: as contagens públicas do post vezes o peso que o X dá a cada ação.
const acoesPublicas = [['curtidas', 'favorite', 'curtida'], ['respostas', 'reply', 'resposta'], ['reposts', 'retweet', 'repost']]
const pontosReais = p => Math.round(acoesPublicas.reduce((soma, [campo, sinal]) => soma + (p.metricas[campo] || 0) * (dados.base.pesos[sinal] || 0), 0))
const conta = p => acoesPublicas.filter(([campo]) => p.metricas[campo]).map(([campo, , nome]) => numero(p.metricas[campo]) + ' ' + nome + (p.metricas[campo] === 1 ? '' : 's')).join(', ')

function explicarPlacar(posts) {
  const { placar: { meus, pares, ajuste }, arroba } = dados
  const provas = $('#placar .provas')
  provas.hidden = quem !== 'meus'
  if (quem === 'todos') return posts.length ? 'Curtidas, respostas e reposts de cada post, com o peso que o X dá a cada um.' : 'Toque no mascote embaixo de qualquer post do X. Pode tocar em vários seguidos.'
  const cheias = Math.min(5, meus < 5 ? meus : pares.length)
  const pronto = meus >= 5 && pares.length >= 5
  const ultimos = pares.slice(-5)
  provas.replaceChildren(capsulas({ rotulo: 'Últimos resultados', encher: true, risco: pronto,
    itens: Array.from({ length: 5 }, (_, i) => ({ altura: pronto ? Math.max(6, ultimos[i].real) : i < cheias ? 100 : 0 })) }))
  return !arroba ? 'Salve o seu @ em Perfil para eu saber quais posts são seus.'
    : meus < 5 ? 'Abra e analise mais ' + (5 - meus) + ' posts de @' + arroba + '. Com 5, a nota do rascunho começa a se ajustar a você.'
      : pares.length < 5 ? pares.length + ' de 5 posts que receberam nota antes de sair. Com 5, a nota se ajusta a você.'
        : 'A nota do rascunho está ajustada em ' + (ajuste > 0 ? '+' : '') + ajuste + ' pontos pelo que aconteceu nos seus posts.'
}

// Só mexe na linha que mudou, para a lista não piscar inteira.
function mostrarPlacar() {
  const { lendo } = dados
  const posts = dados.posts.filter(p => quem === 'todos' || p.meu)
  const explicados = posts.filter(p => p.explicacao).length
  const abertos = posts.filter(p => lendo[p.id]).length
  const secao = $('#placar')
  const grande = secao.querySelector('b')
  if (explicados !== mostrados || !grande.textContent) {
    contar(grande, explicados, numero)
    if (explicados > mostrados && mostrados) animar(grande, [{ transform: 'scale(1.18)' }, { transform: 'none' }], 520, 0, 'cubic-bezier(.3,1.4,.5,1)')
    mostrados = explicados
  }
  secao.querySelector('strong').textContent = (explicados === 1 ? 'post analisado' : 'posts analisados') + (abertos ? ', lendo mais ' + abertos : '')
  if (quemDesenhado !== quem) {
    quemDesenhado = quem
    manterFoco(document, () => $('#quem').replaceChildren(segmento({ nome: 'quem', rotulo: 'De quem', atual: quem, itens: [['todos', 'Todos'], ['meus', 'Só os meus']], aoEscolher: id => { quem = id; mostrarPlacar() } })))
  }
  secao.querySelector('p').textContent = explicarPlacar(posts)
  const lista = secao.querySelector('.lista')
  const ordem = [...posts].sort((a, b) => Boolean(lendo[b.id]) - Boolean(lendo[a.id]) || pontosReais(b) - pontosReais(a))
  const antes = new Map([...lista.children].map(e => [e, e.offsetTop]))
  const vivas = new Set()
  ordem.forEach((p, i) => {
    vivas.add(p.id)
    const estado = lendo[p.id] ? 'lendo' : p.explicacao ? 'pronto' : 'guardado'
    const marca = estado + p.quando + pontosReais(p) + (p.explicacao?.resumo || '')
    let item = linhas.get(p.id)
    if (!item) linhas.set(p.id, item = { e: el('details', {}) })
    if (item.marca !== marca) {
      item.marca = marca
      item.e.className = estado
      item.e.replaceChildren(
        el('summary', {}, el('span', { dir: 'auto' }, p.texto.replace(/\s+/g, ' ').slice(0, 140) || 'Post sem texto'),
          estado === 'lendo' ? el('span', { atributos: { 'data-desde': lendo[p.id] } }, relogio(lendo[p.id])) : el('span', {}, numero(pontosReais(p)))),
        el('div', {}, el('p', { className: 'conta' }, conta(p)), p.explicacao && el('p', {}, p.explicacao.resumo),
          el('a', { href: 'https://x.com/' + p.arroba + '/status/' + p.id, target: '_blank', rel: 'noopener' }, 'Abrir o post de @' + p.arroba)))
      const pontos = item.e.querySelector('summary>:last-child')
      if (estado === 'pronto' && antes.size) animar(pontos, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, 0, 'cubic-bezier(.3,1.5,.5,1)')
    }
    if (lista.children[i] !== item.e) lista.insertBefore(item.e, lista.children[i] || null)
  })
  for (const [id, item] of linhas) if (!vivas.has(id)) { item.e.remove(); linhas.delete(id) }
  if (secao.hidden) return
  for (const e of lista.children) {
    if (!antes.has(e)) animar(e, [{ height: 0, opacity: 0 }, { height: e.offsetHeight + 'px', opacity: 1 }], 460)
    else if (antes.get(e) !== e.offsetTop) animar(e, [{ transform: `translateY(${antes.get(e) - e.offsetTop}px)` }, { transform: 'none' }], 460)
  }
}
setInterval(() => { for (const e of document.querySelectorAll('[data-desde]')) e.textContent = relogio(Number(e.dataset.desde)) }, 1000)

// Cada tela só é redesenhada quando os dados dela mudam.
const desenhado = {}
function seMudou(nome, partes, desenhar) {
  const marca = JSON.stringify(partes)
  if (desenhado[nome] === marca) return
  desenhar()
  desenhado[nome] = marca
}
async function carregar() {
  dados = await pedir('painel')
  const { conexao, ia, chat, perfil, arroba, base, receita, historico, aviso, placar, posts, lendo } = dados
  seMudou('ia', [conexao, ia, chat, escolha, editando], mostrarIA)
  seMudou('perfil', [perfil, arroba, conexao, chat, dados.meusLidos], mostrarPerfil)
  seMudou('licoes', [dados.licoes, dados.licoesDesfaz, conexao, chat], mostrarLicoes)
  seMudou('algoritmo', [base, receita, historico, aviso, conexao, chat], mostrarAlgoritmo)
  seMudou('placar', [placar, arroba, posts, lendo, base], mostrarPlacar)
  expressao(Object.keys(lendo).length ? 'lendo' : 'neutro')
}
let agendado
chrome.storage.onChanged.addListener(() => {
  clearTimeout(agendado)
  agendado = setTimeout(() => carregar().catch(() => {}), 120)
})

function abrirSecao(id) {
  for (const aba of document.querySelectorAll('nav button')) {
    const ativa = aba.dataset.abre === id
    aba.setAttribute('aria-selected', String(ativa))
    aba.tabIndex = ativa ? 0 : -1
    $('#' + aba.dataset.abre).hidden = !ativa
  }
  $('nav').style.setProperty('--i', [...document.querySelectorAll('nav button')].findIndex(b => b.dataset.abre === id))
  $('main').scrollTop = 0
  surgir([...$('#' + id).children])
}
$('nav').onclick = evento => { const aba = evento.target.closest('button'); if (aba) abrirSecao(aba.dataset.abre) }
$('nav').onkeydown = evento => {
  const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key]
  if (!passo) return
  const abas = [...document.querySelectorAll('nav button')]
  const proxima = abas[(abas.indexOf(evento.target) + passo + abas.length) % abas.length]
  abrirSecao(proxima.dataset.abre)
  proxima.focus()
}

let bicho = mascote('neutro')
let humor = 'neutro'
function expressao(novo) {
  if (novo === humor) return
  // Terminou de ler: comemora um pouco antes de voltar ao normal.
  if (humor === 'lendo' && novo === 'neutro') { trocar('feliz'); setTimeout(() => { if (humor === 'feliz') trocar('neutro') }, 2600) }
  else if (!(humor === 'feliz' && novo === 'neutro')) trocar(novo)
}
function trocar(novo) {
  humor = novo
  const outro = mascote(novo)
  bicho.replaceWith(outro)
  bicho = outro
  if (novo !== 'neutro') animar(bicho, [{ transform: 'translateY(14px)' }, { transform: 'none' }], 520, 0, 'cubic-bezier(.3,1.5,.5,1)')
}
$('.palco').prepend(bicho)
$('#aba').append(icone('aba'))
animar($('.folha'), [{ transform: 'translateY(46px)', opacity: .4 }, { transform: 'none', opacity: 1 }], 520)
animar(bicho, [{ transform: 'translateY(85px)' }, { transform: 'none' }], 700, 180, 'cubic-bezier(.3,1.4,.5,1)')
// Os olhos seguem o ponteiro.
document.addEventListener('pointermove', evento => {
  const c = bicho.getBoundingClientRect()
  const x = evento.clientX - c.left - c.width / 2
  const y = evento.clientY - c.top - c.height / 2
  const d = Math.hypot(x, y) || 1
  bicho.querySelector('.olhos').style.transform = `translate(${x / d * Math.min(9, d / 12)}px,${y / d * Math.min(7, d / 14)}px)`
})

// Recorta a folha no formato de pasta, com a aba à esquerda, e desenha a luz da borda.
const borda = novoSvg('path', {})
$('.folha').after(novoSvg('svg', { class: 'contorno', 'aria-hidden': 'true' }, borda))
new ResizeObserver(() => {
  const { offsetWidth: w, offsetHeight: h } = $('.folha')
  const topo = `M0 ${h}V28C0 10 10 0 28 0H134C168 0 164 38 200 38H${w - 30}Q${w} 38 ${w} 68V${h}`
  $('.folha').style.clipPath = `path('${topo}Z')`
  borda.setAttribute('d', topo)
}).observe($('.folha'))
for (const aba of document.querySelectorAll('nav button')) aba.prepend(icone(aba.dataset.abre))
$('#versao').textContent = 'v' + chrome.runtime.getManifest().version
// O popup fecha quando a pessoa clica no X. O painel lateral do Chrome continua aberto.
let janela
chrome.windows.getCurrent().then(j => { janela = j.id })
$('#aba').onclick = () => chrome.sidePanel.open({ windowId: janela }).then(() => window.close(), () => chrome.runtime.openOptionsPage())
if (location.hash === '#lado') { document.documentElement.classList.add('aba', 'lado'); $('#aba').hidden = true }
chrome.tabs.getCurrent().then(aba => { if (aba) { document.documentElement.classList.add('aba'); $('#aba').hidden = true } })

$('#trocar').onclick = () => { editando = true; dizer('#ia', ''); mostrarIA() }
$('#adiantar').onclick = () => pedir('adiantar', { ligado: !dados.ia.adiantar }).then(carregar).catch(erro => dizer('#ia', erro.message, true))
$('#cancelar').onclick = () => { editando = false; escolha = ''; dizer('#ia', ''); mostrarIA() }
$('#conectar').onclick = evento => fazer(evento.target, '#ia', 'Conferindo a chave…', async () => {
  const extra = {}
  const provedor = escolha || dados.conexao?.provedor
  const salvas = dados.conexao?.provedor === provedor ? dados.conexao.origens : []
  if (dados.provedores[provedor].bot) {
    Object.assign(extra, { webhook: $('#webhook').value, caixa: $('#caixa').value, senha: $('#senha').value })
    let origens
    try { origens = [extra.webhook, extra.caixa].map((u, i) => (u.trim() ? new URL(u.trim()).origin : new URL(salvas[i]).origin) + '/*') } catch { throw new Error('Confira os dois endereços.') }
    // O Chrome pede acesso só a estes dois endereços.
    if (!await chrome.permissions.request({ origins: origens })) throw new Error('Sem essa permissão a extensão não consegue falar com o bot.')
  }
  const { precisaModelo } = await pedir('conectar', { ...extra, provedor, chave: $('#chave').value, modelo: $('#modelo').value })
  for (const campo of document.querySelectorAll('#com-chave input')) campo.value = ''
  escolha = ''
  editando = false
  return precisaModelo ? 'Chave aceita. Escolha o modelo e salve.' : 'Conectado.'
})
$('#instrucao').onclick = evento => fazer(evento.target, '#ia', '', async () => {
  await navigator.clipboard.writeText(await pedir('instrucao', { caixa: $('#caixa').value }))
  return 'Copiado. Crie uma rotina com webhook no bot e cole como instrução.'
})
$('#desconectar').onclick = evento => fazer(evento.target, '#ia', '', async () => { await pedir('desconectar'); escolha = ''; editando = false; return 'Chave apagada deste navegador.' })

// Leva tudo para outro computador num arquivo trancado: AES-GCM, com a chave tirada da senha da pessoa.
const LEVAR = ['conexao', 'conexoes', 'chat', 'adiantar', 'arroba', 'perfil', 'perfis', 'posts', 'previsoes', 'tela', 'licoes', 'ideias', 'base', 'receita', 'historico']
const emTexto = bytes => { let t = ''; for (const b of bytes) t += String.fromCharCode(b); return btoa(t) }
const emBytes = texto => Uint8Array.from(atob(texto), c => c.charCodeAt(0))
async function chaveDaSenha(sal) {
  const senha = $('#senha-arquivo').value
  if (senha.length < 8) throw new Error('Escreva uma senha com 8 letras ou mais.')
  const crua = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 600000 }, crua, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
$('#exportar').onclick = evento => fazer(evento.target, '#ia', 'Trancando…', async () => {
  const sal = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const chave = await chaveDaSenha(sal)
  const claro = new TextEncoder().encode(JSON.stringify(await chrome.storage.local.get(LEVAR)))
  const fechado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, claro))
  const url = URL.createObjectURL(new Blob([JSON.stringify({ xnota: 1, sal: emTexto(sal), iv: emTexto(iv), dados: emTexto(fechado) })]))
  el('a', { href: url, download: 'meus-dados.xnota' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  $('#senha-arquivo').value = ''
  return 'Baixado: meus-dados.xnota. No outro computador, traga por aqui com a mesma senha.'
})
$('#importar').onclick = () => {
  // A janelinha fecha quando o Chrome pede um arquivo, então isto acontece numa aba.
  if (!document.documentElement.classList.contains('aba')) return chrome.tabs.create({ url: new URL('popup.html#ia', location.href).href })
  if ($('#senha-arquivo').value.length < 8) return dizer('#ia', 'Escreva a senha do arquivo primeiro.', true)
  $('#arquivo').value = ''
  $('#arquivo').click()
}
$('#arquivo').onchange = () => fazer($('#importar'), '#ia', 'Abrindo…', async () => {
  let pacote
  try { pacote = JSON.parse(await $('#arquivo').files[0].text()) } catch { /* cai no aviso abaixo */ }
  if (pacote?.xnota !== 1) throw new Error('Este arquivo não é do X-Nota.')
  const chave = await chaveDaSenha(emBytes(pacote.sal))
  let lido
  try { lido = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: emBytes(pacote.iv) }, chave, emBytes(pacote.dados)))) } catch { throw new Error('Senha errada ou arquivo estragado.') }
  const bot = lido.conexoes?.bot || (lido.conexao?.provedor === 'bot' ? lido.conexao : null)
  const origins = bot ? [bot.webhook, bot.caixa].map(u => new URL(u).origin + '/*') : []
  $('#senha-arquivo').value = ''
  if (!bot || await chrome.permissions.contains({ origins })) return guardarTrazido(lido)
  // O Chrome só aceita o pedido de permissão logo depois de um clique, e escolher o arquivo já gastou o primeiro.
  $('#autorizar').hidden = false
  $('#autorizar').onclick = evento => fazer(evento.target, '#ia', '', async () => {
    if (!await chrome.permissions.request({ origins })) throw new Error('Sem essa permissão a extensão não consegue falar com o bot. Toque de novo e aceite.')
    return guardarTrazido(lido)
  })
  return 'Arquivo aberto. Falta só autorizar o bot.'
})
async function guardarTrazido(lido) {
  await chrome.storage.local.set(Object.fromEntries(LEVAR.filter(k => k in lido).map(k => [k, lido[k]])))
  $('#autorizar').hidden = true
  $('#autorizar').onclick = null
  return 'Tudo aqui. Recarregue a página do X.'
}

const lerArroba = () => $('#arroba').value.trim().replace(/^@/, '')
$('#arroba').onchange = () => { if (lerArroba()) pedir('salvarArroba', { arroba: lerArroba() }).then(carregar).catch(erro => dizer('#perfil', erro.message, true)) }
$('#aprender').onclick = evento => fazer(evento.target, '#perfil', dados.conexao ? dados.ia.nome + ' está lendo os seus posts. Pode levar alguns minutos.' : '', async () => {
  const extra = { arroba: lerArroba() }
  await pedir('salvarArroba', extra)
  if (!dados.conexao) return gratis('perfil', extra, $('#colar-perfil'), '#perfil')
  await pedir('perguntar', { tipo: 'perfil', dados: extra })
  return 'Perfil aprendido.'
})
$('#limpo').onclick = evento => fazer(evento.target, '#licoes', dados.conexao ? dados.ia.nome + ' está juntando repetidas e procurando brigas.' : '', async () => {
  if (!dados.conexao) return gratis('licoes', {}, $('#colar-licoes'), '#licoes')
  await pedir('perguntar', { tipo: 'licoes', dados: {} })
  return 'Pronto. Se não gostou, toque em Desfazer.'
})
$('#desfazer-licoes').onclick = evento => fazer(evento.target, '#licoes', '', async () => { await pedir('desfazerLicoes'); return 'Voltou como estava.' })
$('#esquecer').onclick = evento => fazer(evento.target, '#perfil', '', async () => { await pedir('esquecerPerfil'); return 'Perfil apagado.' })

$('#atualizar').onclick = evento => fazer(evento.target, '#algoritmo', 'Consultando o repositório do X…', async () => (await pedir('atualizar')).status)
$('#desfazer').onclick = evento => fazer(evento.target, '#algoritmo', '', async () => { await pedir('desfazerReceita'); return 'Interpretação desfeita.' })
$('#interpretar').onclick = evento => fazer(evento.target, '#mudanca', 'A IA está lendo a mudança…', async () => {
  if (!dados.conexao) return gratis('atualizacao', {}, $('#colar-atualizacao'), '#mudanca')
  await pedir('perguntar', { tipo: 'atualizacao', dados: {} })
})
let problemaDaPagina = ''
$('#conserto').onclick = evento => fazer(evento.target, '#mudanca', '', async () => {
  await navigator.clipboard.writeText(await pedir('conserto', { problema: problemaDaPagina }))
  return 'Copiado. Cole na IA que mexe na pasta da extensão.'
})

carregar().then(() => abrirSecao(location.hash === '#ia' ? 'ia' : Object.keys(dados.lendo).length || location.hash === '#lado' && (dados.conexao || dados.perfil) ? 'placar' : 'perfil'), erro => { abrirSecao('ia'); dizer('#ia', erro.message, true) }).then(async () => {
  // Confere a aba do X aberta e reativa a nota se a extensão acabou de ser instalada.
  const [aba] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!/^https:\/\/([\w-]+\.)*(x|twitter)\.com\//.test(aba?.url)) return
  const situacao = await chrome.tabs.sendMessage(aba.id, 'nota-ativa').catch(() => null)
  if (!situacao) {
    await chrome.scripting.executeScript({ target: { tabId: aba.id }, files: chrome.runtime.getManifest().content_scripts[0].js })
    return
  }
  problemaDaPagina = situacao.caixa || situacao.metricas
  if (problemaDaPagina && $('#mudanca').hidden) {
    $('#mudanca').hidden = false
    $('#mudanca h2').textContent = 'O X pode ter mudado a página'
    $('#mudanca p').textContent = problemaDaPagina + ' Recarregue a página. Se continuar, cole o pedido de conserto na IA que mexe na pasta da extensão.'
    $('#interpretar').hidden = true
  }
}).catch(() => {})
