(() => {
  // Lê o post em que a pessoa clicou e os posts dela mesma que passam na tela.
  // Não rola a página sozinha, não guarda post de outra pessoa sem clique e não chama endereços internos do X.
  const nomes = {
    respostas: /repl(?:y|ies)|respostas?|respuestas?/i, reposts: /reposts?|retweets?|republica/i,
    curtidas: /likes?|curtidas?|me gusta/i, salvos: /bookmarks?|salvos?|guardados?/i, visualizacoes: /views?|visualiza/i
  }

  function lerMetricas(rotulo) {
    const saida = {}
    for (const parte of rotulo.split(/[,;]\s+/)) {
      const achado = parte.match(/^\s*(\d[\d.,\s\u00a0\u202f]*)\s*(.+)$/)
      if (!achado) continue
      const campo = Object.keys(nomes).find(n => nomes[n].test(achado[2]))
      // O rótulo de acessibilidade traz o número inteiro, então ponto e vírgula só separam milhar.
      if (campo && !(campo in saida)) saida[campo] = Number(achado[1].replace(/\D/g, ''))
    }
    return saida
  }

  // O X tem duas versões de página no ar. Nada aqui depende de um nome que só exista em uma delas.
  const proprio = artigo => e => e.closest('article') === artigo
  function ler(artigo) {
    const meu = proprio(artigo)
    const grupo = [...artigo.querySelectorAll('[role="group"][aria-label]')].find(g => meu(g) && Object.keys(lerMetricas(g.ariaLabel)).length)
    if (!grupo) return null
    // O link da data é o único para o próprio post que tem texto e não leva a foto, vídeo ou estatística.
    for (const link of artigo.querySelectorAll('a[href*="/status/"]')) {
      const partes = link.getAttribute('href').match(/^(?:https:\/\/[^/]+)?\/(\w{1,15})\/status\/(\d+)\/?(?:\?.*)?$/)
      if (partes && meu(link) && link.textContent.trim()) return { id: partes[2], arroba: partes[1], artigo, grupo, data: link.querySelector('time')?.dateTime || link.textContent.trim() }
    }
    return null
  }

  const idAberto = () => location.pathname.match(/^\/\w{1,15}\/(?:status|article)\/(\d+)/)?.[1]
  function aberto() {
    const id = idAberto()
    if (!id) return null
    for (const artigo of document.querySelectorAll('article')) {
      const achado = ler(artigo)
      if (achado?.id === id) return achado
    }
    return null
  }

  // Emoji pode ser imagem, então o texto alternativo entra no lugar dela.
  function escrito(no) {
    if (no.nodeType === 3) return no.data
    if (no.nodeName === 'IMG') return no.alt
    if (no.nodeName === 'BR') return '\n'
    return ['STYLE', 'SCRIPT', 'BUTTON'].includes(no.nodeName) ? '' : Array.from(no.childNodes, escrito).join('')
  }
  function textoDe(artigo) {
    const meu = proprio(artigo)
    const titulo = [...artigo.querySelectorAll('h1')].find(meu)
    if (titulo) return [titulo, ...[...artigo.querySelectorAll('p,h2,h3,li')].filter(e => meu(e) && !e.parentElement.closest('p,li'))].map(e => escrito(e).trim()).filter(Boolean).join('\n')
    const campo = [...artigo.querySelectorAll('[data-testid="tweetText"],[dir="auto"][lang]:not([lang=""])')].find(e => meu(e) && !e.closest('a,button'))
    return campo ? escrito(campo).trim() : ''
  }

  function extrair({ id, arroba, artigo, grupo, data }) {
    const tem = seletor => [...artigo.querySelectorAll(seletor)].some(proprio(artigo))
    const texto = textoDe(artigo)
    return { id, arroba, texto: texto.slice(0, 5000), ...globalThis.pecasX.doPost(artigo, texto, escrito), artigo: tem('h1'), publicado: data, metricas: lerMetricas(grupo.ariaLabel) }
  }

  function criar(pedir) {
    const { base, desdobrar, recolher, el, lista, colar, abrirChat, espera, icone, mascote, segmento } = globalThis.uiNotaX
    const JUNTOS = 3
    const paineis = new Map()
    const naTela = new Map()
    let guardados = new Set()
    let lidos = new Set()
    let perdidos = new Set()
    let lembrou = false
    let minhaArroba = ''
    const enviados = new Set()
    let envio
    let aEnviar = []
    let pagina

    // Cada pedido espera a vez dele. Assim dá para tocar em vários posts seguidos.
    const fila = []
    let ativos = 0
    function chamarFila() {
      while (ativos < JUNTOS && fila.length) { ativos++; fila.shift().comecar() }
    }
    function pedirVez() {
      const lugar = {}
      let dentro = true
      lugar.chegou = new Promise(resolve => { lugar.comecar = resolve })
      lugar.sair = () => {
        if (!dentro) return
        dentro = false
        const i = fila.indexOf(lugar)
        if (i >= 0) fila.splice(i, 1)
        else ativos--
        chamarFila()
      }
      fila.push(lugar)
      chamarFila()
      return lugar
    }

    // Um painel por post, com a própria conversa.
    function novoPainel(alvo) {
      const host = document.createElement('div')
      const { mostrar: folha } = base(host, 'Aprender com este post')
      let vez = 0
      let ideia = 0
      const fase = nome => {
        alvo.fase = nome
        alvo.visto = alvo.aberto
        const artigo = naTela.get(alvo.id)?.artigo
        if (artigo) pintar(artigo, alvo.id)
      }

      const numero = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
      const mostrar = (...partes) => folha(partes, 'neutro', 'lado')
      const alerta = erro => erro && el('p', { className: 'erro', atributos: { role: 'alert' } }, erro)

      function inicio(erro) {
        alvo.falhou = Boolean(erro)
        fase('inicio')
        mostrar(...(erro ? [el('div', { className: 'bloco' }, alerta(erro))] : []), el('div', { className: 'faixa' },
          el('div', { className: 'meio' }, el('strong', {}, perdidos.has(alvo.id) ? 'A análise deste post não chegou' : 'Por que este post foi assim?'), perdidos.has(alvo.id) && el('span', { className: 'suave' }, 'O post está guardado. É só pedir de novo.')),
          el('div', { className: 'acoes' }, el('button', { type: 'button', className: 'forte', ao: aprender }, perdidos.has(alvo.id) ? 'Pedir de novo' : 'Aprender'))))
      }

      async function aprender() {
        const minha = ++vez
        alvo.falhou = false
        fase('lendo')
        try {
          const achado = naTela.get(alvo.id)
          if (!achado) throw new Error('Não achei as métricas deste post. O X pode ter mudado a página.')
          const { post, comparacao } = await pedir('guardarPost', { post: extrair(achado) })
          if (minha !== vez) return
          if (!post.explicacao && (await pedir('estado')).ia.conectada) await explicar(post, comparacao, await pedir('estado'))
          else await resultado(post, comparacao)
          // Sem IA conectada falta um passo da pessoa, então aqui a caixa precisa aparecer.
          if (minha === vez && !post.explicacao && !alvo.explicado && !alvo.erro) mostrarOuEsconder(alvo.id, true)
        } catch (erro) { if (minha === vez) inicio(erro.message) }
      }

      const fechar = () => el('button', { type: 'button', className: 'icone', atributos: { 'aria-label': 'Fechar' }, ao: () => mostrarOuEsconder(alvo.id, false) }, icone('fechar'))

      // Rascunhos no jeito da pessoa. Ela copia, muda o que quiser e publica quando quiser.
      function ideias(opcoes, redesenhar) {
        ideia = Math.min(ideia, opcoes.length - 1)
        const copiar = el('button', { type: 'button', className: 'forte', ao: async () => {
          const { texto } = opcoes[ideia]
          try { await navigator.clipboard.writeText(texto); copiar.textContent = 'Copiado' } catch { copiar.textContent = 'Não consegui copiar' }
        } }, 'Copiar')
        return el('div', { className: 'ideias' }, el('h4', {}, 'Para você postar'),
          opcoes.length > 1 && segmento({ nome: 'ideia', rotulo: 'Ideias', atual: String(ideia), itens: opcoes.map((o, i) => [String(i), o.titulo]), aoEscolher: i => { ideia = Number(i); redesenhar() } }),
          el('div', { className: 'post sem' }, el('div', { className: 'texto', dir: 'auto' }, opcoes[ideia].texto)), el('div', { className: 'rodape' }, copiar))
      }

      // O que dá para levar deste post. A pessoa escolhe: nada entra no jeito dela sozinho.
      function licoes(post, estado, redesenhar) {
        const achadas = globalThis.pedidosX.lerLicoes(post.explicacao.licoes, post.explicacao.repetir)
        if (!achadas.length) return null
        const caixa = el('div', { className: 'caixa solta' }, el('h4', {}, 'Serve para você?'))
        const guardar = async (regra, trocar) => {
          try { await pedir('guardarLicao', { id: post.id, regra, trocar }); redesenhar() } catch (e) { caixa.querySelector('.erro')?.remove(); caixa.append(alerta(e.message)) }
        }
        caixa.append(el('ul', { className: 'defeitos' }, ...achadas.map((l, i) => {
          const achar = id => estado.licoes.find(g => g.id === id && g.ativa)
          const tenho = estado.licoes.some(g => g.regra === l.regra)
          const igual = !tenho && achar(l.igual_a)
          const briga = !tenho && !igual && achar(l.briga_com)
          const botao = (nome, trocar) => el('button', { type: 'button', atributos: { 'data-k': 'licao' + i + (trocar || '') }, ao: () => guardar(l.regra, trocar) }, nome)
          return el('li', { className: 'correcao licao' + (l.serve === 'nao' ? ' fora' : '') }, el('strong', {}, l.regra),
            el('span', { className: 'suave' }, [{ sim: 'Combina com você.', adaptar: 'Precisa adaptar.', nao: 'Não combina com você.' }[l.serve], l.motivo].filter(Boolean).join(' ')),
            briga && el('span', {}, 'Briga com o que você já aprendeu: “' + briga.regra + '”'),
            igual && el('span', {}, 'Você já aprendeu isso: “' + igual.regra + '”'),
            tenho ? el('span', { className: 'feita' }, icone('certo'), 'Aprendida') : igual ? null
              : briga ? el('div', { className: 'dupla' }, botao('Guardar as duas'), botao('Trocar pela nova', briga.id)) : botao(l.serve === 'nao' ? 'Guardar mesmo assim' : 'Aprender isso'))
        })))
        return caixa
      }

      async function resultado(post, comparacao, erro) {
        alvo.explicado = Boolean(post.explicacao)
        alvo.erro = Boolean(erro)
        fase('pronto')
        const minha = vez
        const estado = await pedir('estado')
        if (minha !== vez) return
        const taxas = comparacao.por_mil_visualizacoes
        const normal = comparacao.normal_deste_perfil
        const campos = [['curtidas', 'Curtidas'], ['respostas', 'Respostas'], ['reposts', 'Reposts'], ['salvos', 'Salvos']]
        // No feed o X não mostra visualizações. Sem elas, ficam os números crus.
        const porMil = taxas.curtidas !== null
        const linhas = porMil ? campos.filter(([c]) => Number.isFinite(taxas[c])) : campos.filter(([c]) => post.metricas[c])
        const r = post.explicacao
        const meta = !porMil ? 'Abra o post para ver as taxas: no feed o X esconde as visualizações.'
          : 'A cada mil visualizações. ' + (normal ? 'Comparado a ' + comparacao.posts_comparados + ' posts de @' + post.arroba + '.' : 'Guarde mais ' + Math.max(1, 3 - comparacao.posts_comparados) + ' de @' + post.arroba + ' para comparar.')
        folha([
          el('div', { className: 'veredito' }, fechar(), el('h3', {}, r ? 'O que ele ensina' : 'Por que foi assim?'), r && el('p', { className: 'resumo' }, r.resumo), alerta(erro)),
          linhas.length > 0 && el('div', { className: 'taxas' }, ...linhas.map(([c, nome]) => {
            const comum = porMil && normal ? normal[c] : null
            return el('div', { className: Number.isFinite(comum) ? (taxas[c] >= comum ? 'sobe' : 'desce') : '' }, el('b', {}, numero(porMil ? taxas[c] : post.metricas[c])), el('span', {}, nome), Number.isFinite(comum) && el('span', {}, 'comum: ' + numero(comum)))
          })),
          el('div', { className: 'bloco' },
            el('p', { className: 'suave' }, meta),
            r && lista(r.porque),
            r?.faltou?.length > 0 && el('h4', {}, 'O que segurou'), r?.faltou?.length > 0 && lista(r.faltou),
            r && licoes(post, estado, () => resultado(post, comparacao)),
            r?.incerto && el('p', { className: 'suave' }, 'Não dá para saber: ' + r.incerto),
            r?.ideias?.length > 0 && ideias(r.ideias, () => resultado(post, comparacao)),
            el('div', { className: 'acoes' }, estado.ia.conectada
              ? el('button', { type: 'button', className: r ? '' : 'forte', ao: () => explicar(post, comparacao, estado) }, r ? 'Explicar de novo' : 'Explicar com ' + estado.ia.nome)
              : el('button', { type: 'button', className: r ? '' : 'forte', ao: () => gratis(post, comparacao) }, 'Explicar grátis no ' + estado.chat.nome)))], r ? 'feliz' : 'neutro', 'espia')
      }

      async function explicar(post, comparacao, estado) {
        const minha = ++vez
        const parar = () => { vez++; minhaVez.sair(); resultado(post, comparacao) }
        const esperar = titulo => folha([espera({ titulo, texto: post.texto, inicio: Date.now(), aoCancelar: parar })], 'lendo', 'lado')
        const minhaVez = pedirVez()
        fase('lendo')
        if (fila.includes(minhaVez)) esperar('Na fila. Pode continuar rolando')
        await minhaVez.chegou
        if (minha !== vez) return
        esperar(estado.ia.nome + ' está lendo')
        let erro
        try {
          post = { ...post, explicacao: await pedir('perguntar', { tipo: 'post', dados: { id: post.id } }) }
        } catch (e) { erro = e.message } finally { minhaVez.sair() }
        if (minha === vez) await resultado(post, comparacao, erro)
      }

      async function gratis(post, comparacao) {
        const minha = vez
        try {
          const { chat } = await pedir('estado')
          const copiou = await abrirChat(await pedir('pedido', { tipo: 'post', dados: { id: post.id } }), chat)
          if (minha !== vez) return
          const tela = colar({
            copiou, chat, aoVoltar: () => resultado(post, comparacao),
            aoReceber: async resposta => {
              tela.querySelector('.erro')?.remove()
              try {
                const explicacao = await pedir('colar', { tipo: 'post', dados: { id: post.id }, resposta })
                if (minha === vez) await resultado({ ...post, explicacao }, comparacao)
              } catch (erro) { tela.prepend(alerta(erro.message)) }
            }
          })
          folha([tela], 'neutro', 'espia')
        } catch (erro) { if (minha === vez) await resultado(post, comparacao, erro.message) }
      }

      alvo.inicio = inicio
      alvo.aprender = aprender
      alvo.host = host
      return alvo
    }

    // Um botão pequeno na barra de cada post, ao lado de salvar e compartilhar.
    const marcados = new WeakMap()
    const estiloBotao = `:host {display:inline-flex;flex-shrink:0;align-items:center} button {all:unset;box-sizing:border-box;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;cursor:pointer;color:#1d9bf0;transition:background .2s,transform .25s cubic-bezier(.32,.72,0,1)}
      button:hover {background:rgb(29 155 240/.12)} button:active {transform:scale(.88)} button:focus-visible {outline:2px solid #1d9bf0} svg {width:21px;height:21px}
      button {position:relative} button[data-fase=lendo] svg {animation:pulo .72s cubic-bezier(.3,.6,.4,1) infinite} button[data-fase=novo] svg {animation:pulo .8s cubic-bezier(.3,.6,.4,1) 4} button[data-fase=guardado][data-aqui] svg {animation:pulo .8s cubic-bezier(.3,.6,.4,1) .6s 3}
      @keyframes pulo {0%,100% {transform:scale(1.08,.9)} 18% {transform:none} 50% {transform:translateY(-7px) scale(.96,1.05)} 82% {transform:none}} button[data-fase=falhou]::after {content:"";position:absolute;right:3px;top:3px;width:9px;height:9px;border-radius:50%;background:#f4212e}
      button[data-fase=guardado]::after {content:"";position:absolute;right:4px;top:4px;width:7px;height:7px;border-radius:50%;background:#1d9bf0;box-shadow:0 0 0 2px Canvas}
      button[data-fase=novo]::after {content:"";position:absolute;right:3px;top:3px;width:9px;height:9px;border-radius:50%;background:#00ba7c}
      @media (prefers-reduced-motion:reduce) {button {transition:none} button[data-fase] svg {animation:none!important} button[data-fase=lendo] svg {opacity:.5}}`
    function pintar(artigo, id) {
      const botao = marcados.get(artigo)?.shadowRoot.querySelector('button')
      const p = paineis.get(id)
      const nome = p?.fase === 'lendo' ? 'lendo' : p && (p.falhou || p.erro) && !p.aberto ? 'falhou' : p?.fase === 'pronto' && !p.visto ? 'novo' : guardados.has(id) ? 'guardado' : !p && lidos.has(id) ? 'lendo' : ''
      if (!botao) return
      botao.toggleAttribute('data-aqui', id === pagina)
      if (botao.dataset.fase === nome && botao.dataset.sabe === String(perdidos.has(id))) return
      botao.dataset.sabe = perdidos.has(id)
      botao.dataset.fase = nome
      botao.title = { lendo: 'Analisando este post', novo: 'Análise pronta', guardado: 'Ver análise guardada', falhou: 'A análise falhou. Toque para ver' }[nome] || (perdidos.has(id) ? 'A análise deste post não chegou. Toque para pedir de novo' : 'Aprender com este post')
      botao.setAttribute('aria-label', botao.title)
    }
    // Sem o Grok, é assim que a extensão conhece a pessoa: pelos posts dela que passam na tela.
    function notar(achado) {
      if (!minhaArroba || achado.arroba.toLowerCase() !== minhaArroba) return
      if (enviados.has(achado.id)) return
      const post = extrair(achado)
      if (!post.texto) return
      enviados.add(achado.id)
      aEnviar.push(post)
      clearTimeout(envio)
      envio = setTimeout(() => { const posts = aEnviar; aEnviar = []; pedir('guardarMeus', { posts }).then(() => meu.contar(), () => {}) }, 700)
    }
    function marcar(artigo) {
      const achado = ler(artigo)
      if (achado) notar(achado)
      if (achado && !naTela.has(achado.id)) naTela.set(achado.id, achado)
      const antigo = marcados.get(artigo)
      if (!achado) { antigo?.remove(); return }
      const lugar = achado.grupo.lastElementChild
      if (antigo?.parentElement === lugar || antigo?.parentElement === achado.grupo) return pintar(artigo, achado.id)
      antigo?.remove()
      const caixa = document.createElement('span')
      caixa.dataset.xnota = ''
      const raiz = caixa.attachShadow({ mode: 'open' })
      raiz.append(el('style', { textContent: estiloBotao }), el('button', { type: 'button', title: 'Aprender com este post', atributos: { 'aria-label': 'Aprender com este post' }, ao: () => abrir(artigo) }, mascote()))
      for (const tipo of ['click', 'mousedown', 'pointerdown', 'keydown', 'keyup']) caixa.addEventListener(tipo, e => { e.stopPropagation(); if (tipo === 'click') e.preventDefault() })
      // Na página nova o último item agrupa salvar e compartilhar. Na antiga, cada botão é um item.
      if (lugar?.children.length > 1) lugar.prepend(caixa)
      else achado.grupo.append(caixa)
      marcados.set(artigo, caixa)
      pintar(artigo, achado.id)
    }

    function painel(id) {
      if (!paineis.has(id)) paineis.set(id, novoPainel({ id, aberto: false, visto: true, fase: '' }))
      return paineis.get(id)
    }

    // O primeiro toque analisa. Depois o mascote só abre e fecha, e a análise segue mesmo fechada.
    function abrir(artigo) {
      const achado = ler(artigo)
      if (!achado) return
      naTela.set(achado.id, achado)
      const p = painel(achado.id)
      const comecar = !p.fase || p.fase === 'inicio'
      if (!p.fase && guardados.has(p.id)) return p.aprender().then(() => mostrarOuEsconder(p.id, true))
      // Começar não abre nada: o mascote pula enquanto lê e avisa quando termina. Se deu errado, o toque mostra o motivo.
      if (comecar && !p.falhou) { mostrarOuEsconder(p.id, false); p.aprender() } else mostrarOuEsconder(p.id, !p.aberto)
    }
    function mostrarOuEsconder(id, aberto) {
      const p = paineis.get(id)
      const era = p.host.isConnected
      p.aberto = aberto
      if (aberto) p.visto = true
      if (era && !aberto) fechar(p)
      else encaixar(p)
      if (!era && aberto) desdobrar(p.host)
      const artigo = naTela.get(id)?.artigo
      if (artigo) pintar(artigo, id)
    }
    function fechar(p) {
      const saida = recolher(p.host)
      if (!saida) return p.host.remove()
      p.saindo = true
      saida.finished.catch(() => {}).then(() => { p.saindo = false; encaixar(p) })
    }
    // O X tira da página os posts que saem da tela. O painel volta junto com o post.
    function encaixar(p) {
      const ancora = p.aberto && naTela.get(p.id)?.grupo.parentElement
      if (!ancora) { if (!p.saindo || !naTela.has(p.id)) p.host.remove() }
      else if (ancora.nextElementSibling !== p.host) ancora.after(p.host)
    }

    function atualizar() {
      if (desligado) return
      naTela.clear()
      for (const artigo of document.querySelectorAll('article')) marcar(artigo)
      pagina = idAberto()
      for (const p of paineis.values()) encaixar(p)
      meu.encaixar()
    }
    // Desligada, uma resposta que ainda vem a caminho não pode desenhar de novo.
    let desligado = false
    function remover() {
      desligado = true
      meu.host.remove()
      for (const p of paineis.values()) p.host.remove()
      for (const artigo of document.querySelectorAll('article')) marcados.get(artigo)?.remove()
    }
    async function lembrar() {
      try {
        const { prontos, lendo, arroba, perfil, perdidos: semResposta } = await pedir('lembrar')
        meu.lendo = perfil
        minhaArroba = (arroba || '').toLowerCase()
        guardados = new Set(prontos)
        lidos = new Set(lendo)
        perdidos = new Set(semResposta)
      } catch { /* sem a lista, o botão Aprender continua funcionando */ }
      if (!chrome.runtime?.id) return
      lembrou = true
      meu.contar()
      // A resposta chegou depois que o painel desistiu de esperar: ele se atualiza sozinho.
      for (const p of paineis.values()) if (p.fase === 'pronto' && !p.explicado && guardados.has(p.id) && naTela.has(p.id)) p.aprender()
      atualizar()
    }
    // No perfil da própria pessoa, entre a bio e os posts: qualquer IA analisa, não só o Grok.
    const meu = (() => {
      const host = document.createElement('div')
      const { mostrar: folha } = base(host, 'Análise do meu perfil')
      let fase = ''
      let erro = ''
      let aberto = false
      let vez = 0
      let parou = false
      let desenhado = ''
      // O link de editar só existe no perfil de quem está usando o X.
      const dono = () => {
        const arroba = location.pathname.match(/^\/(\w{1,15})(?:\/(?:with_replies|reposts|media|articles))?\/?$/)?.[1]
        return arroba && document.querySelector('main a[href="/settings/profile"]') ? arroba : ''
      }
      const alerta = () => erro && el('div', { className: 'bloco' }, el('p', { className: 'erro', atributos: { role: 'alert' } }, erro))

      async function analisar() {
        const arroba = dono()
        const minha = ++vez
        erro = ''
        parou = false
        fase = 'lendo'
        try {
          const estado = await pedir('estado')
          const inicio = meu.lendo || Date.now()
          folha([espera({ titulo: estado.ia.conectada ? estado.ia.nome + ' está lendo o seu perfil' : 'Abrindo o ' + estado.chat.nome, inicio, aoCancelar: () => { vez++; parou = true; fase = ''; contar() } })], 'lendo', 'lado')
          await pedir('salvarArroba', { arroba })
          minhaArroba = arroba.toLowerCase()
          const dados = { arroba }
          if (estado.ia.conectada) await pedir('perguntar', { tipo: 'perfil', dados })
          else {
            const copiou = await abrirChat(await pedir('pedido', { tipo: 'perfil', dados }), estado.chat)
            fase = 'colar'
            const tela = colar({ copiou, chat: estado.chat, aoVoltar: () => { fase = ''; contar() }, aoReceber: async resposta => {
              tela.querySelector('.erro')?.remove()
              try { await pedir('colar', { tipo: 'perfil', dados, resposta }); fase = ''; aberto = true; contar() } catch (e) { tela.prepend(el('p', { className: 'erro', atributos: { role: 'alert' } }, e.message)) }
            } })
            return folha([tela], 'neutro', 'espia')
          }
          if (minha !== vez) return
          aberto = true
        } catch (e) { if (minha !== vez) return; erro = e.message }
        fase = ''
        meu.lendo = 0
        contar()
      }

      async function contar() {
        const arroba = dono()
        if (!arroba || fase) return
        if (meu.lendo && !parou) return analisar()
        const estado = await pedir('estado').catch(() => null)
        if (!estado || fase) return
        // Primeira visita: o @ é o deste perfil, então os posts da tela já começam a contar.
        if (!estado.arroba && !minhaArroba) { minhaArroba = arroba.toLowerCase(); await pedir('salvarArroba', { arroba }).catch(() => {}); return atualizar() }
        const lido = estado.perfil?.arroba.toLowerCase() === arroba.toLowerCase() ? estado.perfil : null
        const agora = JSON.stringify([lido?.quando, aberto, erro, estado.meusLidos, estado.opcao, estado.opcoes.length])
        if (agora === desenhado && host.isConnected) return
        desenhado = agora
        const grok = /grok|bot/.test(estado.opcao)
        const falta = !grok && estado.meusLidos < 8
        const com = el('select', { className: 'com', atributos: { 'aria-label': 'Qual IA analisa', 'data-k': 'com' } }, ...estado.opcoes.map(o => el('option', { value: o.id }, o.nome)))
        com.value = estado.opcao
        com.onchange = () => pedir('escolherIA', { id: com.value }).then(contar, e => { erro = e.message; contar() })
        const botao = nome => el('button', { type: 'button', className: 'forte', disabled: falta, ao: analisar }, nome)
        const meta = falta ? 'Role o perfil: li ' + estado.meusLidos + ' de 8 posts.' : estado.meusLidos + ' posts lidos nesta tela.'
        if (!lido || !aberto) {
          return folha([alerta(), el('div', { className: 'faixa' }, el('div', { className: 'meio' }, el('strong', {}, lido ? 'Seu perfil já foi analisado' : 'O que segura o seu perfil?'), el('span', { className: 'suave' }, meta + ' Com ', com)),
            el('div', { className: 'acoes' }, lido ? el('button', { type: 'button', className: 'forte', ao: () => { aberto = true; contar() } }, 'Ver análise') : botao('Analisar perfil')))].filter(Boolean), 'neutro', 'lado')
        }
        const partir = t => t.match(/^(.{4,120}?):\s+(.+)$/s)?.slice(1) || [t, '']
        folha([alerta(), el('div', { className: 'veredito' }, el('button', { type: 'button', className: 'icone', atributos: { 'aria-label': 'Fechar' }, ao: () => { aberto = false; contar() } }, icone('fechar')),
          el('h3', {}, lido.melhorar?.length ? 'O que te segura' : 'O que funciona')),
        el('div', { className: 'caixa' },
          lido.melhorar?.length > 0 && el('ul', { className: 'defeitos' }, ...lido.melhorar.map(partir).map(([a, b]) => el('li', {}, el('strong', {}, a), b && el('span', {}, b)))),
          lido.melhorar?.length > 0 && lido.funciona.length > 0 && el('h4', {}, 'O que funciona'),
          el('ul', { className: 'defeitos bons' }, ...lido.funciona.map(partir).map(([a, b]) => el('li', {}, el('strong', {}, a), b && el('span', {}, b)))),
          el('p', { className: 'suave' }, meta + ' Com ', com), botao('Analisar de novo'))].filter(Boolean), 'neutro', 'espia')
      }

      let pagina = ''
      function encaixar() {
        const arroba = dono()
        const abas = arroba && document.querySelector('main [role="tablist"]')
        if (!abas) { if (!arroba) { pagina = ''; host.remove() } return }
        let ancora = abas
        for (let e = abas; e && e.nodeName !== 'MAIN'; e = e.parentElement) if (getComputedStyle(e).position === 'sticky') { ancora = e; break }
        if (ancora === abas) ancora = abas.closest('nav') || abas
        if (ancora.previousElementSibling !== host) ancora.before(host)
        if (pagina !== arroba && lembrou) { pagina = arroba; desenhado = ''; contar() }
      }
      return { host, contar, encaixar, lendo: 0 }
    })()
    return { atualizar, remover, lembrar }
  }

  globalThis.aprenderNotaX = { criar, aberto, ler, textoDe }
})()
