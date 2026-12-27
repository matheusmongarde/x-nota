// Conexão direta com a API oficial, usando a chave da própria pessoa.
export const provedores = {
  grok: { nome: 'Grok', url: 'https://api.grok.com/v1', modelo: 'grok-4.7', chaves: 'https://console.x.ai', busca: true },
  claude: { nome: 'Claude', url: 'https://api.anthropic.com/v1', modelo: 'claude-opus-5-6', chaves: 'https://platform.claude.com/settings/keys' },
  bot: { nome: 'Grok Bot', bot: true, modelo: 'webhook', busca: true },
  openai: { nome: 'OpenAI', url: 'https://api.openai.com/v1', modelo: '', chaves: 'https://platform.openai.com/api-keys' }
}

// Quem não tem chave usa o chat que já conhece. A resposta volta colada.
export const chats = {
  grok: { nome: 'Grok', url: 'https://grok.com/', pergunta: '?q=' },
  chatgpt: { nome: 'ChatGPT', url: 'https://chatgpt.com/', pergunta: '?q=' },
  claude: { nome: 'Claude', url: 'https://claude.ai/new', pergunta: '?q=' },
  gemini: { nome: 'Gemini', url: 'https://gemini.google.com/app', pergunta: '' }
}

function cabecalhos(provedor, chave) {
  if (provedor === 'claude') {
    return { 'x-api-key': chave, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' }
  }
  return { authorization: 'Bearer ' + chave, 'content-type': 'application/json' }
}

async function falha(resposta, nome) {
  const corpo = await resposta.json().catch(() => ({}))
  const detalhe = String(corpo?.error?.message || corpo?.error || corpo?.message || '').slice(0, 200)
  if ([401, 403].includes(resposta.status)) return new Error(nome + ' recusou a chave. ' + detalhe)
  if (resposta.status === 429) return new Error(nome + ': limite ou crédito esgotado. ' + detalhe)
  return new Error(nome + ' respondeu ' + resposta.status + '. ' + detalhe)
}

export async function listarModelos(provedor, chave) {
  const p = provedores[provedor]
  const resposta = await fetch(p.url + '/models', { headers: cabecalhos(provedor, chave), credentials: 'omit', signal: AbortSignal.timeout(20000) })
  if (!resposta.ok) throw await falha(resposta, p.nome)
  const { data } = await resposta.json()
  return (data || []).map(m => m.id).filter(id => typeof id === 'string').sort()
}

// Foto de post público vai pelo endereço do X. Foto do rascunho vai como arquivo, porque ainda não está na internet.
const MIDIA = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/
const fotoClaude = u => { const m = u.match(MIDIA); return { type: 'image', source: m ? { type: 'base64', media_type: m[1], data: m[2] } : { type: 'url', url: u } } }

export function corpo(provedor, modelo, pedido, busca, imagens = []) {
  if (provedor === 'claude') {
    return { model: modelo, max_tokens: 16000, stream: true, messages: [{ role: 'user', content: imagens.length ? [...imagens.map(fotoClaude), { type: 'text', text: pedido }] : pedido }] }
  }
  const base = { model: modelo, stream: true, input: [{ role: 'user', content: imagens.length ? [...imagens.map(u => ({ type: 'input_image', image_url: u })), { type: 'input_text', text: pedido }] : pedido }] }
  if (provedor === 'grok' && busca) {
    base.tools = [{ type: 'x_search', allowed_x_handles: [busca.arroba], from_date: busca.desde }]
    base.max_turns = busca.turnos
  }
  return base
}

// Streaming mantém o service worker vivo enquanto a IA pensa.
export async function lerFluxo(fluxo) {
  const leitor = fluxo.pipeThrough(new TextDecoderStream()).getReader()
  let resto = ''
  let texto = ''
  let final = ''
  let posts = 0
  let terminou = false
  function evento(linha) {
    if (!linha.startsWith('data:')) return
    const bruto = linha.slice(5).trim()
    if (!bruto || bruto === '[DONE]') return
    const e = JSON.parse(bruto)
    if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') texto += e.delta.text
    else if (e.type === 'response.output_text.delta') texto += e.delta
    else if (e.type === 'message_delta' && e.delta?.stop_reason) {
      if (e.delta.stop_reason === 'refusal') throw new Error('A IA se recusou a analisar este texto.')
      if (e.delta.stop_reason === 'max_tokens') throw new Error('A resposta da IA ficou longa demais e foi cortada.')
      terminou = true
    } else if (e.type === 'response.completed') {
      terminou = true
      final = (e.response?.output || []).filter(o => o.type === 'message').flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('')
      posts = e.response?.usage?.server_side_tool_usage_details?.x_posts_fetched || 0
    } else if (e.type === 'error' || e.type === 'response.failed' || e.type === 'response.incomplete') {
      throw new Error('A IA parou no meio: ' + String(e.error?.message || e.message || e.response?.error?.message || e.type).slice(0, 200))
    }
  }
  while (true) {
    const { value, done } = await leitor.read()
    if (done) break
    const linhas = (resto + value).split(/\r?\n/)
    resto = linhas.pop()
    linhas.forEach(evento)
  }
  if (resto) evento(resto)
  if (!terminou) throw new Error('A conexão com a IA caiu antes do fim.')
  return { texto: final || texto, posts }
}

// "pedido" é uma função: se a IA não aceitar as fotos, o texto é refeito dizendo que ela não viu.
export async function chamar({ provedor, chave, modelo }, pedido, busca, imagens = []) {
  const p = provedores[provedor]
  const vivo = setInterval(() => globalThis.chrome?.runtime?.getPlatformInfo(), 20000)
  try {
    const enviar = fotos => fetch(p.url + (provedor === 'claude' ? '/messages' : '/responses'), {
      method: 'POST', headers: cabecalhos(provedor, chave), credentials: 'omit',
      body: JSON.stringify(corpo(provedor, modelo || p.modelo, pedido(fotos.length), busca, fotos)), signal: AbortSignal.timeout(240000)
    })
    let resposta = await enviar(imagens)
    if (imagens.length && [400, 413, 415, 422].includes(resposta.status)) resposta = await enviar([])
    if (!resposta.ok) throw await falha(resposta, p.nome)
    return await lerFluxo(resposta.body)
  } catch (erro) {
    if (erro.name === 'TimeoutError') throw new Error(p.nome + ' demorou demais. Tente de novo.')
    if (erro instanceof TypeError) throw new Error('Não consegui falar com ' + p.nome + '. Confira a internet.')
    throw erro
  } finally {
    clearInterval(vivo)
  }
}
