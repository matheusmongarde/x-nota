(() => {
  globalThis.pararNotaX?.()
  document.getElementById('nota-para-x')?.remove()
  const eventos = new AbortController()
  const painel = document.createElement('div')
  painel.id = 'nota-para-x'
  const interfaceNota = globalThis.uiNotaX.criar(painel, {
    cancelar: () => { sessao.vez = (sessao.vez || 0) + 1; sessao.fase = ''; desenhar() },
    aplicar: v => editar(v), corrigir: lista => editar(globalThis.motorX.corrigir(ultimo.original, lista), lista.map(c => c.novo)), desfazer: () => editar(null), analisar, gratis, receber,
    voltar: () => { sessao.fase = ''; desenhar() },
    ideias: novas => pedirIdeias(novas).catch(mostrarErro), fechar: () => { dispensado = Date.now(); esconder() }, conhecer,
    ajustes: () => pedir('abrirAjustes').catch(mostrarErro),
    trocarIA: (id, jaAnalisar) => trocarIA(id, jaAnalisar).catch(mostrarErro)
  })
  const aprender = globalThis.aprenderNotaX.criar(pedir)
  const { ler, substituir } = globalThis.edicaoNotaX
  const historico = new WeakMap()
  // Guarda a última análise de cada editor, para a troca de foco não apagar o resultado.
  const sessoes = new WeakMap()
  let sessao
  let estado
  let editando = false
  let dispensado = 0
  let saindo

  // Fecha encolhendo. Se a pessoa voltar a escrever no meio, o painel fica.
  function esconder() {
    ultimo = undefined
    if (!painel.isConnected || saindo) return
    saindo = globalThis.uiNotaX.recolher(painel)
    if (!saindo) return painel.remove()
    saindo.finished.then(() => { saindo = undefined; if (!ultimo) painel.remove() }, () => { saindo = undefined })
  }

  // O menu do X tem o link do perfil de quem está logado. Assim ninguém precisa digitar o @.
  function quemSou() {
    const link = document.querySelector('[data-testid="AppTabBar_Profile_Link"]') || [...document.querySelectorAll('nav a[aria-label],header a[aria-label]')].find(a => /^(profile|perfil)$/i.test(a.ariaLabel))
    return link?.getAttribute('href').match(/^\/(\w{1,15})$/)?.[1] || ''
  }
  function conhecer() {
    const arroba = quemSou()
    if (arroba) location.assign('/' + arroba)
    else pedir('abrirAjustes').catch(mostrarErro)
  }

  async function pedir(acao, extra = {}) {
    let resposta
    try { resposta = await chrome.runtime.sendMessage({ ...extra, acao }) } catch { /* extensão recarregada */ }
    if (!resposta) throw new Error('A extensão foi atualizada. Recarregue esta página.')
    if (!resposta.ok) throw new Error(resposta.erro)
    return resposta.valor
  }

  function mostrarErro(erro) {
    if (sessao) { sessao.erro = erro.message; desenhar() }
  }

  function dadosDoRascunho() {
    const { texto, midia, previa } = ultimo
    return { rascunho: texto, midia, link: previa.contexto.link, respondendo: textoRespondido(ultimo.editor), antes: conversa(texto) }
  }

  // O que a IA já disse sobre este texto. Sem isso ela julga de novo as próprias sugestões.
  const linhasDe = v => v.split('\n').map(l => l.trim()).filter(l => l.length > 3)
  function conversa(texto) {
    const { referencia, aceitas = [], ignoradas = [], analise } = sessao
    // Texto que nasceu de uma ideia da extensão: ainda não tem nota, mas a IA não pode criticar a própria frase.
    if (!referencia) return aceitas.some(a => texto.includes(a)) ? { aceitas: aceitas.filter(a => texto.includes(a)), ignoradas: [] } : null
    if (referencia.texto === texto) return null
    const deixou = (analise?.correcoes || []).filter(c => c.trecho && texto.includes(c.trecho)).map(c => c.problema)
    return { texto: referencia.texto.slice(0, 4000), pontos: referencia.pontos, sinais: referencia.sinais, aceitas: aceitas.filter(a => texto.includes(a)), ignoradas: [...new Set([...ignoradas, ...deixou])].slice(-8) }
  }

  function textoRespondido(editor) {
    const caixaAberta = (editor.getRootNode().host || editor).closest('[role="dialog"]')
    const artigo = caixaAberta?.querySelector('article')
    return artigo ? globalThis.aprenderNotaX.textoDe(artigo).slice(0, 1000) : ''
  }

  // O clique pode vir antes de a pausa da digitação terminar.
  function lerAgora() {
    clearTimeout(temporizador)
    temporizador = undefined
    atualizar()
  }

  async function analisar(nova) {
    lerAgora()
    const minha = sessao
    if (!ultimo) return
    const dados = nova === true ? { ...dadosDoRascunho(), antes: null, nova: true } : dadosDoRascunho()
    // Só IA por chave recebe a foto. O bot e os chats grátis recebem texto e são avisados de que não viram.
    if (dados.midia && estado.opcao.startsWith('api:') && estado.opcao !== 'api:bot') dados.imagens = globalThis.midiaNotaX.capturar(ultimo.editor)
    const vez = minha.vez = (minha.vez || 0) + 1
    const adiantado = mesmo(minha.adiantado) && !minha.adiantado.falhou ? minha.adiantado : null
    Object.assign(minha, { fase: 'esperando', erro: '', inicio: adiantado?.inicio || Date.now() })
    desenhar()
    let analise
    let falha = ''
    try { analise = await (adiantado?.resposta || pedir('perguntar', { tipo: 'analise', dados })) } catch (erro) { falha = erro.message }
    if (vez !== minha.vez) return
    if (analise) guardar(minha, dados, analise)
    minha.erro = falha
    minha.fase = ''
    desenhar()
  }

  // Com o bot, a resposta demora. Quando a pessoa para de digitar, o pedido já sai.
  const PAUSA = 4000
  const sugeridas = s => [...(s.analise?.versoes || []), s.analise?.corrigido].filter(v => v?.pontos != null)
  const mesmo = a => Boolean(a && ultimo && a.texto === ultimo.texto && a.midia === ultimo.midia)
  function adiantar() {
    const minha = sessao
    if (!estado?.ia.adiantar || !ultimo?.previa?.ideia || document.hidden || minha.fase || Date.now() - ultimo.desde < PAUSA) return
    if (ultimo.texto.split(/\s+/).length < 4 || /\[[^\]\n]{2,80}\]/.test(ultimo.texto) || minha.textos?.has(ultimo.texto) || sugeridas(minha).some(v => v.texto.trim() === ultimo.texto)) return
    // Um pedido por vez e no máximo três por rascunho, para não gastar o bot à toa.
    if (mesmo(minha.adiantado) || (minha.adiantado && !minha.adiantado.acabou) || (minha.adiantados || 0) >= 3) return
    minha.adiantados = (minha.adiantados || 0) + 1
    const pedido = minha.adiantado = { texto: ultimo.texto, midia: ultimo.midia, inicio: Date.now(), resposta: pedir('perguntar', { tipo: 'analise', dados: dadosDoRascunho() }) }
    pedido.resposta.then(() => { pedido.pronto = true }, () => { pedido.falhou = true }).then(() => { pedido.acabou = true; if (sessao === minha && !minha.fase) desenhar() })
  }

  // Troca a IA sem sair do X. Com uma análise na tela, já pede a segunda opinião.
  async function trocarIA(id, jaAnalisar) {
    estado = await pedir('escolherIA', { id })
    if (sessao) sessao.adiantado = null
    if (ultimo) ultimo.estado = estado
    if (!jaAnalisar) return desenhar()
    await (estado.ia.conectada ? analisar(true) : gratis())
  }

  async function gratis() {
    lerAgora()
    const minha = sessao
    if (!ultimo) return
    const dados = dadosDoRascunho()
    try {
      const copiou = await globalThis.uiNotaX.abrirChat(await pedir('pedido', { tipo: 'analise', dados }), estado.chat)
      Object.assign(minha, { fase: 'colar', copiou, dados, erro: '' })
    } catch (erro) { minha.erro = erro.message }
    desenhar()
  }

  async function receber(resposta) {
    const minha = sessao
    try {
      if (minha.dados) guardar(minha, minha.dados, await pedir('colar', { tipo: 'analise', dados: minha.dados, resposta }))
      else { await pedir('colar', { tipo: 'ideias', dados: {}, resposta }); await carregar() }
      Object.assign(minha, { fase: '', erro: '' })
    } catch (erro) { minha.erro = erro.message }
    desenhar()
  }

  function guardar(destino, dados, analise) {
    destino.analise = analise
    destino.textos = new Map([[dados.rascunho, analise]])
    destino.referencia = { texto: dados.rascunho, pontos: analise.pontos, sinais: analise.sinais }
    destino.ignoradas = dados.antes?.ignoradas || []
    destino.midia = dados.midia
  }

  // A mesma foto que o X já mostra ao lado da caixa de texto.
  function fotoDaPessoa(editor) {
    for (let e = editor.getRootNode().host || editor; e && e !== document.body; e = e.parentElement) {
      const foto = [...e.querySelectorAll('[data-testid^="UserAvatar-Container"] img,img[src*="/profile_images/"]')].find(i => !i.closest('article'))
      if (foto) return foto.src
      if (e.matches('main,[role="dialog"]')) break
    }
    return document.querySelector('[data-testid="SideNav_AccountSwitcher_Button"] img')?.src || ''
  }

  // Caixa vazia: o que postar hoje. A lista já chega pronta, pedida enquanto a pessoa rolava a tela.
  async function pedirIdeias() {
    const minha = sessao
    lerAgora()
    if (!estado.ia.conectada) {
      const copiou = await globalThis.uiNotaX.abrirChat(await pedir('pedido', { tipo: 'ideias', dados: {} }), estado.chat)
      Object.assign(minha, { fase: 'colar', copiou, dados: null, erro: '' })
      return desenhar()
    }
    Object.assign(minha, { fase: 'criando', inicio: Date.now(), erro: '' })
    desenhar()
    let falha = ''
    try { await pedir('perguntar', { tipo: 'ideias', dados: {} }) } catch (erro) { falha = erro.message }
    Object.assign(minha, { fase: '', erro: falha })
    await carregar()
    if (sessao === minha) desenhar()
  }

  function desenhar() {
    if (!ultimo || !estado) return
    if (ultimo.vazia) return interfaceNota.exibir({ ...estado, vazia: true, texto: '', fase: sessao.fase || (estado.ideiasInicio && !estado.ideias ? 'criando' : ''), inicio: sessao.fase ? sessao.inicio : estado.ideiasInicio, erro: sessao.erro, copiou: sessao.copiou })
    // Uma versão aplicada mantém a análise na tela, com a nota estimada dela.
    let analise = sessao.midia === ultimo.midia ? sessao.textos?.get(ultimo.texto) : undefined
    const versao = sessao.midia === ultimo.midia && sugeridas(sessao).find(v => v.texto.trim() === ultimo.texto)
    if (!analise && versao) analise = { ...sessao.analise, pontos: versao.pontos, faixa: globalThis.motorX.faixa(versao.pontos), partes: [], motivos: [], correcoes: [], corrigido: null, anterior: null, cara_de_ia: 0, resumo: 'Aplicado. A nota é a estimativa da IA para este texto.' }
    interfaceNota.exibir({
      ...estado, texto: ultimo.texto, foto: fotoDaPessoa(ultimo.editor), fase: sessao.fase, inicio: sessao.inicio, erro: sessao.erro, copiou: sessao.copiou, previa: ultimo.previa, analise,
      // Enquanto a pessoa mexe no texto, as correções que ainda servem continuam na tela.
      restantes: !analise && sessao.analise ? sessao.analise.correcoes?.filter(c => c.aplica && globalThis.motorX.localizar(ultimo.texto, c.trecho)) || [] : [],
      pronta: Boolean(mesmo(sessao.adiantado) && sessao.adiantado.pronto), mudou: Boolean(sessao.analise && !analise), podeDesfazer: historico.has(ultimo.editor)
    })
  }

  async function editar(versao, novas) {
    if (editando || !ultimo) return
    const { editor, original } = ultimo
    const desfazer = versao === null
    const destino = desfazer ? historico.get(editor)?.original : versao
    if (destino == null || !editorVisivel(editor) || ler(editor) !== original || editor !== recente) {
      atualizar()
      return
    }

    editando = true
    clearTimeout(temporizador)
    temporizador = undefined
    let confirmado = false
    try {
      confirmado = await substituir(editor, original, destino, eventos.signal)
      if (confirmado) {
        const anterior = historico.get(editor)
        if (!desfazer) {
          historico.set(editor, { original, aplicado: ler(editor), anterior })
          sessao.aceitas = [...(sessao.aceitas || []), ...(novas || [destino]).flatMap(linhasDe)].slice(-60)
          const feita = sugeridas(sessao).find(v => v.texto.trim() === destino.trim())
          if (feita) sessao.referencia = { texto: destino.trim(), pontos: feita.pontos, sinais: feita.sinais }
        } else if (anterior.anterior) historico.set(editor, anterior.anterior)
        else historico.delete(editor)
      }
    } finally {
      editando = false
      atualizar()
      if (!confirmado) mostrarErro(new Error('O X não confirmou a troca. Confira o texto antes de tentar de novo.'))
    }
  }

  const digitavel = '[contenteditable]:not([contenteditable="false"]),textarea,[data-lexical-editor]'
  const caixa = '[data-testid^="tweetTextarea_"]'
  const seletor = digitavel + ',[role="textbox"],' + caixa
  const ignorar = 'input,[role="search"],[role="searchbox"],[aria-hidden="true"],[data-testid="dmComposerTextInput"]'
  let recente
  let temporizador
  let ultimo
  let proximaBusca = 0

  function interna(elemento) {
    return elemento.shadowRoot || chrome.dom?.openOrClosedShadowRoot(elemento)
  }

  function focoAtual() {
    let foco = document.activeElement
    while (foco) {
      const filho = interna(foco)?.activeElement
      if (!filho) break
      foco = filho
    }
    return foco
  }

  function editorVisivel(elemento) {
    const campo = elemento?.closest?.(seletor)
    if (campo?.getRootNode().host?.dataset?.xnota !== undefined) return
    if (!campo?.isConnected || !campo.getClientRects().length || campo.closest(ignorar)) return
    if (/search|pesquisar|buscar|direct message|mensagem direta/i.test(campo.placeholder || campo.ariaLabel || '')) return
    if (campo.matches(digitavel)) return campo
    const interno = campo.querySelector(digitavel) || interna(campo)?.querySelector(digitavel)
    if (interno) return editorVisivel(interno)
    if (campo.matches('[role="textbox"]')) return campo
  }

  function buscarEditor(escopo) {
    for (const candidato of escopo.querySelectorAll(seletor)) {
      const editor = editorVisivel(candidato)
      if (editor) return editor
    }
    // Reserva a varredura de componentes fechados para quando o foco e os seletores falharem.
    for (const elemento of escopo.querySelectorAll('*')) {
      if (elemento.dataset?.xnota !== undefined) continue
      const sombra = interna(elemento)
      if (!sombra) continue
      const editor = buscarEditor(sombra)
      if (editor) return editor
    }
  }

  // Acompanha anexos nas raízes dos editores encontrados.

  const raizes = new WeakSet()
  function observarMidia(escopo) {
    if (raizes.has(escopo)) return
    raizes.add(escopo)
    for (const nome of ['change', 'paste', 'drop', 'click']) {
      escopo.addEventListener(nome, evento => {
        const alvo = evento.composedPath()[0]
        if (alvo.getRootNode() !== escopo) return
        if (evento.type === 'click' && !alvo.closest?.('button,[role="button"],[aria-label],[data-testid]')) return
        const grupo = alvo.closest?.('[data-testid="tweetComposer"],form,[role="dialog"]')
        const anterior = editorVisivel(recente)
        const mesmoGrupo = anterior && (!grupo || grupo.contains(anterior.getRootNode().host || anterior))
        const campo = editorVisivel(alvo) || (mesmoGrupo && anterior) || (grupo && buscarEditor(grupo))
        if (!campo || !globalThis.midiaNotaX.registrar(campo, evento)) return
        recente = campo
        requestAnimationFrame(atualizar)
      }, { capture: true, signal: eventos.signal })
    }
  }
  observarMidia(document)

  function atualizar() {
    if (editando || eventos.signal.aborted || !estado) return
    aprender.atualizar()
    // Quem está colando a resposta no painel não pode perder o campo.
    if (focoAtual()?.getRootNode().host === painel && painel.isConnected && editorVisivel(recente)) return
    let editor = editorVisivel(focoAtual()) || editorVisivel(recente)
    const dialogo = document.querySelector('[role="dialog"]')
    if (dialogo && !dialogo.contains(editor?.getRootNode().host || editor)) {
      editor = buscarEditor(dialogo) || editor
    }
    if (!editor && (recente || Date.now() >= proximaBusca)) {
      proximaBusca = Date.now() + 1800
      editor = buscarEditor(document)
    }
    recente = editor
    if (!editor) {
      painel.remove()
      ultimo = undefined
      return
    }
    const original = ler(editor)
    const texto = original.trim()
    if (historico.get(editor)?.aplicado !== original) historico.delete(editor)
    observarMidia(editor.getRootNode())
    const anexo = globalThis.midiaNotaX.localizar(editor, interna)
    const midia = anexo.midia
    let ancora = anexo.ancora.closest(caixa) || anexo.ancora
    while (ancora.parentElement?.isContentEditable) ancora = ancora.parentElement
    // O X novo limita a altura da caixa de texto e rola por dentro. O painel fica fora dessa área para não ser cortado.
    for (let e = ancora.parentElement; e && e.closest('form') && e.nodeName !== 'FORM'; e = e.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(e).overflowY)) ancora = e
    }
    const vazia = !texto && !midia
    if (vazia && !cabeIdeia(editor)) {
      sessoes.delete(editor)
      esconder()
      return
    }
    if (vazia && sessoes.get(editor)?.vazia !== true) sessoes.delete(editor)
    const chegou = !painel.isConnected
    if (saindo) saindo.cancel()
    if (ancora.nextElementSibling !== painel) ancora.after(painel)
    if (ultimo?.editor === editor && ultimo.original === original && ultimo.midia === midia && ultimo.estado === estado) return adiantar()
    const primeira = !sessoes.has(editor) || (!vazia && sessoes.get(editor).vazia)
    if (!sessoes.has(editor)) sessoes.set(editor, { fase: '', erro: '', vazia })
    sessao = sessoes.get(editor)
    if (!vazia && sessao.vazia) Object.assign(sessao, { vazia: false, fase: '' })
    // Só mexer no texto limpa o erro. Uma atualização de fundo não pode esconder o aviso.
    if (ultimo?.editor !== editor || ultimo.original !== original || ultimo.midia !== midia) sessao.erro = ''
    ultimo = { editor, original, texto, midia, estado, vazia, desde: Date.now(), previa: vazia ? null : globalThis.avaliacaoX.previa(texto, midia, estado.base, estado.receita, estado.padrao) }
    desenhar()
    if (chegou) globalThis.uiNotaX.desdobrar(painel)
    if (primeira && texto) recuperar(sessao, texto, midia)
  }

  // Ideia só em post novo, com o cursor na caixa. Em resposta, ou se a pessoa fechou, não aparece.
  function cabeIdeia(editor) {
    if (Date.now() - dispensado < 6 * 36e5) return false
    if (estado.perfil && !(estado.ideias || estado.ideiasAprendidas.length || estado.ideiasInicio || estado.ia.conectada)) return false
    const dentro = (editor.getRootNode().host || editor).closest('[role="dialog"]')
    if (dentro ? dentro.querySelector('article') : /\/status\/|\/messages/.test(location.pathname)) return false
    return focoAtual() === editor || editor.contains(focoAtual()) || (painel.isConnected && ultimo?.vazia && ultimo.editor === editor)
  }

  // Trocou de página, recarregou a extensão ou deu F5: se o texto é o mesmo, a análise volta sozinha.
  async function recuperar(minha, texto, midia) {
    const { analise, inicio } = await pedir('rascunho', { dados: { rascunho: texto, midia } }).catch(() => ({}))
    if (minha !== sessao || minha.fase || minha.analise || ultimo?.texto !== texto) return
    if (analise) { guardar(minha, { rascunho: texto, midia }, analise); desenhar() } else if (inicio) await analisar()
  }

  function agendar(evento) {
    if (editando) return
    const campo = editorVisivel(focoAtual()) || editorVisivel(evento.composedPath()[0])
    if (!campo) return
    if (evento.type === 'input') historico.delete(campo)
    if (recente !== campo) painel.remove()
    recente = campo
    clearTimeout(temporizador)
    temporizador = setTimeout(() => {
      temporizador = undefined
      atualizar()
    }, evento.type === 'input' ? 500 : 50)
  }
  for (const tipo of ['focusin', 'input', 'compositionend']) {
    document.addEventListener(tipo, agendar, { capture: true, signal: eventos.signal })
  }

  function carregar() {
    return pedir('estado').then(novo => {
      estado = novo
      if (!temporizador) atualizar()
    }).catch(() => {})
  }
  // O popup pergunta se a caixa de texto foi encontrada, para saber quando pedir conserto.
  function diagnosticar() {
    const compondo = /\/compose\/post/.test(location.pathname) || Boolean(document.querySelector('[data-testid^="tweetButton"],main form textarea'))
    const noPost = /\/status\/\d+/.test(location.pathname) && document.querySelector('article')
    return {
      ativa: true,
      caixa: compondo && !editorVisivel(recente) && !buscarEditor(document) ? 'Não achei a caixa de texto do X nesta página.' : '',
      metricas: noPost && !globalThis.aprenderNotaX.aberto() ? 'Não achei as métricas do post aberto.' : ''
    }
  }
  function aoReceber(mensagem, remetente, responder) {
    if (mensagem === 'nota-ativa') responder(diagnosticar())
    else if (mensagem === 'estado-mudou') { carregar(); aprender.lembrar() }
  }
  chrome.runtime.onMessage.addListener(aoReceber)
  aprender.lembrar()
  carregar().then(() => pedir('chegou', { arroba: quemSou() })).catch(() => {})
  let apresentado = false
  const intervalo = setInterval(() => {
    if (!chrome.runtime?.id) return parar()
    // O menu do X carrega depois da extensão: o @ é lido quando ele aparece.
    if (estado && !estado.arroba && !apresentado && quemSou()) { apresentado = true; pedir('chegou', { arroba: quemSou() }).catch(() => {}) }
    if (!temporizador && !document.hidden) atualizar()
  }, 800)

  function parar() {
    eventos.abort()
    clearInterval(intervalo)
    clearTimeout(temporizador)
    if (chrome.runtime?.id) {
      chrome.runtime.onMessage.removeListener(aoReceber)
    }
    painel.remove()
    aprender.remover()
  }
  globalThis.pararNotaX = parar
})()
