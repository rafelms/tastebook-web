;(function () {
  var temSessao = false
  try {
    temSessao = Object.keys(window.localStorage).some(function (chave) {
      return /^sb-.+-auth-token$/.test(chave)
    })
  } catch {
    temSessao = false
  }
  var caminho = window.location.pathname.replace(/(.)\/$/, '$1')
  var simples = !temSessao || caminho === '/entrar' || caminho === '/cadastro'
  var raiz = document.documentElement
  raiz.dataset.estrutura = simples ? 'simples' : 'app'
  var topo = 'cheia'
  if (simples) {
    topo = 'entrar'
    if (temSessao && caminho === '/cadastro') {
      raiz.dataset.folha = 'larga'
    }
  } else if (caminho === '/') {
    topo = 'inicio'
  } else if (caminho === '/perfil') {
    topo = 'perfil'
  } else if (/^\/u\/[^/]+$/.test(caminho)) {
    topo = 'publico'
  } else if (/^\/r\/[^/]+$/.test(caminho)) {
    topo = 'restaurante'
  } else if (caminho === '/buscar') {
    topo = 'buscar'
  } else if (caminho === '/nova-visita') {
    topo = 'nova'
  } else if (caminho === '/equipe/restaurantes/novo') {
    topo = 'formulario'
  } else if (/^\/equipe\/restaurantes(\/[^/]+)?$/.test(caminho)) {
    topo = 'equipe'
  }
  raiz.dataset.topo = topo
  if (topo === 'restaurante' || topo === 'nova') {
    raiz.dataset.voltar = 'fixo'
  }
})()
