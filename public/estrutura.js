;(function () {
  var temSessao = false
  try {
    temSessao = Object.keys(window.localStorage).some(function (chave) {
      return /^sb-.+-auth-token$/.test(chave)
    })
  } catch {
    temSessao = false
  }
  var caminho = window.location.pathname
  var simples = !temSessao || caminho === '/entrar' || caminho === '/cadastro'
  document.documentElement.dataset.estrutura = simples ? 'simples' : 'app'
})()
