// =============================================================================
// LIMITES DE USO DAS AÇÕES DE IA — cole como um NOVO arquivo no editor do
// Apps Script (Arquivo → + → Script, nomeie "LimitesIA").
//
// Por que existe: as ações de IA não tinham limite de uso por aluno. Um aluno, ou um script com o token de um aluno, pode repetir a
// chamada centenas de vezes e consumir a cota da IA da turma inteira. Este
// arquivo coloca um contador por aluno e por ação, guardado no CacheService,
// com teto geral diário. Os números são generosos para estudo pesado e só
// seguram abuso.
//
// Como usar no roteador, depois de emailAutenticadoEAutorizado:
//   verificarLimiteIA(email, 'conversar');
//
// A validação de tamanho fica aqui também, para a IA nunca receber texto
// gigante: validarTextoIA e validarHistoricoIA lançam erro amigável antes
// da chamada.
// =============================================================================

var LIMITES_IA = {
  conversar:     { maximo: 60,  janelaSegundos: 3600,  rotulo: 'mensagens na conversa com o paciente' },
  replay:        { maximo: 20,  janelaSegundos: 86400, rotulo: 'análises de replay' },
  gerar_desafio: { maximo: 10,  janelaSegundos: 86400, rotulo: 'desafios compostos' },
  tutor:         { maximo: 40,  janelaSegundos: 86400, rotulo: 'perguntas ao tutor' },
  prontuario:    { maximo: 20,  janelaSegundos: 86400, rotulo: 'prontuários gerados' },
  relatorio_evolucao: { maximo: 10, janelaSegundos: 86400, rotulo: 'relatórios de evolução' },
  analise_diario: { maximo: 20, janelaSegundos: 86400, rotulo: 'análises do diário' },
  boas_vindas:   { maximo: 20,  janelaSegundos: 86400, rotulo: 'mensagens de boas-vindas' }
};

var LIMITE_IA_GERAL = { maximo: 150, janelaSegundos: 86400 };

function chaveLimiteIA(email, acao, janelaSegundos, agoraMs) {
  var janela = Math.floor(agoraMs / (janelaSegundos * 1000));
  return 'limite_ia:' + acao + ':' + String(email || '').toLowerCase() + ':' + janela;
}

function contarUsoIA(cache, chave, maximo, janelaSegundos, mensagem) {
  var atual = Number(cache.get(chave) || 0);
  if (atual >= maximo) {
    throw new Error(mensagem);
  }
  // O cache do Apps Script aceita no máximo 21600 segundos por item. Para a
  // janela diária, o contador vive 6 horas e a chave muda a cada dia, então
  // na prática o teto diário vale por blocos de até 6 horas dentro do dia.
  // É uma proteção contra abuso, não uma contabilidade exata.
  cache.put(chave, String(atual + 1), Math.min(janelaSegundos, 21600));
  return atual + 1;
}

function verificarLimiteIA(email, acao) {
  var cache = CacheService.getScriptCache();
  var agora = Date.now();
  var limite = LIMITES_IA[acao];
  if (limite) {
    var periodo = limite.janelaSegundos <= 3600 ? 'nesta hora' : 'hoje';
    contarUsoIA(
      cache,
      chaveLimiteIA(email, acao, limite.janelaSegundos, agora),
      limite.maximo,
      limite.janelaSegundos,
      'Você atingiu o limite de ' + limite.rotulo + ' ' + periodo +
        '. Continue estudando pelas outras atividades e tente novamente mais tarde.'
    );
  }
  contarUsoIA(
    cache,
    chaveLimiteIA(email, 'geral', LIMITE_IA_GERAL.janelaSegundos, agora),
    LIMITE_IA_GERAL.maximo,
    LIMITE_IA_GERAL.janelaSegundos,
    'Você atingiu o limite diário de uso da IA. Continue estudando pelas outras atividades e tente novamente amanhã.'
  );
}

function validarTextoIA(valor, maximoCaracteres, rotulo) {
  var texto = String(valor === undefined || valor === null ? '' : valor);
  if (texto.length > maximoCaracteres) {
    throw new Error('O campo ' + rotulo + ' passou do tamanho permitido. Resuma o texto e tente novamente.');
  }
  return texto;
}

function validarHistoricoIA(historico, maximoItens, maximoCaracteresPorItem) {
  if (historico === undefined || historico === null) return [];
  if (!Array.isArray(historico)) {
    throw new Error('Histórico da conversa em formato inválido.');
  }
  if (historico.length > maximoItens) {
    throw new Error('A conversa ficou longa demais para continuar nesta sessão. Encerre e comece uma nova.');
  }
  historico.forEach(function (item) {
    var texto = item && (item.texto !== undefined ? item.texto : item.content);
    validarTextoIA(texto, maximoCaracteresPorItem, 'histórico da conversa');
  });
  return historico;
}
