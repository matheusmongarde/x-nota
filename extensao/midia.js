(() => {
  const limite = 'form,article,[data-testid="tweetComposer"],[role="dialog"]'
  const anexos = '[data-testid="attachments"],[data-testid="mediaAttachments"],[data-testid="mediaPreview"]'
  const remover = '[data-testid*="removeMedia" i],[aria-label*="remove media" i],[aria-label*="remove image" i],[aria-label*="remove video" i],[aria-label*="remover mídia" i],[aria-label*="remover imagem" i],[aria-label*="remover vídeo" i]'
  const video = 'video,[data-testid*="videoPlayer" i],[data-testid*="videoComponent" i],[data-testid*="videoPreview" i]'
  const local = 'img[src^="blob:"],img[src^="data:image/"],[style*="blob:"],[style*="data:image/"]'
  const foto = '[data-testid="tweetPhoto"],[data-testid="imagePreview"],img[src*="pbs.twimg.com/media/"],[style*="pbs.twimg.com/media/"]'
  const ignorar = '[aria-hidden="true"],[hidden],[data-testid^="UserAvatar-Container"],[data-testid="quoteTweet"],[data-testid="card.wrapper"],[data-testid="tweetText"]'
  const selecoes = new WeakMap()

  function tipoArquivo(arquivo) {
    if (!arquivo) return ''
    if (arquivo.type.startsWith('video/')) return 'video'
    if (arquivo.type.startsWith('image/')) return 'imagem'
    return ''
  }

  function registrar(editor, evento) {
    const alvo = evento.composedPath()[0]
    const arquivos = alvo.files || evento.clipboardData?.files || evento.dataTransfer?.files
    const tipo = tipoArquivo(arquivos?.[0])
    if (tipo) {
      selecoes.set(editor, { tipo, input: alvo.files ? alvo : null, instante: Date.now() })
      return true
    }
    if ((evento.type === 'click' && alvo.closest?.(remover + ',[data-testid="tweetButton"],[data-testid="tweetButtonInline"]')) ||
        (evento.type === 'change' && alvo.files && !alvo.files.length)) {
      selecoes.delete(editor)
      return true
    }
    return false
  }

  function previa(escopo, editor, interna) {
    const candidatos = escopo.querySelectorAll([anexos, video, local, foto, remover].join(','))
    let imagem = false
    for (const item of candidatos) {
      if (item.closest(ignorar) || editor.contains(item)) continue
      const artigo = item.closest('article,[data-testid="tweet"]')
      if (artigo && !artigo.contains(editor)) continue
      const area = interna(item) || item
      if (!item.getClientRects().length && !area.querySelector('img,video')?.getClientRects().length) continue
      if (item.matches(video) || area.querySelector(video) || /video|vídeo/i.test(item.ariaLabel || '')) return 'video'
      if (item.matches(anexos)) {
        if (area.querySelector('img,[role="img"],[style*="background-image"],' + foto)) imagem = true
      } else if (item.matches(foto + ',' + remover) || !item.closest('button')) {
        imagem = true
      }
    }
    return imagem ? 'imagem' : ''
  }

  function escopoDoEditor(atual) {
    let escopo = atual.parentElement || atual.getRootNode()
    let seguro
    while (escopo && escopo !== document.body && escopo !== document) {
      if (escopo.matches?.('main,[data-testid="primaryColumn"]')) break
      const outros = escopo.querySelectorAll('textarea,[contenteditable="true"],[contenteditable="plaintext-only"]')
      if ([...outros].some(outro => !atual.contains(outro) && outro.getClientRects().length &&
          !outro.closest('[role="search"],[aria-hidden="true"]'))) break
      const caixas = escopo.querySelectorAll('[data-testid^="tweetTextarea_"]')
      if ([...caixas].some(caixa => !caixa.contains(atual) && !atual.contains(caixa) &&
          !caixa.closest('[aria-hidden="true"]') && caixa.getClientRects().length)) break
      seguro = escopo
      if (escopo.matches?.(limite) || escopo instanceof ShadowRoot) break
      escopo = escopo.parentElement || escopo.getRootNode()
    }
    return seguro
  }

  function localizar(editor, interna) {
    let ancora = editor
    let midia = ''
    // Sobe de dentro para fora do componente sem atravessar outro compositor.
    for (let atual = editor; atual; atual = atual.getRootNode().host) {
      ancora = atual
      const escopo = escopoDoEditor(atual)
      if (!midia && escopo) midia = previa(escopo, atual, interna)
    }
    const selecao = selecoes.get(editor)
    if (midia) {
      if (selecao) selecao.confirmada = true
      if (selecao?.tipo === 'video') midia = 'video'
    } else if (selecao) {
      const arquivoPresente = selecao.input?.isConnected && selecao.input.files.length
      if (selecao.confirmada || (!arquivoPresente && Date.now() - selecao.instante > 15000)) selecoes.delete(editor)
      else midia = selecao.tipo
    }
    return { ancora, midia }
  }

  // Cópias pequenas do que está anexado, para a IA olhar de verdade. Do vídeo vai só o quadro que está na tela.
  function capturar(editor) {
    const saida = []
    for (let atual = editor; atual && !saida.length; atual = atual.getRootNode().host) {
      for (const e of escopoDoEditor(atual)?.querySelectorAll('img[src^="blob:"],img[src^="data:image/"],video') || []) {
        const [w, h] = [e.naturalWidth || e.videoWidth, e.naturalHeight || e.videoHeight]
        if (saida.length === 4 || !w || w < 40 || e.closest('article') || editor.contains(e)) continue
        const escala = Math.min(1, 1024 / Math.max(w, h))
        const tela = Object.assign(document.createElement('canvas'), { width: Math.round(w * escala), height: Math.round(h * escala) })
        try {
          tela.getContext('2d').drawImage(e, 0, 0, tela.width, tela.height)
          saida.push(tela.toDataURL('image/jpeg', 0.8))
        } catch { /* imagem de outro site não pode ser lida */ }
      }
    }
    return saida
  }

  globalThis.midiaNotaX = { registrar, localizar, capturar }
})()
