import './motor.js'
import './pecas.js'
import './pedidos.js'
import { sincronizar, comparar, material } from './sincronizar.mjs'
import { conferir, perguntarAoBot, esperarResposta, instrucao } from './ponte.mjs'
import { provedores, chats, listarModelos, chamar } from './ia.mjs'

const guarda = chrome.storage.local
// A chave da IA fica fora do alcance dos scripts que rodam dentro do x.com.
const protegido = guarda.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
const embutida = fetch(new URL('referencia.json', import.meta.url)).then(r => r.json())
const guia = fetch(new URL('humanizer/SKILL.md', import.meta.url)).then(r => r.text())
const DO_X = /^https:\/\/([\w-]+\.)*(x|twitter)\.com\//

async function ler() {
  await protegido
  const d = await guarda.get(['base', 'receita', 'conexao', 'perfil', 'posts', 'previsoes', 'historico', 'aviso', 'arroba', 'chat', 'adiantar', 'perfis', 'pendentes', 'conexoes', 'tela', 'licoes', 'licoesAntes', 'ideias'])
  const inicial = await embutida
  // Bases gravadas por versões antigas não têm a fórmula e são descartadas.
  const base = d.base?.formula && d.base.data >= inicial.data && d.base.sha !== inicial.sha ? d.base : inicial
  // Cada IA conectada fica guardada, para trocar sem colar a chave de novo.
  const conexoes = { ...d.conexoes, ...(d.conexao ? { [d.conexao.provedor]: d.conexao } : {}) }
  return { ...d, base, conexoes, tela: d.tela || [], licoes: d.licoes || [], posts: d.posts || [], previsoes: d.previsoes || [], historico: d.historico || [] }
}

// Posts da própria pessoa: os que ela analisou e os que passaram na tela dela.
function meusPosts(d, arroba = d.arroba) {
  const dela = p => p.arroba.toLowerCase() === (arroba || '').toLowerCase()
  return [...new Map([...d.tela, ...d.posts].filter(p => dela(p) && p.texto).map(p => [p.id, p])).values()]
}
// Tamanho comum da metade que mais rendeu. Com menos de 6 posts não dá para falar em padrão.
function padraoDe(d) {
  const meus = meusPosts(d).filter(p => !p.artigo).sort((a, b) => (b.metricas.curtidas || 0) - (a.metricas.curtidas || 0))
  return meus.length < 6 ? null : { letras: Math.round(globalThis.motorX.mediana(meus.slice(0, Math.ceil(meus.length / 2)).map(p => [...p.texto].length))), posts: meus.length }
}
const opcoesDe = d => [...Object.keys(d.conexoes).map(id => ({ id: 'api:' + id, nome: provedores[id].nome })), ...Object.entries(chats).map(([id, c]) => ({ id: 'chat:' + id, nome: c.nome + ' grátis' }))]

// Lição pausada, ou no meio de uma briga sem decisão, não entra no rascunho.
const valendo = d => d.licoes.filter(l => l.ativa && !l.briga)
const MAXIMO_LICOES = 20
// Lição parada vira peso morto. Ela dorme sozinha, com o motivo escrito, e a pessoa pode ligar de novo.
const PARADA = 12
function cuidar(d, uso) {
  const meus = meusPosts(d)
  return d.licoes.map(l => {
    if (!l.ativa || l.briga) return l
    const parada = !uso ? l.parada || 0 : uso.has(l.id) ? 0 : (l.parada || 0) + 1
    const prova = globalThis.motorX.provas(l.id, d.previsoes, meus)
    if (prova?.usos >= 3 && !prova.acima && !l.insistiu) return { ...l, parada: 0, ativa: false, dormiu: 'prova' }
    return parada >= PARADA ? { ...l, parada: 0, ativa: false, dormiu: 'parada' } : { ...l, parada }
  })
}
const enxuta = l => ({ id: l.id, regra: l.regra, aspecto: l.aspecto })

function publico(d) {
  const p = provedores[d.conexao?.provedor] || provedores.grok
  return {
    base: d.base, receita: d.receita || null, aviso: d.aviso || null, arroba: d.arroba || '',
    ia: { conectada: Boolean(d.conexao?.chave), nome: p.nome, adiantar: Boolean(d.conexao?.chave && p.bot && d.adiantar !== false) },
    chat: { id: chats[d.chat] ? d.chat : 'grok', ...(chats[d.chat] || chats.grok) },
    opcoes: opcoesDe(d), opcao: d.conexao ? 'api:' + d.conexao.provedor : 'chat:' + (chats[d.chat] ? d.chat : 'grok'), padrao: padraoDe(d), meusLidos: meusPosts(d).length,
    licoes: d.licoes.map(l => ({ ...l, prova: globalThis.motorX.provas(l.id, d.previsoes, meusPosts(d)) })), licoesDesfaz: Boolean(d.licoesAntes),
    perfil: d.perfil || null, placar: globalThis.motorX.placar(d.previsoes, d.posts, d.base.pesos, d.receita), aprendidos: d.posts.length,
    queda: globalThis.motorX.queda(meusPosts(d)), ideias: ideiasDe(d), ideiasAprendidas: aprendidas(d), ideiasInicio: comecos.get('ideias') || pendenteValido(d.pendentes?.ideias)?.inicio || 0
  }
}

// Ideias são de um perfil e de um dia. Trocou de @ ou passou do prazo, precisa de outras.
const DIA = 20 * 36e5
const ideiasDe = d => d.ideias?.arroba && d.ideias.arroba === d.perfil?.arroba ? { ...d.ideias, ideias: d.ideias.ideias.map(i => ({ ...i, regra: d.licoes.find(l => l.id === i.licao)?.regra || '' })), velhas: Date.now() - d.ideias.quando > DIA, licoesNovas: d.licoes.filter(l => l.ativa && l.quando > d.ideias.quando).length } : null
// O que saiu dos posts que ela mandou aprender. Já está pronto, não gasta pedido novo.
const aprendidas = d => d.posts.filter(p => !p.meu && p.explicacao?.ideias?.length).slice(-3).reverse().flatMap(p => p.explicacao.ideias.slice(0, 1).map(i => ({ tipo: 'aprendi', titulo: i.titulo, texto: i.texto, porque: 'Do que funcionou no post de @' + p.arroba, publico: '', regra: '' })))
// O bot demora. Por isso as ideias do dia são pedidas antes, uma vez, enquanto a pessoa ainda está rolando a tela.
async function adiantarIdeias() {
  const d = await ler()
  if (!publico(d).ia.adiantar || !d.perfil || (ideiasDe(d) && !ideiasDe(d).velhas) || emCurso.has('ideias')) return
  const { tentouIdeias = 0 } = await guarda.get('tentouIdeias')
  if (Date.now() - tentouIdeias < 2 * 36e5) return
  await guarda.set({ tentouIdeias: Date.now() })
  acompanhar('ideias', {}).catch(() => {})
  await avisarAbas()
}

async function avisarAbas() {
  for (const aba of await chrome.tabs.query({ url: ['https://*.x.com/*', 'https://*.twitter.com/*'] })) {
    chrome.tabs.sendMessage(aba.id, 'estado-mudou').catch(() => {})
  }
}

function pendencias(base, receita) {
  const { catalogo } = globalThis.motorX
  return Object.keys(base.pesos).filter(s => base.pesos[s] && !Object.hasOwn(catalogo, s) && !Object.hasOwn(receita?.sinais || {}, s))
}

let atualizacao
async function verificar() {
  const d = await ler()
  try {
    const base = await sincronizar(d.base)
    if (base.sha === d.base.sha) {
      if (d.aviso?.tipo === 'falha' && !d.aviso.diferenca) await guarda.remove('aviso')
      return { status: 'Você já está na última versão do algoritmo.' }
    }
    const diferenca = comparar(d.base, base)
    const novos = pendencias(base, d.receita)
    const mudou = diferenca.mudancas.length > 0 || diferenca.formulaMudou
    const historico = mudou ? [{ de: d.base.sha, para: base.sha, data: base.data, ...diferenca }, ...d.historico].slice(0, 40) : d.historico
    const gravar = { base, historico }
    if (novos.length || diferenca.formulaMudou) {
      gravar.aviso = { tipo: diferenca.formulaMudou ? 'formula' : 'sinais', novos, antes: d.aviso?.antes || d.base, diferenca }
    }
    await guarda.set(gravar)
    if (d.aviso?.tipo === 'falha' && !gravar.aviso) await guarda.remove('aviso')
    await avisarAbas()
    // Com uma IA conectada, a mudança é interpretada sozinha. Dá para desfazer na aba do algoritmo.
    if (gravar.aviso && d.conexao?.chave) acompanhar('atualizacao', {}).catch(() => {})
    return { status: gravar.aviso && d.conexao?.chave ? 'O algoritmo mudou. ' + provedores[d.conexao.provedor].nome + ' está interpretando.' : gravar.aviso ? 'O algoritmo mudou. Peça para a IA interpretar.' : mudou ? 'Pesos atualizados.' : 'Código novo no repositório, mas os pesos são os mesmos.' }
  } catch (erro) {
    // Internet fora do ar passa sozinha. Formato incompatível precisa de conserto.
    const formato = !/GitHub respondeu|Revisão anterior|fetch|abort|timed? ?out/i.test(erro.message + erro.name)
    if (formato) await guarda.set({ aviso: { ...(d.aviso || {}), tipo: 'falha', detalhe: erro.message } })
    return { status: formato ? 'O repositório mudou de formato. Continuo na última versão válida.' : 'Não consegui consultar o GitHub agora. Continuo na última versão válida.' }
  }
}
const atualizar = () => atualizacao ??= verificar().finally(() => { atualizacao = undefined })

// Mantém o service worker acordado enquanto espera o bot.
async function comVida(tarefa) {
  const vivo = setInterval(() => chrome.runtime.getPlatformInfo(), 20000)
  try { return await tarefa() } finally { clearInterval(vivo) }
}

// Análise pronta não é descartada para dar lugar a post sem análise. O teto evita encher o espaço do Chrome.
const MAXIMO = 800
function caber(posts) {
  let sobra = posts.length - MAXIMO
  if (sobra <= 0) return posts
  const enxutos = posts.filter(p => p.explicacao || sobra-- <= 0)
  return enxutos.slice(-MAXIMO)
}

// Várias respostas podem chegar juntas. Cada gravação espera a anterior para não apagar a dela.
let gravando = Promise.resolve()
const umaPorVez = tarefa => gravando = gravando.then(tarefa, tarefa)
// O mesmo post não é pedido duas vezes enquanto a primeira resposta não chega.
const emCurso = new Map()
const inicios = new Map()
const comecos = new Map()
// A janela da extensão acompanha por aqui, sem precisar perguntar toda hora.
const contarLeituras = () => chrome.storage.session.set({ lendo: Object.fromEntries(inicios) })

const desde = dias => new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10)
const resumir = p => ({ texto: p.texto.slice(0, 280), ...(p.artigo ? { formato: 'artigo longo' } : {}), metricas: p.metricas, midia: p.midia, ...(p.pecas && Object.keys(p.pecas).length ? { pecas: p.pecas } : {}), licao: p.explicacao?.repetir || [] })

async function montar(tipo, dados, d) {
  const comChave = Boolean(d.conexao?.chave)
  const podeBuscar = comChave && Boolean(provedores[d.conexao.provedor].busca)
  // O bot recebe um pedido curto e sem busca, para responder dentro do tempo.
  const bot = comChave && Boolean(provedores[d.conexao.provedor].bot)
  if (tipo === 'analise') {
    // Só posts da própria pessoa entram aqui. O que ela aprendeu com os outros entra pelas lições que ela guardou.
    const melhores = d.posts.filter(p => p.meu && p.explicacao).slice(-6).map(resumir).map(({ licao, ...p }) => p)
    return { pedido: globalThis.pedidosX.analise({ ...dados, imagens: undefined, perfil: d.perfil || (d.arroba ? { arroba: d.arroba } : null), aprendidos: melhores, licoes: publico(d).licoes.filter(l => l.ativa && !l.briga).map(l => ({ ...enxuta(l), ...(l.prova ? { posts_dela_com_esta_licao: l.prova.usos, acima_do_comum: l.prova.acima } : {}) })), padrao: padraoDe(d), base: d.base, receita: d.receita, humanizer: comChave && !bot ? await guia : '', podeBuscar: podeBuscar && !bot && !d.perfil }),
      busca: podeBuscar && !d.perfil && d.arroba ? { arroba: d.arroba, desde: desde(60), turnos: 2 } : null }
  }
  if (tipo === 'perfil') {
    if (!/^\w{1,15}$/.test(dados.arroba || '')) throw new Error('Escreva o @ do perfil.')
    // Só o Grok busca no X. As outras IAs recebem os posts que já passaram na tela da pessoa.
    const soTela = comChave ? !podeBuscar : Boolean(chats[d.chat]) && d.chat !== 'grok'
    const meus = meusPosts(d, dados.arroba)
    if (soTela && meus.length < 8) throw new Error('Abra x.com/' + dados.arroba + ' e role até passar por uns 10 posts seus. Já li ' + meus.length + '.')
    return { pedido: globalThis.pedidosX.perfil({ arroba: dados.arroba, podeBuscar, soTela, antes: d.perfil?.arroba.toLowerCase() === dados.arroba.toLowerCase() ? d.perfil.melhorar : null, aprendidos: meus.slice(soTela ? -40 : -15).map(resumir).map(({ licao, ...p }) => p) }),
      busca: podeBuscar ? { arroba: dados.arroba, desde: desde(90), turnos: 5 } : null }
  }
  if (tipo === 'post') {
    const alvo = d.posts.find(p => p.id === dados.id)
    if (!alvo) throw new Error('Clique em Aprender de novo neste post.')
    return { pedido: globalThis.pedidosX.post({ viu: dados.viu, alvo: { arroba: alvo.arroba, ...resumir(alvo), texto: alvo.texto.slice(0, 3000) }, comparacao: comparacao(alvo, d.posts), licoes: d.licoes.filter(l => l.ativa).map(enxuta), perfil: d.perfil && { arroba: d.perfil.arroba, voz: d.perfil.voz, temas: d.perfil.temas, funciona: d.perfil.funciona }, base: d.base, receita: d.receita }) }
  }
  if (tipo === 'ideias') {
    if (!d.perfil) throw new Error('Leia o seu perfil primeiro. Sem ele a ideia sai genérica.')
    const meus = meusPosts(d).filter(p => !p.artigo)
    const curto = p => ({ texto: p.texto.slice(0, 280), curtidas: p.metricas.curtidas || 0, respostas: p.metricas.respostas || 0 })
    const { arroba, voz, temas, publico: quem, melhorar, funciona, nao_funciona, melhores } = d.perfil
    return { pedido: globalThis.pedidosX.ideias({ perfil: { arroba, voz, temas, publico: quem, melhorar, funciona, nao_funciona, melhores }, melhores: [...meus].sort((a, b) => (b.metricas.curtidas || 0) - (a.metricas.curtidas || 0)).slice(0, 6).map(curto),
      recentes: [...meus].sort((a, b) => a.id.length - b.id.length || (a.id < b.id ? -1 : 1)).slice(-10).map(p => p.texto.slice(0, 160)), licoes: publico(d).licoes.filter(l => l.ativa && !l.briga).slice(-10).map(l => ({ ...enxuta(l), aprendida_com: '@' + l.arroba, resultado: l.prova })), queda: globalThis.motorX.queda(meus), regras: d.base.regras }) }
  }
  if (tipo === 'licoes') {
    if (d.licoes.length < 2) throw new Error('Guarde pelo menos 2 lições para passar a limpo.')
    return { pedido: globalThis.pedidosX.licoes({ lista: publico(d).licoes.map(l => ({ ...enxuta(l), de: '@' + l.arroba, ligada: l.ativa, resultado: l.prova })), perfil: d.perfil && { voz: d.perfil.voz, temas: d.perfil.temas, funciona: d.perfil.funciona, melhorar: d.perfil.melhorar } }) }
  }
  if (tipo === 'atualizacao') {
    if (!d.aviso?.diferenca) throw new Error('Não há mudança esperando interpretação.')
    const diferenca = comparar(d.aviso.antes, d.base)
    return { pedido: globalThis.pedidosX.atualizacao({ antes: d.aviso.antes, depois: d.base, diferenca, material: await material(d.base.sha).catch(() => null) }) }
  }
  throw new Error('Pedido desconhecido')
}

function comparacao(alvo, posts) {
  const outros = posts.filter(p => p.arroba === alvo.arroba && p.id !== alvo.id)
  const taxa = (p, campo) => p.metricas.visualizacoes ? 1000 * (p.metricas[campo] || 0) / p.metricas.visualizacoes : NaN
  const campos = ['curtidas', 'respostas', 'reposts', 'salvos']
  return {
    por_mil_visualizacoes: Object.fromEntries(campos.map(c => [c, Number.isFinite(taxa(alvo, c)) ? Math.round(taxa(alvo, c) * 10) / 10 : null])),
    normal_deste_perfil: outros.length >= 3 ? Object.fromEntries(campos.map(c => [c, Math.round((globalThis.motorX.mediana(outros.map(p => taxa(p, c))) ?? 0) * 10) / 10])) : null,
    posts_comparados: outros.length
  }
}

// O mesmo caminho serve para a resposta da API e para a resposta colada do Grok grátis.
const receber = (...partes) => umaPorVez(() => gravarResposta(...partes))
async function gravarResposta(tipo, dados, resposta, d) {
  let resultado
  try {
    resultado = globalThis.pedidosX.validar(tipo, resposta, d.base)
  } catch (erro) {
    if (erro.message !== 'INCOMPATIVEL') throw erro
    await guarda.set({ aviso: { ...d.aviso, tipo: 'falha', detalhe: 'A IA avisou que a fórmula deixou de ser uma soma de peso × chance.' } })
    throw new Error('A mudança é grande demais para atualizar sozinha. Use o pedido de conserto.')
  }
  // Lê de novo: outra aba pode ter gravado enquanto a IA pensava.
  const atual = await ler()
  if (tipo === 'analise') {
    const { pontuar, placar, limitar, faixa, chave, localizar, corrigir } = globalThis.motorX
    const contexto = { midia: dados.midia, link: dados.link }
    const { ajuste } = placar(atual.previsoes, atual.posts, d.base.pesos, d.receita)
    const nota = (sinais, ctx) => {
      const conta = pontuar(sinais, d.base.pesos, ctx, d.receita)
      const pontos = limitar(conta.pontos + ajuste, 0, 100)
      return { ...conta, bruto: conta.pontos, pontos, faixa: faixa(pontos) }
    }
    const conta = nota(resultado.sinais, contexto)
    const versoes = resultado.versoes.filter(v => v.texto !== dados.rascunho).map(v => {
      const c = nota(v.sinais, { ...contexto, link: Boolean(globalThis.pecasX.doTexto(v.texto).links) })
      return { titulo: v.titulo, texto: v.texto, pontos: c.pontos, bruto: c.bruto, sinais: v.sinais }
    }).sort((a, b) => b.pontos - a.pontos)
    // A IA não pode reprovar o que ela mesma sugeriu e a pessoa aceitou, mesmo que esqueça da regra.
    const aceitas = dados.antes?.aceitas || []
    const dela = trecho => trecho && aceitas.some(a => a.includes(trecho) || (trecho.includes(a) && a.length > trecho.length / 2))
    // Lição que o texto já segue não volta como sugestão, e nunca mais de duas por vez.
    const minhas = new Set(valendo(atual).map(l => l.id))
    const usa = resultado.licoes.ja_usa.filter(id => minhas.has(id))
    const encaixa = resultado.licoes.encaixa.filter(id => minhas.has(id) && !usa.includes(id))
    const nomes = Object.fromEntries(atual.licoes.map(l => [l.id, l.regra]))
    let deLicao = 0
    const cabe = c => !minhas.has(c.licao) || (!usa.includes(c.licao) && ++deLicao <= 2)
    const correcoes = resultado.correcoes.filter(c => !dela(c.trecho) && cabe(c)).map(c => ({ ...c, licao: minhas.has(c.licao) ? c.licao : '', regra: minhas.has(c.licao) ? nomes[c.licao] : '' }))
      .map(c => ({ ...c, aplica: c.novo !== null && c.novo !== c.trecho && Boolean(localizar(dados.rascunho, c.trecho)) }))
    const consertado = corrigir(dados.rascunho, correcoes.filter(c => c.aplica))
    const contaCerta = Object.keys(resultado.sinais_corrigido).length ? nota(resultado.sinais_corrigido, { ...contexto, link: Boolean(globalThis.pecasX.doTexto(consertado).links) }) : null
    const corrigido = consertado.trim() && consertado !== dados.rascunho ? { texto: consertado, sinais: resultado.sinais_corrigido, pontos: contaCerta?.pontos ?? null } : null
    const quando = Date.now()
    const depois = [...new Set([...usa, ...correcoes.filter(c => c.aplica && c.licao).map(c => c.licao)])]
    const novas = [{ texto: dados.rascunho, pontos: conta.bruto, sinais: resultado.sinais, licoes: usa }, ...versoes.map(v => ({ texto: v.texto, pontos: v.bruto, sinais: v.sinais })), ...(corrigido && contaCerta ? [{ texto: corrigido.texto, pontos: contaCerta.bruto, sinais: corrigido.sinais, licoes: depois }] : [])]
      .map(p => ({ chave: chave(p.texto), pontos: p.pontos, sinais: p.sinais, contexto: { midia: dados.midia || '', link: Boolean(globalThis.pecasX.doTexto(p.texto).links) }, quando, ...(p.licoes?.length ? { licoes: p.licoes } : {}) })).filter(p => p.chave)
    const chaves = new Set(novas.map(p => p.chave))
    await guarda.set({ previsoes: [...atual.previsoes.filter(p => !chaves.has(p.chave)), ...novas].slice(-200) })
    // Só rascunho novo conta. Analisar o mesmo texto de novo não envelhece as lições.
    if (minhas.size && !dados.antes && !dados.nova) await guarda.set({ licoes: cuidar({ ...atual, licoes: atual.licoes }, new Set([...usa, ...encaixa, ...correcoes.map(c => c.licao)])) })
    const analise = { tipo: 'ia', ...resultado, correcoes, corrigido, licoes: { usa: usa.map(id => nomes[id]), encaixa: encaixa.map(id => nomes[id]) }, versoes, pontos: conta.pontos, anterior: dados.antes?.pontos ?? null, faixa: conta.faixa, partes: conta.partes, ajuste }
    const { rascunhos = [] } = await chrome.storage.session.get('rascunhos')
    const marca = marcaDe(dados)
    await chrome.storage.session.set({ rascunhos: [...rascunhos.filter(r => r.marca !== marca), { marca, analise }].slice(-20) })
    return analise
  }
  if (tipo === 'perfil') {
    const perfil = { ...resultado, arroba: dados.arroba, quando: Date.now() }
    await guarda.set({ perfil, arroba: dados.arroba, perfis: { ...atual.perfis, [perfil.arroba.toLowerCase()]: perfil } })
    await guarda.remove('tentouIdeias')
    // Perfil lido agora: as ideias saem em seguida, já com o que ele ensinou.
    setTimeout(() => adiantarIdeias().catch(() => {}), 1500)
  } else if (tipo === 'ideias') {
    await guarda.set({ ideias: { ...resultado, arroba: d.perfil.arroba, quando: Date.now() } })
  } else if (tipo === 'post') {
    await guarda.set({ posts: atual.posts.map(p => p.id === dados.id ? { ...p, explicacao: resultado } : p) })
  } else if (tipo === 'licoes') {
    await guarda.set({ licoesAntes: atual.licoes, licoes: passarALimpo(atual.licoes, resultado) })
  } else if (tipo === 'atualizacao') {
    const sinais = { ...(d.receita?.sinais || {}), ...resultado.sinais }
    const receita = { sinais, resumo: resultado.resumo, sha: d.base.sha, anterior: d.receita ? { ...d.receita, anterior: null } : null }
    const faltam = pendencias(d.base, receita)
    if (faltam.length) throw new Error('A IA não explicou: ' + faltam.join(', ') + '. Tente de novo.')
    await guarda.set({ receita })
    await guarda.remove('aviso')
  }
  await avisarAbas()
  return resultado
}

// Junta as repetidas sem perder nada: a que some fica anotada, e o que a IA esqueceu continua como estava.
function passarALimpo(licoes, { lista, brigas }) {
  const por = new Map(licoes.map(l => [l.id, l]))
  const usados = new Set()
  const saida = []
  for (const nova of lista) {
    const velhas = nova.ids.filter(id => por.has(id) && !usados.has(id)).map(id => por.get(id))
    if (!velhas.length) continue
    velhas.forEach(l => usados.add(l.id))
    const [primeira] = velhas
    saida.push({ ...primeira, regra: nova.regra, aspecto: nova.aspecto || primeira.aspecto, serve: nova.serve, motivo: nova.motivo, ativa: velhas.some(l => l.ativa) && nova.serve !== 'nao', briga: null })
  }
  saida.push(...licoes.filter(l => !usados.has(l.id)))
  const achar = id => saida.find(l => l.id === id)
  for (const { a, b, fica, motivo } of brigas) {
    const [x, y] = [achar(a), achar(b)]
    if (!x || !y || x === y || !x.ativa || !y.ativa || x.briga || y.briga) continue
    x.briga = { com: y.id, motivo, melhor: fica === x.id }
    y.briga = { com: x.id, motivo, melhor: fica === y.id }
  }
  return saida
}

async function perguntar(tipo, dados) {
  const d = await ler()
  const chave = chaveDe(tipo, dados)
  // Pedido que já está com o bot termina com o bot, mesmo que a pessoa troque de IA no meio.
  const aberto = !dados.nova && d.conexoes.bot && chave && pendenteValido(d.pendentes?.[chave])
  if (aberto) d.conexao = d.conexoes.bot
  if (!d.conexao?.chave) throw new Error('Conecte uma IA na extensão ou use o modo sem chave.')
  if (!d.conexao.modelo) throw new Error('Escolha o modelo da IA na extensão.')
  if (!provedores[d.conexao.provedor].bot) {
    const { busca } = await montar(tipo, dados, d)
    const imagens = (tipo === 'post' ? d.posts.find(p => p.id === dados.id)?.imagens : tipo === 'analise' ? dados.imagens : null) || []
    const pedidos = [(await montar(tipo, dados, d)).pedido, imagens.length ? (await montar(tipo, { ...dados, viu: imagens.length }, d)).pedido : '']
    return aproveitar(tipo, dados, (await chamar(d.conexao, viu => pedidos[viu ? 1 : 0], busca, imagens)).texto, d)
  }
  const buscar = aberto ? () => esperarResposta(d.conexao, aberto.id)
    : async () => perguntarAoBot(d.conexao, (await montar(tipo, dados, d)).pedido, { aoEnviar: id => chave && anotar(chave, { tipo, dados, id, inicio: Date.now() }) })
  try {
    const { texto } = await comVida(buscar)
    return await aproveitar(tipo, dados, texto, d)
  } catch (erro) {
    if (erro.continua) throw erro
    if (chave) await anotar(chave, null)
    throw erro
  }
}

// Guarda a última resposta que não deu para usar. Sem isso, só resta adivinhar o motivo.
async function aproveitar(tipo, dados, resposta, d) {
  try {
    const resultado = await receber(tipo, dados, resposta, d)
    const chave = chaveDe(tipo, dados)
    if (chave) await anotar(chave, null)
    return resultado
  } catch (erro) {
    await guarda.set({ recusada: { tipo, erro: erro.message, resposta: String(resposta).slice(0, 20000), quando: Date.now() } })
    throw erro
  }
}

// Pedidos já enviados ao bot. Se a extensão reiniciar no meio, a resposta ainda é buscada.
const VALE = 9.5 * 60000 // a caixa postal apaga com 10 minutos
const chaveDe = (tipo, dados) => tipo === 'post' ? dados.id : ['perfil', 'licoes', 'ideias', 'atualizacao'].includes(tipo) ? tipo : tipo === 'analise' ? marcaDe(dados) : ''
// Identifica o rascunho sem guardar o texto como nome.
function marcaDe({ rascunho, midia }) {
  let h = 5381
  for (const c of rascunho + '|' + (midia || '')) h = (h * 33 ^ c.codePointAt(0)) >>> 0
  return 'r' + h + '-' + rascunho.length
}
const pendenteValido = p => p && Date.now() - p.inicio < VALE ? p : null
const anotar = (chave, pendente) => umaPorVez(async () => {
  const { pendentes = {} } = await guarda.get('pendentes')
  if (pendente) pendentes[chave] = pendente
  else delete pendentes[chave]
  await guarda.set({ pendentes })
  if (Object.keys(pendentes).length) await chrome.alarms.create('pendentes', { periodInMinutes: 0.5 })
  else await chrome.alarms.clear('pendentes')
})

function acompanhar(tipo, dados, inicio = Date.now()) {
  const chave = chaveDe(tipo, dados)
  if (!chave) return perguntar(tipo, dados)
  if (dados.nova || !emCurso.has(chave)) {
    comecos.set(chave, inicio)
    const tarefa = perguntar(tipo, dados)
    emCurso.set(chave, tarefa.finally(() => { emCurso.delete(chave); comecos.delete(chave); inicios.delete(chave); contarLeituras(); avisarAbas() }))
    if (tipo === 'post') { inicios.set(chave, inicio); contarLeituras() }
  }
  return emCurso.get(chave)
}

async function retomar() {
  const { pendentes = {}, conexoes } = await ler()
  for (const [chave, p] of Object.entries(pendentes)) {
    if (!pendenteValido(p) || !conexoes.bot) await anotar(chave, null)
    else acompanhar(p.tipo, p.dados, p.inicio).catch(() => {})
  }
}
protegido.then(retomar)

const acoes = {
  estado: async () => publico(await ler()),
  // Só os números dos posts, para a página saber o que já foi analisado ou está sendo lido.
  lembrar: async () => {
    const d = await ler()
    return { arroba: d.arroba || '', perfil: comecos.get('perfil') || pendenteValido(d.pendentes?.perfil)?.inicio || 0, prontos: d.posts.filter(p => p.explicacao).map(p => p.id), perdidos: d.posts.filter(p => !p.explicacao).map(p => p.id), lendo: [...new Set([...inicios.keys(), ...Object.entries(d.pendentes || {}).filter(([, p]) => p.tipo === 'post' && pendenteValido(p)).map(([id]) => id)])] }
  },
  painel: async () => {
    const d = await ler()
    return {
      ...publico(d), historico: d.historico, conexao: d.conexao ? { provedor: d.conexao.provedor, modelo: d.conexao.modelo, modelos: d.conexao.modelos, origens: [d.conexao.webhook, d.conexao.caixa].filter(Boolean).map(u => new URL(u).origin) } : null,
      provedores, chats, posts: d.posts, lendo: Object.fromEntries(inicios)
    }
  },
  atualizar,
  conectar: async ({ provedor, chave, modelo, webhook, caixa, senha }) => {
    if (!Object.hasOwn(provedores, provedor)) throw new Error('IA desconhecida')
    const d = await ler()
    if (provedores[provedor].bot) {
      const antes = d.conexoes[provedor] || {}
      const conexao = {
        provedor, modelo: provedores[provedor].modelo, webhook: (webhook || '').trim() || antes.webhook, caixa: (caixa || '').trim() || antes.caixa,
        chave: (chave || '').trim() || antes.chave, senha: (senha || '').trim() || antes.senha
      }
      if (!conexao.chave || !conexao.senha) throw new Error('Cole o token do webhook e a senha da caixa postal.')
      await conferir(conexao)
      await guarda.set({ conexao, conexoes: { ...d.conexoes, [provedor]: conexao } })
      await avisarAbas()
      return { precisaModelo: false }
    }
    const usada = (chave || '').trim() || d.conexoes[provedor]?.chave
    if (!usada) throw new Error('Cole a chave da API.')
    const modelos = await listarModelos(provedor, usada)
    const padrao = provedores[provedor].modelo
    const escolhido = modelos.includes(modelo) ? modelo : modelos.includes(padrao) ? padrao : ''
    const conexao = { provedor, chave: usada, modelo: escolhido || padrao, modelos }
    await guarda.set({ conexao, conexoes: { ...d.conexoes, [provedor]: conexao } })
    await avisarAbas()
    return { precisaModelo: !escolhido && !padrao }
  },
  instrucao: async ({ caixa }) => instrucao((caixa || '').trim() || (await ler()).conexao?.caixa),
  escolherIA: async ({ id }) => {
    const d = await ler()
    if (!opcoesDe(d).some(o => o.id === id)) throw new Error('Essa IA não está conectada.')
    const [tipo, nome] = id.split(':')
    await guarda.set({ conexoes: d.conexoes, ...(tipo === 'api' ? { conexao: d.conexoes[nome] } : { chat: nome }) })
    if (tipo === 'chat') await guarda.remove('conexao')
    await avisarAbas()
    return publico(await ler())
  },
  // O X recria a caixa de texto ao trocar de página. A análise do mesmo texto volta, pronta ou ainda sendo lida.
  rascunho: async ({ dados }) => {
    const marca = marcaDe(dados)
    const { rascunhos = [] } = await chrome.storage.session.get('rascunhos')
    return { analise: rascunhos.find(r => r.marca === marca)?.analise || null, inicio: comecos.get(marca) || pendenteValido((await ler()).pendentes?.[marca])?.inicio || 0 }
  },
  // Guarda os posts da própria pessoa que passaram na tela, com as métricas mais novas.
  guardarMeus: ({ posts }) => umaPorVez(async () => {
    const d = await ler()
    const novos = posts.filter(p => d.arroba && p.arroba.toLowerCase() === d.arroba.toLowerCase())
    if (!novos.length) return meusPosts(d).length
    const ids = new Set(novos.map(p => p.id))
    await guarda.set({ tela: [...d.tela.filter(p => !ids.has(p.id)), ...novos].sort((a, b) => a.id.length - b.id.length || (a.id < b.id ? -1 : 1)).slice(-80) })
    return meusPosts(await ler()).length
  }),
  // A página avisa que o X está aberto. É a hora de deixar as ideias prontas.
  chegou: async ({ arroba }) => {
    // Primeira vez: o @ vem do menu do X, e os posts da pessoa já começam a contar.
    if (/^\w{1,15}$/.test(arroba || '') && !(await ler()).arroba) { await acoes.salvarArroba({ arroba }); await avisarAbas() }
    await adiantarIdeias()
  },
  adiantar: async ({ ligado }) => { await guarda.set({ adiantar: Boolean(ligado) }); await avisarAbas() },
  desconectar: async () => {
    const { conexao, conexoes } = await ler()
    if (conexao) delete conexoes[conexao.provedor]
    await guarda.set({ conexoes })
    await guarda.remove('conexao')
    await avisarAbas()
  },
  esquecerPerfil: async () => {
    const d = await ler()
    const perfis = { ...d.perfis }
    if (d.perfil) delete perfis[d.perfil.arroba.toLowerCase()]
    await guarda.set({ perfis })
    await guarda.remove(['perfil', 'arroba', 'tela'])
    await avisarAbas()
  },
  salvarArroba: async ({ arroba }) => {
    if (!/^\w{1,15}$/.test(arroba)) throw new Error('Escreva o @ do perfil.')
    const d = await ler()
    if (d.perfil && d.perfil.arroba.toLowerCase() !== arroba.toLowerCase()) {
      // Trocar de @ não apaga o que já foi lido. Se voltar, o perfil volta junto.
      await guarda.set({ perfis: { ...d.perfis, [d.perfil.arroba.toLowerCase()]: d.perfil } })
      await guarda.remove('perfil')
    }
    const salvo = d.perfis?.[arroba.toLowerCase()]
    if (salvo && d.perfil?.arroba.toLowerCase() !== arroba.toLowerCase()) await guarda.set({ perfil: salvo })
    const posts = d.posts.map(p => ({ ...p, meu: p.arroba.toLowerCase() === arroba.toLowerCase() }))
    await guarda.set({ arroba, posts })
  },
  pedido: async ({ tipo, dados }) => (await montar(tipo, dados, { ...await ler(), conexao: null })).pedido,
  colar: async ({ tipo, dados, resposta }) => receber(tipo, dados, resposta, await ler()),
  perguntar: ({ tipo, dados }) => acompanhar(tipo, dados),
  guardarPost: ({ post }) => umaPorVez(async () => {
    const d = await ler()
    const anterior = d.posts.find(p => p.id === post.id)
    const meu = Boolean(d.arroba) && post.arroba.toLowerCase() === d.arroba.toLowerCase()
    const novo = { ...post, metricas: { ...anterior?.metricas, ...post.metricas }, meu, quando: Date.now(), explicacao: anterior?.explicacao || null }
    const posts = [...caber(d.posts.filter(p => p.id !== post.id)), novo]
    await guarda.set({ posts })
    return { post: novo, comparacao: comparacao(novo, posts) }
  }),
  // A página manda só qual lição de qual post. O texto vem da análise guardada.
  guardarLicao: ({ id, regra, trocar }) => umaPorVez(async () => {
    const d = await ler()
    const post = d.posts.find(p => p.id === id)
    const achada = post?.explicacao && globalThis.pedidosX.lerLicoes(post.explicacao.licoes, post.explicacao.repetir).find(l => l.regra === regra)
    if (!achada) throw new Error('Não achei essa lição. Analise o post de novo.')
    if (d.licoes.some(l => l.regra === regra)) return publico(d)
    const licoes = d.licoes.map(l => l.id === trocar ? { ...l, ativa: false, briga: null } : l.briga?.com === trocar && trocar ? { ...l, briga: null } : l)
    if (licoes.filter(l => l.ativa).length >= MAXIMO_LICOES) throw new Error('Você já tem ' + MAXIMO_LICOES + ' lições ligadas. Passe a limpo em Lições antes de guardar mais.')
    const novo = 'L' + (Math.max(0, ...licoes.map(l => Number(l.id.slice(1)))) + 1)
    licoes.push({ id: novo, regra, aspecto: achada.aspecto, serve: achada.serve, motivo: achada.motivo, post: id, arroba: post.arroba, quando: Date.now(), ativa: true, briga: null })
    // Guardou sabendo que briga com outra: as duas esperam a pessoa decidir.
    const outra = !trocar && licoes.find(l => l.id === achada.briga_com && l.ativa && !l.briga)
    if (outra) {
      outra.briga = { com: novo, motivo: '', melhor: false }
      licoes.at(-1).briga = { com: outra.id, motivo: '', melhor: false }
    }
    await guarda.set({ licoes })
    await guarda.remove('licoesAntes')
    return publico(await ler())
  }),
  mexerLicao: ({ id, fazer }) => umaPorVez(async () => {
    const d = await ler()
    const alvo = d.licoes.find(l => l.id === id)
    if (!alvo) return
    const par = alvo.briga?.com
    const solta = l => l.id === id || l.id === par ? { ...l, briga: null } : l
    const licoes = fazer === 'apagar' ? d.licoes.filter(l => l.id !== id).map(solta)
      : fazer === 'escolher' ? d.licoes.map(solta).map(l => l.id === par ? { ...l, ativa: false } : l)
        : fazer === 'ambas' ? d.licoes.map(solta) : d.licoes.map(solta).map(l => l.id === id ? { ...l, ativa: !l.ativa, parada: 0, dormiu: '', insistiu: !l.ativa } : l)
    if (licoes.filter(l => l.ativa).length > MAXIMO_LICOES) throw new Error('O máximo é ' + MAXIMO_LICOES + ' lições ligadas.')
    await guarda.set({ licoes })
    await guarda.remove('licoesAntes')
  }),
  desfazerLicoes: () => umaPorVez(async () => {
    const { licoesAntes } = await ler()
    if (licoesAntes) await guarda.set({ licoes: licoesAntes })
    await guarda.remove('licoesAntes')
  }),
  desfazerReceita: async () => {
    const d = await ler()
    if (d.receita?.anterior) await guarda.set({ receita: d.receita.anterior })
    else await guarda.remove('receita')
    const novos = pendencias(d.base, d.receita?.anterior)
    if (novos.length) await guarda.set({ aviso: { tipo: 'sinais', novos, antes: d.base, diferenca: { mudancas: [], formulaMudou: false } } })
    await avisarAbas()
  },
  conserto: async ({ problema }) => {
    const d = await ler()
    return globalThis.pedidosX.conserto({ versao: chrome.runtime.getManifest().version, problema: problema || 'A leitura do repositório do algoritmo falhou.', detalhe: d.aviso?.detalhe, base: d.base })
  },
  abrirAjustes: () => chrome.runtime.openOptionsPage()
}
// O que um script dentro do x.com pode pedir. Chave e ajustes só pela janela da extensão.
const naPagina = new Set(['estado', 'chegou', 'lembrar', 'pedido', 'colar', 'perguntar', 'guardarPost', 'guardarMeus', 'escolherIA', 'rascunho', 'salvarArroba', 'guardarLicao', 'abrirAjustes'])

chrome.runtime.onMessage.addListener((mensagem, remetente, responder) => {
  const acao = mensagem?.acao
  if (remetente.id !== chrome.runtime.id || !Object.hasOwn(acoes, acao)) return false
  const interna = remetente.url?.startsWith(chrome.runtime.getURL(''))
  if (!interna && !(naPagina.has(acao) && DO_X.test(remetente.url || ''))) return false
  Promise.resolve().then(() => acoes[acao](mensagem)).then(
    valor => responder({ ok: true, valor }),
    erro => responder({ ok: false, erro: erro.message || 'Algo deu errado.' })
  )
  return true
})

async function agendar() {
  if (!await chrome.alarms.get('atualizar')) {
    // Horário sorteado para as cópias da extensão não consultarem o GitHub juntas.
    await chrome.alarms.create('atualizar', { delayInMinutes: 1 + Math.floor(Math.random() * 1440), periodInMinutes: 1440 })
  }
}
// As abas do X que já estavam abertas ficam com o código antigo. Aqui elas recebem o novo, sem precisar de F5.
async function renovarAbas() {
  const files = chrome.runtime.getManifest().content_scripts[0].js
  for (const aba of await chrome.tabs.query({ url: ['https://*.x.com/*', 'https://*.twitter.com/*'] })) {
    // Aba adormecida carrega o código novo sozinha quando a pessoa volta para ela.
    if (!aba.discarded) chrome.scripting.executeScript({ target: { tabId: aba.id }, files }).catch(() => {})
  }
}
chrome.runtime.onInstalled.addListener(({ reason }) => { agendar(); renovarAbas(); if (reason === 'install') chrome.runtime.openOptionsPage() })
chrome.runtime.onStartup.addListener(agendar)
chrome.alarms.onAlarm.addListener(alarme => alarme.name === 'atualizar' ? atualizar() : alarme.name === 'pendentes' ? retomar() : undefined)
