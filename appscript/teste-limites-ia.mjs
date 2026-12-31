// Testa limites-ia.gs: contador por aluno e ação, teto geral e validação
// de tamanho antes de chamar a IA.

import fs from 'fs'
import vm from 'vm'
import assert from 'assert'

const ARQ = new URL('./limites-ia.gs', import.meta.url).pathname

function montar() {
  const store = new Map()
  const cache = {
    get: (k) => (store.has(k) ? store.get(k) : null),
    put: (k, v) => store.set(k, v),
    remove: (k) => store.delete(k)
  }
  const sandbox = {
    CacheService: { getScriptCache: () => cache },
    console
  }
  vm.createContext(sandbox)
  vm.runInContext(fs.readFileSync(ARQ, 'utf8'), sandbox)
  return sandbox
}

let passou = 0
function teste(nome, fn) {
  fn()
  passou++
  console.log('ok -', nome)
}

teste('conversar permite até o limite e bloqueia depois', () => {
  const s = montar()
  for (let i = 0; i < 60; i++) s.verificarLimiteIA('aluno@exemplo.com', 'conversar')
  assert.throws(() => s.verificarLimiteIA('aluno@exemplo.com', 'conversar'), /limite de mensagens/)
})

teste('limite é por aluno, outro aluno não é afetado', () => {
  const s = montar()
  for (let i = 0; i < 60; i++) s.verificarLimiteIA('aluno@exemplo.com', 'conversar')
  s.verificarLimiteIA('outro@exemplo.com', 'conversar')
})

teste('limite é por ação', () => {
  const s = montar()
  for (let i = 0; i < 20; i++) s.verificarLimiteIA('aluno@exemplo.com', 'replay')
  assert.throws(() => s.verificarLimiteIA('aluno@exemplo.com', 'replay'), /limite de análises de replay/)
  s.verificarLimiteIA('aluno@exemplo.com', 'conversar')
})

teste('teto geral diário segura a soma das ações', () => {
  const s = montar()
  // 60 conversa + 40 tutor + 20 replay + 20 prontuário + 10 desafio = 150
  for (let i = 0; i < 60; i++) s.verificarLimiteIA('aluno@exemplo.com', 'conversar')
  for (let i = 0; i < 40; i++) s.verificarLimiteIA('aluno@exemplo.com', 'tutor')
  for (let i = 0; i < 20; i++) s.verificarLimiteIA('aluno@exemplo.com', 'replay')
  for (let i = 0; i < 20; i++) s.verificarLimiteIA('aluno@exemplo.com', 'prontuario')
  for (let i = 0; i < 10; i++) s.verificarLimiteIA('aluno@exemplo.com', 'gerar_desafio')
  assert.throws(() => s.verificarLimiteIA('aluno@exemplo.com', 'boas_vindas'), /limite diário de uso da IA/)
})

teste('ação sem limite próprio ainda conta no teto geral', () => {
  const s = montar()
  for (let i = 0; i < 150; i++) s.verificarLimiteIA('aluno@exemplo.com', 'avaliar')
  assert.throws(() => s.verificarLimiteIA('aluno@exemplo.com', 'avaliar'), /limite diário/)
})

teste('validarTextoIA aceita dentro do teto e recusa acima', () => {
  const s = montar()
  assert.equal(s.validarTextoIA('abc', 2000, 'mensagem'), 'abc')
  assert.equal(s.validarTextoIA(null, 2000, 'mensagem'), '')
  assert.throws(() => s.validarTextoIA('x'.repeat(2001), 2000, 'mensagem'), /tamanho permitido/)
})

teste('validarHistoricoIA limita itens e tamanho de cada item', () => {
  const s = montar()
  assert.deepEqual(s.validarHistoricoIA(null, 10, 2000), [])
  const ok = Array.from({ length: 10 }, () => ({ role: 'terapeuta', texto: 'oi' }))
  assert.equal(s.validarHistoricoIA(ok, 10, 2000).length, 10)
  assert.throws(() => s.validarHistoricoIA([...ok, { texto: 'oi' }], 10, 2000), /longa demais/)
  assert.throws(
    () => s.validarHistoricoIA([{ texto: 'x'.repeat(2001) }], 10, 2000),
    /tamanho permitido/
  )
  assert.throws(() => s.validarHistoricoIA('não é lista', 10, 2000), /formato inválido/)
})

console.log(passou + ' testes de limites de IA aprovados')
