# Fase 3B do lote 3: roteiro de aplicação no Apps Script

Base: conferências somente leitura de 30/12/2026 no projeto corpo sena.
Frontend já envia token em conversar, replay, gerar_desafio, plantao_gerar e
desafio_semanal, e esse frontend já está no ar. Nada aqui foi aplicado ainda.

Achados que moldam o roteiro:

- conversar e replay são as únicas ações abertas que chamam IA.
  gerar_desafio, plantao_gerar e desafio_semanal sorteiam de listas fixas.
- tutor, prontuario, relatorio_evolucao, emitir_certificado e
  reenviar_certificado já chamam emailAutenticadoEAutorizado.
- Cada case tem try/catch próprio e devolve erro em mensagem, então erro
  lançado pela checagem ou pelo limite chega limpo ao aluno.
- avaliarPlantao já tem mínimo de 50 e máximo de 5000 caracteres.
- O contador usa CacheService do script, mesmo padrão do OTP e do ranking.

## Passo 1: arquivo novo LimitesIA

Criar arquivo de script chamado LimitesIA e colar o conteúdo de
limites-ia.gs deste repositório, sem mudar nada.

## Passo 2: Código.gs, cases abertos

Em cada case abaixo, inserir as linhas antes da chamada da função, dentro
do try que já existe.

conversar, antes de responderComoPaciente:

    payload.email = emailAutenticadoEAutorizado(payload);
    verificarLimiteIA(payload.email, 'conversar');
    validarTextoIA(payload.mensagem, 2000, 'mensagem');
    validarHistoricoIA(payload.historico, 12, 2000);

replay, antes de gerarReplayAnotado:

    payload.email = emailAutenticadoEAutorizado(payload);
    verificarLimiteIA(payload.email, 'replay');
    validarTextoIA(payload.resposta, 5000, 'resposta');
    validarTextoIA(payload.fortes, 5000, 'pontos fortes');
    validarTextoIA(payload.atencao, 5000, 'pontos de atenção');
    validarTextoIA(payload.prescricao, 5000, 'prescrição');

gerar_desafio, antes de gerarPacienteDesafio. Sem IA, mas o conteúdo é do
aluno pago e o nível precisa ficar entre 1 e 3 para a nota mínima sair certa:

    payload.email = emailAutenticadoEAutorizado(payload);
    if ([1, 2, 3].indexOf(Number(payload.nivel)) === -1) {
      throw new Error('Nível de desafio inválido.');
    }
    payload.nivel = Number(payload.nivel);

plantao_gerar, antes de gerarPlantao:

    payload.email = emailAutenticadoEAutorizado(payload);

desafio_semanal fica como está: público, sem IA, perfil fixo da semana.

## Passo 3: Código.gs, limite nas ações de IA já fechadas

Depois da linha de emailAutenticadoEAutorizado de cada case:

- tutor: verificarLimiteIA(payload.dados.email, 'tutor');
- prontuario, relatorio_evolucao, analise_diario e boas_vindas chamam a
  autenticação inline como primeiro argumento da função geradora. Nesses
  quatro, inserir antes da linha geradora payload.email =
  emailAutenticadoEAutorizado(payload); e verificarLimiteIA(payload.email,
  nome da ação); e trocar o argumento inline por payload.email.

avaliar fica fora do limite próprio por ser o coração da aula, mas pode
entrar no teto geral depois, se o uso real mostrar necessidade.

## Passo 4: Plantão.gs, neutralizar campos restantes

Em salvarCasoPlantao, no appendRow, trocar email, curso, idPlantao e perfil
por neutralizarFormula de cada um, igual resposta e feedback já fazem.
O trecho pronto está em plantao.gs deste repositório.

## Passo 5: salvar, implantar e testar

1. Salvar tudo sem implantar e reler os trechos alterados.
2. Implantar como nova versão, mantendo a Versão 90 como volta rápida.
3. Testar sem token pelo proxy público: conversar, replay, gerar_desafio e
   plantao_gerar devem responder erro de sessão ou acesso, sem chamar a IA.
4. Testar logado no site: conversa com paciente, replay, desafio composto,
   plantão, tutor e prontuário funcionando.
5. Se algo falhar, voltar a implantação para a versão anterior e corrigir.

## Limites aplicados

conversar 60 por hora, replay 20 por dia, tutor 40 por dia, prontuário 20
por dia, relatório 10 por dia, análise do diário 20 por dia, boas-vindas 20
por dia e teto geral de 150 ações de IA por dia por aluno. O contador vive
no cache do script, com validade máxima de 6 horas por item, então o teto
diário vale em blocos de até 6 horas dentro do dia. É proteção contra
abuso, não contabilidade exata.

## Correções da conferência de aplicação, 31/12/2026

- gerar_desafio chama gerarPacienteDesafio(payload.curso, payload.aula,
  payload.nivel), nessa ordem.
- plantao_gerar chama gerarPlantao(payload.curso).
- prontuario, relatorio_evolucao, analise_diario e boas_vindas não
  reatribuem payload.email, a autenticação vai inline na chamada geradora.
