// Testes da validade local da sessão.
//
// O bug que estes testes guardam: estaAutenticado só conferia se existia um
// token guardado. Token vencido passava como sessão boa, o aluno escrevia a
// resposta inteira e só descobria a expiração na avaliação, quando o
// servidor recusava. Agora a validade que já vem dentro do token é lida no
// navegador, e token vencido ou malformado abre a tela pedindo login.
//
// Roda com o runner embutido do Node, sem dependência.

import { test, describe, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { sessaoValidaLocalmente, estaAutenticado, pareceErroDeSessao } from './useAuth.js'

const AGORA = 1_800_000_000_000

function tokenComValidade(exp, email = 'aluno@exemplo.com') {
  const corpo = Buffer.from(email + '|' + exp, 'utf8').toString('base64url')
  return corpo + '.assinatura-de-teste'
}

describe('sessaoValidaLocalmente', () => {
  test('token dentro da validade é aceito', () => {
    assert.equal(sessaoValidaLocalmente(tokenComValidade(AGORA + 60_000), AGORA), true)
  })

  test('token vencido é recusado', () => {
    assert.equal(sessaoValidaLocalmente(tokenComValidade(AGORA - 1), AGORA), false)
  })

  test('token vencendo exatamente agora é recusado', () => {
    assert.equal(sessaoValidaLocalmente(tokenComValidade(AGORA), AGORA), false)
  })

  test('sem token, sessão inválida', () => {
    assert.equal(sessaoValidaLocalmente(null, AGORA), false)
    assert.equal(sessaoValidaLocalmente('', AGORA), false)
    assert.equal(sessaoValidaLocalmente(undefined, AGORA), false)
  })

  test('token malformado é recusado sem quebrar', () => {
    assert.equal(sessaoValidaLocalmente('lixo', AGORA), false)
    assert.equal(sessaoValidaLocalmente('!!!.@@@', AGORA), false)
    assert.equal(sessaoValidaLocalmente(Buffer.from('sem-separador').toString('base64url') + '.x', AGORA), false)
    assert.equal(sessaoValidaLocalmente(Buffer.from('aluno@exemplo.com|nao-e-numero').toString('base64url') + '.x', AGORA), false)
  })
})

describe('estaAutenticado', () => {
  beforeEach(() => {
    const armazenamento = new Map()
    globalThis.localStorage = {
      getItem: (chave) => (armazenamento.has(chave) ? armazenamento.get(chave) : null),
      setItem: (chave, valor) => armazenamento.set(chave, String(valor)),
      removeItem: (chave) => armazenamento.delete(chave)
    }
    globalThis.__armazenamento = armazenamento
  })

  test('token vencido guardado não conta como logado', () => {
    globalThis.__armazenamento.set('sena_token', tokenComValidade(Date.now() - 1000))
    assert.equal(estaAutenticado(), false)
  })

  test('token válido guardado conta como logado', () => {
    globalThis.__armazenamento.set('sena_token', tokenComValidade(Date.now() + 60_000))
    assert.equal(estaAutenticado(), true)
  })

  test('sem token guardado, não está logado', () => {
    assert.equal(estaAutenticado(), false)
  })
})

describe('pareceErroDeSessao', () => {
  test('reconhece as mensagens do backend', () => {
    assert.equal(pareceErroDeSessao('Sessão expirada. Faça login novamente.'), true)
    assert.equal(pareceErroDeSessao('Sessão ausente. Faça login novamente.'), true)
    assert.equal(pareceErroDeSessao('Sessão inválida. Faça login novamente.'), true)
  })

  test('não confunde falha de rede com sessão', () => {
    assert.equal(pareceErroDeSessao('Não foi possível falar com o servidor.'), false)
    assert.equal(pareceErroDeSessao(''), false)
    assert.equal(pareceErroDeSessao(null), false)
  })
})
