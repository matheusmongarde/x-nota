(() => {
  // De que o post é feito: link, hashtag, marcação, palavrão, pedido de engajamento, mídia e avisos do X.
  const URLS = /(?:https?:\/\/|www\.)[^\s<>]+|(?<![\p{L}\p{N}_@.])(?:[\p{L}\p{N}-]{1,63}\.)+(?:com(?:\.br)?|net|org|dev|io|app|me|co|ai|be|tv|gg|br|pt)(?![\p{L}\p{N}_])(?:[/?#][^\s<>]*)?/giu
  const ENGAJAMENTO = [
    ['pede curtida ou repost', /(?<!\p{L})(?:curt[ae]m?|d[êe] (?:um )?like|deixa (?:o|um|seu) like|da rt|d[êe] rt|retu[íi]t[ae]m?|repost[ae]m?|compartilh[ae]m?|like (?:this|if)|retweet (?:this|if))(?!\p{L})/iu],
    ['pede para seguir', /(?<!\p{L})(?:me sig[ae]m?|sig[ae]m? (?:o |meu |esse )?(?:perfil|a gente|para)|sigo de volta|segue de volta|sdv|follow (?:me|back|for))(?!\p{L})/iu],
    ['pede comentário em troca', /(?<!\p{L})(?:[Cc]oment[ae]m?|[Cc]omment|[Rr]espond[ae]m?|[Rr]eply)\s+(?:["“'][^"”']{1,30}["”']|\p{Lu}{2,}|(?:que|e|and|aqui)\s+(?:eu\s+)?(?:te\s+)?(?:mando|envio|send|i['’]ll))/u],
    ['pede para marcar gente', /(?<!\p{L})(?:marqu?[ea]m?|tag)\s+(?:um|uma|dois|3|seu|sua|quem|a friend|someone|algu[ée]m)(?!\p{L})/iu]
  ]
  const PALAVRAO = /(?<!\p{L})(?:porra|caralho|caraio|carai|merda|bosta|foda(?:-se|s)?|fod[ei]\w*|puta(?: que pariu)?|pqp|krl|vsf|tnc|desgraça|fuck\w*|shit\w*|mierda|joder)(?!\p{L})/giu
  const dominio = u => u.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#…]/)[0].toLowerCase()
  const YOUTUBE = /(?:^|\.)(?:youtube\.com|youtu\.be)$/

  function doTexto(texto) {
    const links = [...new Set((texto.match(URLS) || []).map(dominio))]
    const semLink = texto.replace(URLS, ' ')
    const saida = {
      links, youtube: links.some(l => YOUTUBE.test(l)),
      hashtags: [...new Set(semLink.match(/(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]+/gu) || [])].slice(0, 15),
      marcacoes: [...new Set(semLink.match(/(?<![\w.])@\w{1,15}/g) || [])].slice(0, 15),
      pede_engajamento: ENGAJAMENTO.filter(([, r]) => r.test(semLink)).map(([nome]) => nome),
      palavroes: (semLink.match(PALAVRAO) || []).length,
      emojis: (semLink.match(/\p{Extended_Pictographic}/gu) || []).length
    }
    return Object.fromEntries(Object.entries(saida).filter(([, v]) => Array.isArray(v) ? v.length : v))
  }

  // Os dois jeitos de o X marcar um post na tela: aviso da plataforma e nota da comunidade.
  const MARCAS = [
    ['alcance limitado pelo X', /visibility limited|visibilidade limitada|alcance limitado|this post may violate|este post pode violar/i],
    ['nota da comunidade', /readers added context|leitores adicionaram contexto|leitores acrescentaram contexto|pessoas adicionaram contexto/i],
    ['conteúdo sensível', /potentially sensitive content|conteúdo potencialmente sensível|age-restricted|restrição de idade|conteúdo adulto/i],
    ['bloqueado em algum país', /withheld in|retido em|indisponível no seu país/i]
  ]

  function doPost(artigo, texto, escrito) {
    const meu = e => e.closest('article') === artigo
    const todos = seletor => [...artigo.querySelectorAll(seletor)].filter(meu)
    // Dentro de um post citado, a mídia e o link são do outro. No X novo ele é um article dentro do article.
    const citado = artigo.querySelector('article') || todos('[data-testid="quoteTweet"],div[role="link"][tabindex]').find(e => e.querySelector('[dir="auto"][lang],[data-testid="tweetText"]'))
    const fora = e => !citado?.contains(e)
    const fotos = [...new Set(todos('img[src*="pbs.twimg.com/media/"]').filter(fora).map(i => i.src))]
    const videos = todos('video').filter(fora)
    // No X o GIF também é um vídeo por dentro. O endereço mostra a diferença.
    const eGif = v => /tweet_video(?:_thumb)?\//.test([v.currentSrc, v.src, v.poster, v.querySelector('source')?.src].join(' '))
    const gif = videos.length > 0 && videos.every(eGif)
    const video = (videos.length > 0 || todos('[data-testid="videoPlayer"]').some(fora)) && !gif
    const tela = videos.find(v => !eGif(v))
    const cartao = todos('[data-testid="card.wrapper"]').find(fora)
    const ancoras = todos('a[href]').filter(a => fora(a) && (/^https?:\/\/t\.co\//.test(a.href) || (!/(^|\.)(x|twitter)\.com$/.test(a.hostname) && /^https?:$/.test(a.protocol))))
    const links = [...new Set([...ancoras.map(a => (a.textContent.match(URLS) || [/^https?:\/\/t\.co\//.test(a.href) ? '' : a.href])[0]), ...(cartao ? cartao.textContent.match(URLS) || [] : [])].filter(Boolean).map(dominio))]
    const base = doTexto(texto)
    const juntos = [...new Set([...(base.links || []), ...links])].filter(l => l !== 't.co')
    // O aviso do X fica fora do texto que a pessoa escreveu.
    const resto = [texto, citado?.innerText].filter(Boolean).reduce((tudo, parte) => tudo.split(parte).join(' '), artigo.innerText).slice(0, 6000)
    const marcas = MARCAS.filter(([, r]) => r.test(resto)).map(([nome]) => nome)
    const extras = {
      links: juntos, youtube: juntos.some(l => YOUTUBE.test(l)), link: juntos.length > 0 || ancoras.length > 0,
      cartao: cartao ? escrito(cartao).replace(/\s+/g, ' ').trim().slice(0, 160) : '',
      fotos: fotos.length, gif, video, segundos_de_video: Number.isFinite(tela?.duration) ? Math.round(tela.duration) : 0,
      descricao_das_fotos: todos('img[src*="pbs.twimg.com/media/"]').filter(fora).map(i => i.alt).filter(a => a && !/^(image|imagem)$/i.test(a)).map(a => a.slice(0, 200)),
      enquete: todos('[data-testid="cardPoll"],[role="radiogroup"]').some(fora),
      citando: citado ? escrito(citado).replace(/\s+/g, ' ').trim().slice(0, 300) : '', marcas
    }
    const imagens = [...fotos, ...(video && /^https:\/\/pbs\.twimg\.com\//.test(tela?.poster || '') ? [tela.poster] : [])].filter(u => u.startsWith('https://pbs.twimg.com/')).slice(0, 4)
    return { midia: video ? 'video' : gif ? 'gif' : fotos.length || todos('[data-testid="tweetPhoto"]').some(fora) ? 'imagem' : '', imagens, pecas: { ...base, ...Object.fromEntries(Object.entries(extras).filter(([, v]) => Array.isArray(v) ? v.length : v)) } }
  }

  // Só o que está escrito no código público do X. O que não está lá é dito que não está.
  function fatos(pecas = {}, regras) {
    const f = []
    if (pecas.links || pecas.link) f.push('Link: existe peso positivo para a chance de abrirem o link, e não há peso negativo publicado para ter link. Endereço marcado como perigoso some para quem não segue. Link que tira a pessoa antes de ler ou responder é perda de leitura, não punição.')
    if (pecas.youtube) f.push('YouTube: no X isso é um link, não um vídeo. Não conta nos sinais de vídeo.')
    if (pecas.gif) f.push('GIF: não trate como vídeo longo; ninguém continua assistindo.')
    if (pecas.hashtags) f.push('Hashtag: não há peso publicado para hashtag. Julgue se ajuda a entender ou só suja o texto.')
    if (pecas.marcacoes?.length > 2) f.push('Marcações: existe rótulo para marcação repetida em massa.')
    if (pecas.pede_engajamento) f.push('Pedido de engajamento: não há peso que premie o pedido. Existe rótulo de conta que força engajamento.')
    if (pecas.palavroes) f.push('Palavrão: não há peso publicado contra palavrão. O rótulo que limita é o de insulto a alguém. Palavrão como tempero é estilo; só cobre se atrapalhar.')
    if (pecas.enquete) f.push('Enquete: não há peso próprio publicado para voto.')
    if (pecas.citando) f.push('Citação: separe o que é mérito do post citado do que a pessoa acrescentou.')
    if (pecas.marcas) f.push('O X marcou este post na tela: ' + pecas.marcas.join(', ') + '. Isso pode explicar alcance baixo mais do que o texto. Diga isso primeiro.')
    if (regras?.fora) f.push('Para quem não segue a conta, a nota é multiplicada por ' + regras.fora + '.')
    if (regras?.repetido) f.push('Vários posts seguidos da mesma conta na mesma tela perdem força: o segundo vale perto de ' + Math.round(100 * ((1 - regras.piso) * regras.repetido + regras.piso)) + '%.')
    return f
  }

  globalThis.pecasX = { doTexto, doPost, fatos }
})()
