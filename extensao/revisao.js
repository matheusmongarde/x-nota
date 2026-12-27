(() => {
  // Consome a URL inteira antes de procurar hashtags, inclusive parâmetros e fragmentos.
  const entidades = /(?:https?:\/\/|www\.)[^\s<>]+|(?<![\p{L}\p{N}_@.])(?:[\p{L}\p{N}-]{1,63}\.)+(?:com(?:\.br)?|net|org|dev|io|app|pt|me|co|es|ai|br)(?![\p{L}\p{N}_])(?:[/?#][^\s<>]*)?|(?<![\p{L}\p{N}_])(?:#[\p{L}\p{N}_][\p{L}\p{M}\p{N}_]*|@[\w]+)/giu
  const ataque = /(?:^|[\s,;!])(?:voc[eê]|vc|tu|you|tú)\s+(?:[ée]s?|s[ãa]o|are|eres)\s+(?:(?:um|uma|un|una|an?|uns)\s+)?(?:idiotas?|imbecil|burro|burra|inútil|lixo|moron|idiot|loser|stupid|estúpido|estúpida)(?!\p{L})/iu
  const ataqueMencao = /(?:^|\s)@[\w]+[ ,]+(?:seu |sua |you |eres un )?(?:idiota|imbecil|burro|burra|inútil|idiot|moron|estúpido)(?!\p{L})/iu
  const xingamento = /(?:vai|vá|vão) (?:tomar no|se f[ou]der|à merda|a merda)|(?<!\p{L})(?:seu|sua|seus|suas) (?:lixo|merda|idiota|imbecil|otári[oa]|burr[oa]|babaca|inútil)(?!\p{L})|(?<!\p{L})(?:fuck you|kill yourself|piece of shit)(?!\p{L})/iu
  const aberturas = /^(?:no mundo (?:acelerado|dinâmico|digital) de hoje|em um mundo (?:cada vez mais (?:digital|conectado)|em constante (?:evolução|transformação))|nos dias de hoje|vale (?:ressaltar|destacar|lembrar) que|é (?:importante|fundamental) (?:ressaltar|destacar|lembrar) que|in today['’]s (?:fast-paced|digital|ever-changing) world|it['’]s important to note that|en el mundo (?:digital )?de hoy|es importante destacar que)[,.: ]+\s*/iu
  const jargao = /(?<!\p{L})(?:sinergias?|alavancar|disruptiv[ao]s?|solução inovadora|soluções inovadoras|virada de chave|mudar o jogo|próximo nível|desbloquear (?:o |seu )?potencial|transformar desafios em oportunidades|game[- ]changer|cutting[- ]edge|leverage|synerg(?:y|ies)|unlock (?:the |your )?potential|next level|siguiente nivel|cambiar el juego|solución innovadora)(?!\p{L})/giu
  const formula = /^(?:não (?:é sobre|se trata de) [^.!?\n]{1,100}[,.]\s*(?:é sobre|trata-se de)|it['’]s not about [^.!?\n]{1,100}[,.]\s*it['’]s about|no se trata de [^.!?\n]{1,100}[,.]\s*se trata de)\s+/iu
  const idiomas = {
    pt: new Set('você voces vocês hoje depois uma que não como para com pra estou minha tem esse pelo isso mais meu testei dias por fiz em mas muito aqui teus agora obrigado'.split(' ')),
    en: new Set('the in we my your this that i you days after today with for a how can what why and our to is are did tested from was have it better new'.split(' ')),
    es: new Set('qué cómo días para pero hoy con gracias por estoy he mi este las los una el en tu del probé más hacer quiero cuando ahora mundo nuestra'.split(' '))
  }

  function idiomaDe(texto) {
    const palavras = texto.toLowerCase().match(/\p{L}+/gu) || []
    const contagem = { pt: 0, en: 0, es: 0 }
    for (const palavra of palavras) {
      for (const idioma of Object.keys(idiomas)) {
        if (idiomas[idioma].has(palavra)) contagem[idioma]++
      }
    }
    if (/[¿¡ñ]/iu.test(texto)) contagem.es += 2
    if (/[ãõç]/iu.test(texto)) contagem.pt += 2
    if (contagem.en >= 2 && contagem.en > Math.max(contagem.pt, contagem.es)) return 'en'
    if (contagem.es >= 2 && contagem.es > Math.max(contagem.pt, contagem.en)) return 'es'
    if (palavras.length && !/\p{Script=Latin}/u.test(texto)) return 'outro'
    return 'pt'
  }

  function repeticaoDeFrases(texto) {
    const vistas = new Set()
    let repetidos = 0
    for (const frase of texto.toLowerCase().split(/[.!?…]+|\n+/u)) {
      const normalizada = frase.trim().replace(/\s+/g, ' ')
      if (normalizada.length < 24) continue
      if (vistas.has(normalizada)) repetidos += normalizada.length
      vistas.add(normalizada)
    }
    return repetidos / Math.max(1, texto.length)
  }

  function verificar(texto) {
    const links = []
    const tags = new Set()
    const duplicadas = new Set()
    const mencoes = new Set()
    const semEntidades = texto.replace(entidades, trecho => {
      const chave = trecho.normalize('NFC').toLowerCase()
      if (trecho.startsWith('#')) {
        if (tags.has(chave)) duplicadas.add(trecho)
        tags.add(chave)
      } else if (trecho.startsWith('@')) mencoes.add(chave)
      else links.push(trecho)
      return ' '
    }).trim()
    const idioma = idiomaDe(semEntidades)
    const repeticao = repeticaoDeFrases(semEntidades)
    const avisos = []
    const temAtaque = ataque.test(semEntidades) || xingamento.test(semEntidades) || ataqueMencao.test(texto)
    const abertura = texto.match(aberturas)?.[0]
    const termos = [...new Set(semEntidades.toLowerCase().match(jargao) || [])]
    const revisarJargao = termos.length > 1 || (termos.length === 1 && termos[0].includes(' '))
    const contraste = texto.match(formula)?.[0]
    const temTexto = /\p{L}/u.test(semEntidades)
    let desconto = 0
    if (temAtaque) {
      avisos.push('Possível ataque pessoal. Aponte a ação ou ideia que você contesta.')
      desconto += 12
    }
    if (repeticao >= 0.25) {
      avisos.push('Há frases inteiras repetidas. Confira se o texto foi colado mais de uma vez.')
      desconto += Math.round(40 * repeticao)
    }
    if (abertura) {
      avisos.push('Abertura genérica. Experimente cortar “' + abertura.trim().replace(/[,.:]$/, '') + '”.')
      desconto += 4
    }
    if (contraste) {
      avisos.push('A frase usa uma oposição pronta. Mostre uma situação que explique a diferença.')
    }
    if (revisarJargao) {
      const exemplos = termos.slice(0, 3).map(t => '“' + t + '”').join(', ')
      avisos.push('Expressões vagas como ' + exemplos + ' ganham força com um resultado observável.')
      if (termos.length > 1) desconto += 6
    }
    if (links.length && !temTexto) avisos.push('Explique o que o leitor vai encontrar ao abrir o link.')
    else if (new Set(links).size < links.length) avisos.push('O mesmo link aparece mais de uma vez.')
    else if (links.length > 1) avisos.push('Há ' + links.length + ' links. Indique por qual começar.')
    if (duplicadas.size) {
      avisos.push('Hashtag repetida. Use ' + [...duplicadas][0].slice(0, 45) + ' uma só vez.')
      desconto += 3
    }
    if (tags.size >= 4 && tags.size * 2 >= semEntidades.split(/\s+/).length) {
      avisos.push('As hashtags ocupam boa parte do post. Escolha as mais específicas.')
    }
    if (mencoes.size >= 5) avisos.push('Confira se as ' + mencoes.size + ' contas marcadas participam da conversa.')
    if (!temTexto && !links.length && (tags.size || mencoes.size)) avisos.push('Acrescente uma frase que explique o assunto das marcações.')

    let revisado = texto
    if (abertura && /\p{L}/u.test(texto.slice(abertura.length))) {
      revisado = texto.slice(abertura.length)
      revisado = revisado.charAt(0).toUpperCase() + revisado.slice(1)
    }
    if (revisarJargao) {
      // Substituições em prosa, preservando os endereços e identificadores.
      let fim = 0
      let simples = ''
      const simplificar = trecho => trecho.replace(/\balavancar\b/gi, termo => termo[0] === 'A' ? 'Aumentar' : 'aumentar')
        .replace(/\bsoluç(ão|ões) inovadoras?\b/giu, 'soluç$1')
        .replace(/\bcutting-edge +/giu, '')
      for (const parte of revisado.matchAll(entidades)) {
        simples += simplificar(revisado.slice(fim, parte.index)) + parte[0]
        fim = parte.index + parte[0].length
      }
      revisado = simples + simplificar(revisado.slice(fim))
    }
    if (duplicadas.size) {
      const vistas = new Set()
      revisado = revisado.replace(entidades, trecho => {
        if (!trecho.startsWith('#')) return trecho
        const chave = trecho.normalize('NFC').toLowerCase()
        if (vistas.has(chave)) return ''
        vistas.add(chave)
        return trecho
      }).replace(/[ \t]{2,}/g, ' ').trim()
    }
    const contagens = []
    if (links.length) contagens.push(links.length + (links.length === 1 ? ' link' : ' links'))
    if (tags.size) contagens.push(tags.size + (tags.size === 1 ? ' hashtag' : ' hashtags'))
    if (mencoes.size) contagens.push(mencoes.size + (mencoes.size === 1 ? ' menção' : ' menções'))
    // Uma introdução descartável não deve render pontos extras de contexto.
    const conteudo = semEntidades.replace(aberturas, '')
    return { temLink: links.length > 0, generico: Boolean(abertura || contraste || revisarJargao), semEntidades: conteudo, idioma, avisos, desconto, revisado, temAtaque, contagens, repeticao }
  }

  globalThis.revisarPostX = verificar
})()
