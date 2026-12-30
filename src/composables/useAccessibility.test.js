// Testes das preferências de tema e acessibilidade.
//
// O bug que estes testes guardam: carregarPreferencias só ADICIONAVA
// classes ao body, e Dashboard, Simulador e Paciente Vivo limpavam tudo ao
// desmontar. Resultado: o aluno saía do Dashboard no tema claro e entrava
// no Ranking escuro, perdendo também alto contraste e reduzir movimento.
//
// A regra agora é sincronizar nos dois sentidos a partir do que está
// salvo, e nenhuma tela limpa a preferência ao sair. Ver App.vue.
//
// Roda com o runner embutido do Node, sem dependência.

import { test, describe, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { useAccessibility } from './useAccessibility.js'

function instalarAmbienteFalso(salvo = {}) {
  const classes = new Set()
  const armazenamento = new Map(Object.entries(salvo))

  globalThis.document = {
    body: {
      classList: {
        add: (c) => classes.add(c),
        remove: (...cs) => cs.forEach((c) => classes.delete(c)),
        contains: (c) => classes.has(c),
        toggle: (c, forcar) => {
          const ligar = forcar === undefined ? !classes.has(c) : Boolean(forcar)
          if (ligar) classes.add(c)
          else classes.delete(c)
          return ligar
        }
      }
    }
  }
  globalThis.localStorage = {
    getItem: (chave) => (armazenamento.has(chave) ? armazenamento.get(chave) : null),
    setItem: (chave, valor) => armazenamento.set(chave, String(valor))
  }
  return { classes, armazenamento }
}

describe('carregarPreferencias', () => {
  beforeEach(() => instalarAmbienteFalso())

  test('sem nada salvo, abre no tema claro', () => {
    const { carregarPreferencias } = useAccessibility()
    carregarPreferencias()
    assert.equal(document.body.classList.contains('tema-claro'), true)
    assert.equal(document.body.classList.contains('alto-contraste'), false)
    assert.equal(document.body.classList.contains('reduzir-movimento'), false)
  })

  test('tema escuro salvo remove o claro que outra tela deixou', () => {
    instalarAmbienteFalso({ sena_tema: 'escuro' })
    document.body.classList.add('tema-claro')
    const { carregarPreferencias } = useAccessibility()
    carregarPreferencias()
    assert.equal(document.body.classList.contains('tema-claro'), false)
  })

  test('alto contraste e reduzir movimento salvos são aplicados', () => {
    instalarAmbienteFalso({
      sena_tema: 'claro',
      sena_alto_contraste: 'true',
      sena_reduzir_movimento: 'true'
    })
    const { carregarPreferencias } = useAccessibility()
    carregarPreferencias()
    assert.equal(document.body.classList.contains('tema-claro'), true)
    assert.equal(document.body.classList.contains('alto-contraste'), true)
    assert.equal(document.body.classList.contains('reduzir-movimento'), true)
  })

  test('preferência desligada remove a classe herdada da tela anterior', () => {
    instalarAmbienteFalso({
      sena_tema: 'claro',
      sena_alto_contraste: 'false',
      sena_reduzir_movimento: 'false'
    })
    document.body.classList.add('alto-contraste')
    document.body.classList.add('reduzir-movimento')
    const { carregarPreferencias } = useAccessibility()
    carregarPreferencias()
    assert.equal(document.body.classList.contains('alto-contraste'), false)
    assert.equal(document.body.classList.contains('reduzir-movimento'), false)
  })

  test('alternar o tema salva a escolha para a próxima tela', () => {
    const { armazenamento } = instalarAmbienteFalso({ sena_tema: 'claro' })
    const { carregarPreferencias, toggleTema } = useAccessibility()
    carregarPreferencias()
    toggleTema()
    assert.equal(document.body.classList.contains('tema-claro'), false)
    assert.equal(armazenamento.get('sena_tema'), 'escuro')

    // Simula entrar em outra tela: recarregar mantém o escuro escolhido.
    carregarPreferencias()
    assert.equal(document.body.classList.contains('tema-claro'), false)
  })
})
