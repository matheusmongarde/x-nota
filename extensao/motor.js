(() => {
  // A conta é a do X: soma de peso × chance prevista de cada ação.
  // Os pesos vêm do repositório. As chances de base são estimativas nossas (o X não publica
  // as dele) e só servem para dar proporção entre ações comuns e raras.
  const catalogo = {
    favorite: { nome: 'Curtir', base: 0.03 },
    reply: { nome: 'Responder', base: 0.004 },
    retweet: { nome: 'Repostar', base: 0.004 },
    quote: { nome: 'Citar', base: 0.0008 },
    share: { nome: 'Compartilhar', base: 0.003 },
    share_via_dm: { nome: 'Mandar por DM', base: 0.001 },
    share_via_copy_link: { nome: 'Copiar o link', base: 0.001 },
    click: { nome: 'Abrir o post', base: 0.04 },
    click_dwell_time: { nome: 'Tempo lendo depois de abrir', base: 0.1 },
    dwell: { nome: 'Parar no post', base: 0.3 },
    dwell_time: { nome: 'Tempo de leitura', base: 8 },
    follow_author: { nome: 'Seguir você', base: 0.0008 },
    profile_visit_secs: { nome: 'Tempo no seu perfil', base: 0.2 },
    open_link: { nome: 'Abrir o link', base: 0.005, exige: 'link' },
    photo_expand: { nome: 'Ampliar a foto', base: 0.03, exige: 'imagem' },
    video_continuation: { nome: 'Continuar vendo o vídeo', base: 2, exige: 'video' },
    video_open: { nome: 'Abrir o vídeo', base: 0.03, exige: 'video' },
    not_interested: { nome: 'Marcar "não tenho interesse"', base: 0.0003 },
    mute_author: { nome: 'Silenciar você', base: 0.00005 },
    block_author: { nome: 'Bloquear você', base: 0.00005 },
    report: { nome: 'Denunciar', base: 0.00001 },
    not_dwelled: { nome: 'Passar direto', base: 0.5 },
    // Hoje com peso zero no repositório. Já têm nome caso o X ligue algum.
    profile_click: { nome: 'Abrir seu perfil', base: 0.005 },
    grok_analyze: { nome: 'Perguntar ao Grok sobre o post', base: 0.002 },
    vqv: { nome: 'Ver o vídeo por tempo suficiente', base: 0.1, exige: 'video' },
    // Existem na fórmula, mas o texto do rascunho não decide.
    post_video: { nome: 'PostVideo', fora: true },
    post_unexplored: { nome: 'Post pouco explorado', fora: true },
    future_time_5m: { nome: 'Tempo no app depois do post', fora: true },
    quoted_click: { nome: 'Abrir o post citado', fora: true },
    quoted_vqv: { nome: 'Ver o vídeo citado', fora: true },
    user_video_continuation: { nome: 'Hábito de ver vídeo', fora: true }
  }
  const MAXIMO = 4

  function limitar(valor, minimo, maximo) {
    return Math.min(maximo, Math.max(minimo, valor))
  }

  function descrever(sinal, peso, receita) {
    const conhecido = Object.hasOwn(catalogo, sinal) ? catalogo[sinal] : null
    const aprendido = receita?.sinais && Object.hasOwn(receita.sinais, sinal) ? receita.sinais[sinal] : null
    const info = aprendido || conhecido
    // Sinal novo entra na conta com participação pequena até alguém interpretar.
    if (!info) return { nome: sinal.replaceAll('_', ' '), base: 0.004 / Math.abs(peso || 1), novo: true }
    return info
  }

  function ativos(pesos, contexto, receita) {
    const lista = []
    for (const [sinal, peso] of Object.entries(pesos)) {
      if (!peso) continue
      const info = descrever(sinal, peso, receita)
      if (info.fora) continue
      if (info.exige === 'link' ? !contexto.link : info.exige && info.exige !== contexto.midia) continue
      lista.push({ sinal, peso, nome: info.nome, base: info.base, novo: Boolean(info.novo) })
    }
    return lista
  }

  // 50 é o post normal da pessoa. O dobro do valor dá perto de 74; metade, perto de 26.
  function curva(razao) {
    if (!(razao > 0)) return 0
    const r = razao ** 1.5
    return Math.round(100 * r / (1 + r))
  }

  // relativos: { reply: 1.8 } quer dizer "1,8 vez a chance de resposta de um post normal desta pessoa".
  function pontuar(relativos, pesos, contexto = {}, receita) {
    const partes = []
    let normal = 0
    let total = 0
    for (const item of ativos(pesos, contexto, receita)) {
      const informado = Number(relativos?.[item.sinal] ?? 1)
      const relativo = Number.isFinite(informado) ? limitar(informado, 0, MAXIMO) : 1
      const unidade = item.peso * item.base
      normal += unidade
      total += unidade * relativo
      partes.push({ ...item, relativo, efeito: unidade * (relativo - 1) })
    }
    const pontos = normal > 0 ? curva(total / normal) : 0
    partes.sort((a, b) => Math.abs(b.efeito) - Math.abs(a.efeito))
    return { pontos, partes, faixa: faixa(pontos) }
  }

  function faixa(pontos) {
    if (pontos < 35) return 'Abaixo do seu normal'
    if (pontos < 60) return 'No seu normal'
    if (pontos < 78) return 'Acima do seu normal'
    return 'Bem acima do seu normal'
  }

  function mediana(valores) {
    const ordem = valores.filter(Number.isFinite).sort((a, b) => a - b)
    if (!ordem.length) return null
    const meio = ordem.length >> 1
    return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2
  }

  // Taxa observada por visualização × peso. Aproxima a conta usando só o que o X mostra em público.
  function valorReal(metricas, pesos) {
    if (!(metricas?.visualizacoes > 0)) return null
    const soma = (metricas.curtidas || 0) * (pesos.favorite || 0) +
      (metricas.respostas || 0) * (pesos.reply || 0) + (metricas.reposts || 0) * (pesos.retweet || 0)
    return soma / metricas.visualizacoes
  }

  const chave = texto => texto.normalize('NFC').toLowerCase().replace(/https?:\/\/\S+/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 90)

  // Compara previsão com resultado. Só corrige a nota depois de 5 pares, e no máximo 12 pontos.
  // Previsão feita com outra versão do algoritmo é refeita com os pesos de agora antes de comparar.
  function placar(previsoes, posts, pesos, receita) {
    const meus = posts.filter(p => p.meu).map(p => ({ ...p, valor: valorReal(p.metricas, pesos) })).filter(p => p.valor !== null)
    const normal = meus.length >= 5 ? mediana(meus.map(p => p.valor)) : null
    const pares = []
    for (const post of meus) {
      const previsao = previsoes.findLast(p => p.chave && p.chave === chave(post.texto))
      if (previsao && normal) pares.push({ texto: post.texto, previsto: previsao.sinais ? pontuar(previsao.sinais, pesos, previsao.contexto, receita).pontos : previsao.pontos, real: curva(post.valor / normal) })
    }
    const erro = pares.reduce((s, p) => s + p.real - p.previsto, 0) / Math.max(1, pares.length)
    return { meus: meus.length, pares, ajuste: pares.length >= 5 ? Math.round(limitar(erro, -12, 12)) : 0 }
  }

  // A lição funciona para esta pessoa? Só conta post dela que saiu com a lição, contra o comum dela.
  function provas(id, previsoes, meus) {
    if (meus.length < 6) return null
    const comum = mediana(meus.map(p => p.metricas.curtidas || 0))
    const usos = meus.filter(p => previsoes.findLast(v => v.chave && v.chave === chave(p.texto))?.licoes?.includes(id))
    return usos.length ? { usos: usos.length, acima: usos.filter(p => (p.metricas.curtidas || 0) > comum).length } : null
  }

  // O número do post do X guarda a hora em que ele saiu.
  const horaDe = id => Number(BigInt(id) >> 22n) + 1288834974657
  // Queda de verdade: posts novos contra os antigos da mesma pessoa. Não prova limitação, só diz que vale conferir.
  function queda(meus, agora = Date.now()) {
    const prontos = meus.filter(p => /^\d{15,20}$/.test(p.id) && agora - horaDe(p.id) > 2 * 864e5).sort((a, b) => horaDe(a.id) - horaDe(b.id))
    if (prontos.length < 14) return null
    const curtidas = lista => mediana(lista.map(p => p.metricas.curtidas || 0))
    const [antes, depois] = [curtidas(prontos.slice(0, -6)), curtidas(prontos.slice(-6))]
    return antes >= 4 && depois <= antes * 0.4 ? { antes: Math.round(antes), depois: Math.round(depois) } : null
  }

  // Acha o trecho mesmo que a IA tenha mudado espaços ou aspas ao copiar.
  function localizar(texto, trecho) {
    if (!trecho) return null
    const inicio = texto.indexOf(trecho)
    if (inicio >= 0) return [inicio, inicio + trecho.length]
    const achado = texto.match(new RegExp(trecho.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/["“”]/g, '["“”]').replace(/['‘’]/g, "['‘’]").replace(/\s+/g, '\\s+'), 'iu'))
    return achado && [achado.index, achado.index + achado[0].length]
  }
  // Troca cada trecho pelo novo. Duas correções no mesmo lugar: vale a primeira.
  function corrigir(texto, correcoes) {
    const lugares = []
    for (const { trecho, novo } of correcoes) {
      const lugar = localizar(texto, trecho)
      if (lugar && lugares.every(([a, b]) => lugar[1] <= a || lugar[0] >= b)) lugares.push([...lugar, novo])
    }
    let saida = texto
    for (const [a, b, novo] of lugares.sort((x, y) => y[0] - x[0])) saida = saida.slice(0, a) + novo + saida.slice(b)
    return lugares.some(l => !l[2]) ? saida.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : saida
  }

  globalThis.motorX = { provas, queda, localizar, corrigir, catalogo, pontuar, faixa, placar, mediana, chave, limitar, descrever }
})()
