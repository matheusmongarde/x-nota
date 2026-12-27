(() => {
  // Prévia sem IA. Ela acha problemas visíveis, mas não sabe se a ideia é boa,
  // então nunca passa de TETO. Quem julga a ideia é a análise com IA.
  const TETO = 55
  const ligacao = new Set(('a o e de da do das dos em no na nos nas um uma uns umas que se por pra para com sem mas ou como quando porque ' +
    'eu tu ele ela você vocês nós a gente me te meu minha seu sua isso isto esse essa este esta é foi era são ser está tá não já só mais muito ' +
    'the a an of to in on at for and or but with is are was were be it this that i you he she we they my your his her our not no so as if from by ' +
    'el la los las un una unos unas de del al y o en con por para que se mi tu su es fue son no más pero como lo le').split(' '))
  const isca = /\b(?:segue de volta|sigo de volta|sdv|troco likes?|(?:sigam|siga|segue)(?: o)? meu perfil|(?:curt(?:e|am|a)|retuit(?:e|em|a)|repost(?:e|em|a)|compartilh(?:e|em|a))[^.!?\n]{0,30}\b(?:e|,)\s*(?:retuit|repost|curt|coment|compartilh|sig)\w*|comenta? ["“]?\w+["”]? que eu (?:te )?(?:mando|envio)|follow back|like and (?:retweet|repost|share)|follow for follow)/iu
  const promessa = /(?:ganhei|faturei|fature|ganhe|lucrei|lucre|i made|i earned|make)\s+(?:mais de\s+)?(?:r\$|us\$|\$)?\s*\d[^\n]{0,80}(?:segredo|método|metodo|secret|method|link na bio|link in bio|quer saber como)|(?:segredo|método)[^\n]{0,80}(?:link na bio|quer saber como)/iu
  const ruido = /(.)\1{4}|[bcdfghjklmnpqrstvwxz]{6}|^(?:asdf\w*|qwer\w*|sdf+|dsad\w*|zxcv\w*)$/iu
  const risada = /^(?:k{3,}|(?:ha){2,}h?|(?:rs){2,}|[😂🤣]+)[!.]*$/iu

  // Defeitos de forma que dá para medir sem IA. São sobre leitura: o X não publica peso para tamanho de texto.
  function forma(texto, padrao) {
    const letras = [...texto].length
    const blocos = texto.split(/\n\s*\n/).map(b => [...b.trim()].length)
    const primeira = [...texto.split('\n')[0].trim()].length
    const broncas = []
    if (Math.max(...blocos) > 280) broncas.push('Paredão de ' + Math.max(...blocos) + ' letras sem respiro. Ninguém encara isso, cabeção. Quebra em blocos curtos.')
    if (letras > 280) broncas.push('Passou de 280 letras. No feed o resto fica escondido, então o motivo de clicar tem que vir antes disso.')
    else if (primeira > 140 && primeira < letras) broncas.push('A primeira linha tem ' + primeira + ' letras. Corta: é ela que faz alguém parar.')
    if (padrao && letras > 100 && letras > padrao.letras * 2) broncas.push('Fugiu do teu padrão. Teus posts que mais renderam têm perto de ' + padrao.letras + ' letras, este tem ' + letras + '.')
    return broncas
  }

  // Quebra o paredão no fim das frases. Nenhuma palavra muda.
  const respirar = texto => texto.split(/(\n\s*\n)/).map(bloco => {
    if ([...bloco].length <= 280) return bloco
    const saida = ['']
    for (const frase of bloco.split(/(?<=[.!?…])\s+/)) {
      const ultimo = saida.at(-1)
      if (ultimo && (ultimo + frase).length > 170) saida.push(frase)
      else saida[saida.length - 1] = ultimo ? ultimo + ' ' + frase : frase
    }
    return saida.join('\n\n')
  }).join('')

  function previa(entrada, midia = '', base, receita, padrao) {
    const texto = entrada.trim()
    if (!texto && !midia) return null
    const revisao = globalThis.revisarPostX(texto)
    const contexto = { midia, link: revisao.temLink }
    const rel = {}
    const lacuna = texto.match(/\[[^\]\n]{2,80}\]/)?.[0]
    const avisos = [...(lacuna ? ['Falta preencher ' + lacuna + '.'] : []), ...forma(texto, padrao), ...revisao.avisos]
    const positivos = Object.keys(base.pesos).filter(s => base.pesos[s] > 0)
    const multiplicar = (sinais, valor) => { for (const s of sinais) rel[s] = (rel[s] ?? 1) * valor }

    const palavras = revisao.semEntidades.split(/\s+/).filter(p => p && !risada.test(p)).join(' ').toLowerCase().match(/\p{L}+/gu) || []
    const lixo = palavras.filter(p => ruido.test(p)).length
    const conectivos = palavras.filter(p => ligacao.has(p)).length

    if (!palavras.length) {
      if (texto && !midia) { multiplicar(positivos, 0.4); avisos.push('Ainda não dá para saber do que é o post.') }
      else if (texto) avisos.push('A legenda não diz nada sobre a mídia.')
    } else if (lixo / palavras.length >= 0.3) {
      multiplicar(positivos, 0.15)
      multiplicar(['not_dwelled'], 2)
      avisos.unshift('Não consegui ler isto como uma frase.')
    } else if (palavras.length >= 10 && revisao.idioma !== 'outro' && conectivos / palavras.length < 0.2) {
      multiplicar(positivos, 0.35)
      multiplicar(['not_dwelled'], 1.6)
      avisos.unshift('As palavras parecem soltas. Confira se a frase faz sentido.')
    } else if (palavras.length < 3 && !midia) {
      multiplicar(positivos, 0.55)
      avisos.push('Curto demais para dar um motivo de parar.')
    }
    if (revisao.repeticao >= 0.25) multiplicar(positivos, 0.4)
    if (revisao.temAtaque) {
      multiplicar(positivos, 0.6)
      multiplicar(['not_interested', 'mute_author', 'block_author', 'report'], 4)
    }
    if (isca.test(texto)) {
      multiplicar(['follow_author', 'share', 'share_via_copy_link', 'share_via_dm', 'dwell_time'], 0.5)
      multiplicar(['not_interested', 'mute_author'], 3)
      avisos.unshift('Pedir curtida, repost ou follow afasta quem não te conhece.')
    }
    if (promessa.test(texto)) {
      multiplicar(['share', 'share_via_copy_link', 'share_via_dm', 'follow_author', 'dwell_time'], 0.5)
      multiplicar(['not_interested', 'mute_author', 'report'], 3)
      avisos.unshift('Tem cara de promessa de dinheiro fácil. Mostre a prova ou conte o que aconteceu.')
    }
    if (revisao.generico) multiplicar(['dwell', 'dwell_time', 'share', 'share_via_copy_link'], 0.7)

    const conta = globalThis.motorX.pontuar(rel, base.pesos, contexto, receita)
    return {
      tipo: 'previa', ideia: Boolean(midia) || new Set(palavras).size > 1, pontos: Math.min(TETO, conta.pontos), avisos, contagens: revisao.contagens, contexto,
      revisado: revisao.temAtaque || respirar(revisao.revisado) === texto ? '' : respirar(revisao.revisado)
    }
  }

  globalThis.avaliacaoX = { previa, TETO }
})()
