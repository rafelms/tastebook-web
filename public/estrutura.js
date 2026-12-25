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
  } else if (caminho === '/perfil' || /^\/u\/[^/]+$/.test(caminho)) {
    topo = 'perfil'
  } else if (/^\/r\/[^/]+$/.test(caminho)) {
    topo = 'restaurante'
  } else if (caminho === '/buscar' || caminho === '/nova-visita' || /^\/equipe\/restaurantes(\/[^/]+)?$/.test(caminho)) {
    topo = 'campo'
  }
  raiz.dataset.topo = topo
})()
