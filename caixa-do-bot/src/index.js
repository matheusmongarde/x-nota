import { DurableObject } from 'cloudflare:workers'

// Caixa postal: guarda uma resposta por no máximo 10 minutos e apaga assim que ela é lida.
// O rascunho não passa por aqui. Ele vai direto da extensão para o webhook do bot.
const VALIDADE = 10 * 60 * 1000
const LIMITE = 64 * 1024
const responder = (corpo, status = 200) => new Response(corpo === null ? null : JSON.stringify(corpo), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
})
const aleatorio = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('')

async function igual(a, b) {
  const resumo = texto => crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))
  const [x, y] = await Promise.all([resumo(a), resumo(b)])
  return crypto.subtle.timingSafeEqual(x, y)
}

export class Pedido extends DurableObject {
  async abrir(chave) {
    await this.ctx.storage.put('chave', chave)
    await this.ctx.storage.setAlarm(Date.now() + VALIDADE)
  }
  async entregar(chave, texto) {
    const certa = await this.ctx.storage.get('chave')
    if (!certa || !await igual(certa, chave)) return 404
    if (await this.ctx.storage.get('texto') !== undefined) return 409
    await this.ctx.storage.put('texto', texto)
    return 200
  }
  async ler() {
    if (!await this.ctx.storage.get('chave')) return { status: 404 }
    const texto = await this.ctx.storage.get('texto')
    if (texto === undefined) return { status: 202 }
    await this.alarm()
    return { status: 200, texto }
  }
  async alarm() {
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }
}

export default {
  async fetch(pedido, env) {
    if (!env.SENHA || env.SENHA.length < 20) return responder({ erro: 'Configure a SENHA com pelo menos 20 caracteres.' }, 500)
    const { pathname, origin } = new URL(pedido.url)
    const caixa = id => env.PEDIDOS.get(env.PEDIDOS.idFromName(id))

    // O bot só recebe este endereço, que vale para uma entrega.
    const entrega = pathname.match(/^\/entrega\/([a-f0-9]{48})\/([a-f0-9]{48})$/)
    if (entrega && pedido.method === 'POST') {
      if (Number(pedido.headers.get('content-length')) > LIMITE) return responder({ erro: 'Resposta grande demais.' }, 413)
      const texto = await pedido.text()
      if (!texto.trim() || texto.length > LIMITE) return responder({ erro: 'Resposta vazia ou grande demais.' }, 400)
      const status = await caixa(entrega[1]).entregar(entrega[2], texto)
      return responder(status === 200 ? { ok: true } : { erro: status === 409 ? 'Já entregue.' : 'Pedido vencido.' }, status)
    }

    const senha = (pedido.headers.get('authorization') || '').replace(/^Bearer /, '')
    if (!await igual(senha, env.SENHA)) return responder({ erro: 'Senha errada.' }, 401)
    if (pathname === '/pedido' && pedido.method === 'POST') {
      const id = aleatorio()
      const chave = aleatorio()
      await caixa(id).abrir(chave)
      return responder({ id, entregar_em: origin + '/entrega/' + id + '/' + chave })
    }
    const leitura = pathname.match(/^\/resposta\/([a-f0-9]{48})$/)
    if (leitura && pedido.method === 'GET') {
      const { status, texto } = await caixa(leitura[1]).ler()
      return status === 200 ? responder({ texto }) : responder(status === 202 ? { esperando: true } : { erro: 'Pedido vencido.' }, status)
    }
    return responder({ erro: 'Não existe.' }, 404)
  }
}
