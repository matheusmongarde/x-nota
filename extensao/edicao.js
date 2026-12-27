(() => {
  function ler(editor) {
    if (editor.matches('textarea')) return editor.value
    const blocos = editor.querySelectorAll('[data-block="true"]')
    if (blocos.length) {
      return Array.from(blocos, bloco => bloco.textContent).join('\n')
    }
    const texto = (editor.innerText || '').replace(/[\u200b\ufeff]/g, '')
    if (texto.trim() === editor.getAttribute('aria-placeholder')) return ''
    if (/^(post your reply|what[’']s happening\??|poste sua resposta|publique sua resposta|o que está acontecendo\??)$/i.test(texto.trim())) return ''
    return texto
  }

  function selecionar(editor, somenteFim = false) {
    if (editor.matches('textarea')) {
      const fim = editor.value.length
      editor.setSelectionRange(somenteFim ? fim : 0, fim)
      return
    }
    const selecao = editor.getRootNode().getSelection?.() || window.getSelection()
    const intervalo = document.createRange()
    intervalo.selectNodeContents(editor)
    const blocos = editor.querySelectorAll('[data-block="true"]')
    if (blocos.length) {
      // O React deduplica seleções pelo nó e pelo deslocamento. O contêiner pode
      // continuar idêntico depois da primeira legenda, mesmo com outro conteúdo.
      const primeiro = blocos[0]
      const ultimo = blocos[blocos.length - 1]
      const inicio = document.createTreeWalker(primeiro, NodeFilter.SHOW_TEXT).firstChild()
      const fim = document.createTreeWalker(ultimo, NodeFilter.SHOW_TEXT).lastChild()
      if (inicio) intervalo.setStart(inicio, 0)
      if (fim) intervalo.setEnd(fim, fim.length)
    }
    if (somenteFim) intervalo.collapse(false)
    selecao.removeAllRanges()
    selecao.addRange(intervalo)
    // Editores controlados sincronizam a seleção antes de processar a colagem.
    document.dispatchEvent(new Event('selectionchange'))
  }

  function colar(editor, texto) {
    const dados = new DataTransfer()
    dados.setData('text/plain', texto)
    const evento = new ClipboardEvent('paste', {
      bubbles: true, composed: true, cancelable: true, clipboardData: dados
    })
    editor.dispatchEvent(evento)
  }

  const quadro = () => new Promise(resolve => requestAnimationFrame(resolve))

  async function substituir(editor, antes, depois, sinal) {
    if (!editor.isContentEditable && !editor.matches('textarea:enabled:not([readonly])')) return false
    const ativo = () => !sinal.aborted && editor.isConnected && editor.getRootNode().activeElement === editor
    editor.focus({ preventScroll: true })
    if (!ativo() || ler(editor) !== antes) return false
    if (antes) selecionar(editor)
    await quadro()
    if (!ativo() || ler(editor) !== antes) return false

    const draft = editor.querySelector('[data-block="true"]')
    if (draft && !depois) {
      editor.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Backspace', code: 'Backspace', keyCode: 8, which: 8,
        bubbles: true, composed: true, cancelable: true
      }))
    } else if (draft || editor.hasAttribute('data-lexical-editor')) {
      colar(editor, depois)
    } else if (editor.isContentEditable && editor.contentEditable !== 'plaintext-only' && depois.includes('\n')) {
      // Quebras explícitas evitam os blocos vazios extras criados pelo Chrome.
      const trecho = document.createElement('div')
      for (const [indice, linha] of depois.split('\n').entries()) {
        if (indice) trecho.append(document.createElement('br'))
        trecho.append(linha)
      }
      document.execCommand('insertHTML', false, trecho.innerHTML)
    } else {
      // Usa a edição nativa para que o navegador emita input e mantenha o histórico.
      document.execCommand(depois ? 'insertText' : 'delete', false, depois)
    }
    await quadro()
    await quadro()
    if (!editor.isConnected) return false
    const confirmado = ler(editor).replaceAll('\u00a0', ' ') === depois.replaceAll('\u00a0', ' ')
    if (ativo() && confirmado && depois) selecionar(editor, true)
    return confirmado
  }

  globalThis.edicaoNotaX = { ler, substituir }
})()
