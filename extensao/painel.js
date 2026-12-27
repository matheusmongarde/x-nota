(() => {
  // Céu azul e vidro claro. O painel no X e a janela da extensão usam as mesmas cores e peças.
  const cores = {
    claro: `--tinta:#0b2033;--suave:#3d566b;--azul:#0b5fb0;--ruim:#a8321c;--linha:rgb(11 60 105/.13);--toque:rgb(255 255 255/.5);--poco:rgb(11 80 140/.13);
      --vidro:rgb(247 252 255/.76);--placa:rgb(255 255 255/.72);--polegar:#fff;--brilho:rgb(255 255 255/.95);--ceu:linear-gradient(170deg,#d3eeff,#86cffd 48%,#46aef6);--forte:#0b69c7;color-scheme:light;`,
    escuro: `--tinta:#f0f8fe;--suave:#aec6d8;--azul:#93d3ff;--ruim:#ffb09f;--linha:rgb(180 220 250/.15);--toque:rgb(170 220 255/.13);--poco:rgb(150 205 250/.15);
      --vidro:rgb(9 32 52/.74);--placa:rgb(150 205 250/.1);--polegar:rgb(160 212 250/.26);--brilho:rgb(200 235 255/.28);--ceu:linear-gradient(170deg,#1a639c,#0e4069 52%,#0a2c4a);--forte:#0b69c7;color-scheme:dark;`
  }
  const comum = `
    .xn {${cores.claro}color:var(--tinta);overflow-wrap:anywhere}
    .xn [hidden] {display:none!important} .xn,.xn * {box-sizing:border-box} .xn p {margin:0;text-wrap:pretty}
    .xn ::selection {background:#0b69c7;color:#fff}
    .xn svg.i {width:20px;height:20px;fill:currentColor;flex-shrink:0} .xn svg.i.fio {fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
    .xn button {background:none;border:0;padding:0 16px;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer;border-radius:99px;min-height:36px;
      display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background .2s,transform .25s cubic-bezier(.32,.72,0,1)}
    .xn button:hover {background:var(--toque)} .xn button:active {transform:scale(.96);transition-duration:.08s} .xn button:disabled {cursor:default;opacity:.6}
    .xn :focus-visible {outline:2px solid var(--azul);outline-offset:2px}
    .xn .forte {background:var(--forte);color:#fff;box-shadow:0 3px 10px rgb(6 70 130/.24)} .xn .forte:hover {background:#0a5fb5}
    .xn .link {color:var(--azul)} .xn .suave {color:var(--suave);font-size:13px} .xn .erro {color:var(--ruim);font-size:14px}
    .xn .mascote {display:block;color:#1da2fb;filter:drop-shadow(0 5px 9px rgb(4 62 115/.26))}
    .xn .olhos {transform-box:fill-box;transform-origin:center;transition:transform .25s cubic-bezier(.32,.72,0,1)}
    .xn .pisca {transform-box:fill-box;transform-origin:center;animation:pisca 5.2s infinite}
    @keyframes pisca {0%,95%,100% {transform:none} 97.5% {transform:scaleY(.08)}}

    .xn .segmento {position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:3px;border-radius:99px;background:var(--poco)}
    .xn .segmento i {position:absolute;top:3px;bottom:3px;left:3px;width:calc((100% - 6px)/var(--n));border-radius:99px;background:var(--polegar);box-shadow:0 2px 7px rgb(5 50 95/.18)}
    .xn .segmento button {position:relative;min-width:0;min-height:33px;padding:0 8px;font-size:13px;color:var(--suave)} .xn .segmento button:hover {background:none;color:var(--tinta)}
    .xn .segmento [aria-pressed=true] {color:var(--tinta)} .xn .segmento button>span:first-child {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .xn .valor {font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--azul)} .xn .valor.menos {color:var(--ruim)}

    .xn .capsulas {display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}
    .xn .capsulas>* {flex-direction:column;display:flex;align-items:center;gap:8px;padding:0;border-radius:18px;font-size:12px;font-weight:500;color:var(--suave);white-space:nowrap}
    .xn .capsulas button:hover {background:none;color:var(--tinta)} .xn .capsulas [aria-pressed=true] {color:var(--tinta);font-weight:700}
    .xn .poco {position:relative;width:44px;max-width:88%;height:108px;border-radius:17px;overflow:hidden;background:var(--poco);transition:box-shadow .25s}
    .xn [aria-pressed=true] .poco {box-shadow:0 0 0 3px var(--placa),0 6px 16px rgb(5 60 110/.24)}
    .xn .poco i {position:absolute;inset:auto 0 0;height:var(--h);background:linear-gradient(180deg,#6cc8ff,#1d93ee)} .xn .poco.mal i {background:linear-gradient(180deg,#ffb39f,#f5765c)}
    .xn .poco::after {content:"";position:absolute;left:50%;top:50%;width:14px;height:2.5px;margin:-1px 0 0 -7px;border-radius:2px;background:var(--tinta);opacity:.42} .xn .poco.seco::after {display:none}
    .xn .poco svg {position:absolute;left:50%;bottom:11px;margin-left:-10px;color:#062b4a} .xn.escuro .poco svg {color:#fff}
    @media (prefers-reduced-motion:reduce) {.xn *,.xn *::before,.xn *::after {animation:none!important;transition:none!important}}
    @media (prefers-reduced-transparency:reduce) {.xn {--vidro:#eef8ff} .xn.escuro {--vidro:#0c2a42}}`

  const estilo = `
    :host {display:block;min-width:0;width:100%;margin:10px 0 12px;box-sizing:border-box}
    section.escuro {${cores.escuro}}
    section {position:relative;isolation:isolate;border-radius:28px;overflow:clip;cursor:default;text-align:center;padding:7px;container-type:inline-size;background:var(--ceu);
      font:15px/1.42 TwitterChirp,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
    section::before {content:"";position:absolute;z-index:-1;width:340px;height:340px;border-radius:50%;right:-90px;top:-150px;background:rgb(255 255 255/.2)}
    section::after {content:"";position:absolute;z-index:-1;width:260px;height:260px;border-radius:50%;left:-110px;bottom:-130px;background:rgb(255 255 255/.14)}
    .vidro {position:relative;border-radius:21px;background:var(--vidro);-webkit-backdrop-filter:blur(18px) saturate(1.15);backdrop-filter:blur(18px) saturate(1.15);box-shadow:inset 0 1px 0 var(--brilho),0 6px 18px rgb(4 62 115/.13)}
    .espia {width:88px;height:88px;margin:5px auto -27px} .lado {position:absolute;left:9px;bottom:5px;width:54px;height:54px} .lado+.vidro {margin-left:50px}
    .icone {padding:0!important;width:36px}
    .faixa {display:flex;align-items:center;gap:10px;padding:10px 10px 10px 18px;text-align:left}
    .faixa .meio {flex:1;min-width:0} .faixa strong {display:block;font-weight:700} .faixa .suave {display:block}
    .acoes {display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:center;flex-shrink:0}
    .bloco {padding:16px 18px;display:grid;gap:12px} .bloco h4 {margin:4px 0 -4px;font-size:15px}
    .veredito .porrada {font-size:21px;line-height:1.2;letter-spacing:-.02em;text-wrap:balance} .ideia .texto {font-size:15.5px;max-height:11.2em} .motivo a {color:inherit;font-weight:700}
    .palavra {display:inline-block} .texto mark {background:rgb(29 162 251/.2);color:inherit;border-radius:6px;padding:0 3px} .rodape .conta {align-self:center;font-variant-numeric:tabular-nums;padding:0 8px} .porque {padding:0 10px;font-size:13.5px;color:var(--suave)} .deslize {display:grid;gap:9px}
    .avisos {margin:-4px 0 0;padding:0 18px 13px;list-style:none;display:grid;gap:4px;text-align:left;font-size:14px;color:var(--suave)}

    .veredito {position:relative;padding:24px 26px 6px;display:grid;justify-items:center;gap:7px}
    .veredito>.icone {position:absolute;top:8px;right:8px;color:var(--suave)}
    .veredito h3 {margin:0;font-size:36px;line-height:1.05;font-weight:700;letter-spacing:-.03em}
    .regua {width:min(300px,100%);margin:9px 0 5px;display:grid;gap:9px}
    .trilho {position:relative;height:12px;margin:0 6px;border-radius:12px;background:linear-gradient(90deg,#ff9c87,#ffdccf 32%,#d6eeff 55%,#2c9cf2);box-shadow:inset 0 1px 2px rgb(5 50 95/.16)}
    .trilho i {position:absolute;top:50%;left:var(--em);width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:#fff;box-shadow:0 3px 9px rgb(5 50 95/.32)}
    .resumo {max-width:44ch} .escala {font-variant-numeric:tabular-nums}
    .sinais {padding:16px 12px 0} .motivo {padding:14px 26px 20px;min-height:72px;font-size:14.5px;color:var(--suave)} .motivo strong {display:block;color:var(--tinta);font-size:15px}

    .caixa {padding:6px 14px 14px;display:grid;gap:10px} .caixa h4 {margin:0;font-size:17px;letter-spacing:-.01em} .caixa>.forte {justify-self:center;min-height:42px;padding:0 22px;font-size:15px}
    .xn .defeitos .licao:not(.fora)>strong {color:inherit}
    .correcao {display:grid;gap:7px} .correcao del {color:var(--suave);text-decoration-color:var(--ruim);max-height:5.6em;overflow:auto;scrollbar-width:thin;white-space:pre-wrap} .correcao ins {text-decoration:none;font-size:16px;white-space:pre-wrap} .correcao button {justify-self:end;margin:-2px -8px -6px 0;color:var(--azul)}
    .caixa.solta {padding:0} .licao strong {color:var(--azul)} .licao.fora strong {color:var(--suave)} .feita {justify-self:end;display:inline-flex;align-items:center;gap:5px;color:var(--azul);font-weight:600;font-size:14px} .dupla {display:flex;flex-wrap:wrap;justify-content:end} .dupla button {margin:0} .usa {padding:0 22px 4px;font-size:13.5px;color:var(--suave)}
    .defeitos {margin:0;padding:0;list-style:none;display:grid;gap:8px;text-align:left} .defeitos li {display:grid;gap:3px;padding:13px 16px;border-radius:18px;background:var(--placa);font-size:14.5px} .defeitos strong {color:var(--ruim)} .bons strong {color:var(--azul)}
    .outra {display:flex;justify-content:center;align-items:center;gap:6px;padding:0 14px 16px;font-size:13.5px;color:var(--suave)} .com {all:unset;cursor:pointer;color:var(--azul);font-size:13.5px;font-weight:600;max-width:150px} .com:focus-visible {outline:2px solid var(--azul);border-radius:6px} .com option {background:Canvas;color:CanvasText}
    .versoes {padding:0 14px 14px;display:grid;gap:11px}
    .post {display:grid;grid-template-columns:38px 1fr;gap:11px;text-align:left;padding:14px 16px;border-radius:18px;background:var(--placa)} .post.sem {grid-template-columns:1fr}
    .post img {width:38px;height:38px;border-radius:50%;object-fit:cover}
    .texto {font-size:17px;line-height:1.38;white-space:pre-wrap;max-height:15em;overflow:auto;user-select:text;cursor:text;scrollbar-width:thin;padding-top:6px}
    .rodape {display:flex;justify-content:center;gap:4px}

    .leitura {position:relative;font-size:16px;line-height:1.45;white-space:nowrap;overflow:hidden;color:color-mix(in srgb,var(--tinta) 34%,transparent);-webkit-mask:linear-gradient(90deg,#000 86%,transparent);mask:linear-gradient(90deg,#000 86%,transparent)}
    .leitura::before {content:attr(data-texto);position:absolute;inset:0;overflow:hidden;color:var(--tinta);-webkit-mask:linear-gradient(90deg,transparent,#000 35%,#000 65%,transparent) 0 0/45% 100% no-repeat;mask:linear-gradient(90deg,transparent,#000 35%,#000 65%,transparent) 0 0/45% 100% no-repeat;animation:passa 2.8s cubic-bezier(.45,.05,.55,.95) infinite}
    @keyframes passa {from {-webkit-mask-position:-85% 0;mask-position:-85% 0} to {-webkit-mask-position:185% 0;mask-position:185% 0}}
    .lendo .olhos {animation:olha 2.8s cubic-bezier(.45,.05,.55,.95) infinite}
    @keyframes olha {0% {transform:translateX(-7px)} 78% {transform:translateX(9px)} 100% {transform:translateX(-7px)}}
    .tempo {font-variant-numeric:tabular-nums}

    .taxas {display:grid;grid-template-columns:repeat(3,1fr);padding:12px 12px 0}
    .taxas div {display:grid;justify-items:center;gap:1px;font-size:12.5px;color:var(--suave)} .taxas b {font-size:32px;line-height:1.1;font-weight:600;letter-spacing:-.03em;color:var(--tinta);font-variant-numeric:tabular-nums}
    .taxas .sobe b {color:var(--azul)} .taxas .desce b {color:var(--ruim)}
    .taxas:has(>:nth-child(4)) {grid-template-columns:repeat(4,1fr)} .taxas:has(>:nth-child(4)) b {font-size:27px} .ideias {display:grid;gap:11px;margin-top:6px}
    .licoes {margin:0 auto;padding:0;list-style:none;display:grid;gap:8px;max-width:52ch}
    textarea {width:100%;min-height:80px;resize:vertical;border:0;border-radius:18px;padding:12px 15px;background:var(--placa);color:inherit;font:14px/1.4 inherit;font-family:inherit;caret-color:#0b69c7} textarea::placeholder {color:var(--suave);opacity:1}
    @media (prefers-reduced-motion:reduce) {.leitura::before {display:none}}
    @container (max-width:430px) {.faixa {flex-wrap:wrap;padding-left:14px} .faixa .meio {flex-basis:60%} .faixa .acoes {width:100%} .faixa.curta .acoes {width:auto} .veredito h3 {font-size:31px} .sinais {padding-inline:6px} .capsulas>* {font-size:10.5px!important} .lado+.vidro {margin-left:40px} .lado {width:44px;height:44px;left:5px}}`

  // Traços cheios, sem contorno fino. Os que começam com "~" são desenhados a linha.
  const tracos = {
    responder: 'M12 3.2c-5.4 0-9.5 3.5-9.5 8 0 2.600 1.400 4.900 3.600 6.300-.1 1.100-.5 2.200-1.200 3.100-.3.4 0 .9.5.9 1.900-.2 3.600-1 4.900-2.200.6.1 1.100.1 1.700.1 5.400 0 9.500-3.600 9.500-8.200s-4.100-8-9.500-8Z',
    repostar: '~M7 19V7M3.500 10 7 6.500 10.500 10M17 5v12M13.500 14 17 17.500 20.500 14',
    curtir: 'M12 20.800C6.300 17.200 3 13.500 3 9.300A5 5 0 0 1 12 6.300a5 5 0 0 1 9 3c0 4.200-3.300 7.900-9 11.500Z',
    enviar: 'M20.900 3.100a1 1 0 0 0-1-.2L3.300 8.900c-.9.3-.9 1.600-.1 2l6.500 3.300 3.300 6.500c.4.9 1.700.8 2-.1l6-16.500a1 1 0 0 0-.1-1Z',
    ler: 'M12 5C6.500 5 2.800 9.300 1.900 11.300a1.700 1.700 0 0 0 0 1.400C2.800 14.700 6.500 19 12 19s9.200-4.300 10.100-6.300a1.700 1.700 0 0 0 0-1.400C21.200 9.300 17.500 5 12 5Zm0 3.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7Z',
    rejeitar: '~M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM6.500 6.500l11 11',
    perfil: 'M12 12.200a4.600 4.600 0 1 0 0-9.200 4.600 4.600 0 0 0 0 9.200ZM3.500 19.600c0-3.300 3.800-5.600 8.500-5.600s8.500 2.300 8.500 5.600c0 .9-.7 1.400-1.600 1.400H5.100c-.9 0-1.600-.5-1.600-1.400Z',
    placar: 'M4.500 13h2A1.500 1.500 0 0 1 8 14.500v4A1.500 1.500 0 0 1 6.500 20h-2A1.500 1.500 0 0 1 3 18.500v-4A1.500 1.500 0 0 1 4.500 13ZM11 4h2a1.500 1.500 0 0 1 1.500 1.500v13A1.500 1.500 0 0 1 13 20h-2a1.500 1.500 0 0 1-1.500-1.500v-13A1.500 1.500 0 0 1 11 4ZM17.500 9h2A1.500 1.500 0 0 1 21 10.500v8a1.500 1.500 0 0 1-1.500 1.500h-2a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 17.500 9Z',
    algoritmo: 'M17.500 3.500h3.100l-6.800 7.800 8 10.200h-6.300l-4.900-6.200-5.600 6.200H1.900l7.300-8.300L1.600 3.500H8l4.400 5.700 5.100-5.700Zm-1.100 16.200h1.700L7.100 5.200H5.200l11.200 14.500Z',
    licoes: 'M12 2.500a6.800 6.800 0 0 0-4.100 12.200c.7.600 1.100 1.300 1.100 2.100v.4c0 .6.400 1 1 1h4c.6 0 1-.4 1-1v-.4c0-.8.400-1.500 1.100-2.100A6.800 6.800 0 0 0 12 2.500ZM9.700 19.600h4.600c0 1.200-1 2-2.300 2s-2.300-.8-2.300-2Z',
    ia: 'M13.600 2.600 5 13.200c-.5.6-.1 1.500.7 1.500h4.700l-1 6.200c-.1 1 1.100 1.500 1.700.7l8.400-10.600c.5-.6.1-1.500-.7-1.500h-4.600l1.100-6.200c.2-1-1.100-1.500-1.700-.7Z',
    aba: '~M9 5h10v10M19 5 6 18', certo: '~m5 12.500 4.500 4.500L19 7.500', fechar: '~M6 6l12 12M18 6 6 18', abrir: '~m6 9.500 6 6 6-6', recolher: '~m6 14.500 6-6 6 6'
  }
  const novoSvg = (nome, atributos, ...filhos) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', nome)
    for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v)
    e.append(...filhos)
    return e
  }
  function icone(nome) {
    const fio = tracos[nome].startsWith('~')
    return novoSvg('svg', { class: 'i' + (fio ? ' fio' : ''), viewBox: '0 0 24 24', 'aria-hidden': 'true' }, novoSvg('path', { d: tracos[nome].replace('~', ''), 'fill-rule': 'evenodd' }))
  }

  // O mascote reage à nota: olhos parados, lendo, contentes ou caídos. Parado, ele pisca.
  const olhos = {
    neutro: 'M42 42v24M70 41v24', lendo: 'M42 42v24M70 41v24',
    feliz: 'M32 60c3-13 17-13 20 0M61 59c3-13 17-13 20 0', triste: 'M33 58l17-9M79 57l-17-9'
  }
  const CORPO = 'M113 9C104 17 92 19 78 20L52 21C30 22 15 35 15 58c0 17 5 29 16 34-2 8-5 15-8 21 6 5 13 3 18-1l17-13c32 0 55-21 55-51 0-14 3-26 0-39Z'
  function mascote(humor = 'neutro', classe = '') {
    const rosto = novoSvg('path', { d: olhos[humor], class: humor === 'neutro' ? 'pisca' : '', style: 'fill:none;stroke:#06131d;stroke-width:' + (['feliz', 'triste'].includes(humor) ? 8 : 11) + ';stroke-linecap:round' })
    return novoSvg('svg', { viewBox: '0 0 128 128', 'aria-hidden': 'true', class: 'mascote ' + humor + ' ' + classe }, novoSvg('path', { d: CORPO, fill: 'currentColor' }), novoSvg('g', { class: 'olhos' }, rosto))
  }

  // Os sinais do algoritmo agrupados nas ações que a pessoa já conhece.
  const grupos = [
    { id: 'responder', nome: 'Responder', sinais: ['reply'] },
    { id: 'repostar', nome: 'Repostar', sinais: ['retweet', 'quote'] },
    { id: 'curtir', nome: 'Curtir', sinais: ['favorite'] },
    { id: 'enviar', nome: 'Enviar', sinais: ['share', 'share_via_dm', 'share_via_copy_link'] },
    { id: 'ler', nome: 'Ler', sinais: null },
    { id: 'rejeitar', nome: 'Rejeitar', sinais: ['not_interested', 'mute_author', 'block_author', 'report', 'not_dwelled'] }
  ]
  const donos = new Map(grupos.flatMap(g => (g.sinais || []).map(s => [s, g.id])))
  const dono = (sinal, peso) => donos.get(sinal) || (peso < 0 ? 'rejeitar' : 'ler')

  function agrupar(partes, motivos) {
    return grupos.map(g => {
      const meus = partes.filter(p => dono(p.sinal, p.peso) === g.id)
      const total = meus.reduce((s, p) => s + Math.abs(p.peso * p.base), 0)
      const vezes = total ? meus.reduce((s, p) => s + Math.abs(p.peso * p.base) * p.relativo, 0) / total : 1
      const muda = vezes < 0.6 ? 'bem menos' : vezes < 0.92 ? 'menos' : vezes <= 1.08 ? 'igual' : vezes <= 1.6 ? 'mais' : 'bem mais'
      const melhora = muda === 'igual' ? 0 : (vezes > 1) === (g.id !== 'rejeitar') ? 1 : -1
      return {
        ...g, vezes, muda, melhora, tamanho: total, efeito: Math.abs(meus.reduce((s, p) => s + p.efeito, 0)),
        motivos: motivos.filter(m => dono(m.sinal, partes.find(p => p.sinal === m.sinal)?.peso ?? 1) === g.id).map(m => m.texto)
      }
    })
  }

  function el(nome, opcoes = {}, ...filhos) {
    const { ao, atributos, ...resto } = opcoes
    const e = Object.assign(document.createElement(nome), resto)
    if (ao) e.addEventListener('click', ao)
    for (const [k, v] of Object.entries(atributos || {})) e.setAttribute(k, v)
    e.append(...filhos.filter(f => f !== null && f !== undefined && f !== false && f !== ''))
    return e
  }

  // Movimento. As telas são redesenhadas inteiras, então cada peça parte de onde estava antes.
  const SUAVE = 'cubic-bezier(.32,.72,0,1)'
  const parado = matchMedia('(prefers-reduced-motion:reduce)')
  const animar = (e, quadros, duration = 420, delay = 0, easing = SUAVE) => parado.matches ? null : e.animate(quadros, { duration, delay, easing, fill: 'backwards' })
  const surgir = elementos => elementos.forEach((e, i) => animar(e, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 460, Math.min(i, 6) * 45))
  // Painel dentro do X abre e fecha crescendo, sem empurrar a página de uma vez.
  const dobra = host => [{ height: '0px', opacity: 0, marginBlock: '0px', overflow: 'clip' }, { height: host.offsetHeight + 'px', opacity: 1, overflow: 'clip' }]
  const desdobrar = host => host.isConnected && animar(host, dobra(host), 560)
  const recolher = host => animar(host, dobra(host).reverse(), 340)
  // A frase aparece palavra por palavra, saindo do desfoque.
  const revelar = texto => texto.split(/(\s+)/).map((p, i) => {
    if (!p.trim()) return p
    const palavra = el('span', { className: 'palavra' }, p)
    animar(palavra, [{ opacity: 0, transform: 'translateY(6px)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'none' }], 520, 180 + i * 18)
    return palavra
  })
  function contar(e, final, escrever = String) {
    e.textContent = escrever(final)
    if (parado.matches) return
    const inicio = performance.now()
    const passo = agora => {
      const t = Math.min(1, (agora - inicio) / 650)
      e.textContent = escrever(t === 1 ? final : Math.round(final * (1 - (1 - t) ** 4)))
      if (t < 1) requestAnimationFrame(passo)
    }
    requestAnimationFrame(passo)
  }
  // Quem navega pelo teclado continua no mesmo botão depois do redesenho.
  function manterFoco(raiz, desenhar) {
    const chave = raiz.activeElement?.dataset?.k
    desenhar()
    if (chave) raiz.querySelector('[data-k="' + CSS.escape(chave) + '"]')?.focus()
  }

  const posicoes = new Map()
  function segmento({ nome, rotulo, itens, atual, aoEscolher }) {
    const indice = itens.findIndex(([id]) => id === atual)
    const polegar = el('i', { hidden: indice < 0 })
    const lugar = i => 'translateX(' + i * 100 + '%)'
    const antes = posicoes.get(nome)
    posicoes.set(nome, indice)
    polegar.style.transform = lugar(indice)
    if (antes >= 0 && indice >= 0 && antes !== indice) animar(polegar, [{ transform: lugar(antes) }, { transform: lugar(indice) }])
    const caixa = el('div', { className: 'segmento', atributos: { role: 'group', 'aria-label': rotulo } }, polegar, ...itens.map(([id, texto, extra]) =>
      el('button', { type: 'button', atributos: { 'aria-pressed': String(id === atual), 'data-id': id, 'data-k': nome + id }, ao: () => aoEscolher(id) }, el('span', {}, texto), extra)))
    caixa.style.setProperty('--n', itens.length)
    return caixa
  }

  // Cápsulas que enchem. O risco no meio é o post comum: dobrar a chance sobe um quarto da altura.
  const altura = vezes => Math.min(100, Math.max(6, 50 + 25 * Math.log2(Math.max(vezes, 0.05))))
  function capsulas({ itens, rotulo, aberto, aoEscolher, encher, risco = true }) {
    return el('div', { className: 'capsulas', atributos: { role: 'group', 'aria-label': rotulo } }, ...itens.map((g, i) => {
      const nivel = el('i')
      nivel.style.setProperty('--h', g.altura + '%')
      if (encher) animar(nivel, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 720, 120 + i * 55)
      const poco = el('span', { className: 'poco' + (g.mal ? ' mal' : '') + (risco ? '' : ' seco') }, nivel, g.nome && icone(g.id))
      return aoEscolher
        ? el('button', { type: 'button', atributos: { 'aria-pressed': String(g.id === aberto), 'aria-label': g.nome + ': ' + g.descricao, 'data-k': 'c' + g.id }, ao: () => aoEscolher(g.id) }, poco, el('span', {}, g.nome))
        : el('div', { atributos: { 'aria-hidden': 'true' } }, poco)
    }))
  }

  const lista = textos => el('ul', { className: 'licoes' }, ...textos.map(t => el('li', {}, t)))

  function base(host, rotulo) {
    host.dataset.xnota = ''
    const raiz = host.attachShadow({ mode: 'open' })
    const secao = el('section', { atributos: { 'aria-label': rotulo } })
    raiz.append(el('style', { textContent: comum + estilo }), secao)
    // Digitar aqui dentro não pode acionar os atalhos do X nem abrir o post.
    for (const tipo of ['keydown', 'keyup', 'keypress', 'click', 'paste', 'input', 'mousedown', 'pointerdown']) {
      host.addEventListener(tipo, e => e.stopPropagation())
    }
    // Clicar num botão não tira o cursor da caixa de texto do X.
    raiz.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault() })
    // Segue o tema que a pessoa usa no X, não o do computador.
    const escuro = () => {
      const [r, g, b, opaco = 1] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g)?.map(Number) || [255, 255, 255]
      return opaco > 0 && r + g + b < 384
    }
    let anterior
    let crescendo
    function mostrar(blocos, humor = 'neutro', classe = 'lado', cena = humor + classe) {
      const de = secao.isConnected ? secao.offsetHeight : 0
      const mudou = cena !== anterior
      anterior = cena
      secao.className = 'xn' + (escuro() ? ' escuro' : '')
      const vidro = el('div', { className: 'vidro' }, ...blocos)
      const bicho = mascote(humor, classe)
      manterFoco(raiz, () => secao.replaceChildren(bicho, vidro))
      crescendo?.cancel()
      const ate = secao.offsetHeight
      crescendo = de && de !== ate ? animar(secao, [{ height: de + 'px' }, { height: ate + 'px' }], 520) : null
      if (!mudou) return
      if (!de) animar(secao, [{ opacity: 0, transform: 'translateY(-8px) scale(.97)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none' }])
      animar(bicho, [{ transform: classe === 'espia' ? 'translateY(60%)' : 'translateX(60%)' }, { transform: 'none' }], 620, 60, 'cubic-bezier(.3,1.35,.5,1)')
      surgir([...vidro.children])
    }
    return { mostrar }
  }

  // Sem chave: copia o pedido, abre o chat escolhido e recebe a resposta colada de volta.
  function colar({ aoReceber, aoVoltar, copiou, chat }) {
    const campo = el('textarea', { placeholder: 'Cole aqui a resposta inteira', atributos: { 'aria-label': 'Resposta do ' + chat.nome } })
    return el('div', { className: 'bloco' },
      el('p', {}, copiou ? 'O pedido está copiado. Se ele não aparecer no ' + chat.nome + ', cole. Depois traga a resposta inteira para cá.' : 'Não consegui copiar o pedido. Volte e tente de novo.'),
      campo,
      el('div', { className: 'acoes' },
        el('button', { type: 'button', ao: aoVoltar }, 'Voltar'),
        el('button', { type: 'button', className: 'forte', ao: () => aoReceber(campo.value) }, 'Ler resposta')))
  }

  async function abrirChat(pedido, chat) {
    let copiou = true
    try { await navigator.clipboard.writeText(pedido) } catch { copiou = false }
    const url = chat.url + chat.pergunta + encodeURIComponent(pedido)
    window.open(chat.pergunta && url.length < 7500 ? url : chat.url, '_blank', 'noopener')
    return copiou
  }

  // Enquanto a IA trabalha, a atenção percorre o próprio texto.
  function espera({ titulo, texto, inicio, aoCancelar }) {
    const tempo = el('span', { className: 'suave tempo' })
    const contar = () => { const s = Math.max(0, Math.round((Date.now() - inicio) / 1000)); tempo.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
    contar()
    const relogio = setInterval(() => tempo.isConnected ? contar() : clearInterval(relogio), 1000)
    const trecho = (texto || titulo).replace(/\s+/g, ' ').slice(0, 90)
    return el('div', { className: 'faixa curta' },
      el('div', { className: 'meio' }, el('div', { className: 'leitura', atributos: { 'data-texto': trecho, 'aria-hidden': 'true' } }, trecho),
        el('span', { className: 'suave', atributos: { role: 'status' } }, titulo)),
      el('div', { className: 'acoes' }, tempo, el('button', { type: 'button', ao: aoCancelar }, 'Cancelar')))
  }

  function criar(host, acoes) {
    const { mostrar } = base(host, 'Análise do rascunho')
    let recolhido = false
    let indice = 0
    let escolhido
    let nova = false
    let atual
    const redesenhar = () => exibir(atual)

    const alternar = () => el('button', {
      type: 'button', className: 'icone', atributos: { 'aria-expanded': String(!recolhido), 'aria-label': recolhido ? 'Abrir análise' : 'Recolher análise' },
      ao: () => { recolhido = !recolhido; redesenhar() }
    }, icone(recolhido ? 'abrir' : 'recolher'))

    function botaoIA({ ia, mudou, pronta }) {
      return el('button', { type: 'button', className: 'forte', ao: ia.conectada ? acoes.analisar : acoes.gratis }, pronta ? 'Ver análise' : mudou ? 'Analisar de novo' : 'Analisar')
    }

    // Todas as IAs conectadas e os chats grátis, sem sair do X.
    function escolherIA(estado, jaAnalisar) {
      const campo = el('select', { className: 'com', atributos: { 'aria-label': 'Qual IA analisa', 'data-k': 'com' } },
        jaAnalisar && el('option', { value: '' }, 'escolher IA'), ...estado.opcoes.filter(o => !jaAnalisar || o.id !== estado.opcao).map(o => el('option', { value: o.id }, o.nome)))
      campo.value = jaAnalisar ? '' : estado.opcao
      campo.onchange = () => campo.value && acoes.trocarIA(campo.value, jaAnalisar)
      return campo
    }

    // O que está ruim, como fica e um botão para aplicar. Tudo de uma vez ou uma por uma.
    function correcoes(itens, estado, corrigido) {
      if (!itens?.length) return null
      const aplicaveis = itens.filter(c => c.aplica)
      const sobe = corrigido?.pontos > estado.analise?.pontos
      return el('div', { className: 'caixa' }, el('h4', {}, estado.analise ? 'Correções' : 'Ainda falta corrigir'),
        el('ul', { className: 'defeitos' }, ...itens.map((c, i) => el('li', { className: 'correcao' }, el('strong', {}, c.problema),
          c.aplica && el('del', { dir: 'auto' }, c.trecho), c.aplica && (c.novo ? el('ins', { dir: 'auto' }, c.novo) : el('span', { className: 'suave' }, 'Sai do texto.')), c.regra && el('span', { className: 'suave' }, 'Da sua lição: ' + c.regra),
          c.aplica && el('button', { type: 'button', atributos: { 'data-k': 'corrigir' + i, 'aria-label': 'Aplicar correção: ' + c.problema }, ao: () => acoes.corrigir([c]) }, 'Aplicar')))),
        aplicaveis.length > 0 && el('button', { type: 'button', className: 'forte', ao: () => acoes.corrigir(aplicaveis) },
          (aplicaveis.length > 1 ? 'Aplicar as ' + aplicaveis.length : 'Aplicar') + (sobe ? ' e ir de ' + estado.analise.pontos + ' para ' + corrigido.pontos : '')))
    }

    function previa(estado) {
      const { avisos, revisado, contagens, ideia } = estado.previa
      return [
        el('div', { className: 'faixa' },
          el('div', { className: 'meio', atributos: { role: 'status' } },
            el('strong', {}, !ideia ? 'Escreva a ideia primeiro' : estado.pronta ? 'Análise pronta' : estado.mudou ? 'O texto mudou' : avisos.length ? (avisos.length === 1 ? 'Isso aqui tá ruim' : 'Tá ruim. ' + avisos.length + ' coisas para arrumar') : 'Pronto para analisar'),
            el('span', { className: 'suave' }, contagens.length > 0 && contagens.join(' · ') + ' · ', 'Com ', escolherIA(estado, false))),
          el('div', { className: 'acoes' },
            estado.podeDesfazer && el('button', { type: 'button', className: 'link', ao: acoes.desfazer }, 'Desfazer'),
            ideia && !estado.ia.conectada && el('button', { type: 'button', className: 'link', ao: acoes.ajustes }, 'Conectar IA'),
            ideia && botaoIA(estado))),
        correcoes(estado.restantes, estado),
        ideia && avisos.length > 0 && !estado.restantes?.length && el('ul', { className: 'avisos' }, ...avisos.slice(0, 3).map(a => el('li', {}, a))),
        revisado && !estado.restantes?.length && versoes([{ titulo: 'Mais direto', texto: revisado }], estado)
      ]
    }

    // Caixa vazia. Uma verdade sobre o perfil e ideias prontas, separadas por quem elas alcançam.
    let casa = 'casa'
    let vez = 0
    let dita = ''
    const comLacunas = texto => texto.split(/(\[[^\]\n]+\])/).map(p => /^\[.+\]$/.test(p) ? el('mark', {}, p) : p)
    function sugestoes(estado) {
      const { ideias: hoje, ideiasAprendidas: aprendi, queda, perfil } = estado
      const todas = [...(hoje?.ideias || []), ...aprendi]
      const abas = [['casa', 'Sua casa'], ['bolha', 'Fura a bolha'], ['aprendi', 'Do que aprendi']].filter(([id]) => todas.some(i => i.tipo === id))
      const fechar = el('button', { type: 'button', className: 'icone', atributos: { 'aria-label': 'Fechar ideias por hoje' }, ao: acoes.fechar }, icone('fechar'))
      // Quem acabou de instalar: um passo só, e ele leva para onde o próximo já está esperando.
      if (!perfil) return [el('div', { className: 'faixa' }, el('div', { className: 'meio' }, el('strong', {}, 'Deixa eu te conhecer'), el('span', { className: 'suave' }, 'Leio seus posts, digo o que te segura e trago ideias')),
        el('div', { className: 'acoes' }, el('button', { type: 'button', className: 'forte', ao: acoes.conhecer }, 'Começar'), fechar))]
      if (!abas.length) return [el('div', { className: 'faixa' }, el('div', { className: 'meio' }, el('strong', {}, 'Sem ideia do que postar?'), el('span', { className: 'suave' }, 'Saio do que rende em @' + perfil.arroba)),
        el('div', { className: 'acoes' }, el('button', { type: 'button', className: 'forte', ao: acoes.ideias }, 'Me dá ideias'), fechar))]
      if (!abas.some(([id]) => id === casa)) casa = abas[0][0]
      const procurar = casa === 'bolha' && hoje?.procurar?.termos
      const daqui = todas.filter(i => i.tipo === casa)
      vez %= daqui.length
      const i = daqui[vez]
      const frase = hoje?.porrada || 'O que postar hoje'
      const nova = dita !== frase
      dita = frase
      const cartao = el('div', { className: 'ideia deslize' }, el('div', { className: 'post' + (estado.foto ? '' : ' sem') }, estado.foto && el('img', { src: estado.foto, alt: '' }), el('div', { className: 'texto', dir: 'auto' }, ...comLacunas(i.texto))),
        el('p', { className: 'porque' }, i.publico && 'Para ' + i.publico + '. ', i.regra ? 'Da sua lição: ' + i.regra : i.porque))
      const mexeu = casa + vez
      if (sugestoes.antes && sugestoes.antes !== mexeu) animar(cartao, [{ opacity: 0, transform: 'translateX(34px) scale(.98)' }, { opacity: 1, transform: 'none' }], 460)
      sugestoes.antes = mexeu
      return [
        el('div', { className: 'veredito' }, fechar, el('h3', { className: 'porrada' }, ...(nova ? revelar(frase) : [frase])),
          queda && el('p', { className: 'erro' }, 'Seus últimos posts caíram de ' + queda.antes + ' para ' + queda.depois + ' curtidas.')),
        el('div', { className: 'versoes' },
          abas.length > 1 && segmento({ nome: 'casa', rotulo: 'Para quem é o post', atual: casa, itens: abas, aoEscolher: id => { casa = id; vez = 0; redesenhar() } }),
          cartao, el('div', { className: 'rodape' },
            daqui.length > 1 && el('button', { type: 'button', atributos: { 'data-k': 'outra' }, ao: () => { vez++; redesenhar() } }, 'Próxima'), daqui.length > 1 && el('span', { className: 'suave conta' }, (vez + 1) + ' de ' + daqui.length),
            el('button', { type: 'button', className: 'forte', atributos: { 'data-k': 'usar' }, ao: () => acoes.aplicar(i.texto) }, 'Usar'))),
        procurar && el('p', { className: 'motivo' }, el('strong', {}, 'Aprenda com quem já faz'), hoje.procurar.porque.replace(/[.\s]*$/, '. '),
          el('a', { href: 'https://x.com/search?q=' + encodeURIComponent(procurar + ' min_faves:300 lang:en') + '&f=top', target: '_blank', rel: 'noopener' }, 'Ver posts de fora'), ' e toque no mascote.'),
        casa !== 'aprendi' && el('div', { className: 'outra' }, el('button', { type: 'button', className: 'link', ao: acoes.ideias }, hoje?.licoesNovas ? 'Refazer com ' + (hoje.licoesNovas === 1 ? 'a lição nova' : 'as ' + hoje.licoesNovas + ' lições novas') : hoje?.velhas ? 'Trazer as de hoje' : 'Outras ideias'))
      ]
    }

    function versoes(opcoes, estado) {
      if (!opcoes.length) return null
      indice = Math.min(indice, opcoes.length - 1)
      const v = opcoes[indice]
      const emUso = v.texto.trim() === estado.texto
      const valor = o => {
        if (!Number.isFinite(o.pontos)) return null
        const ganho = o.pontos - (estado.analise?.pontos ?? o.pontos)
        if (estado.podeDesfazer || !ganho) return el('span', { className: 'valor' }, String(o.pontos))
        return el('span', { className: 'valor' + (ganho < 0 ? ' menos' : '') }, (ganho > 0 ? '+' : '−') + Math.abs(ganho))
      }
      return el('div', { className: 'versoes' },
        opcoes.length > 1 && segmento({ nome: 'versao', rotulo: 'Versões, da maior nota para a menor', atual: String(indice), itens: opcoes.map((o, i) => [String(i), o.titulo, valor(o)]), aoEscolher: i => { indice = Number(i); redesenhar() } }),
        el('div', { className: 'post' + (estado.foto ? '' : ' sem') }, estado.foto && el('img', { src: estado.foto, alt: '' }), el('div', { className: 'texto', dir: 'auto' }, v.texto)),
        el('div', { className: 'rodape' },
          estado.podeDesfazer && el('button', { type: 'button', className: 'link', ao: acoes.desfazer }, 'Desfazer'),
          emUso ? el('button', { type: 'button', disabled: true }, 'Em uso') : el('button', { type: 'button', className: 'forte', ao: () => acoes.aplicar(v.texto) }, 'Usar esta')))
    }

    const palavra = pontos => pontos < 20 ? 'Muito fraco' : pontos < 35 ? 'Fraco' : pontos < 60 ? 'Comum' : pontos < 78 ? 'Bom' : 'Forte'
    const humorDe = pontos => pontos < 35 ? 'triste' : pontos >= 60 ? 'feliz' : 'neutro'

    function regua(pontos, perfil, anterior) {
      const bola = el('i')
      bola.style.setProperty('--em', pontos + '%')
      const escala = el('span', { className: 'suave escala' })
      const frase = n => n + ' de 100. ' + (anterior != null && anterior !== pontos ? 'Antes era ' + anterior : perfil ? 'O seu comum é 50' : 'O comum é 50')
      escala.textContent = frase(pontos)
      if (nova) {
        animar(bola, [{ left: '50%' }, { left: pontos + '%' }], 900, 160, 'cubic-bezier(.3,1.2,.5,1)')
        contar(escala, pontos, frase)
      }
      return el('div', { className: 'regua' }, el('div', { className: 'trilho', atributos: { 'aria-hidden': 'true' } }, bola), escala)
    }

    function resultado(estado) {
      const { analise: r, perfil } = estado
      if (recolhido) return [el('div', { className: 'faixa curta' }, el('div', { className: 'meio' }, el('strong', {}, palavra(r.pontos) + ', ' + r.pontos + ' de 100')), alternar())]
      const blocos = [el('div', { className: 'veredito' }, alternar(), el('h3', { atributos: { role: 'status' } }, palavra(r.pontos)), regua(r.pontos, perfil, r.anterior),
        el('p', { className: 'resumo' }, r.resumo), r.cara_de_ia >= 6 && el('p', { className: 'erro' }, 'Está com cara de texto de IA.')),
        r.licoes?.usa?.length > 0 && el('p', { className: 'usa' }, 'Você já está usando: ' + r.licoes.usa.join('; ') + '.'),
        correcoes(r.correcoes, estado, r.corrigido)]
      if (r.partes.length) {
        const acoesDoPost = agrupar(r.partes, r.motivos)
        const aberto = acoesDoPost.find(g => g.id === escolhido) || [...acoesDoPost].sort((a, b) => (b.motivos.length > 0) - (a.motivos.length > 0) || b.efeito - a.efeito)[0]
        const descrever = g => g.muda === 'igual' ? 'igual ao comum' : g.muda + ' que o comum'
        blocos.push(
          el('div', { className: 'sinais' }, capsulas({
            itens: acoesDoPost.map(g => ({ id: g.id, nome: g.nome, altura: altura(g.vezes), descricao: descrever(g), mal: g.id === 'rejeitar' && g.melhora < 0 })),
            rotulo: 'Chance de cada ação, comparada a um post comum', aberto: aberto.id, encher: nova, aoEscolher: id => { escolhido = id; redesenhar() }
          })),
          el('p', { className: 'motivo', atributos: { 'aria-live': 'polite' } }, el('strong', {}, aberto.nome + ': ' + descrever(aberto)),
            aberto.motivos.join(' ') || (aberto.muda === 'igual' ? 'Nada no texto muda essa chance.' : 'A IA não deu um motivo específico.')))
      }
      blocos.push(versoes(r.versoes, estado))
      blocos.push(el('div', { className: 'outra' }, 'Segunda opinião:', escolherIA(estado, true)))
      return blocos.filter(Boolean)
    }

    function exibir(estado) {
      nova = Boolean(estado.analise) && atual?.analise !== estado.analise
      if (nova) { indice = 0; escolhido = undefined }
      if (atual?.analise && estado.analise && atual.analise.versoes === estado.analise.versoes) indice = Math.max(0, estado.analise.versoes.findIndex(v => v.texto.trim() === estado.texto))
      atual = estado
      const fase = estado.fase || (estado.vazia ? 'ideias' : estado.analise ? (recolhido ? 'recolhida' : 'analise') : 'previa')
      const demora = estado.ia.nome === 'Grok Bot' ? ', costuma levar uns 2 minutos' : ''
      const blocos = fase === 'criando' ? [espera({ titulo: estado.ia.nome + ' está pensando no seu próximo post' + demora, texto: estado.perfil.temas.join(', ') || 'O que rende no seu perfil', inicio: estado.inicio || Date.now(), aoCancelar: acoes.fechar })]
        : fase === 'ideias' ? sugestoes(estado) : fase === 'esperando' ? [espera({ titulo: estado.ia.nome + ' está lendo' + demora, texto: estado.texto, inicio: estado.inicio, aoCancelar: acoes.cancelar })]
        : fase === 'colar' ? [colar({ aoReceber: acoes.receber, aoVoltar: acoes.voltar, copiou: estado.copiou, chat: estado.chat })]
          : estado.analise ? resultado(estado) : previa(estado)
      if (estado.erro) blocos.unshift(el('div', { className: 'bloco' }, el('p', { className: 'erro', atributos: { role: 'alert' } }, estado.erro)))
      mostrar(blocos.filter(Boolean), ['esperando', 'criando'].includes(fase) ? 'lendo' : estado.analise ? humorDe(estado.analise.pontos) : estado.podeDesfazer ? 'feliz' : 'neutro', fase === 'analise' || (fase === 'ideias' && blocos.length > 1) ? 'espia' : 'lado', fase)
    }
    return { exibir }
  }

  globalThis.uiNotaX = { criar, base, el, lista, colar, abrirChat, espera, desdobrar, recolher, icone, mascote, segmento, capsulas, animar, surgir, contar, manterFoco, comum, cores, novoSvg }
})()
