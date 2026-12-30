// Controla tema claro/escuro, alto contraste e "reduzir movimento".
// As classes são aplicadas em document.body (fora da árvore do Vue),
// exatamente como no HTML original, então o CSS de cada página
// (body.tema-claro, body.alto-contraste, body.reduzir-movimento) continua
// funcionando sem alterações.
//
// Chaves de localStorage unificadas entre Dashboard e Simulador
// ('sena_tema' / 'sena_alto_contraste' / 'sena_reduzir_movimento'): antes o
// dashboard.html e o index.html usavam prefixos diferentes ('sena_' vs
// 'sen-'), então a preferência escolhida numa tela não valia na outra.
//
// Claro é o tema de abertura do produto: só aplicamos escuro para quem já
// escolheu isso explicitamente. O <script> inline em index.html faz a mesma
// leitura antes da primeira pintura (evita o flash escuro); esta função
// repete a regra para quando a view monta depois de uma navegação SPA.

export function useAccessibility(keys) {
  const storageKeys = {
    tema: keys?.tema || 'sena_tema',
    altoContraste: keys?.altoContraste || 'sena_alto_contraste',
    reduzirMovimento: keys?.reduzirMovimento || 'sena_reduzir_movimento'
  }

  function carregarPreferencias() {
    // Sincroniza nos dois sentidos: a preferência salva manda, mesmo que
    // uma tela anterior tenha deixado a classe oposta no body. Sem o
    // segundo argumento do toggle, trocar de tela na SPA perdia o tema
    // claro, o alto contraste e o reduzir movimento.
    document.body.classList.toggle(
      'tema-claro',
      localStorage.getItem(storageKeys.tema) !== 'escuro'
    )
    document.body.classList.toggle(
      'alto-contraste',
      localStorage.getItem(storageKeys.altoContraste) === 'true'
    )
    document.body.classList.toggle(
      'reduzir-movimento',
      localStorage.getItem(storageKeys.reduzirMovimento) === 'true'
    )
  }

  function toggleTema() {
    document.body.classList.toggle('tema-claro')
    const isClaro = document.body.classList.contains('tema-claro')
    localStorage.setItem(storageKeys.tema, isClaro ? 'claro' : 'escuro')
  }

  function toggleAltoContraste() {
    document.body.classList.toggle('alto-contraste')
    localStorage.setItem(storageKeys.altoContraste, document.body.classList.contains('alto-contraste'))
  }

  function toggleReduzirMovimento() {
    document.body.classList.toggle('reduzir-movimento')
    localStorage.setItem(storageKeys.reduzirMovimento, document.body.classList.contains('reduzir-movimento'))
  }

  // Mantida só por compatibilidade. As telas não chamam mais isto ao
  // desmontar: a preferência é do aluno, não da tela, e limpar aqui fazia
  // o tema sumir ao navegar para Ranking, Desafio, Mentor e outras views.
  function limparClasses() {
    document.body.classList.remove('tema-claro', 'alto-contraste', 'reduzir-movimento')
  }

  return {
    carregarPreferencias,
    toggleTema,
    toggleAltoContraste,
    toggleReduzirMovimento,
    limparClasses
  }
}
