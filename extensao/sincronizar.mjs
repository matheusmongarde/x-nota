const REPO = 'xai-org/x-algorithm'
const PESOS = ['vm-ranker/params.rs', 'home-mixer/params/param.rs']
const FORMULA = 'xai-value-model/scoring.rs'

const semComentarios = fonte => fonte.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
const camel = nome => nome.split('_').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('')

// O código Rust é lido como texto e nunca executado. Os sinais saem da própria fórmula,
// então um sinal criado ou removido pelo X aparece sem precisar mudar esta extensão.
export function extrairPesos(fontePesos, fonteFormula) {
  const parametros = new Map()
  for (const [, nome, valor] of semComentarios(fontePesos).matchAll(/param!\(\s*(\w+),\s*f64,\s*"[^"]+",\s*(-?\d+(?:\.\d+)?(?:e-?\d+)?)\s*,?\s*\)/g)) {
    if (parametros.has(nome)) throw new Error('Parâmetro repetido: ' + nome)
    parametros.set(nome, Number(valor))
  }
  const corpo = semComentarios(fonteFormula).match(/pub fn weighted_terms\([\s\S]*?\n\}/)?.[0]
  if (!corpo) throw new Error('A fórmula mudou de lugar no repositório')
  const sinais = [...corpo.matchAll(/\(\s*"(\w+)"\s*,/g)].map(item => item[1])
  const pesos = {}
  const semPeso = []
  for (const sinal of sinais) {
    const nome = [camel(sinal) + 'Weight', 'Cont' + camel(sinal) + 'Weight'].find(n => parametros.has(n))
    if (!nome) { semPeso.push(sinal); continue }
    const valor = parametros.get(nome)
    if (!Number.isFinite(valor) || Math.abs(valor) > 100000) throw new Error('Peso inválido em ' + nome)
    pesos[sinal] = valor
  }
  // Sem as ações básicas não dá para confiar na leitura: melhor ficar na versão anterior.
  for (const [sinal, sentido] of [['favorite', 1], ['reply', 1], ['report', -1], ['not_interested', -1]]) {
    if (!(sinal in pesos) || pesos[sinal] * sentido < 0) throw new Error('Leitura incompatível em ' + sinal)
  }
  if (semPeso.length > sinais.length / 3) throw new Error('Muitos sinais sem peso')
  return { pesos, semPeso }
}

// Regras fora da soma: quanto vale para quem não segue e quanto cai com posts seguidos da mesma conta.
// Se o X tirar alguma daqui, ela só some. A conta principal continua.
export function extrairRegras(fonte) {
  const ler = nome => {
    const achado = semComentarios(fonte).match(new RegExp('param!\\(\\s*' + nome + ',\\s*f64,\\s*"[^"]+",\\s*(\\d+(?:\\.\\d+)?)\\s*,?\\s*\\)'))
    const valor = achado && Number(achado[1])
    return valor > 0 && valor <= 1 ? valor : null
  }
  const regras = { fora: ler('OonWeightFactor'), repetido: ler('AuthorDiversityDecay'), piso: ler('AuthorDiversityFloor') }
  if (regras.piso === null) regras.repetido = null
  return Object.fromEntries(Object.entries(regras).filter(([, v]) => v !== null))
}

export async function assinar(fonteFormula) {
  const codigo = semComentarios(fonteFormula).split('#[cfg(test)]')[0].replace(/\s+/g, '')
  const resumo = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codigo))
  return Array.from(new Uint8Array(resumo).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('')
}

export function comparar(antes, depois) {
  const mudancas = []
  for (const sinal of new Set([...Object.keys(antes.pesos), ...Object.keys(depois.pesos)])) {
    const de = antes.pesos[sinal]
    const para = depois.pesos[sinal]
    if (de === para) continue
    mudancas.push({ sinal, de: de ?? null, para: para ?? null, tipo: de === undefined ? 'novo' : para === undefined ? 'removido' : 'peso' })
  }
  for (const regra of new Set([...Object.keys(antes.regras || {}), ...Object.keys(depois.regras || {})])) {
    const [de, para] = [antes.regras?.[regra] ?? null, depois.regras?.[regra] ?? null]
    if (antes.regras && de !== para) mudancas.push({ sinal: 'regra:' + regra, de, para, tipo: 'regra' })
  }
  return { mudancas, formulaMudou: Boolean(antes.formula && antes.formula !== depois.formula) }
}

async function baixar(url) {
  const resposta = await fetch(url, {
    credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000)
  })
  if (resposta.status === 404) throw new Error('Arquivo não está mais no repositório: ' + new URL(url).pathname)
  if (!resposta.ok) throw new Error('GitHub respondeu ' + resposta.status)
  return resposta
}
const arquivo = async (sha, caminho) => (await baixar('https://raw.githubusercontent.com/' + REPO + '/' + sha + '/' + caminho)).text()

export async function sincronizar(base) {
  const { sha, commit } = await (await baixar('https://api.github.com/repos/' + REPO + '/commits/main')).json()
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Revisão inválida')
  if (sha === base.sha) return base
  const data = new Date(commit.committer.date).toISOString()
  if (data < base.data) throw new Error('Revisão anterior à atual')
  const formula = await arquivo(sha, FORMULA)
  let lido
  let falha
  for (const caminho of PESOS) {
    try {
      const pesos = await arquivo(sha, caminho)
      lido = { ...extrairPesos(pesos, formula), regras: extrairRegras(pesos), fonte: caminho }
      break
    } catch (erro) { falha = erro }
  }
  if (!lido) throw falha
  return { sha, data, fonte: lido.fonte, formula: await assinar(formula), pesos: lido.pesos, semPeso: lido.semPeso, regras: lido.regras }
}

// Material para a IA da pessoa explicar o que mudou.
export async function material(sha) {
  const [formula, leia] = await Promise.all([arquivo(sha, FORMULA), arquivo(sha, 'README.md')])
  const novidades = leia.match(/## Notable Updates[\s\S]*?(?=\n## )/)?.[0] || ''
  const termos = semComentarios(formula).match(/pub fn weighted_terms\([\s\S]*?\n\}/)?.[0] || ''
  return { novidades: novidades.slice(0, 6000), formula: termos.slice(0, 9000) }
}
