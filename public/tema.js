;(function () {
  var escolha = 'claro'
  try {
    var salvo = window.localStorage.getItem('tastebook:tema')
    if (salvo === 'escuro' || salvo === 'sistema') {
      escolha = salvo
    }
  } catch {
    escolha = 'claro'
  }
  var escuro = escolha === 'escuro' || (escolha === 'sistema' && !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
  var raiz = document.documentElement
  raiz.dataset.tema = escolha
  raiz.classList.toggle('dark', escuro)
  var meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', escuro ? '#8F3414' : '#C8481D')
  }
})()
