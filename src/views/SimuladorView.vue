<template>
<div class="sim-page">

  <!-- Login (código por e-mail — ver appscript/autenticacao.gs) -->
  <LoginModal v-if="mostrarLoginModal" @success="aoLogarSimulador" />

  <!-- Prontuário Modal -->
  <div class="prontuario-overlay" id="prontuarioOverlay">
    <div class="prontuario-modal" id="prontuarioConteudo" role="dialog" aria-modal="true" aria-label="Prontuário desta sessão">
      <!-- Gerado dinamicamente -->
    </div>
  </div>

  <div class="supervisor-overlay" id="supervisorOverlay">
    <div class="supervisor-card" role="dialog" aria-modal="true" aria-labelledby="tituloSupervisor">
      <div class="supervisor-header">
        <div class="supervisor-eyebrow">Supervisão clínica</div>
        <h2 id="tituloSupervisor">Autoavaliação antes da IA</h2>
        <p>Antes de enviar sua resposta para avaliação, responda honestamente sobre sua própria condução. A IA vai comparar a sua percepção com o que ela encontrou.</p>
      </div>
      <div class="supervisor-body" id="supervisorItems">
        <!-- Itens gerados dinamicamente -->
      </div>
      <div class="supervisor-footer">
        <button class="supervisor-btn-cancel" @click="cancelarSupervisor">Voltar e revisar</button>
        <button class="supervisor-btn-submit" @click="confirmarSupervisor">Enviar para avaliação →</button>
      </div>
    </div>
  </div>

  <div class="gate-loading" id="gateLoading" role="status">Verificando seu acesso...</div>

  <div class="shell" id="appShell" style="display:none;">
    <section class="hero">
      <div class="acess-btns">
        <button type="button" class="acess-btn" @click="toggleTema" :aria-pressed="String(prefs.claro)" title="Alternar tema claro/escuro" aria-label="Tema claro"><Icone nome="sol" /></button>
        <button type="button" class="acess-btn" @click="toggleAltoContraste" :aria-pressed="String(prefs.contraste)" title="Alto contraste" aria-label="Alto contraste">◐</button>
        <button type="button" class="acess-btn" @click="toggleReduzirMovimento" :aria-pressed="String(prefs.movimento)" title="Reduzir movimento" aria-label="Reduzir animações da interface">⊘</button>
      </div>
      <div class="hero-top">
        <div class="seal"></div>
        <div class="hero-copy">
          <div class="eyebrow">Ambiente de simulação clínica</div>
          <h1>SENA</h1>
          <p>Sistema Evolutivo de Neuroaprendizagem Aplicada. Um ambiente de prática guiado pela base curricular do IBSDH.</p>
        </div>
      </div>
      <div class="status-grid">
        <div class="status-card"><div class="status-label">Aluno</div><div class="status-value primary" id="operatorDisplay"></div></div>
        <div class="status-card"><div class="status-label">Curso</div><div class="status-value" id="courseDisplay"></div></div>
        <div class="status-card"><div class="status-label">Aula</div><div class="status-value" id="lessonDisplay"></div></div>
        <div class="status-card"><div class="status-label">Nota mínima</div><div class="status-value critical" id="thresholdValue"></div></div>
      </div>
    </section>

    <div class="layout">
      <section class="card">
        <div class="card-header">
          <div class="card-dot" id="statusDot"></div>
          <div class="card-title">Paciente virtual e cenário clínico</div>
        </div>
        <div class="card-body">
          <!-- Este é o único lugar onde os erros de envio aparecem, e ele fica
               no cartão do PACIENTE — no desktop, na coluna da ESQUERDA,
               enquanto o botão "Enviar resposta" está na coluna da direita.
               role="alert" garante ao menos o anúncio; a correção visual
               (mensagem junto do botão) está proposta no relatório. -->
          <div class="alert" id="alertBox" role="alert"></div>
          <div class="patient-shell">
            <div class="patient-hero" id="patientCard">
              <AvatarPaciente
                v-if="pacienteAtivo"
                :estado="estadoAvatar"
                :falando="falandoAvatar"
                :reduzir-movimento="prefs.movimento"
                class="patient-avatar"
              />
              <div class="patient-id" id="patientId">Patient ID: NULL</div>
              <div class="patient-name" id="patientType">Standby</div>
              <div class="patient-desc" id="patientDesc">Gere um paciente virtual para receber o perfil clínico, as resistências predominantes e a abordagem recomendada para esta aula.</div>
            </div>
            <div class="patient-grid" id="patientStats" style="display:none;">
              <div class="mini-panel"><div class="mini-title">Resistências do paciente</div><ul class="mini-list" id="resistanceList"></ul></div>
              <div class="mini-panel"><div class="mini-title">Abordagem recomendada</div><div class="mini-text" id="approachText"></div></div>
            </div>
            <div class="estado-paciente" id="estadoPaciente">
              <div class="estado-icon" id="estadoIcon" aria-hidden="true"></div>
              <div class="estado-info">
                <div class="estado-label">Estado do paciente</div>
                <div class="estado-valor" id="estadoValor">Neutro</div>
              </div>
              <div class="estado-barra-wrap">
                <div class="estado-barra" id="estadoBarra" style="width:50%;background:var(--text-faint);"></div>
              </div>
            </div>
            <button class="primary-btn" @click="initializeSimulation" id="initBtn">Gerar paciente virtual</button>
            <button class="desafio-btn" @click="mostrarSeletorNivel" id="desafioBtn">Modo Desafio — paciente composto</button>

            <div class="desafio-nivel-selector" id="desafioNivelSelector">
              <div class="desafio-nivel-title">Escolha o nível de dificuldade</div>
              <div class="nivel-btns">
                <button class="nivel-btn nivel-1" @click="gerarDesafio(1)">Intermediário<br><small>Nota min: 8</small></button>
                <button class="nivel-btn nivel-2" @click="gerarDesafio(2)">Avançado<br><small>Nota min: 9</small></button>
                <button class="nivel-btn nivel-3" @click="gerarDesafio(3)">Extremo<br><small>Nota min: 10</small></button>
              </div>
            </div>

            <div id="desafioCard" style="display:none;"></div>
            <div class="selo-desafio" id="seloDesafio">
              <div class="selo-icon"><Icone nome="trofeu" :tamanho="26" /></div>
              <div class="selo-info">
                <div class="selo-label">Selo conquistado</div>
                <div class="selo-nome" id="seloNome"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div class="card-dot active"></div>
          <div class="card-title">Resposta clínica e avaliação</div>
        </div>
        <div class="card-body">
          <div class="boas-vindas-bar" id="boasVindasBar">
            <div class="boas-vindas-eyebrow">SENA — Simulador Clínico</div>
            <div class="boas-vindas-texto" id="boasVindasTexto"></div>
          </div>
          <div class="input-panel" id="inputModule">
            <div class="section-block">
              <div class="section-title">Critério base da aula</div>
              <div class="section-body" id="criteriaBox"></div>
            </div>
            <div class="section-block">
              <div class="section-title alt">Como responder melhor</div>
              <div class="section-body">Explique sua condução de forma prática:
1. como você inicia o contato e cria rapport;
2. o que observa ou identifica;
3. qual intervenção aplica;
4. como adapta ao perfil do paciente;
5. como valida, fecha e conduz os próximos passos.</div>
            </div>

            <!-- Barra de áudio -->
            <div class="audio-bar">
              <button class="mic-btn" id="micBtn" @click="toggleGravacao" title="Gravar resposta por voz" aria-label="Gravar resposta por voz"><Icone nome="microfone" :tamanho="18" /></button>
              <div class="audio-info">
                <div class="audio-label">Resposta por voz</div>
                <div class="audio-status" id="audioStatus" role="status">Clique no microfone para falar sua resposta</div>
              </div>
              <div class="audio-lang">
                <label class="sr-only" for="audioLang">Idioma do reconhecimento de voz</label>
                <select id="audioLang" title="Idioma">
                  <option value="pt-BR" selected>PT-BR</option>
                  <option value="en-US">EN-US</option>
                  <option value="es-ES">ES</option>
                </select>
              </div>
            </div>

            <label class="sr-only" for="clinicalInput">Sua condução clínica</label>
            <textarea id="clinicalInput" aria-describedby="charCount" placeholder="Descreva sua condução clínica de forma prática e objetiva.

Inclua:
- como você inicia;
- o que observa ou calibra;
- que técnica ou estratégia utiliza;
- como lida com as resistências do perfil;
- como verifica se houve avanço.

Mínimo: 50 caracteres | Máximo: 5000 caracteres"></textarea>

            <div class="input-footer">
              <div class="count" id="charCount">0 caracteres | mínimo: 50</div>
              <button class="primary-btn" @click="submitAnalysis" id="submitBtn" style="width:auto;min-width:220px;">Enviar resposta</button>
            </div>
          </div>

          <!-- Tutor -->
          <div class="section-block" style="margin-top:16px;">
            <div class="section-title alt">Tutor SENA</div>
            <div class="section-body" style="margin-bottom:12px;">Tire dúvidas sobre esta aula, conceitos, aplicação prática e critérios. O tutor explica, mas não entrega uma resposta pronta para avaliação.</div>
            <label class="sr-only" for="tutorInput">Sua dúvida para o tutor</label>
            <textarea id="tutorInput" aria-describedby="tutorCount" placeholder="Digite sua dúvida sobre esta aula..." style="min-height:120px;"></textarea>
            <div class="input-footer" style="margin-top:12px;">
              <div class="count" id="tutorCount">0 caracteres</div>
              <button class="ghost-btn" @click="perguntarTutor" id="tutorBtn" style="width:auto;min-width:220px;margin-top:0;">Perguntar ao tutor</button>
            </div>
            <div id="tutorLoading" role="status" style="display:none;margin-top:14px;color:var(--text-soft);font-size:14px;">O tutor está preparando a resposta...</div>
            <div id="tutorResponseWrap" style="display:none;margin-top:14px;" class="result-block">
              <div class="result-block-title mid">Resposta do tutor</div>
              <div class="result-block-text" id="tutorResponse"></div>
            </div>
          </div>

          <!-- Seletor de modo -->
          <div class="mode-selector" id="modeSelector">
            <button class="mode-btn active" id="modeTxtBtn" @click="setMode('texto')"><Icone nome="lapis" :tamanho="14" /> Modo Texto</button>
            <button class="mode-btn" id="modeConvBtn" @click="setMode('conversa')"><Icone nome="chat" :tamanho="14" /> Modo Conversa <span style="font-size:10px;opacity:.7;">· voz</span></button>
          </div>

          <!-- Chat de simulação bidirecional -->
          <div class="chat-panel" id="chatPanel">
            <!-- A fala do paciente chega de forma assíncrona: sem região viva,
                 quem usa leitor de tela não percebe que a resposta chegou.
                 "polite" espera a leitura atual terminar. -->
            <div class="chat-messages" id="chatMessages" role="log" aria-live="polite" aria-label="Conversa com o paciente virtual">
              <div class="chat-empty" id="chatEmpty">O paciente está aguardando você iniciar a sessão.<br>Digite sua primeira fala como terapeuta.</div>
            </div>
            <div class="chat-typing" id="chatTyping" aria-hidden="true">
              <div class="chat-avatar" style="width:32px;height:32px;border-radius:10px;background:color-mix(in srgb, var(--danger) 12%, transparent);border:1px solid color-mix(in srgb, var(--danger) 20%, transparent);display:grid;place-items:center;font-size:14px;color:var(--danger);font-weight:800;">P</div>
              <div class="typing-dots">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
              </div>
            </div>
            <div class="chat-input-row">
              <label class="sr-only" for="chatInput">Sua fala como terapeuta</label>
              <textarea class="chat-input" id="chatInput" placeholder="Digite sua fala como terapeuta..." rows="1"></textarea>
              <button class="chat-send-btn" id="chatSendBtn" @click="enviarMensagemChat" title="Enviar mensagem" aria-label="Enviar mensagem">➤</button>
            </div>
            <div class="chat-footer">
              <span class="chat-turns" id="chatTurns">0 trocas</span>
              <button type="button" class="voz-toggle" id="vozToggle" @click="toggleVozPaciente"
                      :aria-pressed="String(vozLigada)"
                      title="Ativar voz do paciente (Chrome)">
                <span class="voz-toggle-dot" aria-hidden="true"></span>
                <span id="vozLabel">Voz do paciente</span>
              </button>
              <button class="chat-encerrar" id="chatEncerrarBtn" @click="encerrarSessaoChat" disabled>Encerrar sessão e avaliar</button>
            </div>
          </div>

          <div class="processing" id="processingModule" role="status">
            <div>
              <div class="orbital"><div class="ring"></div><div class="ring"></div><div class="ring"></div><div class="core"></div></div>
              <div class="processing-title">Analisando sua resposta</div>
              <div class="processing-copy">O SENA está comparando sua condução com a base curricular da aula e com o perfil clínico gerado.</div>
            </div>
          </div>

          <div class="result-panel" id="resultModule">
            <div class="score-card" id="scoreCard">
              <div class="result-tag" id="resultBadge">Status</div>
              <div class="score-number" id="scoreDisplay">0.0</div>
              <div class="score-sub">Nota mínima exigida: <span id="thresholdDisplay"></span>/10</div>
            </div>
            <div class="result-grid">
              <div class="result-block"><div class="result-block-title good">Sinais de competência</div><div class="result-block-text" id="positiveAnalysis"></div></div>
              <div class="result-block"><div class="result-block-title bad">Pontos de atenção</div><div class="result-block-text" id="negativeAnalysis"></div></div>
              <div class="result-block"><div class="result-block-title mid">Prescrição de desenvolvimento</div><div class="result-block-text" id="prescriptionAnalysis"></div></div>
              <div class="result-block" id="nextStepBox" style="display:none;"><div class="result-block-title mid">Próximo passo</div><div class="result-block-text" id="nextStepText"></div></div>

              <!-- Comparação supervisor x IA -->
              <div class="supervisor-compare" id="supervisorCompare" style="display:none;">
                <div class="supervisor-compare-title">Supervisão — sua percepção vs a IA</div>
                <div class="compare-grid" id="compareGrid"></div>
              </div>
            </div>
            <button class="ghost-btn" id="retryBtn" @click="resetForRetry" style="display:none;">Fazer nova tentativa</button>
            <button class="prontuario-btn" id="prontuarioBtn" @click="abrirProntuario">Ver prontuário desta sessão</button>
            <button class="ghost-btn" id="backBtn" @click="voltarAoPainel" style="display:none;margin-top:8px;border-color:color-mix(in srgb, var(--cyan) 15%, transparent);color:var(--cyan);">← Voltar ao painel</button>

            <!-- Contraste com a tentativa anterior -->
            <div class="contraste-section" id="contrasteSection">
              <button type="button" class="contraste-header" :aria-expanded="String(aberto.contraste)" aria-controls="contrasteBody" @click="toggleContraste">
                <span class="contraste-title">O que mudou desde a tentativa anterior</span>
                <span class="contraste-chevron" aria-hidden="true">▼</span>
              </button>
              <div class="contraste-body" id="contrasteBody"></div>
            </div>

            <!-- Replay com marcações -->
            <div class="replay-section" id="replaySection">
              <button type="button" class="replay-header" :aria-expanded="String(aberto.replay)" aria-controls="replayBody" @click="toggleReplay">
                <span class="replay-title">Replay — veja sua resposta marcada pela IA</span>
                <span class="replay-chevron" aria-hidden="true">▼</span>
              </button>
              <div class="replay-body" id="replayBody"></div>
            </div>

            <!-- Comparação anônima -->
            <div class="comparacao-section" id="comparacaoSection">
              <button type="button" class="comparacao-header" :aria-expanded="String(aberto.comparacao)" aria-controls="comparacaoBody" @click="toggleComparacao">
                <span class="comparacao-title">Ver como outros alunos responderam</span>
                <span class="comparacao-chevron" aria-hidden="true">▼</span>
              </button>
              <div class="comparacao-body" id="comparacaoBody"></div>
            </div>

            <!-- Diário Clínico -->
            <div class="diario-section" id="diarioSection">
              <button type="button" class="diario-header" :aria-expanded="String(aberto.diario)" aria-controls="diarioBody" @click="toggleDiario">
                <span class="diario-title">Diário clínico — registre sua reflexão</span>
                <span class="diario-chevron" aria-hidden="true">▼</span>
              </button>
              <div class="diario-body" id="diarioBody">
                <label class="sr-only" for="diarioInput">Sua reflexão no diário clínico</label>
                <textarea class="diario-textarea" id="diarioInput" placeholder="O que você percebeu sobre sua própria condução? Que padrão notou? O que faria diferente?"></textarea>
                <div class="diario-actions">
                  <button class="diario-btn-salvar" @click="salvarDiario" id="diarioBtnSalvar">Salvar reflexão</button>
                  <button class="diario-btn-analise" @click="analisarDiario" id="diarioBtnAnalise">Ver análise semanal da IA</button>
                </div>
                <div class="diario-status" id="diarioStatus" role="status"></div>
                <div class="diario-analise-box" id="diarioAnaliseBox">
                  <div class="diario-analise-title">Análise de padrões — Supervisor IA</div>
                  <div class="diario-analise-text" id="diarioAnaliseText"></div>
                </div>
                <div class="diario-entradas" id="diarioEntradas"></div>
              </div>
            </div>

            <!-- Histórico de tentativas -->
            <div class="historico-section" id="historicoSection">
              <button type="button" class="historico-toggle" id="historicoToggle"
                      :aria-expanded="String(aberto.historico)" aria-controls="historicoLista"
                      @click="toggleHistorico">
                <span id="historicoLabel">Ver tentativas anteriores</span>
                <span class="historico-chevron" aria-hidden="true">▼</span>
              </button>
              <div class="historico-lista" id="historicoLista"></div>
            </div>
          </div>
        </div>
      </section>
    </div>
    <div class="footer-note">IBSDH — Instituto Bruno Sena de Desenvolvimento Humano</div>
  </div>

  <!-- Mobile Navigation -->
  <nav class="mobile-nav" id="mobileNav" aria-label="Atalhos do simulador">
    <a href="#inicio" @click.prevent="scrollParaTopo" class="mobile-nav-item" data-nav="inicio"><Icone nome="casa" /><span>Início</span></a>
    <a href="#paciente" @click.prevent="scrollPara('patientCard')" class="mobile-nav-item" data-nav="paciente"><Icone nome="usuario" /><span>Paciente</span></a>
    <a href="#resposta" @click.prevent="scrollPara('inputModule')" class="mobile-nav-item" data-nav="resposta"><Icone nome="lapis" /><span>Resposta</span></a>
    <a href="#resultado" @click.prevent="scrollPara('resultModule')" class="mobile-nav-item" data-nav="resultado"><Icone nome="grafico" /><span>Resultado</span></a>
  </nav>
</div>
</template>

<script setup>
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import { useAccessibility } from '../composables/useAccessibility'
import { juntarSemDuplicar, montarTextoDaSessao } from '../composables/useTranscricao'
import { estaAutenticado, getToken, getEmailExibicao, limparSessao, pareceErroDeSessao } from '../composables/useAuth'
import { callApi, TIMEOUT_IA_MS } from '../composables/useApi'
import Icone from '../components/Icone.vue'
import LoginModal from '../components/LoginModal.vue'
import AvatarPaciente from '../components/AvatarPaciente.vue'

// ── ACESSIBILIDADE (composable compartilhado) ──────────────────────
// Usa as mesmas chaves de localStorage do Dashboard, para que o tema/alto
// contraste/reduzir movimento escolhido numa tela valha também na outra.
const {
  carregarPreferencias,
  toggleTema: _toggleTema,
  toggleAltoContraste: _toggleAltoContraste,
  toggleReduzirMovimento: _toggleReduzirMovimento
} = useAccessibility({ tema: 'sena_tema', altoContraste: 'sena_alto_contraste', reduzirMovimento: 'sena_reduzir_movimento' })

// Mesmo espelho reativo do Dashboard, pelo mesmo motivo (aria-pressed).
const prefs = reactive({ claro: false, contraste: false, movimento: false })
function lerPrefs() {
  const c = document.body.classList
  prefs.claro = c.contains('tema-claro')
  prefs.contraste = c.contains('alto-contraste')
  prefs.movimento = c.contains('reduzir-movimento')
}
function toggleTema() { _toggleTema(); lerPrefs() }
function toggleAltoContraste() { _toggleAltoContraste(); lerPrefs() }
function toggleReduzirMovimento() { _toggleReduzirMovimento(); lerPrefs() }

// ── CONFIGURAÇÃO ────────────────────────────────────────────────────
const MIN_CHARS = 50
const MAX_CHARS = 5000

// Estado das seções dobráveis. Existe só para alimentar aria-expanded: a
// abertura em si continua sendo feita pela classe .open, como antes, para não
// mexer no CSS (e no risco) das duas telas maiores. Sem aria-expanded, um
// <button> que abre conteúdo não informa se está aberto ou fechado — falha de
// 4.1.2 (Nome, Função, Valor).
const aberto = reactive({
  contraste: false, replay: false, comparacao: false, diario: false, historico: false
})
const vozLigada = ref(false)
const mostrarLoginModal = ref(false)

const urlParams = new URLSearchParams(window.location.search)
const SYSTEM = {
  operator: '',
  protocol: urlParams.get('curso') || '',
  module: urlParams.get('aula') || '',
  // Vindo do botão Aceitar da tela do Desafio Semanal. Sem ler isto, o
  // aluno aceitava o desafio e recebia um paciente sorteado comum.
  desafioSemanal: urlParams.get('desafio') === 'semanal',
  threshold: 7,
  criteria: ''
}

// Perfil oficial da semana, buscado no backend ao abrir pelo desafio.
// Não vem na URL de propósito: assim o aluno não troca o paciente da
// semana editando o link.
let perfilSemanal = null

const PERFIS_CLINICOS = {
  'Ansioso': {
    nome: 'Ansioso',
    descricao: 'Paciente agitado, fala acelerada, respiração superficial, catastrofização frequente, necessidade de controle excessivo, dificuldade de tolerância à incerteza',
    resistencias: ['Interrompe com "e se"', 'Antecipa problemas', 'Não tolera silêncio terapêutico'],
    abordagem_ideal: 'Rapport respiratório primeiro, validação antes de intervenção, ritmo mais lento'
  },
  'Cético': {
    nome: 'Cético',
    descricao: 'Paciente desconfiado, questiona metodologia, testa credibilidade do terapeuta, linguagem racional excessiva, dificuldade de vulnerabilidade',
    resistencias: ['"Isso realmente funciona?"', 'Pede evidências', 'Testa autoridade'],
    abordagem_ideal: 'Credibilização rápida, referenciação, convite à experiência direta, menos promessas'
  },
  'Evitativo': {
    nome: 'Evitativo',
    descricao: 'Paciente com respostas vagas, muda de assunto quando aprofundado, dificuldade de acesso emocional, intelectualização defensiva, evita contato visual',
    resistencias: ['Respostas de uma palavra', 'Muda de assunto', '"Não sei"/"Talvez"'],
    abordagem_ideal: 'Perguntas mais específicas, confronto gentil, foco no corporal, paciência'
  },
  'Intelectualizador': {
    nome: 'Intelectualizador',
    descricao: 'Paciente que raciocina demais, distanciamento somático, analisa próprio processo, dificuldade de experiência direta, teorização excessiva',
    resistencias: ['Explicações longas', 'Analisa a técnica em vez de fazê-la', 'Distância emocional'],
    abordagem_ideal: 'Convite à experiência direta, interromper raciocínio, foco em sensações corporais'
  },
  'Dissociado': {
    nome: 'Dissociado',
    descricao: 'Paciente desconectado do presente, narrativa fragmentada, pouca presença corporal, olhar perdido, dificuldade de foco sustentado',
    resistencias: ['Falta de continuidade na fala', 'Não responde diretamente', 'Ausência de contato'],
    abordagem_ideal: 'Ancoragem no presente, orientação espacial, ativação corporal, fragmentação da sessão'
  },
  'Depressivo': {
    nome: 'Depressivo',
    descricao: 'Paciente com energia baixa, fala lenta, pessimismo, retraimento, dificuldade de engajamento, possível ideação suicida (avaliação de risco)',
    resistencias: ['"Não adianta nada"', 'Falta de motivação', 'Desistência rápida'],
    abordagem_ideal: 'Ativação gradual, pequenos passos, validação do sofrimento, estruturação, avaliação de segurança'
  },
  'Histriônico': {
    nome: 'Histriônico',
    descricao: 'Paciente dramático, emoções intensas e rápidas, busca atenção, linguagem colorida, sedução, dificuldade de foco',
    resistencias: ['Dramatização', 'Fuga em emoções', 'Não completa tarefas'],
    abordagem_ideal: 'Contenção, estrutura firme, direcionamento, foco em resultados concretos'
  },
  'Obsessivo': {
    nome: 'Obsessivo',
    descricao: 'Paciente rígido, detalhista, perfeccionista, dificuldade de delegar, controle excessivo, ansiedade com imperfeição',
    resistencias: ['Detalhes excessivos', 'Não aceita "bom o suficiente"', 'Procrastinação por perfeição'],
    abordagem_ideal: 'Estrutura clara, flexibilidade modelada, foco no processo não no resultado'
  }
}

let activeProfile = null
let processing = false

// ── AVATAR DO PACIENTE (presença visual, não fonte de verdade) ──────
// Espelhos reativos de coisas que já existiam como DOM/variável solta,
// só para o AvatarPaciente.vue ter o que consumir via prop. Não
// substituem `activeProfile` nem a manipulação de #estadoIcone/#estadoBarra
// abaixo — só somam a leitura visual ao que já existe.
const pacienteAtivo = ref(false) // vira true na primeira geração, nunca volta a false
const estadoAvatar = ref('neutro') // mesmo vocabulário de ESTADOS_EMOCIONAIS
const falandoAvatar = ref(false) // true entre utter.onstart e utter.onend

// Utilitário de Segurança (Proteção XSS)
function sanitize(str) {
  if (!str) return ''
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// ── EMAIL / ACESSO ──────────────────────────────────────────────────
// Chamado pelo LoginModal depois que o código por e-mail foi confirmado (ver
// appscript/autenticacao.gs). SYSTEM.operator guarda o e-mail só para exibição
// (saudação, chaves de localStorage por aluno) — toda chamada ao backend usa
// o token, nunca este campo, para provar de quem são os dados pedidos.
let aulaCarregada = false

function aoLogarSimulador({ email }) {
  SYSTEM.operator = email
  mostrarLoginModal.value = false
  // Relogin no meio da aula (sessão que venceu enquanto o aluno escrevia):
  // a aula já está na tela e o texto continua lá. Recarregar apagaria o
  // trabalho dele, então só avisa que já pode enviar de novo.
  if (aulaCarregada) {
    showAlert('Sessão renovada. Seu texto foi mantido, pode enviar novamente.')
    return
  }
  document.getElementById('gateLoading').style.display = 'grid'
  carregarDadosAula()
}

// Sessão que venceu no meio do caminho: limpa o token morto e pede login
// por cima da tela, sem tocar no texto digitado nem na conversa.
function pedirRelogin() {
  limparSessao()
  mostrarLoginModal.value = true
}

// ── CARREGAR DADOS DA AULA VIA FETCH ───────────────────────────────
async function carregarDadosAula() {
  try {
    const data = await callApi({
      action: 'base_aula',
      curso: SYSTEM.protocol,
      aula: SYSTEM.module
      })
    if (data.erro) throw new Error(data.mensagem)

    SYSTEM.threshold = Number(data.nota_minima || 7)
    SYSTEM.criteria = data.criterios_comprovacao || 'Avaliação baseada na base curricular da aula.'

    const loading = document.getElementById('gateLoading')
    loading.style.opacity = '0'
    loading.style.transition = 'opacity 0.3s ease'

    setTimeout(() => {
      loading.style.display = 'none'
      const shell = document.getElementById('appShell')
      shell.style.display = 'block'
      aulaCarregada = true
      setInitialUI()

      document.querySelectorAll('.hero, .status-grid, .card').forEach(el => {
        el.classList.add('visible')
      })
    }, 300)

  } catch (err) {
    document.getElementById('gateLoading').textContent =
      'Erro ao carregar dados da aula: ' + err.message
  }
}

function setInitialUI() {
  const parts = SYSTEM.operator.split('@')
  document.getElementById('operatorDisplay').textContent = parts[0].slice(0, 2) + '***@' + parts[1]
  document.getElementById('courseDisplay').textContent = SYSTEM.protocol
  document.getElementById('lessonDisplay').textContent = SYSTEM.module
  document.getElementById('thresholdValue').textContent = SYSTEM.threshold + '/10'
  document.getElementById('thresholdDisplay').textContent = SYSTEM.threshold
  document.getElementById('criteriaBox').textContent = SYSTEM.criteria
  carregarBoasVindas()
  if (SYSTEM.desafioSemanal) carregarDesafioSemanal()

  document.getElementById('clinicalInput').addEventListener('input', function () {
    const count = this.value.length
    const counter = document.getElementById('charCount')
    counter.textContent = count + ' caracteres | mínimo: ' + MIN_CHARS
    counter.className = 'count' + (count < MIN_CHARS ? ' warning' : '')
  })

  document.getElementById('tutorInput').addEventListener('input', function () {
    document.getElementById('tutorCount').textContent = this.value.length + ' caracteres'
  })

  setupScrollAnimations()
}

// ── SIMULAÇÃO ──────────────────────────────────────────────────────
async function carregarDesafioSemanal() {
  const initBtn = document.getElementById('initBtn')
  initBtn.disabled = true
  initBtn.textContent = 'Carregando o desafio da semana...'
  try {
    const data = await callApi({ action: 'desafio_semanal', token: getToken(), curso: SYSTEM.protocol })
    if (!data || data.erro || !data.perfil) throw new Error('desafio indisponível')
    perfilSemanal = {
      nome: data.perfil,
      descricao: data.descricao || '',
      resistencias: Array.isArray(data.resistencias) ? data.resistencias : []
    }
    initBtn.disabled = false
    initBtn.textContent = 'Começar o desafio da semana: ' + perfilSemanal.nome
    // O modo desafio composto é outra coisa. Esconder aqui evita o aluno
    // trocar o paciente da semana por um composto sem perceber.
    document.getElementById('desafioBtn').style.display = 'none'
  } catch (err) {
    // Não sortear um paciente comum fingindo que é o desafio. O aluno fica
    // sabendo e pode recarregar ou voltar ao painel.
    initBtn.textContent = 'Desafio da semana indisponível'
    showAlert('Não foi possível carregar o desafio da semana. Recarregue a página para tentar de novo.')
  }
}

function initializeSimulation() {
  if (SYSTEM.desafioSemanal && !perfilSemanal) {
    showAlert('O desafio da semana ainda não carregou. Aguarde um instante ou recarregue a página.')
    return
  }
  try {
    const card = document.getElementById('patientCard')
    card.style.opacity = '0.3'
    card.style.transition = 'opacity 0.2s ease'

    setTimeout(() => {
      const profiles = Object.keys(PERFIS_CLINICOS)
      if (SYSTEM.desafioSemanal && perfilSemanal) {
        // Paciente da semana: perfil oficial do backend. Descrição e
        // resistências vêm dele. A abordagem ideal usa a ficha local do
        // perfil quando ela existe.
        const local = PERFIS_CLINICOS[perfilSemanal.nome]
        activeProfile = {
          name: perfilSemanal.nome,
          desc: perfilSemanal.descricao || (local ? local.descricao : ''),
          resistances: perfilSemanal.resistencias.length ? perfilSemanal.resistencias : (local ? local.resistencias : []),
          approach: local ? local.abordagem_ideal : 'Conduza a sessão observando as resistências do perfil da semana.',
          type: 'DESAFIO SEMANAL'
        }
      } else {
        const selectedKey = profiles[Math.floor(Math.random() * profiles.length)]
        const p = PERFIS_CLINICOS[selectedKey]
        activeProfile = { name: p.nome, desc: p.descricao, resistances: p.resistencias, approach: p.abordagem_ideal, type: 'PF-0' + (profiles.indexOf(selectedKey) + 1) }
      }
      pacienteAtivo.value = true

      document.getElementById('statusDot').classList.add('active')
      document.getElementById('patientId').textContent = 'Patient ID: ' + activeProfile.type
      document.getElementById('patientType').textContent = activeProfile.name.toUpperCase()
      document.getElementById('patientDesc').textContent = activeProfile.desc

      document.getElementById('patientStats').style.display = 'grid'
      atualizarEstadoPaciente('aguardando início')
      const list = document.getElementById('resistanceList')
      list.innerHTML = ''
      activeProfile.resistances.forEach(function (r) {
        const li = document.createElement('li'); li.textContent = r; list.appendChild(li)
      })
      document.getElementById('approachText').textContent = activeProfile.approach
      document.getElementById('initBtn').style.display = 'none'
      document.getElementById('desafioBtn').style.display = 'none'
      document.getElementById('desafioNivelSelector').classList.remove('visible')
      document.getElementById('inputModule').classList.add('visible')
      document.getElementById('modeSelector').classList.add('visible')

      card.style.opacity = '1'
      setTimeout(() => document.getElementById('inputModule').scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
      setupScrollAnimations()
    }, 300)
  } catch (err) {
    showAlert('Erro ao gerar paciente: ' + err.message)
  }
}

// ── ENVIAR RESPOSTA ────────────────────────────────────────────────
async function submitAnalysis() {
  if (processing) return
  if (gravando) pararGravacao()

  const input = document.getElementById('clinicalInput').value.trim()
  if (!activeProfile) { showAlert('Gere um paciente virtual antes de responder.'); return }
  if (input.length < MIN_CHARS) { showAlert('Resposta muito curta. Mínimo ' + MIN_CHARS + ' caracteres.'); return }
  if (input.length > MAX_CHARS) { showAlert('Resposta muito longa. Máximo ' + MAX_CHARS + ' caracteres.'); return }

  processing = true
  hideAlert()
  document.getElementById('submitBtn').disabled = true
  document.getElementById('submitBtn').textContent = 'Processando...'
  document.getElementById('clinicalInput').disabled = true

  const payload = {
    token: getToken(),
    curso: SYSTEM.protocol,
    aula: SYSTEM.module,
    resposta: input,
    perfil: activeProfile.name
  }
  abrirSupervisor(payload)
}

function handleResult(data, autoavaliacao) {
  processing = false
  document.getElementById('processingModule').classList.remove('visible')
  document.getElementById('submitBtn').disabled = false
  document.getElementById('submitBtn').textContent = 'Enviar resposta'
  document.getElementById('clinicalInput').disabled = false

  if (!data || data.erro) {
    if (data && pareceErroDeSessao(data.mensagem)) {
      showAlert('Sua sessão expirou. Faça login novamente para enviar, seu texto foi mantido.')
      pedirRelogin()
      return
    }
    showAlert((data && data.mensagem) || 'Erro no processamento.')
    return
  }

  const approved = !!data.aprovado
  document.getElementById('scoreCard').className = 'score-card ' + (approved ? 'approved' : 'rejected')
  document.getElementById('resultModule').classList.add('visible')
  document.getElementById('resultBadge').textContent = approved ? 'Aprovado' : 'Reprovado'
  document.getElementById('resultBadge').className = 'result-tag ' + (approved ? 'approved' : 'rejected')
  document.getElementById('scoreDisplay').textContent = Number(data.nota || 0).toFixed(1)
  document.getElementById('scoreDisplay').className = 'score-number ' + (approved ? 'approved' : 'rejected')
  document.getElementById('thresholdDisplay').textContent = data.notaMinima || SYSTEM.threshold
  document.getElementById('positiveAnalysis').textContent = data.fortes || 'Não identificado.'
  document.getElementById('negativeAnalysis').textContent = data.atencao || 'Não identificado.'
  document.getElementById('prescriptionAnalysis').textContent = data.prescricao || 'Revise a aula e tente novamente.'
  document.getElementById('nextStepBox').style.display = 'block'
  verificarSeloDesafio(Number(data.nota || 0), approved)
  if (approved) {
    atualizarEstadoPaciente('entendo faz sentido me ajuda consegui')
  } else {
    atualizarEstadoPaciente('não sei mas difícil')
  }
  gerarProntuarioAposSessao(data)
  document.getElementById('nextStepText').textContent = approved
    ? 'Você atingiu a nota mínima. Seu resultado foi registrado. Siga para a próxima etapa.'
    : 'Você ainda não atingiu a nota mínima. Revise os pontos de atenção e tente novamente.'

  ultimoResultado = data
  contrasteCarregado = false
  document.getElementById('contrasteSection').classList.remove('open')
  document.getElementById('contrasteSection').classList.add('visible')
  document.getElementById('contrasteBody').innerHTML =
    '<div class="contraste-aviso">Clique para comparar com o que você escreveu da última vez.</div>'

  replayGerado = false
  comparacaoGerada = false
  document.getElementById('replaySection').classList.remove('open')
  document.getElementById('replaySection').classList.add('visible')
  document.getElementById('comparacaoSection').classList.remove('open')
  document.getElementById('comparacaoSection').classList.add('visible')
  document.getElementById('comparacaoBody').innerHTML = '<div class="comp-aviso">Clique para ver como outros alunos responderam esta aula.</div>'
  document.getElementById('diarioSection').classList.add('visible')
  document.getElementById('diarioInput').value = ''
  document.getElementById('diarioStatus').textContent = ''
  document.getElementById('diarioAnaliseBox').classList.remove('visible')
  document.getElementById('replayBody').innerHTML = '<div class="replay-loading">Clique para expandir e gerar análise...</div>'

  if (autoavaliacao && data.avaliacao_supervisor) {
    renderComparacao(autoavaliacao, data.avaliacao_supervisor)
  } else if (autoavaliacao) {
    const inferido = inferirCriteriosIA(data)
    renderComparacao(autoavaliacao, inferido)
  }
  // Sempre disponível, mesmo aprovado: quem passou raspando também deveria
  // poder treinar de novo, e o progresso guarda a MELHOR nota — refazer nunca
  // prejudica o aluno.
  document.getElementById('retryBtn').style.display = 'block'
  document.getElementById('retryBtn').textContent = approved
    ? 'Treinar este caso de novo' : 'Fazer nova tentativa'
  document.getElementById('backBtn').style.display = 'block'
  carregarHistorico()

  localStorage.setItem('sena_progresso_atualizado', JSON.stringify({
    curso: SYSTEM.protocol,
    aula: SYSTEM.module,
    nota: data.nota,
    aprovado: !!data.aprovado,
    ts: Date.now()
  }))
  setTimeout(() => document.getElementById('resultModule').scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
}

function handleError(err) {
  processing = false
  document.getElementById('processingModule').classList.remove('visible')
  document.getElementById('submitBtn').disabled = false
  document.getElementById('submitBtn').textContent = 'Enviar resposta'
  document.getElementById('clinicalInput').disabled = false
  showAlert((err && err.message) || 'Falha de conexão. Tente novamente.')
}

function resetForRetry() {
  hideAlert()
  document.getElementById('resultModule').classList.remove('visible')
  document.getElementById('historicoSection').classList.remove('visible')
  document.getElementById('historicoToggle').classList.remove('open')
  document.getElementById('historicoLista').innerHTML = ''
  document.getElementById('supervisorCompare').style.display = 'none'
  supervisorRespostas = {}
  if (modoAtual === 'conversa') setMode('texto')
  chatHistorico = []
  chatAtivo = false
  replayGerado = false
  comparacaoGerada = false
  document.getElementById('replaySection').classList.remove('visible', 'open')
  document.getElementById('comparacaoSection').classList.remove('visible', 'open')
  document.getElementById('diarioSection').classList.remove('visible', 'open')
  modoDesafio = false
  perfilDesafio = null
  notaMinimaDesafio = 7
  document.getElementById('seloDesafio').classList.remove('visible')
  document.getElementById('prontuarioBtn').classList.remove('visible')
  prontuarioDados = null
  document.getElementById('desafioCard').style.display = 'none'
  document.getElementById('clinicalInput').focus()
  document.getElementById('clinicalInput').scrollIntoView({ behavior: 'smooth', block: 'center' })
}

// ── TUTOR ──────────────────────────────────────────────────────────
async function perguntarTutor() {
  const pergunta = (document.getElementById('tutorInput').value || '').trim()
  if (!pergunta || pergunta.length < 5) { showAlert('Digite uma dúvida para o tutor.'); return }

  const btn = document.getElementById('tutorBtn')
  btn.disabled = true; btn.textContent = 'Consultando...'
  document.getElementById('tutorLoading').style.display = 'block'
  document.getElementById('tutorResponseWrap').style.display = 'none'
  hideAlert()

  try {
    const data = await callApi({
      action: 'tutor',
      dados: { token: getToken(), curso: SYSTEM.protocol, aula: SYSTEM.module, pergunta }
      }, { timeoutMs: TIMEOUT_IA_MS })
    btn.disabled = false; btn.textContent = 'Perguntar ao tutor'
    document.getElementById('tutorLoading').style.display = 'none'
    if (!data || data.erro) { showAlert((data && data.mensagem) || 'Erro ao consultar o tutor.'); return }
    document.getElementById('tutorResponse').textContent = data.resposta || 'Sem resposta.'
    document.getElementById('tutorResponseWrap').style.display = 'block'
    setTimeout(() => document.getElementById('tutorResponseWrap').scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
  } catch (err) {
    btn.disabled = false; btn.textContent = 'Perguntar ao tutor'
    document.getElementById('tutorLoading').style.display = 'none'
    showAlert((err && err.message) || 'Falha de conexão com o tutor.')
  }
}

// ── HISTÓRICO DE TENTATIVAS ──────────────────────────────────────
async function carregarHistorico() {
  try {
    const historico = await callApi({
      action: 'historico',
      token: getToken(),
      curso: SYSTEM.protocol,
      aula: SYSTEM.module
      })

    if (!Array.isArray(historico) || historico.length <= 1) {
      return
    }

    const anteriores = historico.slice(1)
    if (anteriores.length === 0) return

    const label = document.getElementById('historicoLabel')
    label.textContent = 'Ver ' + anteriores.length + ' tentativa' + (anteriores.length > 1 ? 's' : '') + ' anterior' + (anteriores.length > 1 ? 'es' : '')

    const lista = document.getElementById('historicoLista')
    lista.innerHTML = anteriores.map(function (t, idx) {
      const statusClass = t.aprovado ? 'aprovada' : 'reprovada'
      const data = t.timestamp ? new Date(t.timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
      return '<div class="tentativa-card ' + statusClass + '">' +
        '<div class="tentativa-header">' +
          '<div class="tentativa-meta">Tentativa ' + (anteriores.length - idx) + ' &middot; ' + data + ' &middot; Perfil: ' + escaparHtml(t.perfil || '—') + '</div>' +
          '<span class="tentativa-nota ' + statusClass + '">' + Number(t.nota || 0).toFixed(1) + '/10</span>' +
        '</div>' +
        '<div class="tentativa-body">' +
          (t.fortes ? '<div class="tentativa-label good">Pontos fortes</div><div>' + escaparHtml(t.fortes) + '</div><div class="tentativa-sep"></div>' : '') +
          (t.atencao ? '<div class="tentativa-label bad">Pontos de atenção</div><div>' + escaparHtml(t.atencao) + '</div><div class="tentativa-sep"></div>' : '') +
          (t.prescricao ? '<div class="tentativa-label mid">Prescrição</div><div>' + escaparHtml(t.prescricao) + '</div>' : '') +
        '</div>' +
      '</div>'
    }).join('')

    document.getElementById('historicoSection').classList.add('visible')
  } catch (err) {
    // Silencioso — histórico é opcional
  }
}

// ── CONTRASTE COM A TENTATIVA ANTERIOR ───────────────────────────
// O histórico acima mostra nota e feedback das tentativas passadas, mas não
// o texto que o aluno escreveu — e é a comparação dos dois textos que mostra
// o que ele mudou. A leitura que interessa é uma só: "o que me pediram da
// última vez, e o que eu fiz com isso agora".

let contrasteCarregado = false
// Guarda o resultado da avaliação atual para o contraste comparar contra ele.
let ultimoResultado = null

// O texto vai para innerHTML: escapar é obrigatório. Vale para o texto do
// próprio aluno e para o que volta do servidor.
function escaparHtml(texto) {
  return String(texto === undefined || texto === null ? '' : texto)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function respostaAtualDoAluno() {
  return document.getElementById('clinicalInput').value.trim() ||
    chatHistorico.filter(function (m) { return m.role === 'terapeuta' })
      .map(function (m) { return m.texto }).join(' ')
}

function toggleContraste() {
  const sec = document.getElementById('contrasteSection')
  sec.classList.toggle('open')
  aberto.contraste = sec.classList.contains('open')
  if (aberto.contraste && !contrasteCarregado) carregarContraste()
}

async function carregarContraste() {
  contrasteCarregado = true
  const body = document.getElementById('contrasteBody')
  body.innerHTML = '<div class="contraste-aviso">Buscando sua tentativa anterior...</div>'
  try {
    const data = await callApi({
      action: 'tentativa_anterior',
      token: getToken(), curso: SYSTEM.protocol, aula: SYSTEM.module,
      excluir_id: ultimoResultado && ultimoResultado.id_avaliacao ? ultimoResultado.id_avaliacao : ''
      })
    const ant = data && data.anterior
    if (!ant) {
      body.innerHTML = '<div class="contraste-aviso">Esta é sua primeira tentativa nesta aula. '
        + 'Da próxima vez, o que você escreveu hoje aparece aqui do lado.</div>'
      return
    }
    body.innerHTML = montarContraste(ant)
  } catch (err) {
    contrasteCarregado = false   // permite tentar de novo
    body.innerHTML = '<div class="contraste-aviso">Não foi possível carregar a tentativa anterior.</div>'
  }
}

function montarContraste(ant) {
  const notaAntes = Number(ant.nota || 0)
  const notaAgora = Number((ultimoResultado && ultimoResultado.nota) || 0)
  const delta = notaAgora - notaAntes
  const sinal = delta > 0 ? '+' : ''
  const classeDelta = delta > 0 ? 'subiu' : (delta < 0 ? 'caiu' : 'igual')
  const data = ant.timestamp
    ? new Date(ant.timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—'

  return '' +
    '<div class="contraste-delta ' + classeDelta + '">' +
      '<span class="contraste-nota-antes">' + notaAntes.toFixed(1) + '</span>' +
      '<span class="contraste-seta">→</span>' +
      '<span class="contraste-nota-agora">' + notaAgora.toFixed(1) + '</span>' +
      '<span class="contraste-variacao">' + sinal + delta.toFixed(1) + '</span>' +
    '</div>' +

    // O feedback anterior vem primeiro e sozinho: é o que estava pendente.
    (ant.atencao
      ? '<div class="contraste-pedido">' +
          '<div class="contraste-pedido-label">O que foi apontado na tentativa anterior</div>' +
          '<div class="contraste-pedido-texto">' + escaparHtml(ant.atencao) + '</div>' +
        '</div>'
      : '') +

    '<div class="contraste-grid">' +
      '<div class="contraste-col">' +
        '<div class="contraste-col-head">Antes <span class="contraste-col-data">' + data + '</span></div>' +
        '<div class="contraste-texto">' + escaparHtml(ant.resposta || '(texto não disponível)') + '</div>' +
      '</div>' +
      '<div class="contraste-col agora">' +
        '<div class="contraste-col-head">Agora</div>' +
        '<div class="contraste-texto">' + escaparHtml(respostaAtualDoAluno() || '(texto não disponível)') + '</div>' +
      '</div>' +
    '</div>'
}

function toggleHistorico() {
  const toggle = document.getElementById('historicoToggle')
  toggle.classList.toggle('open')
  aberto.historico = toggle.classList.contains('open')
}

function voltarAoPainel() {
  try {
    window.close()
    setTimeout(function () {
      window.location.href = '/dashboard.html'
    }, 300)
  } catch (e) {
    window.location.href = '/dashboard.html'
  }
}

function showAlert(msg) { const b = document.getElementById('alertBox'); b.textContent = msg; b.classList.add('visible') }
function hideAlert() { document.getElementById('alertBox').classList.remove('visible') }

// ── RECONHECIMENTO DE VOZ ──────────────────────────────────────────
// O botão de microfone troca de ícone via innerHTML (fora do template do
// Vue, junto com o resto do reconhecimento de voz) — mesmo desenho de
// src/components/Icone.vue, como string SVG.
const SVG_MICROFONE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 19v3"/><path d="M8 22h8"/></svg>'
const SVG_PARAR = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'
let recognition = null
let gravando = false
let restartTimeoutId = null
// Texto já fechado em sessões anteriores do reconhecimento (o navegador
// encerra e reinicia a sessão sozinho várias vezes durante uma fala).
let textoConsolidado = ''
// Texto da sessão atual — recalculado do zero a cada evento a partir de
// event.results, nunca acumulado com +=. Ver useTranscricao.js.
let textoSessao = ''

function initSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  const btn = document.getElementById('micBtn')
  const statusEl = document.getElementById('audioStatus')

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  if (!SR || isIOS) {
    btn.classList.add('unsupported')
    btn.title = 'Reconhecimento de voz não suportado ou instável neste navegador.'
    statusEl.textContent = isIOS ? 'Voz instável no iOS. Recomendado digitar ou usar Android/PC.' : 'Use o Chrome para ativar resposta por voz'
    return
  }

  recognition = new SR()
  recognition.continuous = true
  recognition.interimResults = true

  recognition.onstart = function () {
    gravando = true
    btn.classList.add('recording'); btn.innerHTML = SVG_PARAR
    statusEl.textContent = 'Ouvindo... fale sua resposta'
    statusEl.className = 'audio-status active'
  }

  recognition.onresult = function (event) {
    // Reconstrói o texto da sessão a partir de TODOS os resultados do evento
    // em vez de concatenar só o trecho novo. Assim, se o motor de voz
    // reemitir ou revisar resultados (o do Android reenvia trechos
    // cumulativos), o texto continua correto — a junção é decidida pelo
    // conteúdo, não pelo índice do resultado.
    const { final, interim } = montarTextoDaSessao(event.results)
    textoSessao = final
    const ta = document.getElementById('clinicalInput')
    ta.value = (juntarSemDuplicar(textoConsolidado, textoSessao) + ' ' + interim).trim()
    ta.dispatchEvent(new Event('input'))
    statusEl.textContent = interim
      ? 'Ouvindo: "' + interim.slice(0, 50) + (interim.length > 50 ? '...' : '') + '"'
      : 'Ouvindo... continue falando'
  }

  recognition.onerror = function (event) {
    if (event.error === 'no-speech') return
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      pararGravacao('Permissão de microfone negada. Libere o microfone no navegador ou digite sua resposta.')
      return
    }
    pararGravacao('O microfone parou de responder. Toque de novo para tentar ou digite sua resposta.')
  }

  recognition.onend = function () {
    // A sessão terminou: fecha o texto dela no acumulado. A junção por
    // conteúdo descarta a cauda de áudio que o motor às vezes reprocessa
    // na sessão seguinte.
    textoConsolidado = juntarSemDuplicar(textoConsolidado, textoSessao)
    textoSessao = ''
    if (!gravando) return
    // Pequeno atraso antes de reiniciar: o Chrome encerra a sessão de voz
    // periodicamente mesmo com continuous=true, e reiniciar imediatamente
    // aumenta a chance de o serviço reprocessar a cauda do áudio anterior.
    clearTimeout(restartTimeoutId)
    restartTimeoutId = setTimeout(() => {
      if (!gravando) return
      try { recognition.start() } catch (e) { pararGravacao() }
    }, 250)
  }
}

function toggleGravacao() {
  const btn = document.getElementById('micBtn')
  if (btn.classList.contains('unsupported')) return
  gravando ? pararGravacao() : iniciarGravacao()
}

function iniciarGravacao() {
  if (!recognition) return
  recognition.lang = document.getElementById('audioLang').value
  // O que já está digitado vira a base da transcrição. Zerar aqui apagava
  // a resposta escrita ao ligar o microfone, e também ao pausar e retomar.
  textoConsolidado = document.getElementById('clinicalInput').value.trim()
  textoSessao = ''
  try { recognition.start() } catch (e) {}
}

function pararGravacao(mensagemErro) {
  if (!recognition) return
  gravando = false
  clearTimeout(restartTimeoutId)
  try { recognition.stop() } catch (e) {}
  const btn = document.getElementById('micBtn')
  btn.classList.remove('recording'); btn.innerHTML = SVG_MICROFONE
  const statusEl = document.getElementById('audioStatus')
  // Erro de microfone fica na tela. Sem isto, o texto padrão abaixo
  // sobrescrevia o aviso na mesma hora e o aluno não via o que houve.
  if (mensagemErro) {
    statusEl.textContent = mensagemErro
    statusEl.className = 'audio-status'
    return
  }
  const texto = document.getElementById('clinicalInput').value.trim()
  if (texto.length > 0) {
    statusEl.textContent = 'Transcrição concluída — revise o texto antes de enviar'
    statusEl.className = 'audio-status done'
  } else {
    statusEl.textContent = 'Clique no microfone para falar sua resposta'
    statusEl.className = 'audio-status'
  }
}

// ── MODO SUPERVISOR ────────────────────────────────────────────────
const SUPERVISOR_ITENS = [
  { id: 'rapport', label: 'Estabeleci rapport e conexão com o perfil do paciente' },
  { id: 'perfil', label: 'Identifiquei e adaptei minha condução ao perfil clínico sorteado' },
  { id: 'tecnica', label: 'Apliquei uma técnica ou estratégia compatível com esta aula' },
  { id: 'resistencia', label: 'Manejei as resistências específicas do paciente adequadamente' },
  { id: 'validacao', label: 'Validei se houve avanço ou mudança antes de encerrar' },
  { id: 'etica', label: 'Mantive postura ética e respeitei os limites do papel profissional' }
]

let supervisorRespostas = {}
let pendingPayload = null

function abrirSupervisor(payload) {
  pendingPayload = payload
  supervisorRespostas = {}
  const container = document.getElementById('supervisorItems')
  container.innerHTML = ''
  SUPERVISOR_ITENS.forEach(function (item) {
    supervisorRespostas[item.id] = null
    const div = document.createElement('div')
    div.className = 'supervisor-item'
    div.id = 'sup_' + item.id
    div.innerHTML = '<div class="supervisor-toggle"><div class="supervisor-knob"></div></div><div class="supervisor-label">' + item.label + '</div>'
    div.addEventListener('click', function () {
      const atual = supervisorRespostas[item.id]
      supervisorRespostas[item.id] = (atual !== true)
      div.classList.toggle('sim', supervisorRespostas[item.id])
      div.classList.toggle('nao', !supervisorRespostas[item.id])
    })
    container.appendChild(div)
  })
  document.getElementById('supervisorOverlay').classList.add('visible')
}

function cancelarSupervisor() {
  document.getElementById('supervisorOverlay').classList.remove('visible')
  pendingPayload = null
  processing = false
  document.getElementById('submitBtn').disabled = false
  document.getElementById('submitBtn').textContent = 'Enviar resposta'
  document.getElementById('clinicalInput').disabled = false
  document.getElementById('processingModule').classList.remove('visible')
  // Modo conversa: encerrarSessaoChat desabilitou enviar e encerrar antes
  // de abrir a autoavaliação. Sem reabilitar aqui, cancelar travava o chat
  // e o aluno só saía recarregando, perdendo a conversa.
  const chatSendBtn = document.getElementById('chatSendBtn')
  if (chatSendBtn) chatSendBtn.disabled = false
  const chatEncerrarBtn = document.getElementById('chatEncerrarBtn')
  if (chatEncerrarBtn) {
    chatEncerrarBtn.disabled = Math.floor(chatHistorico.length / 2) < 3
  }
  const chatInput = document.getElementById('chatInput')
  if (chatInput) chatInput.focus()
}

async function confirmarSupervisor() {
  if (!pendingPayload) return
  SUPERVISOR_ITENS.forEach(function (item) {
    if (supervisorRespostas[item.id] === null) supervisorRespostas[item.id] = false
  })
  document.getElementById('supervisorOverlay').classList.remove('visible')
  document.getElementById('processingModule').classList.add('visible')
  document.getElementById('resultModule').classList.remove('visible')
  const payload = Object.assign({}, pendingPayload, { autoavaliacao: supervisorRespostas })
  const autoav = supervisorRespostas
  pendingPayload = null
  try {
    const data = await callApi({ action: 'avaliar', dados: payload }, { timeoutMs: TIMEOUT_IA_MS })
    handleResult(data, autoav)
  } catch (err) {
    handleError(err)
  }
}

function inferirCriteriosIA(data) {
  const texto = ((data.fortes || '') + ' ' + (data.atencao || '') + ' ' + (data.justificativa || '')).toLowerCase()
  return {
    rapport: /rapport|v[íi]nculo|conex[aã]o|confian/.test(texto) && !/sem rapport|falta.*rapport/.test(texto),
    perfil: /perfil|adapt|paciente/.test(texto) && !/ignorou.*perfil|n[aã]o.*adapt/.test(texto),
    tecnica: /t[eé]cnica|estrat[eé]gia|interven/.test(texto) && !/sem t[eé]cnica/.test(texto),
    resistencia: /resist[eê]n|manejo|contornou/.test(texto) && !/n[aã]o.*resistên/.test(texto),
    validacao: /valid|verific|confirm|fechamento/.test(texto) && !/sem valid/.test(texto),
    etica: !/[eé]tico|limite|escopo|fora do papel/.test(data.atencao || '')
  }
}

function renderComparacao(autoavaliacao, iaAnalise) {
  if (!autoavaliacao || !iaAnalise) return
  const grid = document.getElementById('compareGrid')
  grid.innerHTML = ''
  SUPERVISOR_ITENS.forEach(function (item) {
    const aluno = autoavaliacao[item.id]
    const ia = iaAnalise[item.id]
    if (aluno === undefined || ia === undefined) return
    const row = document.createElement('div')
    row.className = 'compare-row'
    row.innerHTML = '<span class="compare-row-label">' + item.label + '</span>' +
      '<span class="compare-pill ' + (aluno ? 'sim-aluno' : 'nao-aluno') + '">' + (aluno ? 'Você: ✓' : 'Você: ✗') + '</span>' +
      '<span class="compare-pill ' + (ia ? 'sim-ia' : 'nao-ia') + '">' + (ia ? 'IA: ✓' : 'IA: ✗') + '</span>'
    grid.appendChild(row)
  })
  document.getElementById('supervisorCompare').style.display = 'block'
}

// ── MODO CONVERSA ──────────────────────────────────────────────────
let modoAtual = 'texto'
let chatHistorico = []
let chatAtivo = false

function setMode(modo) {
  if (modoAtual === modo) return
  modoAtual = modo
  const txtBtn = document.getElementById('modeTxtBtn')
  const convBtn = document.getElementById('modeConvBtn')
  const inputPanel = document.getElementById('inputModule')
  const chatPanel = document.getElementById('chatPanel')
  if (modo === 'texto') {
    txtBtn.classList.add('active'); convBtn.classList.remove('active')
    inputPanel.style.display = 'grid'; chatPanel.classList.remove('visible')
  } else {
    convBtn.classList.add('active'); txtBtn.classList.remove('active')
    inputPanel.style.display = 'none'; chatPanel.classList.add('visible')
    if (!chatAtivo) {
      chatAtivo = true; chatHistorico = []
      document.getElementById('chatMessages').innerHTML = '<div class="chat-empty">O paciente está aguardando.<br>Inicie a sessão com sua primeira fala.</div>'
      document.getElementById('chatTurns').textContent = '0 trocas'
      document.getElementById('chatEncerrarBtn').disabled = true
    }
    setTimeout(() => document.getElementById('chatInput').focus(), 100)
  }
}

function adicionarMensagemChat(role, texto) {
  const messages = document.getElementById('chatMessages')
  const empty = messages.querySelector('.chat-empty')
  if (empty) empty.remove()

  const div = document.createElement('div')

  if (role === 'sistema') {
    div.style.cssText = 'text-align:center;font-size:12px;color:var(--danger);padding:8px;opacity:.8;'
    div.textContent = texto
    messages.appendChild(div)
    messages.scrollTop = messages.scrollHeight
    return
  }

  div.className = 'chat-msg ' + role

  const textoEsc = sanitize(texto).replace(/[\r\n]+/g, '<br>')

  div.innerHTML = '<div class="chat-avatar">' + (role === 'terapeuta' ? 'T' : 'P') + '</div>' +
    '<div class="chat-bubble">' + textoEsc + '</div>'

  messages.appendChild(div)
  messages.scrollTop = messages.scrollHeight
}

async function enviarMensagemChat() {
  const input = document.getElementById('chatInput')
  const sendBtn = document.getElementById('chatSendBtn')
  const mensagem = (input.value || '').trim()
  if (!mensagem || !activeProfile || sendBtn.disabled) return
  adicionarMensagemChat('terapeuta', mensagem)
  chatHistorico.push({ role: 'terapeuta', texto: mensagem })
  input.value = ''; input.style.height = 'auto'
  sendBtn.disabled = true
  const typing = document.getElementById('chatTyping')
  typing.classList.add('visible')
  document.getElementById('chatMessages').scrollTop = 99999
  try {
    const data = await callApi({
      action: 'conversar',
      token: getToken(),
      perfil: activeProfile.name,
      historico: chatHistorico.slice(-10),
      curso: SYSTEM.protocol,
      aula: SYSTEM.module,
      mensagem: mensagem
      }, { timeoutMs: TIMEOUT_IA_MS })
    typing.classList.remove('visible')

    if (data.erro) {
      adicionarMensagemChat('sistema', data.mensagem || 'Erro ao processar.')
      if (pareceErroDeSessao(data.mensagem)) pedirRelogin()
      return
    }

    const resposta = data.resposta || '...'
    adicionarMensagemChat('paciente', resposta)
    chatHistorico.push({ role: 'paciente', texto: resposta })
    falarTexto(resposta)
    atualizarEstadoPaciente(resposta)
    const trocas = Math.floor(chatHistorico.length / 2)
    document.getElementById('chatTurns').textContent = trocas + ' troca' + (trocas !== 1 ? 's' : '')
    if (trocas >= 3) {
      document.getElementById('chatEncerrarBtn').disabled = false
      document.getElementById('chatEncerrarBtn').style.background = 'color-mix(in srgb, var(--success) 15%, transparent)'
      document.getElementById('chatEncerrarBtn').style.borderColor = 'color-mix(in srgb, var(--success) 40%, transparent)'
    }

  } catch (err) {
    typing.classList.remove('visible')
    adicionarMensagemChat('sistema', 'Falha de conexão: ' + (err.message || 'tente novamente.'))
  } finally {
    sendBtn.disabled = false
    input.focus()
  }
}

async function encerrarSessaoChat() {
  const trocas = Math.floor(chatHistorico.length / 2)
  if (trocas < 3) { showAlert('Realize pelo menos 3 trocas antes de encerrar.'); return }
  const transcricao = chatHistorico.map(function (m) {
    return (m.role === 'terapeuta' ? '[TERAPEUTA]' : '[PACIENTE]') + ' ' + m.texto
  }).join('\n\n')
  if (transcricao.length < MIN_CHARS) { showAlert('Sessão muito curta.'); return }
  hideAlert()
  processing = true
  document.getElementById('chatEncerrarBtn').disabled = true
  document.getElementById('chatSendBtn').disabled = true
  const payload = {
    token: getToken(), curso: SYSTEM.protocol, aula: SYSTEM.module,
    resposta: transcricao, perfil: activeProfile.name, modo: 'conversa'
  }
  abrirSupervisor(payload)
}

// ── REPLAY COM MARCAÇÕES ───────────────────────────────────────────
let replayGerado = false

function toggleReplay() {
  const sec = document.getElementById('replaySection')
  sec.classList.toggle('open')
  aberto.replay = sec.classList.contains('open')
  if (aberto.replay && !replayGerado) carregarReplay()
}

async function carregarReplay() {
  replayGerado = true
  const body = document.getElementById('replayBody')
  const resposta = document.getElementById('clinicalInput').value.trim() ||
    chatHistorico.filter(function (m) { return m.role === 'terapeuta' }).map(function (m) { return m.texto }).join(' ')
  if (!resposta) { body.innerHTML = '<div class="replay-loading">Resposta não disponível.</div>'; return }
  body.innerHTML = '<div class="replay-loading">Gerando análise...</div>'
  try {
    const data = await callApi({
      action: 'replay', token: getToken(), resposta: resposta,
      fortes: document.getElementById('positiveAnalysis').textContent,
      atencao: document.getElementById('negativeAnalysis').textContent,
      prescricao: document.getElementById('prescriptionAnalysis').textContent,
      perfil: activeProfile ? activeProfile.name : '',
      curso: SYSTEM.protocol, aula: SYSTEM.module
      }, { timeoutMs: TIMEOUT_IA_MS })
    if (data.erro) {
      body.innerHTML = '<div class="replay-loading">' +
        (pareceErroDeSessao(data.mensagem)
          ? 'Sua sessão expirou. Faça login novamente para gerar o replay.'
          : 'Não foi possível gerar o replay.') + '</div>'
      if (pareceErroDeSessao(data.mensagem)) pedirRelogin()
      return
    }
    renderReplay(data, body)
  } catch (err) { body.innerHTML = '<div class="replay-loading">Erro ao gerar replay.</div>' }
}

function renderReplay(data, container) {
  let html = '<div class="replay-legend">' +
    '<span class="replay-legend-item"><span class="replay-dot" style="background:color-mix(in srgb, var(--success) 50%, transparent)"></span>Forte</span>' +
    '<span class="replay-legend-item"><span class="replay-dot" style="background:color-mix(in srgb, var(--gold) 50%, transparent)"></span>Atenção</span>' +
    '<span class="replay-legend-item"><span class="replay-dot" style="background:color-mix(in srgb, var(--danger) 40%, transparent)"></span>Inconsistente</span>' +
    '</div><div class="replay-text">'
  if (Array.isArray(data.segmentos)) {
    data.segmentos.forEach(function (seg) {
      if (!seg.texto) return
      const esc = seg.texto.replace(/&/g, '&amp;').replace(/</g, '&lt;')
      if (!seg.tipo || seg.tipo === 'neutro') { html += esc }
      else {
        const title = seg.nota ? ' title="' + seg.nota.replace(/"/g, '&quot;') + '"' : ''
        html += '<span class="replay-mark ' + seg.tipo + '"' + title + '>' + esc + '</span>'
      }
    })
  }
  html += '</div>'
  if (Array.isArray(data.ausencias) && data.ausencias.length > 0) {
    html += '<div class="replay-ausencias"><div class="replay-ausencias-title">Elementos ausentes</div><ul>'
    data.ausencias.forEach(function (a) { html += '<li>' + a.replace(/</g, '&lt;') + '</li>' })
    html += '</ul></div>'
  }
  container.innerHTML = html
}

// ── COMPARAÇÃO ANÔNIMA ─────────────────────────────────────────────
let comparacaoGerada = false

function toggleComparacao() {
  const sec = document.getElementById('comparacaoSection')
  sec.classList.toggle('open')
  aberto.comparacao = sec.classList.contains('open')
  if (aberto.comparacao && !comparacaoGerada) carregarComparacao()
}

async function carregarComparacao() {
  comparacaoGerada = true
  const body = document.getElementById('comparacaoBody')
  body.innerHTML = '<div class="comp-aviso">Buscando exemplos...</div>'
  try {
    const data = await callApi({
      action: 'comparacao_anonima',
      curso: SYSTEM.protocol, aula: SYSTEM.module,
      perfil: activeProfile ? activeProfile.name : '', token: getToken()
      })
    if (!data.exemplos || data.exemplos.length === 0) {
      body.innerHTML = '<div class="comp-aviso">Ainda não há outros alunos aprovados nesta aula. Volte depois!</div>'
      return
    }
    let html = ''
    data.exemplos.forEach(function (ex) {
      html += '<div class="comp-card"><div class="comp-card-header">' +
        '<div class="comp-card-id">' + ex.id + ' · Perfil: ' + (ex.perfil || '—') + '</div>' +
        '<span class="comp-card-nota">' + Number(ex.nota).toFixed(1) + '/10</span></div>' +
        '<div class="comp-card-body">' +
        '<div class="comp-label">Trecho da resposta</div>' +
        '<div class="comp-text">"' + (ex.trecho || '').replace(/</g, '&lt;').substring(0, 600) + (ex.trecho && ex.trecho.length >= 600 ? '...' : '"') + '</div>' +
        (ex.fortes ? '<div class="comp-label">Pontos fortes identificados</div><div class="comp-text">' + ex.fortes.replace(/</g, '&lt;') + '</div>' : '') +
        '</div></div>'
    })
    body.innerHTML = html
  } catch (err) { body.innerHTML = '<div class="comp-aviso">Erro ao carregar.</div>' }
}

// ── DIÁRIO CLÍNICO ─────────────────────────────────────────────────
function toggleDiario() {
  const sec = document.getElementById('diarioSection')
  sec.classList.toggle('open')
  aberto.diario = sec.classList.contains('open')
  if (aberto.diario) carregarEntradasDiario()
}

async function salvarDiario() {
  const texto = (document.getElementById('diarioInput').value || '').trim()
  const status = document.getElementById('diarioStatus')
  const btn = document.getElementById('diarioBtnSalvar')
  if (!texto) { status.textContent = 'Escreva algo antes de salvar.'; status.className = 'diario-status erro'; return }
  btn.disabled = true; status.textContent = 'Salvando...'; status.className = 'diario-status'
  try {
    const data = await callApi({ action: 'salvar_diario', token: getToken(), curso: SYSTEM.protocol, aula: SYSTEM.module, reflexao: texto })
    if (data.sucesso) {
      status.textContent = 'Reflexão salva.'; status.className = 'diario-status ok'
      document.getElementById('diarioInput').value = ''
      carregarEntradasDiario()
    } else { throw new Error('erro') }
  } catch (err) { status.textContent = 'Erro ao salvar.'; status.className = 'diario-status erro' }
  finally { btn.disabled = false }
}

async function analisarDiario() {
  const btn = document.getElementById('diarioBtnAnalise')
  const box = document.getElementById('diarioAnaliseBox')
  const txt = document.getElementById('diarioAnaliseText')
  btn.disabled = true; btn.textContent = 'Analisando...'
  box.classList.remove('visible')
  try {
    const data = await callApi({ action: 'analise_diario', token: getToken(), curso: SYSTEM.protocol }, { timeoutMs: TIMEOUT_IA_MS })
    txt.textContent = data.analise || 'Sem análise disponível.'
    box.classList.add('visible')
  } catch (err) { txt.textContent = 'Erro ao gerar análise.'; box.classList.add('visible') }
  finally { btn.disabled = false; btn.textContent = 'Ver análise semanal da IA' }
}

async function carregarEntradasDiario() {
  const container = document.getElementById('diarioEntradas')
  try {
    const data = await callApi({ action: 'buscar_diario', token: getToken(), curso: SYSTEM.protocol, aula: SYSTEM.module })
    if (!data.entradas || data.entradas.length === 0) { container.classList.remove('visible'); return }
    container.innerHTML = '<div style="font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--text-faint);margin-bottom:4px;">Entradas anteriores</div>'
    data.entradas.forEach(function (e) {
      const dt = e.timestamp ? new Date(e.timestamp).toLocaleDateString('pt-BR') : ''
      const div = document.createElement('div')
      div.className = 'diario-entrada'
      div.innerHTML = '<div class="diario-entrada-meta">' + e.aula + ' · ' + dt + '</div>' +
        '<div class="diario-entrada-text">' + e.reflexao.substring(0, 200).replace(/</g, '&lt;') + (e.reflexao.length > 200 ? '...' : '') + '</div>'
      container.appendChild(div)
    })
    container.classList.add('visible')
  } catch (err) { container.classList.remove('visible') }
}

// ── MODO DESAFIO ───────────────────────────────────────────────────
let modoDesafio = false
let perfilDesafio = null
let notaMinimaDesafio = 7

function mostrarSeletorNivel() {
  document.getElementById('desafioNivelSelector').classList.toggle('visible')
}

async function gerarDesafio(nivel) {
  document.getElementById('desafioNivelSelector').classList.remove('visible')
  document.getElementById('desafioBtn').disabled = true
  document.getElementById('desafioBtn').textContent = 'Gerando...'
  try {
    const data = await callApi({ action: 'gerar_desafio', token: getToken(), curso: SYSTEM.protocol, aula: SYSTEM.module, nivel: nivel }, { timeoutMs: TIMEOUT_IA_MS })
    if (data.erro) {
      if (pareceErroDeSessao(data.mensagem)) {
        showAlert('Sua sessão expirou. Faça login novamente para gerar o desafio.')
        pedirRelogin()
      } else {
        showAlert(data.mensagem || 'Erro ao gerar desafio.')
      }
      return
    }
    modoDesafio = true; notaMinimaDesafio = data.nota_minima_desafio || 8; perfilDesafio = data
    activeProfile = {
      name: data.perfis_base ? data.perfis_base[0] : 'Ansioso',
      desc: data.descricao, resistances: data.resistencias || [],
      approach: data.abordagem_ideal, type: 'DESAFIO'
    }
    pacienteAtivo.value = true
    document.getElementById('statusDot').classList.add('active')
    document.getElementById('patientId').textContent = data.nivel
    document.getElementById('patientType').textContent = data.nome.toUpperCase()
    document.getElementById('patientDesc').textContent = data.descricao
    document.getElementById('patientStats').style.display = 'grid'
    const list = document.getElementById('resistanceList')
    list.innerHTML = ''
    ;(data.resistencias || []).forEach(function (r) { const li = document.createElement('li'); li.textContent = r; list.appendChild(li) })
    document.getElementById('approachText').textContent = data.abordagem_ideal
    document.getElementById('desafioCard').style.display = 'block'
    document.getElementById('desafioCard').innerHTML = '<div class="desafio-card"><div class="desafio-card-badge">' + data.nivel + '</div><div class="desafio-card-nome">' + data.nome + '</div><div class="desafio-nota-min">Nota mínima para o selo: ' + notaMinimaDesafio + '/10</div></div>'
    document.getElementById('thresholdValue').textContent = notaMinimaDesafio + '/10'
    document.getElementById('thresholdDisplay').textContent = notaMinimaDesafio
    document.getElementById('initBtn').style.display = 'none'
    document.getElementById('desafioBtn').style.display = 'none'
    document.getElementById('inputModule').classList.add('visible')
    document.getElementById('modeSelector').classList.add('visible')
    setTimeout(() => document.getElementById('inputModule').scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
  } catch (err) { showAlert('Erro ao gerar desafio.') }
  finally { document.getElementById('desafioBtn').disabled = false; document.getElementById('desafioBtn').textContent = 'Modo Desafio — paciente composto' }
}

function verificarSeloDesafio(nota, aprovado) {
  if (!modoDesafio || !perfilDesafio) return
  if (aprovado && nota >= notaMinimaDesafio) {
    document.getElementById('seloNome').textContent = perfilDesafio.selo || 'Desafio Clínico'
    document.getElementById('seloDesafio').classList.add('visible')
  }
}

// ── VOZ DO PACIENTE ────────────────────────────────────────────────
let vozAtiva = false
let synth = window.speechSynthesis
let vozAtual = null

function toggleVozPaciente() {
  const suportado = 'speechSynthesis' in window
  if (!suportado) {
    document.getElementById('vozLabel').textContent = 'Sem suporte (use Chrome)'
    return
  }
  vozAtiva = !vozAtiva
  vozLigada.value = vozAtiva
  const toggle = document.getElementById('vozToggle')
  const label = document.getElementById('vozLabel')
  if (vozAtiva) {
    toggle.classList.add('ativo')
    label.textContent = 'Voz ativa'
    falarTexto('Voz do paciente ativada.')
  } else {
    toggle.classList.remove('ativo')
    label.textContent = 'Voz do paciente'
    if (synth) synth.cancel()
    // cancel() nem sempre dispara onend de forma confiável entre
    // navegadores — sem isto, desligar a voz no meio de uma fala podia
    // deixar a boca do avatar travada aberta.
    falandoAvatar.value = false
  }
}

function falarTexto(texto) {
  if (!vozAtiva || !synth) return
  synth.cancel()
  const utter = new SpeechSynthesisUtterance(texto)
  utter.lang = 'pt-BR'
  utter.rate = 0.92
  utter.pitch = 0.88
  const vozes = synth.getVoices()
  const vozPT = vozes.find(v => v.lang.startsWith('pt')) || vozes[0]
  if (vozPT) utter.voice = vozPT
  vozAtual = utter
  utter.onstart = function () {
    falandoAvatar.value = true
    const msgs = document.getElementById('chatMessages')
    const bubbles = msgs.querySelectorAll('.chat-msg.paciente')
    const ultima = bubbles[bubbles.length - 1]
    if (ultima) ultima.classList.add('chat-speaking')
  }
  utter.onend = function () {
    falandoAvatar.value = false
    const msgs = document.getElementById('chatMessages')
    msgs.querySelectorAll('.chat-speaking').forEach(function (el) {
      el.classList.remove('chat-speaking')
    })
  }
  // Alguns navegadores disparam 'error' (não 'end') quando a fala é
  // interrompida por outra chamada de speak() ou por falha da engine de
  // voz — sem este handler, esses casos deixariam a boca aberta.
  utter.onerror = function () { falandoAvatar.value = false }
  synth.speak(utter)
}

// ── ESTADO EMOCIONAL DO PACIENTE ────────────────────────────────────
const ESTADOS_EMOCIONAIS = {
  aberto: { label: 'Aberto', cor: 'var(--success)', pct: 85 },
  engajado: { label: 'Engajado', cor: 'var(--cyan)', pct: 70 },
  neutro: { label: 'Neutro', cor: 'var(--text-faint)', pct: 50 },
  resistente: { label: 'Resistente', cor: 'var(--gold)', pct: 35 },
  fechado: { label: 'Fechado', cor: 'var(--danger)', pct: 15 }
}

function inferirEstadoPaciente(texto) {
  const t = texto.toLowerCase()
  if (/aguardando/.test(t)) return 'neutro'
  if (/entendo|faz sentido|nunca pensei|interessante|me ajuda|tô pronto|consegui/.test(t))
    return 'aberto'
  if (/talvez|pode ser|vou tentar|ok|certo|sim/.test(t))
    return 'engajado'
  if (/não sei|mas|porém|difícil|complicado|duvido|não funciona/.test(t))
    return 'resistente'
  if (/não|nunca|impossível|não quero|para de|deixa pra lá/.test(t))
    return 'fechado'
  return 'neutro'
}

function atualizarEstadoPaciente(texto) {
  const estado = inferirEstadoPaciente(texto)
  estadoAvatar.value = estado // alimenta AvatarPaciente.vue via sinaisCorporais.js
  const def = ESTADOS_EMOCIONAIS[estado]
  const wrap = document.getElementById('estadoPaciente')
  wrap.classList.add('visible')
  document.getElementById('estadoIcon').style.background = def.cor
  document.getElementById('estadoValor').textContent = def.label
  document.getElementById('estadoValor').style.color = def.cor
  document.getElementById('estadoBarra').style.width = def.pct + '%'
  document.getElementById('estadoBarra').style.background = def.cor
}

// ── BOAS-VINDAS PERSONALIZADAS ──────────────────────────────────────
async function carregarBoasVindas() {
  const nomeExibir = SYSTEM.operator.split('@')[0]
  const aulaNum = SYSTEM.module.replace('Aula_', '')
  const msgPadrao = nomeExibir + ', você está na Aula ' + aulaNum + ' de ' + SYSTEM.protocol + '. Gere um paciente virtual para iniciar a simulação clínica.'
  document.getElementById('boasVindasTexto').textContent = msgPadrao
  document.getElementById('boasVindasBar').classList.add('visible')

  function sumir() {
    setTimeout(function () {
      document.getElementById('boasVindasBar').style.opacity = '0'
      document.getElementById('boasVindasBar').style.transition = 'opacity 1s'
      setTimeout(function () {
        document.getElementById('boasVindasBar').classList.remove('visible')
        document.getElementById('boasVindasBar').style.opacity = ''
        document.getElementById('boasVindasBar').style.transition = ''
      }, 1000)
    }, 10000)
  }

  try {
    const data = await callApi({
      action: 'boas_vindas',
      token: getToken(),
      curso: SYSTEM.protocol,
      aula: SYSTEM.module,
      nome: nomeExibir
      }, { timeoutMs: TIMEOUT_IA_MS })
    if (data && data.mensagem && data.mensagem.length > 10) {
      document.getElementById('boasVindasTexto').textContent = data.mensagem
    }
  } catch (e) {
    // Mantém a mensagem padrão — silencioso
  } finally {
    sumir()
  }
}

// ── ANIMAÇÕES DE SCROLL REVEAL ─────────────────────────────────────
let scrollAnimObserver = null
function setupScrollAnimations() {
  scrollAnimObserver?.disconnect()
  scrollAnimObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible')
        obs.unobserve(entry.target)
      }
    })
  }, { threshold: 0.1 })

  document.querySelectorAll('.hero, .card, .status-grid, .patient-shell, .input-panel, .result-panel, .processing, .chat-panel, .mode-selector, .section-block').forEach(el => {
    scrollAnimObserver.observe(el)
  })
}

// ── NAVEGAÇÃO MOBILE ────────────────────────────────────────────────
function scrollParaTopo() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
  atualizarNavMobile('inicio')
}

function scrollPara(id) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (id === 'patientCard') atualizarNavMobile('paciente')
    else if (id === 'inputModule') atualizarNavMobile('resposta')
    else if (id === 'resultModule') atualizarNavMobile('resultado')
  }
}

function atualizarNavMobile(itemAtivo) {
  document.querySelectorAll('.mobile-nav-item').forEach(btn => {
    btn.classList.remove('active')
    if (btn.dataset.nav === itemAtivo) {
      btn.classList.add('active')
    }
  })

  if (itemAtivo === 'inicio') history.pushState(null, '', '#inicio')
  else if (itemAtivo === 'paciente') history.pushState(null, '', '#paciente')
  else if (itemAtivo === 'resposta') history.pushState(null, '', '#resposta')
  else if (itemAtivo === 'resultado') history.pushState(null, '', '#resultado')
}

function onScrollNav() {
  const sections = [
    { id: 'patientCard', name: 'paciente' },
    { id: 'inputModule', name: 'resposta' },
    { id: 'resultModule', name: 'resultado' }
  ]

  let current = 'inicio'
  const scrollPos = window.scrollY + 200

  for (const section of sections) {
    const el = document.getElementById(section.id)
    if (el && el.offsetTop <= scrollPos) {
      current = section.name
    }
  }

  atualizarNavMobile(current)
}

// ── PRONTUÁRIO CLÍNICO ──────────────────────────────────────────────
let prontuarioDados = null

function abrirProntuario() {
  if (!prontuarioDados) return
  const modal = document.getElementById('prontuarioConteudo')
  const d = prontuarioDados
  const aprovClass = d.aprovado === 'Aprovado' ? 'aprovado' : 'reprovado'

  modal.innerHTML =
    '<div class="prontuario-header">' +
      '<div class="prontuario-logo">IBSDH<small>Instituto Bruno Sena de Desenvolvimento Humano</small></div>' +
      '<span class="prontuario-tipo">Prontuário de Sessão</span>' +
    '</div>' +
    '<div class="prontuario-body">' +
      '<div class="prontuario-titulo">Registro de Sessão Clínica</div>' +
      '<div class="prontuario-subtitulo">' + escaparHtml(d.data) + ' às ' + escaparHtml(d.hora) + '</div>' +
      '<div class="prontuario-grid">' +
        '<div class="prontuario-campo"><div class="prontuario-campo-label">Terapeuta</div><div class="prontuario-campo-valor">' + escaparHtml(d.terapeuta) + '</div></div>' +
        '<div class="prontuario-campo"><div class="prontuario-campo-label">Paciente</div><div class="prontuario-campo-valor">' + escaparHtml(d.paciente) + '</div></div>' +
        '<div class="prontuario-campo"><div class="prontuario-campo-label">Modalidade</div><div class="prontuario-campo-valor">' + escaparHtml(d.modalidade) + '</div></div>' +
        '<div class="prontuario-campo"><div class="prontuario-campo-label">Tema da sessão</div><div class="prontuario-campo-valor">' + escaparHtml(d.tema) + '</div></div>' +
      '</div>' +
      (d.transcricao ? '<div class="prontuario-secao"><div class="prontuario-secao-titulo">Transcrição da sessão</div><div class="prontuario-secao-texto">' + escaparHtml(d.transcricao) + '</div></div>' : '') +
      (d.fortes ? '<div class="prontuario-secao"><div class="prontuario-secao-titulo">Pontos de competência identificados</div><div class="prontuario-secao-texto">' + escaparHtml(d.fortes) + '</div></div>' : '') +
      (d.atencao ? '<div class="prontuario-secao"><div class="prontuario-secao-titulo">Pontos de atenção</div><div class="prontuario-secao-texto">' + escaparHtml(d.atencao) + '</div></div>' : '') +
      (d.prescricao ? '<div class="prontuario-secao"><div class="prontuario-secao-titulo">Prescrição de desenvolvimento</div><div class="prontuario-secao-texto">' + escaparHtml(d.prescricao) + '</div></div>' : '') +
    '</div>' +
    '<div class="prontuario-footer">' +
      '<div><div style="font-size:11px;color:#8f8574;margin-bottom:2px;">Nota final</div><div class="prontuario-nota-num">' + escaparHtml(d.nota) + '/10</div><span class="prontuario-resultado ' + aprovClass + '">' + escaparHtml(d.aprovado) + '</span></div>' +
      '<div class="prontuario-action-btns">' +
        '<button type="button" class="pron-btn-fechar" data-acao="fechar-prontuario">Fechar</button>' +
        '<button type="button" class="pron-btn-imprimir" data-acao="imprimir-prontuario">Imprimir / Salvar PDF</button>' +
      '</div>' +
    '</div>'

  // Ouvintes ligados no código, sem onclick inline. O CSP de produção é
  // script-src 'self', sem unsafe-inline, então o clique inline era
  // bloqueado e os botões ficavam mortos para o aluno.
  modal.querySelector('[data-acao="fechar-prontuario"]')
    ?.addEventListener('click', fecharProntuario)
  modal.querySelector('[data-acao="imprimir-prontuario"]')
    ?.addEventListener('click', imprimirProntuario)

  document.getElementById('prontuarioOverlay').classList.add('visible')
}

function fecharProntuario() {
  document.getElementById('prontuarioOverlay').classList.remove('visible')
}

function imprimirProntuario() {
  window.print()
}

async function gerarProntuarioAposSessao(resultado) {
  try {
    const historico = chatHistorico.length > 0 ? chatHistorico : []
    prontuarioDados = await callApi({
      action: 'prontuario',
      token: getToken(),
      curso: SYSTEM.protocol,
      aula: SYSTEM.module,
      historico: historico,
      perfil: activeProfile ? activeProfile.name : '',
      resultado: resultado
      }, { timeoutMs: TIMEOUT_IA_MS })
    document.getElementById('prontuarioBtn').classList.add('visible')
  } catch (e) { /* silencioso */ }
}

// ── MONTAGEM ─────────────────────────────────────────────────────────

function onChatInputInput() {
  this.style.height = 'auto'
  this.style.height = Math.min(this.scrollHeight, 120) + 'px'
}
function onChatInputKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarMensagemChat() }
}

onMounted(() => {
  document.title = 'SENA | Simulador Clínico'
  carregarPreferencias()
  lerPrefs()

  if (!SYSTEM.protocol || !SYSTEM.module) {
    document.getElementById('gateLoading').textContent =
      'Parâmetros incompletos. Use ?curso=Practitioner&aula=Aula_1'
  } else if (estaAutenticado()) {
    SYSTEM.operator = getEmailExibicao() || ''
    carregarDadosAula()
  } else {
    document.getElementById('gateLoading').style.display = 'none'
    mostrarLoginModal.value = true
  }

  initSpeech()

  const chatInput = document.getElementById('chatInput')
  if (chatInput) {
    chatInput.addEventListener('input', onChatInputInput)
    chatInput.addEventListener('keydown', onChatInputKeydown)
  }

  window.addEventListener('scroll', onScrollNav)
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScrollNav)
  scrollAnimObserver?.disconnect()
  if (gravando) pararGravacao()
  if (synth) synth.cancel()
  // Sem limpar as classes de tema: a preferência continua na próxima tela.
})
</script>

<style>
    /* Tokens no elemento raiz da PÁGINA, não no <body> — ver a mesma nota em
       DashboardView.vue: as duas views declaravam `body { --cyan: ... }` com
       valores diferentes e especificidade igual, e a folha de estilo
       carregada por último (ou seja, a última rota visitada) decidia a
       paleta das duas. */
    .sim-page {
      --bg: #120f0b;
      --panel: rgba(36,31,22,0.85);
      --border: rgba(179,162,130,0.20);
      --text: #f7f4ee;
      --text-soft: #bdb096;
      --text-faint: #9c9080;   /* era #756a58 — 4.24:1, reprovava 1.4.3; agora 6.35:1 */
      --cyan: #4dd0bc;
      --cyan-dim: rgba(77,208,188,0.12);
      --gold: #f0ac4a;
      --gold-dim: rgba(240,172,74,0.12);
      --success: #86d16c;
      --success-dim: rgba(134,209,108,0.1);
      --danger: #ef8266;
      --danger-dim: rgba(239,130,102,0.1);
      --on-accent: #120f0b;
      --shadow-premium: 0 4px 6px rgba(0,0,0,0.2), 0 12px 24px rgba(0,0,0,0.4);
      --radius-xl: 24px; --radius-lg: 18px; --radius-md: 14px; --radius-sm: 10px;
    }

    .sim-page {
      background: radial-gradient(circle at top left, rgba(77,208,188,0.06), transparent 28%),
                  radial-gradient(circle at bottom right, rgba(240,172,74,0.04), transparent 22%),
                  linear-gradient(180deg, #120f0b 0%, #1b160f 100%);
    }

    /* Tema Claro */
    /* Mesmos valores do tema claro do Dashboard, para que as duas telas
       principais não tenham dois temas claros levemente diferentes. */
    body.tema-claro .sim-page {
      --bg: #faf8f4;
      --panel: rgba(255,255,255,0.85);
      --border: rgba(35,32,26,0.12);
      --text: #23201a;
      --text-soft: #5c5647;    /* 7.3:1 */
      --text-faint: #786f5e;   /* 5.0:1 */
      --cyan: #037d6c;         /* 4.9:1 */
      --cyan-dim: rgba(3,125,108,0.10);
      --gold: #a85200;         /* 5.1:1 */
      --gold-dim: rgba(168,82,0,0.10);
      --success: #158035;      /* 5.0:1 */
      --success-dim: rgba(21,128,53,0.10);
      --danger: #c93712;       /* 5.8:1 */
      --danger-dim: rgba(201,55,18,0.10);
      --on-accent: #ffffff;
    }
    body.tema-claro { background: linear-gradient(180deg,#faf8f4 0%,#f1ece2 100%); }
    /* Este override não existia, e era o bug mais visível do tema claro no
       Simulador: `.sim-page` traz um gradiente ESCURO fixo
       (#12100c → #1a160f) escrito à mão, sem token. Com os cartões virando
       brancos e o fundo da página continuando preto, a tela ficava
       ilegível — texto claro sobre cartão claro em algumas áreas e o
       contorno dos painéis desaparecendo no fundo. */
    body.tema-claro .sim-page {
      background:
        radial-gradient(circle at top left, rgba(3,125,108,0.14), transparent 30%),
        radial-gradient(circle at bottom right, rgba(168,82,0,0.1), transparent 26%),
        linear-gradient(180deg, #faf8f4 0%, #f1ece2 100%);
    }
    body.tema-claro .sim-page .hero { background: linear-gradient(180deg,rgba(255,255,255,0.95) 0%,rgba(241,236,226,0.98) 100%); border-color: rgba(35,32,26,0.14); }
    body.tema-claro .sim-page .hero::before { background: linear-gradient(135deg,rgba(3,125,108,0.1),transparent 40%),linear-gradient(225deg,rgba(168,82,0,0.08),transparent 35%); }
    body.tema-claro .sim-page .seal { background: radial-gradient(circle at 30% 30%,rgba(3,125,108,0.2),transparent 45%),linear-gradient(180deg,rgba(255,255,255,1),rgba(241,236,226,1)); border-color: rgba(3,125,108,0.3); }
    body.tema-claro .sim-page .seal::before { color: var(--text); }
    body.tema-claro .sim-page .eyebrow { background: rgba(3,125,108,0.08); border-color: rgba(3,125,108,0.2); color: var(--gold); }
    body.tema-claro .sim-page .acess-btn { background: rgba(3,125,108,0.08); border-color: rgba(3,125,108,0.2); color: var(--text); }
    body.tema-claro .sim-page .acess-btn:hover { background: rgba(3,125,108,0.15); }
    body.tema-claro .sim-page .card,
body.tema-claro .sim-page .premium-card,
body.tema-claro .sim-page .module-card,
body.tema-claro .sim-page .info-card { background: rgba(255,255,255,0.7); border-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page .patient-shell { background: rgba(255,255,255,0.8); border-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page .input-panel { background: rgba(255,255,255,0.7); border-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page textarea,
body.tema-claro .sim-page input,
body.tema-claro .sim-page select { background: rgba(255,255,255,0.9); border-color: rgba(35,32,26,0.18); color: var(--text); }
    body.tema-claro .sim-page textarea::placeholder,
body.tema-claro .sim-page input::placeholder { color: var(--text-faint); }
    body.tema-claro .sim-page .btn-primary { background: linear-gradient(135deg,var(--cyan),rgba(3,125,108,0.85)); color: #fff; }
    body.tema-claro .sim-page .btn-secondary { background: rgba(35,32,26,0.08); color: var(--text); border-color: rgba(35,32,26,0.14); }
    body.tema-claro .sim-page .btn-secondary:hover { background: rgba(35,32,26,0.14); }
    body.tema-claro .sim-page .chat-bubble.user { background: rgba(3,125,108,0.15); border-color: rgba(3,125,108,0.25); }
    body.tema-claro .sim-page .chat-bubble.paciente { background: rgba(241,236,226,0.9); border-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page .supervisor-item { background: rgba(255,255,255,0.6); border-color: rgba(35,32,26,0.1); }
    body.tema-claro .sim-page .historico-toggle { background: rgba(255,255,255,0.5); border-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page .historico-toggle:hover { background: rgba(255,255,255,0.8); }
    body.tema-claro .sim-page .voz-toggle { background: rgba(255,255,255,0.6); border-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page .voz-toggle:hover { background: rgba(255,255,255,0.9); }
    body.tema-claro .sim-page .result-panel { background: rgba(255,255,255,0.85); border-color: rgba(35,32,26,0.14); }
    body.tema-claro .sim-page .processing { background: rgba(255,255,255,0.9); border-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page .mode-selector button { background: rgba(255,255,255,0.7); border-color: rgba(35,32,26,0.14); color: var(--text); }
    body.tema-claro .sim-page .mode-selector button.active { background: rgba(3,125,108,0.15); border-color: rgba(3,125,108,0.4); color: var(--cyan); }
    body.tema-claro .sim-page .mobile-nav { background: rgba(255,255,255,0.95); border-top-color: rgba(35,32,26,0.12); }
    body.tema-claro .sim-page .mobile-nav-btn { color: var(--text-soft); }
    body.tema-claro .sim-page .mobile-nav-btn.active { color: var(--cyan); }
    body.tema-claro .sim-page .mobile-nav-item { color: var(--text-soft); }
    body.tema-claro .sim-page .mobile-nav-item:hover { background: rgba(3,125,108,0.08); color: var(--cyan); }
    body.tema-claro .sim-page .mobile-nav-item.active { color: var(--cyan); background: rgba(3,125,108,0.12); }
    /* min-height: no HTML original o fundo ficava no body, que propaga a
       pintura para a tela inteira; numa div comum isso não acontece, então
       sem isso sobra área sem fundo quando o conteúdo é curto. */
    .sim-page { font-family: 'Inter', sans-serif; min-height: 100vh; background: radial-gradient(circle at top left,rgba(77,208,188,0.07),transparent 28%), radial-gradient(circle at bottom right,rgba(240,172,74,0.05),transparent 22%), linear-gradient(180deg,#120f0b 0%,#1b160f 100%); color: var(--text); line-height: 1.6; overflow-x: hidden; }
    /* Acessibilidade - Alto Contraste aprimorado */
    /* Alto Contraste Aprimorado */
    body.alto-contraste { background: #000; }
    /* Idem: o gradiente escrito à mão em .sim-page ignorava var(--bg), então
       o alto contraste nunca pintava a página de preto. */
    body.alto-contraste .sim-page { background: #000; }
    body.alto-contraste .sim-page {
      --bg: #000000;
      --panel: #000000;
      --border: #ffffff;
      --text: #ffffff;
      --text-soft: #ffffff;
      --text-faint: #dddddd;
      --cyan: #00ffff;
      --cyan-dim: #000000;
      --gold: #ffff00;
      --gold-dim: #000000;
      --success: #00ff00;
      --success-dim: #000000;
      --danger: #ff0000;
      --danger-dim: #000000;
    }

    body.alto-contraste,
body.alto-contraste .sim-page .hero {
      background: #000000 !important;
    }

    body.alto-contraste .sim-page * {
      box-shadow: none !important;
      backdrop-filter: none !important;
      text-shadow: none !important;
    }

    body.alto-contraste .sim-page .hero,
body.alto-contraste .sim-page .card,
body.alto-contraste .sim-page .input-panel,
body.alto-contraste .sim-page .result-panel,
body.alto-contraste .sim-page .chat-panel,
body.alto-contraste .sim-page .supervisor-card,
body.alto-contraste .sim-page .prontuario-modal {
      background: #000000;
      border: 2px solid #ffffff;
    }

    body.alto-contraste .sim-page .btn-primary,
body.alto-contraste .sim-page .primary-btn,
body.alto-contraste .sim-page .chat-send-btn {
      background: #00ffff;
      color: #000000;
      border: 2px solid #00ffff;
      font-weight: 900;
    }

    body.alto-contraste .sim-page .btn-primary:hover,
body.alto-contraste .sim-page .primary-btn:hover {
      background: #ffffff;
      border-color: #ffffff;
    }

    body.alto-contraste .sim-page .btn-secondary,
body.alto-contraste .sim-page .ghost-btn,
body.alto-contraste .sim-page .historico-toggle,
body.alto-contraste .sim-page .mode-btn {
      background: transparent;
      color: #ffffff;
      border: 2px solid #ffffff;
      font-weight: 700;
    }

    body.alto-contraste .sim-page textarea,
body.alto-contraste .sim-page input,
body.alto-contraste .sim-page select {
      background: #000000;
      border: 2px solid #ffffff;
      color: #ffffff;
    }

    body.alto-contraste .sim-page textarea:focus,
body.alto-contraste .sim-page input:focus {
      border-color: #00ffff;
      outline: 2px solid #00ffff;
    }

    body.alto-contraste .sim-page .chat-bubble.paciente {
      border: 2px solid #ffffff;
      background: #000000;
    }

    body.alto-contraste .sim-page .chat-bubble {
      border: 2px solid #00ffff;
      background: #000000;
      color: #ffffff;
    }

    body.alto-contraste .sim-page .mobile-nav {
      background: #000000;
      border-top: 3px solid #ffffff;
    }

    body.alto-contraste .sim-page .mobile-nav-item.active {
      background: rgba(0,255,255,0.2);
      border: 1px solid #00ffff;
    }
    body.alto-contraste .sim-page .estado-paciente {
      border: 2px solid rgba(255,255,255,0.4);
    }
    body.alto-contraste .sim-page .status-card {
      border: 2px solid rgba(255,255,255,0.3);
    }
    body.alto-contraste .sim-page .seal {
      border: 2px solid rgba(0,255,255,0.5);
    }
    body.alto-contraste .sim-page .eyebrow {
      background: rgba(240,172,74,0.15);
      border: 2px solid #ffd700;
      color: #ffd700;
    }
    body.alto-contraste .sim-page .acess-btn {
      background: rgba(255,255,255,0.1);
      border: 2px solid rgba(255,255,255,0.5);
      color: #ffffff;
    }
    body.alto-contraste .sim-page .acess-btn:hover {
      background: rgba(255,255,255,0.25);
      border-color: #ffffff;
      background: transparent;
      border: 2px solid #00ffff;
      color: #00ffff;
    }
    body.reduzir-movimento .sim-page * { animation-duration: 0s !important; transition-duration: 0s !important; scroll-behavior: auto !important; }
    .sim-page .acess-btns { position: absolute; top: 20px; right: 20px; display: flex; gap: 8px; z-index: 10; }
    .sim-page .acess-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: var(--text); font-size: 16px; cursor: pointer; display: grid; place-items: center; transition: all 0.2s; }
    .sim-page .acess-btn:hover { background: rgba(255,255,255,0.14); border-color: rgba(255,255,255,0.2); }
    .sim-page .module-card,
.sim-page .premium-card,
.sim-page .info-card,
.sim-page .hero,
.sim-page .card,
.sim-page .status-grid,
.sim-page .patient-shell,
.sim-page .input-panel,
.sim-page .result-panel,
.sim-page .processing,
.sim-page .chat-panel,
.sim-page .mode-selector { opacity: 0; transform: translateY(20px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .sim-page .visible { opacity: 1; transform: translateY(0) !important; }
    .sim-page .shell { width: 100%; max-width: 1080px; margin: 0 auto; padding: 28px 18px 36px; }
    .sim-page .hero { position: relative; overflow: hidden; background: linear-gradient(180deg,rgba(15,13,9,0.92) 0%,rgba(15,13,9,0.98) 100%); border: 1px solid var(--border); border-radius: 28px; box-shadow: var(--shadow-premium); padding: 28px; margin-bottom: 18px; }
    .sim-page .hero::before { content: ''; position: absolute; inset: 0; background: linear-gradient(135deg,color-mix(in srgb, var(--cyan) 8%, transparent),transparent 40%),linear-gradient(225deg,color-mix(in srgb, var(--gold) 6%, transparent),transparent 35%); pointer-events: none; }
    .sim-page .hero-top { position: relative; z-index: 1; display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
    .sim-page .seal { width: 74px; height: 74px; flex-shrink: 0; border-radius: 22px; position: relative; display: grid; place-items: center; background: radial-gradient(circle at 30% 30%,color-mix(in srgb, var(--cyan) 24%, transparent),transparent 45%),linear-gradient(180deg,rgba(36,31,22,0.96),rgba(15,13,9,1)); border: 1px solid color-mix(in srgb, var(--cyan) 22%, transparent); box-shadow: inset 0 1px 0 rgba(255,255,255,0.04),0 10px 30px rgba(0,0,0,0.28); }
    .sim-page .seal::before { content: 'S'; font-size: 30px; font-weight: 800; letter-spacing: 1px; color: var(--text); }
    .sim-page .seal::after { content: ''; position: absolute; inset: 10px; border-radius: 16px; border: 1px solid color-mix(in srgb, var(--gold) 16%, transparent); pointer-events: none; }
    .sim-page .hero-copy { flex: 1; min-width: 260px; }
    .sim-page .eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; margin-bottom: 12px; border-radius: 999px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.12); color: var(--gold); font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; }
    .sim-page .eyebrow::before { content: ''; width: 7px; height: 7px; border-radius: 999px; background: var(--gold); box-shadow: 0 0 10px color-mix(in srgb, var(--gold) 55%, transparent); }
    .sim-page .hero h1 { font-size: clamp(32px,5vw,48px); line-height: 1; font-weight: 800; letter-spacing: -0.03em; margin-bottom: 10px; }
    .sim-page .hero p { color: var(--text-soft); max-width: 760px; font-size: 15px; }
    .sim-page .status-grid { margin-top: 24px; position: relative; z-index: 1; display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 14px; }
    .sim-page .status-card { background: color-mix(in srgb, var(--text) 3%, transparent); border: 1px solid color-mix(in srgb, var(--text) 6%, transparent); border-radius: 18px; padding: 16px; backdrop-filter: blur(8px); }
    .sim-page .status-label { color: var(--text-faint); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; margin-bottom: 8px; }
    .sim-page .status-value { color: var(--text); font-size: 15px; font-weight: 700; word-break: break-word; }
    .sim-page .status-value.primary { color: var(--cyan); }
    .sim-page .status-value.critical { color: var(--danger); }
    .sim-page .layout { display: grid; grid-template-columns: 1.08fr 0.92fr; gap: 18px; align-items: start; }
    .sim-page .card { background: linear-gradient(180deg,rgba(27,23,17,0.95) 0%,rgba(15,13,9,0.98) 100%); border: 1px solid var(--border); border-radius: var(--radius-xl); box-shadow: var(--shadow-premium); overflow: hidden; }
    .sim-page .card-header { display: flex; align-items: center; gap: 12px; padding: 18px 22px; border-bottom: 1px solid color-mix(in srgb, var(--text) 6%, transparent); background: linear-gradient(180deg,color-mix(in srgb, var(--text) 2%, transparent) 0%,color-mix(in srgb, var(--text) 1%, transparent) 100%); }
    .sim-page .card-dot { width: 11px; height: 11px; border-radius: 999px; background: var(--gold); box-shadow: 0 0 12px color-mix(in srgb, var(--gold) 55%, transparent); }
    .sim-page .card-dot.active { background: var(--cyan); box-shadow: 0 0 14px color-mix(in srgb, var(--cyan) 55%, transparent); }
    .sim-page .card-title { font-size: 13px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--text-soft); }
    .sim-page .card-body { padding: 22px; }
    .sim-page .alert { display: none; margin-bottom: 16px; padding: 14px 16px; border-radius: 14px; border: 1px solid color-mix(in srgb, var(--danger) 18%, transparent); background: var(--danger-dim); color: var(--danger); font-size: 14px; }
    .sim-page .alert.visible { display: block; }
    .sim-page .patient-shell { display: grid; gap: 16px; }
    .sim-page .patient-hero { position: relative; padding: 22px; border-radius: 22px; border: 1px solid color-mix(in srgb, var(--text) 6%, transparent); background: linear-gradient(180deg,color-mix(in srgb, var(--text) 2.5%, transparent),color-mix(in srgb, var(--text) 1%, transparent)),linear-gradient(135deg,color-mix(in srgb, var(--cyan) 5%, transparent),color-mix(in srgb, var(--gold) 2%, transparent)); overflow: hidden; }
    .sim-page .patient-avatar { margin-bottom: 16px; }
    .sim-page .patient-id { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 14px; padding: 7px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--text-soft); background: color-mix(in srgb, var(--text) 4%, transparent); border: 1px solid color-mix(in srgb, var(--text) 6%, transparent); }
    .sim-page .patient-id::before { content: ''; width: 8px; height: 8px; border-radius: 999px; background: var(--danger); box-shadow: 0 0 10px color-mix(in srgb, var(--danger) 45%, transparent); }
    .sim-page .patient-name { font-size: 30px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em; margin-bottom: 10px; }
    .sim-page .patient-desc { color: var(--text-soft); font-size: 15px; max-width: 700px; }
    .sim-page .patient-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .sim-page .mini-panel { border-radius: 18px; border: 1px solid color-mix(in srgb, var(--text) 6%, transparent); background: color-mix(in srgb, var(--text) 3%, transparent); padding: 16px; }
    .sim-page .mini-title { font-size: 11px; font-weight: 700; color: var(--gold); letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 10px; }
    .sim-page .mini-text { color: var(--text-soft); font-size: 14px; }
    .sim-page .mini-list { list-style: none; display: grid; gap: 8px; }
    .sim-page .mini-list li { color: var(--text-soft); font-size: 14px; padding-left: 16px; position: relative; }
    .sim-page .mini-list li::before { content: ''; width: 6px; height: 6px; border-radius: 999px; background: var(--cyan); position: absolute; left: 0; top: 9px; box-shadow: 0 0 10px color-mix(in srgb, var(--cyan) 45%, transparent); }
    .sim-page .primary-btn,
.sim-page .ghost-btn { width: 100%; border: none; border-radius: 16px; padding: 16px 18px; font-size: 13px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer; transition: transform 0.18s ease,box-shadow 0.18s ease,opacity 0.18s ease; }
    .sim-page .primary-btn { color: var(--on-accent); background: linear-gradient(135deg,var(--cyan) 0%,color-mix(in srgb, var(--cyan) 55%, white) 100%); box-shadow: 0 18px 32px color-mix(in srgb, var(--cyan) 18%, transparent); }
    .sim-page .primary-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 22px 36px color-mix(in srgb, var(--cyan) 24%, transparent); }
    .sim-page .ghost-btn { background: color-mix(in srgb, var(--text) 4%, transparent); color: var(--text); border: 1px solid color-mix(in srgb, var(--text) 8%, transparent); margin-top: 12px; }
    .sim-page .ghost-btn:hover:not(:disabled) { transform: translateY(-1px); background: color-mix(in srgb, var(--text) 6%, transparent); }
    .sim-page .primary-btn:disabled,
.sim-page .ghost-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
    .sim-page .input-panel { display: none; gap: 16px; }
    .sim-page .input-panel.visible { display: grid; }
    .sim-page .section-block { border-radius: 18px; border: 1px solid color-mix(in srgb, var(--text) 6%, transparent); background: color-mix(in srgb, var(--text) 3%, transparent); padding: 16px; }
    .sim-page .section-title { font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 10px; color: var(--gold); }
    .sim-page .section-title.alt { color: var(--cyan); }
    .sim-page .section-body { color: var(--text-soft); font-size: 14px; line-height: 1.7; white-space: pre-line; }
    .sim-page textarea { width: 100%; min-height: 290px; resize: vertical; border: 1px solid rgba(255,255,255,0.14); border-radius: 18px; background: rgba(16,14,10,0.55); color: var(--text); padding: 18px; font-family: 'Inter',sans-serif; font-size: 15px; line-height: 1.75; outline: none; transition: border-color 0.18s ease,box-shadow 0.18s ease; }
    .sim-page textarea:focus { border-color: color-mix(in srgb, var(--cyan) 30%, transparent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--cyan) 8%, transparent); }
    .sim-page textarea::placeholder { color: #5a6470; }
    .sim-page .input-footer { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .sim-page .count { color: var(--text-faint); font-size: 13px; font-family: 'JetBrains Mono',monospace; }
    .sim-page .count.warning { color: var(--danger); }
    .sim-page .processing { display: none; place-items: center; min-height: 260px; text-align: center; }
    .sim-page .processing.visible { display: grid; }
    .sim-page .orbital { width: 120px; height: 120px; position: relative; margin-bottom: 18px; }
    .sim-page .ring { position: absolute; inset: 0; border-radius: 999px; border: 2px solid color-mix(in srgb, var(--cyan) 18%, transparent); border-top-color: var(--cyan); animation: spin 1.6s linear infinite; }
    .sim-page .ring:nth-child(2) { inset: 16px; border-color: color-mix(in srgb, var(--gold) 18%, transparent); border-right-color: var(--gold); animation-duration: 1.2s; animation-direction: reverse; }
    .sim-page .ring:nth-child(3) { inset: 34px; border-color: color-mix(in srgb, var(--text) 12%, transparent); border-bottom-color: color-mix(in srgb, var(--text) 55%, transparent); animation-duration: 1.8s; }
    .sim-page .core { position: absolute; inset: 45px; border-radius: 999px; background: radial-gradient(circle,var(--cyan) 0%,color-mix(in srgb, var(--cyan) 20%, transparent) 65%,transparent 100%); box-shadow: 0 0 24px color-mix(in srgb, var(--cyan) 40%, transparent); }
    @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    .sim-page .processing-title { font-size: 18px; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 6px; }
    .sim-page .processing-copy { color: var(--text-soft); font-size: 14px; max-width: 340px; }
    .sim-page .result-panel { display: none; gap: 16px; }
    .sim-page .result-panel.visible { display: grid; }
    .sim-page .score-card { border-radius: 22px; padding: 22px; border: 1px solid color-mix(in srgb, var(--text) 7%, transparent); background: color-mix(in srgb, var(--text) 3%, transparent); }
    .sim-page .score-card.approved { border-color: color-mix(in srgb, var(--success) 22%, transparent); background: linear-gradient(180deg,color-mix(in srgb, var(--success) 8%, transparent),color-mix(in srgb, var(--text) 2.5%, transparent)); }
    .sim-page .score-card.rejected { border-color: color-mix(in srgb, var(--danger) 20%, transparent); background: linear-gradient(180deg,color-mix(in srgb, var(--danger) 8%, transparent),color-mix(in srgb, var(--text) 2.5%, transparent)); }
    .sim-page .result-tag { display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 999px; font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 16px; }
    .sim-page .result-tag.approved { color: var(--success); background: color-mix(in srgb, var(--success) 10%, transparent); border: 1px solid color-mix(in srgb, var(--success) 16%, transparent); }
    .sim-page .result-tag.rejected { color: var(--danger); background: color-mix(in srgb, var(--danger) 10%, transparent); border: 1px solid color-mix(in srgb, var(--danger) 16%, transparent); }
    .sim-page .score-number { font-size: 72px; line-height: 0.95; font-weight: 800; letter-spacing: -0.05em; margin-bottom: 10px; }
    .sim-page .score-number.approved { color: var(--success); }
    .sim-page .score-number.rejected { color: var(--danger); }
    .sim-page .score-sub { color: var(--text-soft); font-size: 14px; }
    .sim-page .result-grid { display: grid; gap: 14px; }
    .sim-page .result-block { padding: 16px; border-radius: 18px; border: 1px solid color-mix(in srgb, var(--text) 6%, transparent); background: color-mix(in srgb, var(--text) 3%, transparent); }
    .sim-page .result-block-title { font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 10px; }
    .sim-page .result-block-title.good { color: var(--success); }
    .sim-page .result-block-title.bad { color: var(--danger); }
    .sim-page .result-block-title.mid { color: var(--gold); }
    .sim-page .result-block-text { color: var(--text-soft); font-size: 14px; line-height: 1.75; white-space: pre-line; }
    .sim-page .footer-note { text-align: center; padding: 20px; color: var(--text-faint); font-size: 12px; }

    @keyframes popIn { from{opacity:0;transform:scale(.96) translateY(12px)} to{opacity:1;transform:scale(1) translateY(0)} }
    .sim-page .gate-loading { min-height:70vh;display:grid;place-items:center;color:var(--text-soft);font-size:14px; }

    /* ÁUDIO */
    .sim-page .audio-bar { display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:14px;border:1px solid color-mix(in srgb, var(--text) 6%, transparent);background:color-mix(in srgb, var(--text) 2%, transparent);margin-bottom:2px; }
    .sim-page .mic-btn { flex-shrink:0;width:42px;height:42px;border-radius:12px;border:1px solid color-mix(in srgb, var(--cyan) 20%, transparent);cursor:pointer;display:grid;place-items:center;font-size:18px;transition:transform .18s,box-shadow .18s,background .18s;background:color-mix(in srgb, var(--cyan) 10%, transparent); }
    .sim-page .mic-btn:hover:not(.unsupported) { transform:scale(1.06);background:color-mix(in srgb, var(--cyan) 16%, transparent); }
    .sim-page .mic-btn.recording { background:color-mix(in srgb, var(--danger) 15%, transparent);border-color:color-mix(in srgb, var(--danger) 35%, transparent);animation:micPulse 1.2s ease-in-out infinite; }
    @keyframes micPulse { 0%,100%{box-shadow:0 0 0 0 color-mix(in srgb, var(--danger) 30%, transparent)} 50%{box-shadow:0 0 0 8px color-mix(in srgb, var(--danger) 0%, transparent)} }
    .sim-page .mic-btn.unsupported { opacity:.35;cursor:not-allowed; }
    .sim-page .audio-info { flex:1;min-width:0; }
    .sim-page .audio-label { font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text-soft);margin-bottom:2px; }
    .sim-page .audio-status { font-size:13px;color:var(--text-faint);transition:color .2s; }
    .sim-page .audio-status.active { color:var(--danger); }
    .sim-page .audio-status.done { color:var(--success); }
    .sim-page .audio-lang select { background:color-mix(in srgb, var(--text) 4%, transparent);border:1px solid color-mix(in srgb, var(--text) 8%, transparent);border-radius:8px;color:var(--text-soft);font-family:'Inter',sans-serif;font-size:12px;padding:5px 8px;outline:none;cursor:pointer; }

    /* ── RESPONSIVIDADE & MOBILE NAV GLOBAL ─────────────────────────────── */
    
    /* Mobile Nav e Botão Flutuante aplicados para todas as telas ou ativados abaixo de 1024px */
    .sim-page .mobile-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      height: 64px;
      background: rgba(27,23,17, 0.98);
      border-top: 1px solid var(--border);
      backdrop-filter: blur(12px);
      display: flex;
      justify-content: space-around;
      align-items: center;
      z-index: 1000;
      padding: 0 8px;
    }

    .sim-page .mobile-nav-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 6px 12px;
      color: var(--text-soft);
      text-decoration: none;
      font-size: 11px;
      font-weight: 600;
      transition: all 0.2s ease;
      border-radius: 12px;
      min-width: 60px;
    }

    .sim-page .mobile-nav-item:hover {
      background: var(--cyan-dim);
      color: var(--cyan);
    }

    .sim-page .mobile-nav-item.active {
      color: var(--cyan);
      background: var(--cyan-dim);
    }

    .sim-page .mobile-nav-item span {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .sim-page {
      padding-bottom: 80px;
    }

    /* Tablet largo e Médio (até 1024px) */
    @media (max-width: 1024px) {
      .sim-page .layout { grid-template-columns: 1fr; }
      .sim-page .status-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .sim-page .supervisor-card,
.sim-page .prontuario-modal { max-width: 100%; }
    }

    /* Tablet / mobile (até 768px) */
    @media (max-width: 768px) {
      .sim-page .shell { padding: 16px 14px 32px; }
      .sim-page .hero { padding: 20px 18px; border-radius: 20px; }
      .sim-page .hero h1 { font-size: 34px; }
      .sim-page .card-body { padding: 16px; }
      .sim-page .card-header { padding: 14px 16px; }

      .sim-page .score-number { font-size: 60px; }
      .sim-page .compare-row { grid-template-columns: 1fr; gap: 6px; }
      .sim-page .compare-row-label { font-size: 12px; }

      .sim-page .chat-messages { min-height: 260px; max-height: 340px; }
      .sim-page .chat-bubble { max-width: 88%; font-size: 13px; }
      .sim-page .chat-footer { gap: 8px; }
      .sim-page .voz-toggle { display: none; }

      .sim-page .supervisor-card { margin: 0 8px; border-radius: 20px; }
      .sim-page .supervisor-header { padding: 18px 18px 14px; }
      .sim-page .supervisor-body { padding: 14px 18px; }
      .sim-page .supervisor-footer { padding: 12px 18px 18px; flex-direction: column; }
      .sim-page .supervisor-btn-cancel,
.sim-page .supervisor-btn-submit { width: 100%; padding: 13px; }

      .sim-page .prontuario-modal { margin: 8px; border-radius: 14px; }
      .sim-page .prontuario-grid { grid-template-columns: 1fr; gap: 10px; }
      .sim-page .prontuario-body { padding: 18px; }
      .sim-page .prontuario-footer { flex-direction: column; align-items: flex-start; gap: 10px; }
      .sim-page .prontuario-action-btns { width: 100%; }
      .sim-page .pron-btn-fechar,
.sim-page .pron-btn-imprimir { flex: 1; text-align: center; }

      .sim-page .estado-paciente { padding: 10px 12px; }
      .sim-page .estado-barra-wrap { width: 60px; }
      .sim-page .desafio-nivel-selector { padding: 12px; }
      .sim-page .nivel-btns { flex-direction: column; gap: 6px; }
      .sim-page .nivel-btn { padding: 10px; text-align: left; }

      .sim-page .input-footer { flex-direction: column; align-items: stretch; }
      .sim-page .input-footer .count { order: 2; text-align: center; }
      .sim-page #submitBtn,
.sim-page #tutorBtn { width: 100% !important; min-width: unset !important; }

      .sim-page .audio-bar { flex-wrap: wrap; gap: 8px; }
      .sim-page .audio-lang { width: 100%; }
      .sim-page .audio-lang select { width: 100%; }
    }

    /* Mobile médio e pequeno */
    @media (max-width: 480px) {
      .sim-page .hero { padding: 16px; border-radius: 16px; }
      .sim-page .hero h1 { font-size: 28px; }
      .sim-page .status-grid { grid-template-columns: 1fr 1fr; gap: 8px; }
      .sim-page .patient-name { font-size: 22px; }
      .sim-page .patient-grid { grid-template-columns: 1fr; }
      .sim-page .score-number { font-size: 52px; }
    }

    @media (max-width: 360px) {
      .sim-page .seal { display: none; }
      .sim-page .score-number { font-size: 44px; }
    }

    /* Bloco mobile (chat, modo supervisor, prontuário, navegação mobile) —
       estava sem @media de abertura, fazendo esses estilos "mobile"
       valerem para todas as telas, inclusive desktop. */
    @media (max-width: 768px) {
      /* Layout do resultado */
      .sim-page .score-number { font-size: 60px; }
      .sim-page .compare-row { grid-template-columns: 1fr; gap: 6px; }
      .sim-page .compare-row-label { font-size: 12px; }

      /* Chat */
      .sim-page .chat-messages { min-height: 260px; max-height: 340px; }
      .sim-page .chat-bubble { max-width: 88%; font-size: 13px; }
      .sim-page .chat-footer { gap: 8px; }
      .sim-page .voz-toggle { display: none; } /* esconde voz em mobile — não suportado bem */

      /* Modo supervisor */
      .sim-page .supervisor-card { margin: 0 8px; border-radius: 20px; }
      .sim-page .supervisor-header { padding: 18px 18px 14px; }
      .sim-page .supervisor-body { padding: 14px 18px; }
      .sim-page .supervisor-footer { padding: 12px 18px 18px; flex-direction: column; }
      .sim-page .supervisor-btn-cancel,
.sim-page .supervisor-btn-submit { width: 100%; padding: 13px; }

      /* Prontuário */
      .sim-page .prontuario-modal { margin: 8px; border-radius: 14px; }
      .sim-page .prontuario-grid { grid-template-columns: 1fr; gap: 10px; }
      .sim-page .prontuario-body { padding: 18px; }
      .sim-page .prontuario-footer { flex-direction: column; align-items: flex-start; gap: 10px; }
      .sim-page .prontuario-action-btns { width: 100%; }
      .sim-page .pron-btn-fechar,
.sim-page .pron-btn-imprimir { flex: 1; text-align: center; }

      /* Replay legend */
      .sim-page .replay-legend { gap: 8px; }

      /* Estado emocional */
      .sim-page .estado-paciente { padding: 10px 12px; }
      .sim-page .estado-barra-wrap { width: 60px; }

      /* Boas-vindas */
      .sim-page .boas-vindas-bar { padding: 12px 14px; }

      /* Desafio */
      .sim-page .desafio-nivel-selector { padding: 12px; }
      .sim-page .nivel-btns { flex-direction: column; gap: 6px; }
      .sim-page .nivel-btn { padding: 10px; text-align: left; }

      /* Diário */
      .sim-page .diario-body { padding: 14px; }
      .sim-page .diario-actions { flex-direction: column; }
      .sim-page .diario-btn-salvar,
.sim-page .diario-btn-analise { width: 100%; padding: 12px; text-align: center; }

      /* Input footer */
      .sim-page .input-footer { flex-direction: column; align-items: stretch; }
      .sim-page .input-footer .count { order: 2; text-align: center; }
      .sim-page #submitBtn { width: 100% !important; min-width: unset !important; }
      .sim-page #tutorBtn  { width: 100% !important; min-width: unset !important; margin-top: 0 !important; }

      /* Mode selector */
      .sim-page .mode-selector { gap: 6px; }
      .sim-page .mode-btn { font-size: 11px; padding: 9px 10px; }

      /* Audio bar */
      .sim-page .audio-bar { flex-wrap: wrap; gap: 8px; }
      .sim-page .audio-lang { width: 100%; }
      .sim-page .audio-lang select { width: 100%; }

      /* Mobile Navigation - Tablet e Desktop também */
      .sim-page .mobile-nav { display: flex; }
      .sim-page { padding-bottom: 70px; }

      /* Estilos da navegação mobile */
      .sim-page .mobile-nav {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        height: 64px;
        background: rgba(27,23,17,0.98);
        border-top: 1px solid var(--border);
        backdrop-filter: blur(12px);
        display: flex;
        justify-content: space-around;
        align-items: center;
        z-index: 1000;
        padding: 0 8px;
      }
      .sim-page .mobile-nav-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 8px 12px;
        color: var(--text-soft);
        text-decoration: none;
        font-size: 11px;
        font-weight: 600;
        transition: all 0.2s ease;
        border-radius: 12px;
        min-width: 60px;
      }
      .sim-page .mobile-nav-item:hover {
        background: color-mix(in srgb, var(--cyan) 8%, transparent);
        color: var(--cyan);
      }
      .sim-page .mobile-nav-item.active {
        color: var(--cyan);
        background: color-mix(in srgb, var(--cyan) 12%, transparent);
      }
      .sim-page .mobile-nav-item span {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
    }

    /* Mobile médio (480px) */
    @media (max-width: 480px) {
      .sim-page .hero { padding: 16px; border-radius: 16px; }
      .sim-page .hero h1 { font-size: 28px; }
      .sim-page .status-grid { grid-template-columns: 1fr 1fr; gap: 8px; }
      .sim-page .status-card { padding: 12px; }
      .sim-page .status-label { font-size: 10px; }
      .sim-page .status-value { font-size: 13px; }

      .sim-page .seal { width: 54px; height: 54px; }
      .sim-page .seal::before { font-size: 22px; }

      .sim-page .patient-name { font-size: 22px; }
      .sim-page .patient-grid { grid-template-columns: 1fr; }

      .sim-page .score-number { font-size: 52px; }
      .sim-page .result-tag { font-size: 10px; }

      .sim-page .chat-messages { min-height: 220px; max-height: 280px; }
      .sim-page .chat-avatar { width: 26px; height: 26px; font-size: 11px; border-radius: 8px; }
      .sim-page .chat-bubble { font-size: 12px; padding: 9px 11px; max-width: 92%; }
      .sim-page .chat-input { font-size: 13px; padding: 9px 12px; }
      .sim-page .chat-send-btn { width: 38px; height: 38px; font-size: 14px; }
      .sim-page .chat-encerrar { font-size: 10px; padding: 8px 12px; }
      .sim-page .chat-turns { font-size: 11px; }

      .sim-page .supervisor-item { padding: 11px 12px; gap: 10px; }
      .sim-page .supervisor-label { font-size: 12px; }
      .sim-page .supervisor-toggle { width: 38px; height: 20px; }
      .sim-page .supervisor-knob { width: 14px; height: 14px; }
      .sim-page .supervisor-item.sim .supervisor-knob { left: 20px; }

      .sim-page .result-block { padding: 12px; }
      .sim-page .result-block-text { font-size: 13px; }

      .sim-page .replay-body { padding: 12px; }
      .sim-page .replay-text { font-size: 13px; }

      /* ── Reset dos cabeçalhos dobráveis ─────────────────────────────────
       Eram <div @click>: sem foco, sem Enter/Espaço, sem função anunciada.
       Cinco seções do resultado da avaliação (contraste com a tentativa
       anterior, replay marcado pela IA, comparação com outros alunos, diário
       clínico e histórico de tentativas) só abriam com mouse — falha de
       2.1.1. Viraram <button>; estes resets mantêm a aparência intacta. */
    .sim-page .contraste-header,
    .sim-page .replay-header,
    .sim-page .comparacao-header,
    .sim-page .diario-header,
    .sim-page .historico-toggle,
    .sim-page .voz-toggle {
      width: 100%;
      font: inherit;
      color: inherit;
      text-align: left;
      /* Os quatro *-header não declaravam background nem border (eram <div>).
         Como <button> herdariam o cinza e a moldura padrão do navegador. As
         regras específicas de cada um vêm depois deste bloco, então quem já
         tinha fundo/borda próprios (historico-toggle, voz-toggle) mantém. */
      background: none;
      border: none;
      -webkit-appearance: none;
      appearance: none;
    }
    /* .voz-toggle é um interruptor na barra do chat, não uma faixa: continua
       com a largura do conteúdo. */
    .sim-page .voz-toggle { width: auto; }

    .sim-page .historico-toggle { padding: 11px 12px; font-size: 12px; }

      .sim-page .diario-textarea { min-height: 80px; }

      .sim-page .boas-vindas-texto { font-size: 13px; }

      .sim-page .prontuario-titulo { font-size: 18px; }
      .sim-page .prontuario-nota-num { font-size: 22px; }
    }

    /* Mobile pequeno (360px) */
    @media (max-width: 360px) {
      .sim-page .shell { padding: 12px 10px 24px; }
      .sim-page .hero h1 { font-size: 24px; }
      .sim-page .status-grid { grid-template-columns: 1fr; gap: 6px; }
      .sim-page .seal { display: none; } /* esconde o logo em telas muito pequenas */
      .sim-page .hero-copy { min-width: unset; }
      .sim-page .score-number { font-size: 44px; }
      .sim-page .chat-messages { min-height: 180px; max-height: 240px; }
      .sim-page .primary-btn,
.sim-page .ghost-btn { padding: 13px 14px; font-size: 12px; }
    }

    /* ── HISTÓRICO DE TENTATIVAS ─────────────────── */
    .sim-page .historico-section {
      display: none;
      gap: 10px;
    }
    .sim-page .historico-section.visible { display: grid; }

    .sim-page .historico-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.02);
      cursor: pointer;
      user-select: none;
      font-size: 13px;
      font-weight: 700;
      color: var(--text-soft);
      transition: background .18s;
    }
    .sim-page .historico-toggle:hover { background: rgba(255,255,255,0.04); }
    .sim-page .historico-chevron { font-size: 11px; transition: transform .2s; }
    .sim-page .historico-toggle.open .historico-chevron { transform: rotate(180deg); }

    .sim-page .historico-lista { display: none; gap: 8px; }
    .sim-page .historico-toggle.open + .historico-lista { display: grid; }

    .sim-page .tentativa-card {
      padding: 14px 16px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      background: color-mix(in srgb, var(--text) 2%, transparent);
    }
    .sim-page .tentativa-card.aprovada { border-color: color-mix(in srgb, var(--success) 15%, transparent); background: color-mix(in srgb, var(--success) 4%, transparent); }
    .sim-page .tentativa-card.reprovada { border-color: color-mix(in srgb, var(--danger) 12%, transparent); background: color-mix(in srgb, var(--danger) 3%, transparent); }

    .sim-page .tentativa-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
      flex-wrap: wrap;
      gap: 8px;
    }
    .sim-page .tentativa-meta { font-size: 12px; color: var(--text-faint); }
    .sim-page .tentativa-nota {
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 6px;
    }
    .sim-page .tentativa-nota.aprovada { background: color-mix(in srgb, var(--success) 12%, transparent); color: var(--success); }
    .sim-page .tentativa-nota.reprovada { background: color-mix(in srgb, var(--danger) 12%, transparent); color: var(--danger); }

    .sim-page .tentativa-body { font-size: 13px; color: var(--text-soft); line-height: 1.7; }
    .sim-page .tentativa-label { font-size: 10px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; margin-bottom: 4px; }
    .sim-page .tentativa-label.good { color: var(--success); }
    .sim-page .tentativa-label.bad  { color: var(--danger); }
    .sim-page .tentativa-label.mid  { color: var(--gold); }
    .sim-page .tentativa-sep { height: 1px; background: color-mix(in srgb, var(--text) 8%, transparent); margin: 10px 0; }

    /* ── MODO SUPERVISOR ─────────────────────────────── */
    .sim-page .supervisor-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.8);
      backdrop-filter: blur(8px);
      z-index: 9998;
      place-items: center;
      padding: 20px;
      overflow-y: auto;
    }
    .sim-page .supervisor-overlay.visible { display: grid; }

    .sim-page .supervisor-card {
      width: 100%;
      max-width: 580px;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 24px;
      box-shadow: 0 32px 64px rgba(0,0,0,0.55);
      overflow: hidden;
      animation: popIn .22s ease;
    }

    .sim-page .supervisor-header {
      padding: 24px 24px 16px;
      border-bottom: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
    }

    .sim-page .supervisor-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 11px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--gold) 10%, transparent);
      border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
      color: var(--gold);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .12em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }

    .sim-page .supervisor-header h2 {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -.02em;
      margin-bottom: 6px;
    }

    .sim-page .supervisor-header p {
      color: var(--text-soft);
      font-size: 13px;
      line-height: 1.6;
    }

    .sim-page .supervisor-body { padding: 20px 24px; display: grid; gap: 10px; }

    .sim-page .supervisor-item {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
      background: color-mix(in srgb, var(--text) 3%, transparent);
      cursor: pointer;
      transition: border-color .18s, background .18s;
      user-select: none;
    }

    .sim-page .supervisor-item:hover { background: color-mix(in srgb, var(--text) 6%, transparent); }
    .sim-page .supervisor-item.sim { border-color: color-mix(in srgb, var(--success) 25%, transparent); background: color-mix(in srgb, var(--success) 6%, transparent); }
    .sim-page .supervisor-item.nao { border-color: color-mix(in srgb, var(--danger) 20%, transparent); background: color-mix(in srgb, var(--danger) 5%, transparent); }

    .sim-page .supervisor-toggle {
      flex-shrink: 0;
      width: 44px;
      height: 24px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--text) 15%, transparent);
      border: 1px solid color-mix(in srgb, var(--text) 20%, transparent);
      position: relative;
      transition: background .2s, border-color .2s;
    }

    .sim-page .supervisor-item.sim .supervisor-toggle {
      background: var(--success);
      border-color: var(--success);
    }

    .sim-page .supervisor-item.nao .supervisor-toggle {
      background: var(--danger);
      border-color: var(--danger);
    }

    .sim-page .supervisor-knob {
      position: absolute;
      top: 3px; left: 3px;
      width: 16px; height: 16px;
      border-radius: 999px;
      background: rgba(255,255,255,0.9);
      box-shadow: 0 1px 3px rgba(0,0,0,0.25);
      transition: left .2s, background .2s;
    }

    .sim-page .supervisor-item.sim .supervisor-knob {
      left: 23px;
      background: #fff;
    }

    .sim-page .supervisor-item.nao .supervisor-knob {
      left: 3px;
      background: #fff;
    }

    .sim-page .supervisor-label {
      flex: 1;
      font-size: 14px;
      color: var(--text-soft);
      line-height: 1.5;
    }

    .sim-page .supervisor-item.sim .supervisor-label { color: var(--text); }
    .sim-page .supervisor-item.nao .supervisor-label { color: var(--text-soft); }

    .sim-page .supervisor-footer {
      padding: 16px 24px 24px;
      display: flex;
      gap: 10px;
    }

    .sim-page .supervisor-btn-cancel {
      flex: 1;
      padding: 13px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
      background: color-mix(in srgb, var(--text) 4%, transparent);
      color: var(--text-soft);
      font-family: 'Inter', sans-serif;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: background .18s;
    }

    .sim-page .supervisor-btn-cancel:hover { background: color-mix(in srgb, var(--text) 8%, transparent); }

    .sim-page .supervisor-btn-submit {
      flex: 2;
      padding: 13px;
      border-radius: 12px;
      border: none;
      background: linear-gradient(135deg, var(--cyan), color-mix(in srgb, var(--cyan) 55%, white));
      color: var(--on-accent);
      font-family: 'Inter', sans-serif;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: .06em;
      text-transform: uppercase;
      cursor: pointer;
      transition: transform .18s, box-shadow .18s;
    }

    .sim-page .supervisor-btn-submit:hover { transform: translateY(-1px); box-shadow: 0 8px 20px color-mix(in srgb, var(--cyan) 22%, transparent); }

    /* Comparação supervisor x IA no resultado */
    .sim-page .supervisor-compare {
      border-radius: 18px;
      border: 1px solid color-mix(in srgb, var(--gold) 18%, transparent);
      background: color-mix(in srgb, var(--gold) 5%, transparent);
      padding: 16px;
    }

    .sim-page .supervisor-compare-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--gold);
      margin-bottom: 14px;
    }

    .sim-page .compare-grid {
      display: grid;
      gap: 8px;
    }

    .sim-page .compare-row {
      display: grid;
      grid-template-columns: 1fr auto auto;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--text) 3%, transparent);
      border: 1px solid color-mix(in srgb, var(--text) 5%, transparent);
      font-size: 13px;
    }

    .sim-page .compare-row-label { color: var(--text-soft); }

    .sim-page .compare-pill {
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .06em;
    }

    .sim-page .compare-pill.sim-aluno { background: color-mix(in srgb, var(--success) 10%, transparent); color: var(--success); }
    .sim-page .compare-pill.nao-aluno { background: color-mix(in srgb, var(--danger) 10%, transparent); color: var(--danger); }
    .sim-page .compare-pill.sim-ia    { background: color-mix(in srgb, var(--cyan) 10%, transparent); color: var(--cyan); }
    .sim-page .compare-pill.nao-ia    { background: color-mix(in srgb, var(--danger) 12%, transparent); color: var(--danger); }
    .sim-page .compare-pill.match     { background: color-mix(in srgb, var(--success) 6%, transparent); }
    .sim-page .compare-pill.mismatch  { background: color-mix(in srgb, var(--gold) 10%, transparent); color: var(--gold); }

    .sim-page .compare-match-icon { font-size: 14px; }

    /* ── MODO CONVERSA ───────────────────────────────── */
    .sim-page .mode-selector {
      display: none;
      gap: 8px;
      margin-bottom: 16px;
    }
    .sim-page .mode-selector.visible { display: flex; }

    .sim-page .mode-btn {
      flex: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.03);
      color: var(--text-soft);
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      cursor: pointer;
      transition: all .18s;
      text-align: center;
    }

    .sim-page .mode-btn.active {
      background: var(--cyan-dim);
      border-color: color-mix(in srgb, var(--cyan) 30%, transparent);
      color: var(--cyan);
    }

    .sim-page .mode-btn:not(.active):hover {
      background: color-mix(in srgb, var(--text) 6%, transparent);
    }

    .sim-page .chat-panel {
      display: none;
      gap: 0;
      flex-direction: column;
    }

    .sim-page .chat-panel.visible { display: flex; }

    .sim-page .chat-messages {
      min-height: 320px;
      max-height: 420px;
      overflow-y: auto;
      padding: 16px;
      border-radius: 18px 18px 0 0;
      border: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
      border-bottom: none;
      background: color-mix(in srgb, var(--bg) 55%, transparent);
      display: flex;
      flex-direction: column;
      gap: 12px;
      scroll-behavior: smooth;
    }

    .sim-page .chat-messages::-webkit-scrollbar { width: 4px; }
    .sim-page .chat-messages::-webkit-scrollbar-track { background: transparent; }
    .sim-page .chat-messages::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--text) 12%, transparent); border-radius: 999px; }

    .sim-page .chat-empty {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-faint);
      font-size: 13px;
      text-align: center;
      padding: 20px;
    }

    .sim-page .chat-msg {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      animation: msgIn .2s ease;
    }

    @keyframes msgIn {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .sim-page .chat-msg.terapeuta { flex-direction: row-reverse; }

    .sim-page .chat-avatar {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      font-size: 14px;
      font-weight: 800;
    }

    .sim-page .chat-msg.paciente .chat-avatar {
      background: color-mix(in srgb, var(--danger) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--danger) 20%, transparent);
      color: var(--danger);
    }

    .sim-page .chat-msg.terapeuta .chat-avatar {
      background: var(--cyan-dim);
      border: 1px solid color-mix(in srgb, var(--cyan) 20%, transparent);
      color: var(--cyan);
    }

    .sim-page .chat-bubble {
      max-width: 78%;
      padding: 11px 14px;
      border-radius: 14px;
      font-size: 14px;
      line-height: 1.65;
    }

    .sim-page .chat-msg.paciente .chat-bubble {
      background: color-mix(in srgb, var(--text) 4%, transparent);
      border: 1px solid color-mix(in srgb, var(--text) 7%, transparent);
      color: var(--text-soft);
      border-radius: 4px 14px 14px 14px;
    }

    .sim-page .chat-msg.terapeuta .chat-bubble {
      background: color-mix(in srgb, var(--cyan) 8%, transparent);
      border: 1px solid color-mix(in srgb, var(--cyan) 15%, transparent);
      color: var(--text);
      border-radius: 14px 4px 14px 14px;
    }

    .sim-page .chat-typing {
      display: none;
      align-items: center;
      gap: 10px;
      padding: 0 4px;
    }

    .sim-page .chat-typing.visible { display: flex; }

    .sim-page .typing-dots {
      display: flex;
      gap: 4px;
      padding: 10px 14px;
      background: color-mix(in srgb, var(--text) 4%, transparent);
      border: 1px solid color-mix(in srgb, var(--text) 7%, transparent);
      border-radius: 4px 14px 14px 14px;
    }

    .sim-page .typing-dot {
      width: 6px; height: 6px;
      border-radius: 999px;
      background: var(--text-faint);
      animation: typingPulse 1.2s ease-in-out infinite;
    }

    .sim-page .typing-dot:nth-child(2) { animation-delay: .2s; }
    .sim-page .typing-dot:nth-child(3) { animation-delay: .4s; }

    @keyframes typingPulse {
      0%, 100% { opacity: .3; transform: scale(1); }
      50%       { opacity: 1; transform: scale(1.2); }
    }

    .sim-page .chat-input-row {
      display: flex;
      gap: 8px;
      padding: 12px;
      border-radius: 0 0 18px 18px;
      border: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
      border-top: 1px solid color-mix(in srgb, var(--cyan) 10%, transparent);
      background: color-mix(in srgb, var(--bg) 80%, transparent);
    }

    .sim-page .chat-input {
      flex: 1;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
      background: color-mix(in srgb, var(--bg) 60%, transparent);
      color: var(--text);
      font-family: 'Inter', sans-serif;
      font-size: 14px;
      outline: none;
      resize: none;
      min-height: 42px;
      max-height: 120px;
      transition: border-color .18s;
    }

    .sim-page .chat-input:focus { border-color: color-mix(in srgb, var(--cyan) 30%, transparent); }
    .sim-page .chat-input::placeholder { color: #5a6470; }

    .sim-page .chat-send-btn {
      flex-shrink: 0;
      width: 42px; height: 42px;
      border-radius: 12px;
      border: none;
      background: linear-gradient(135deg, var(--cyan), color-mix(in srgb, var(--cyan) 55%, white));
      color: var(--on-accent);
      font-size: 16px;
      cursor: pointer;
      transition: transform .15s, box-shadow .15s;
      display: grid;
      place-items: center;
    }

    .sim-page .chat-send-btn:hover { transform: scale(1.05); box-shadow: 0 6px 14px color-mix(in srgb, var(--cyan) 25%, transparent); }
    .sim-page .chat-send-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }

    .sim-page .chat-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 10px;
      flex-wrap: wrap;
    }

    .sim-page .chat-turns {
      font-size: 12px;
      color: var(--text-faint);
      font-family: 'JetBrains Mono', monospace;
    }

    .sim-page .chat-encerrar {
      padding: 10px 20px;
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--danger) 20%, transparent);
      background: color-mix(in srgb, var(--danger) 8%, transparent);
      color: var(--danger);
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      cursor: pointer;
      transition: background .18s;
    }

    .sim-page .chat-encerrar:hover { background: color-mix(in srgb, var(--danger) 14%, transparent); }
    .sim-page .chat-encerrar:disabled { opacity: .4; cursor: not-allowed; }

    /* ── REPLAY COM MARCAÇÕES ────────────────────────── */
    .sim-page .replay-section {
      display: none;
      border-radius: 18px;
      border: 1px solid color-mix(in srgb, var(--cyan) 15%, transparent);
      background: color-mix(in srgb, var(--cyan) 3%, transparent);
      overflow: hidden;
    }
    .sim-page .replay-section.visible { display: block; }

    .sim-page .replay-header {
      padding: 14px 16px;
      border-bottom: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      user-select: none;
    }

    .sim-page .replay-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--cyan);
    }

    .sim-page .replay-chevron { color: var(--text-faint); font-size: 11px; transition: transform .2s; }
    .sim-page .replay-section.open .replay-chevron { transform: rotate(180deg); }

    .sim-page .replay-body { display: none; padding: 16px; }
    .sim-page .replay-section.open .replay-body { display: block; }

    .sim-page .replay-legend {
      display: flex;
      gap: 14px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }

    .sim-page .replay-legend-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      color: var(--text-faint);
    }

    .sim-page .replay-dot {
      width: 10px; height: 10px;
      border-radius: 3px;
    }

    .sim-page .replay-text {
      font-size: 14px;
      line-height: 1.85;
      color: var(--text-soft);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .sim-page .replay-mark {
      border-radius: 3px;
      padding: 1px 3px;
      cursor: help;
      position: relative;
    }

    .sim-page .replay-mark.forte {
      background: color-mix(in srgb, var(--success) 18%, transparent);
      color: var(--success);
      border-bottom: 2px solid color-mix(in srgb, var(--success) 50%, transparent);
    }

    .sim-page .replay-mark.atencao {
      background: color-mix(in srgb, var(--gold) 15%, transparent);
      color: var(--gold);
      border-bottom: 2px solid color-mix(in srgb, var(--gold) 50%, transparent);
    }

    .sim-page .replay-mark.ausente_contexto {
      background: color-mix(in srgb, var(--danger) 12%, transparent);
      color: var(--danger);
      border-bottom: 2px solid color-mix(in srgb, var(--danger) 40%, transparent);
    }

    .sim-page .replay-ausencias {
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--danger) 7%, transparent);
      border: 1px solid color-mix(in srgb, var(--danger) 15%, transparent);
    }

    .sim-page .replay-ausencias-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .1em;
      text-transform: uppercase;
      color: var(--danger);
      margin-bottom: 8px;
    }

    .sim-page .replay-ausencias ul {
      list-style: none;
      display: grid;
      gap: 6px;
    }

    .sim-page .replay-ausencias li {
      font-size: 13px;
      color: var(--text-soft);
      padding-left: 16px;
      position: relative;
    }

    .sim-page .replay-ausencias li::before {
      content: '✗';
      position: absolute;
      left: 0;
      color: var(--danger);
      font-size: 11px;
    }

    .sim-page .replay-loading {
      padding: 16px;
      text-align: center;
      color: var(--text-faint);
      font-size: 13px;
    }

    /* ── COMPARAÇÃO ANÔNIMA ──────────────────────────── */
    /* ── Contraste com a tentativa anterior ─────────────────────── */
    .sim-page .contraste-section {
      display: none;
      border-radius: 18px;
      border: 1px solid color-mix(in srgb, var(--cyan) 15%, transparent);
      background: color-mix(in srgb, var(--cyan) 3%, transparent);
      overflow: hidden;
      margin-bottom: 16px;
    }
    .sim-page .contraste-section.visible { display: block; }

    .sim-page .contraste-header {
      padding: 14px 16px;
      border-bottom: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      user-select: none;
    }
    .sim-page .contraste-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--cyan);
    }
    .sim-page .contraste-chevron { color: var(--text-faint); font-size: 11px; transition: transform .2s; }
    .sim-page .contraste-section.open .contraste-chevron { transform: rotate(180deg); }
    .sim-page .contraste-body { display: none; padding: 16px; }
    .sim-page .contraste-section.open .contraste-body {
      display: block;
      /* O que decide se cabem duas colunas é a largura DESTE painel, não a da
         tela: no desktop ele é a coluna direita (~426px) e numa tela menor
         vira largura cheia (~942px). Uma media query de viewport acerta o
         inverso do necessário. */
      container-type: inline-size;
      container-name: contraste;
    }

    .sim-page .contraste-aviso {
      padding: 14px;
      text-align: center;
      color: var(--text-faint);
      font-size: 13px;
    }

    /* A variação da nota é a manchete: número grande, uma linha só. */
    .sim-page .contraste-delta {
      display: flex; align-items: baseline; justify-content: center;
      gap: 10px; margin-bottom: 16px;
      font-variant-numeric: tabular-nums;
    }
    .sim-page .contraste-nota-antes { font-size: 22px; font-weight: 700; color: var(--text-faint); }
    .sim-page .contraste-seta { font-size: 15px; color: var(--text-faint); }
    .sim-page .contraste-nota-agora { font-size: 30px; font-weight: 800; color: var(--text); }
    .sim-page .contraste-variacao {
      font-size: 13px; font-weight: 800; padding: 3px 9px; border-radius: 999px;
    }
    .sim-page .contraste-delta.subiu .contraste-variacao { color: var(--on-accent); background: var(--success); }
    .sim-page .contraste-delta.caiu  .contraste-variacao { color: var(--on-accent); background: var(--danger); }
    .sim-page .contraste-delta.igual .contraste-variacao { color: var(--text-faint); background: color-mix(in srgb, var(--text) 6%, transparent); }

    /* O que estava pendente vem antes dos dois textos, sozinho. */
    .sim-page .contraste-pedido {
      padding: 12px 14px; margin-bottom: 14px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--danger) 20%, transparent);
      background: color-mix(in srgb, var(--danger) 5%, transparent);
    }
    .sim-page .contraste-pedido-label {
      font-size: 10px; font-weight: 800; letter-spacing: .1em;
      text-transform: uppercase; color: var(--danger); margin-bottom: 6px;
    }
    .sim-page .contraste-pedido-texto { font-size: 13px; line-height: 1.6; color: var(--text-soft); }

    /* Empilhado por padrão: é a forma legível em qualquer largura, e também o
       que aparece se o navegador não suportar container queries. */
    .sim-page .contraste-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
    @container contraste (min-width: 520px) {
      .sim-page .contraste-grid { grid-template-columns: 1fr 1fr; }
    }
    .sim-page .contraste-col {
      border-radius: 12px; padding: 12px 14px;
      border: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      background: color-mix(in srgb, var(--text) 2%, transparent);
    }
    .sim-page .contraste-col.agora {
      border-color: color-mix(in srgb, var(--cyan) 20%, transparent);
      background: color-mix(in srgb, var(--cyan) 4%, transparent);
    }
    .sim-page .contraste-col-head {
      font-size: 10px; font-weight: 800; letter-spacing: .1em;
      text-transform: uppercase; color: var(--text-faint); margin-bottom: 8px;
      display: flex; align-items: baseline; gap: 6px;
    }
    .sim-page .contraste-col.agora .contraste-col-head { color: var(--cyan); }
    .sim-page .contraste-col-data { font-weight: 600; letter-spacing: 0; text-transform: none; }
    /* Rolagem dentro da coluna: uma resposta pode ter 5.000 caracteres, e as
       duas colunas precisam continuar comparáveis lado a lado. */
    .sim-page .contraste-texto {
      font-size: 13px; line-height: 1.65; color: var(--text-soft);
      white-space: pre-wrap; word-break: break-word;
      max-height: 260px; overflow-y: auto;
    }

    @media (max-width: 720px) {
      .sim-page .contraste-texto { max-height: 200px; }
    }

    .sim-page .comparacao-section {
      display: none;
      border-radius: 18px;
      border: 1px solid color-mix(in srgb, var(--gold) 15%, transparent);
      background: color-mix(in srgb, var(--gold) 3%, transparent);
      overflow: hidden;
    }
    .sim-page .comparacao-section.visible { display: block; }

    .sim-page .comparacao-header {
      padding: 14px 16px;
      border-bottom: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      user-select: none;
    }

    .sim-page .comparacao-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--gold);
    }

    .sim-page .comparacao-chevron { color: var(--text-faint); font-size: 11px; transition: transform .2s; }
    .sim-page .comparacao-section.open .comparacao-chevron { transform: rotate(180deg); }
    .sim-page .comparacao-body { display: none; padding: 16px; display: none; gap: 12px; }
    .sim-page .comparacao-section.open .comparacao-body { display: grid; }

    .sim-page .comp-card {
      border-radius: 14px;
      border: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      background: color-mix(in srgb, var(--text) 2%, transparent);
      overflow: hidden;
    }

    .sim-page .comp-card-header {
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid color-mix(in srgb, var(--text) 5%, transparent);
    }

    .sim-page .comp-card-id {
      font-size: 12px;
      font-weight: 700;
      color: var(--text-soft);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .sim-page .comp-card-nota {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      padding: 3px 8px;
      border-radius: 6px;
      background: color-mix(in srgb, var(--success) 10%, transparent);
      color: var(--success);
    }

    .sim-page .comp-card-body { padding: 12px 14px; }

    .sim-page .comp-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .1em;
      text-transform: uppercase;
      color: var(--text-faint);
      margin-bottom: 6px;
      margin-top: 10px;
    }

    .sim-page .comp-label:first-child { margin-top: 0; }

    .sim-page .comp-text {
      font-size: 13px;
      color: var(--text-soft);
      line-height: 1.65;
    }

    .sim-page .comp-aviso {
      padding: 14px;
      text-align: center;
      color: var(--text-faint);
      font-size: 13px;
    }

    /* ── DIÁRIO CLÍNICO ──────────────────────────────── */
    .sim-page .diario-section {
      display: none;
      border-radius: 18px;
      border: 1px solid color-mix(in srgb, var(--success) 12%, transparent);
      background: color-mix(in srgb, var(--success) 2%, transparent);
      overflow: hidden;
    }
    .sim-page .diario-section.visible { display: block; }

    .sim-page .diario-header {
      padding: 14px 16px;
      border-bottom: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      user-select: none;
    }

    .sim-page .diario-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--success);
    }

    .sim-page .diario-chevron { color: var(--text-faint); font-size: 11px; transition: transform .2s; }
    .sim-page .diario-section.open .diario-chevron { transform: rotate(180deg); }
    .sim-page .diario-body { display: none; padding: 16px; gap: 12px; flex-direction: column; }
    .sim-page .diario-section.open .diario-body { display: flex; }

    .sim-page .diario-textarea {
      width: 100%;
      min-height: 100px;
      resize: vertical;
      border: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
      border-radius: 12px;
      background: color-mix(in srgb, var(--bg) 55%, transparent);
      color: var(--text);
      padding: 14px;
      font-family: 'Inter', sans-serif;
      font-size: 14px;
      line-height: 1.65;
      outline: none;
      transition: border-color .18s;
    }

    .sim-page .diario-textarea:focus { border-color: color-mix(in srgb, var(--success) 30%, transparent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--success) 6%, transparent); }
    .sim-page .diario-textarea::placeholder { color: #5a6470; }

    .sim-page .diario-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .sim-page .diario-btn-salvar {
      padding: 10px 18px;
      border-radius: 10px;
      border: none;
      background: linear-gradient(135deg, var(--success), color-mix(in srgb, var(--success) 55%, white));
      color: var(--on-accent);
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: .06em;
      text-transform: uppercase;
      cursor: pointer;
      transition: transform .15s;
    }

    .sim-page .diario-btn-salvar:hover { transform: translateY(-1px); }
    .sim-page .diario-btn-salvar:disabled { opacity: .5; cursor: not-allowed; transform: none; }

    .sim-page .diario-btn-analise {
      padding: 10px 18px;
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--success) 20%, transparent);
      background: color-mix(in srgb, var(--success) 8%, transparent);
      color: var(--success);
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: background .18s;
    }

    .sim-page .diario-btn-analise:hover { background: color-mix(in srgb, var(--success) 14%, transparent); }

    .sim-page .diario-status {
      font-size: 12px;
      color: var(--text-faint);
      min-height: 18px;
    }

    .sim-page .diario-status.ok { color: var(--success); }
    .sim-page .diario-status.erro { color: var(--danger); }

    .sim-page .diario-analise-box {
      display: none;
      padding: 14px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--gold) 18%, transparent);
      background: color-mix(in srgb, var(--gold) 6%, transparent);
    }

    .sim-page .diario-analise-box.visible { display: block; }

    .sim-page .diario-analise-title {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--gold);
      margin-bottom: 10px;
    }

    .sim-page .diario-analise-text {
      font-size: 13px;
      color: var(--text-soft);
      line-height: 1.75;
      white-space: pre-line;
    }

    .sim-page .diario-entradas {
      display: none;
      gap: 8px;
    }
    .sim-page .diario-entradas.visible { display: grid; }

    .sim-page .diario-entrada {
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      background: color-mix(in srgb, var(--text) 2%, transparent);
    }

    .sim-page .diario-entrada-meta {
      font-size: 10px;
      color: var(--text-faint);
      margin-bottom: 6px;
    }

    .sim-page .diario-entrada-text {
      font-size: 13px;
      color: var(--text-soft);
      line-height: 1.6;
    }

    /* ── MODO DESAFIO ────────────────────────────────── */
    .sim-page .desafio-btn {
      width: 100%;
      padding: 14px 18px;
      border-radius: 14px;
      border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent);
      background: linear-gradient(135deg, color-mix(in srgb, var(--gold) 15%, transparent), color-mix(in srgb, var(--gold) 10%, transparent));
      color: var(--gold);
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
      cursor: pointer;
      transition: all .18s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 8px 20px color-mix(in srgb, var(--gold) 10%, transparent);
    }

    .sim-page .desafio-btn:hover { background: linear-gradient(135deg, color-mix(in srgb, var(--gold) 20%, transparent), color-mix(in srgb, var(--gold) 15%, transparent)); transform: translateY(-1px); box-shadow: 0 12px 24px color-mix(in srgb, var(--gold) 15%, transparent); }
    .sim-page .desafio-btn:disabled { opacity: .4; cursor: not-allowed; transform: none; }

    .sim-page .desafio-nivel-selector {
      display: none;
      gap: 8px;
      flex-direction: column;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
      background: color-mix(in srgb, var(--gold) 4%, transparent);
    }
    .sim-page .desafio-nivel-selector.visible { display: flex; }

    .sim-page .desafio-nivel-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--gold);
      margin-bottom: 4px;
    }

    .sim-page .nivel-btns { display: flex; gap: 8px; }

    .sim-page .nivel-btn {
      flex: 1;
      padding: 10px 8px;
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--text) 8%, transparent);
      background: color-mix(in srgb, var(--text) 3%, transparent);
      color: var(--text-soft);
      font-family: 'Inter', sans-serif;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      text-align: center;
      transition: all .18s;
    }

    .sim-page .nivel-btn:hover { background: color-mix(in srgb, var(--gold) 12%, transparent); border-color: color-mix(in srgb, var(--gold) 25%, transparent); color: var(--gold); }

    .sim-page .nivel-btn.nivel-1:hover { background: color-mix(in srgb, var(--success) 10%, transparent); border-color: color-mix(in srgb, var(--success) 20%, transparent); color: var(--success); }
    .sim-page .nivel-btn.nivel-2:hover { background: color-mix(in srgb, var(--gold) 10%, transparent); border-color: color-mix(in srgb, var(--gold) 20%, transparent); color: var(--gold); }
    .sim-page .nivel-btn.nivel-3:hover { background: color-mix(in srgb, var(--danger) 10%, transparent); border-color: color-mix(in srgb, var(--danger) 20%, transparent); color: var(--danger); }

    .sim-page .desafio-card {
      border-radius: 16px;
      border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
      background: linear-gradient(135deg, color-mix(in srgb, var(--gold) 6%, transparent), color-mix(in srgb, var(--danger) 4%, transparent));
      padding: 16px;
    }

    .sim-page .desafio-card-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: .1em;
      text-transform: uppercase;
      background: color-mix(in srgb, var(--gold) 15%, transparent);
      color: var(--gold);
      border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
      margin-bottom: 10px;
    }

    .sim-page .desafio-card-nome {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -.02em;
      margin-bottom: 8px;
      color: var(--text);
    }

    .sim-page .desafio-card-desc {
      font-size: 13px;
      color: var(--text-soft);
      line-height: 1.65;
      margin-bottom: 12px;
    }

    .sim-page .desafio-resistencias {
      display: grid;
      gap: 5px;
    }

    .sim-page .desafio-resistencia {
      font-size: 12px;
      color: var(--danger);
      padding-left: 14px;
      position: relative;
    }

    .sim-page .desafio-resistencia::before {
      content: '';
      position: absolute;
      left: 0;
      font-size: 10px;
    }

    .sim-page .desafio-nota-min {
      margin-top: 12px;
      font-size: 12px;
      color: var(--gold);
      font-weight: 700;
    }

    .sim-page .selo-desafio {
      display: none;
      align-items: center;
      gap: 10px;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
      background: linear-gradient(135deg, color-mix(in srgb, var(--gold) 12%, transparent), color-mix(in srgb, var(--gold) 6%, transparent));
    }

    .sim-page .selo-desafio.visible { display: flex; }

    .sim-page .selo-icon { flex-shrink: 0; color: var(--gold); }

    .sim-page .selo-info {}
    .sim-page .selo-label { font-size: 10px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); }
    .sim-page .selo-nome { font-size: 15px; font-weight: 800; color: var(--text); margin-top: 2px; }

    /* ── VOZ DO PACIENTE ─────────────────────────────── */
    .sim-page .voz-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.03);
      cursor: pointer;
      font-size: 12px;
      color: var(--text-faint);
      transition: all .18s;
      user-select: none;
    }
    .sim-page .voz-toggle:hover { background: rgba(255,255,255,0.1); }
    .sim-page .voz-toggle.ativo {
      border-color: color-mix(in srgb, var(--danger) 30%, transparent);
      background: color-mix(in srgb, var(--danger) 8%, transparent);
      color: var(--danger);
    }
    .sim-page .voz-toggle-dot {
      width: 7px; height: 7px;
      border-radius: 999px;
      background: var(--text-faint);
      transition: background .18s;
    }
    .sim-page .voz-toggle.ativo .voz-toggle-dot {
      background: var(--danger);
      box-shadow: 0 0 8px color-mix(in srgb, var(--danger) 60%, transparent);
      animation: vozPulse 1.5s ease-in-out infinite;
    }
    @keyframes vozPulse {
      0%,100% { transform: scale(1); }
      50% { transform: scale(1.4); }
    }
    .sim-page .chat-speaking .chat-bubble {
      border-color: color-mix(in srgb, var(--danger) 35%, transparent) !important;
      animation: speakingGlow 0.8s ease-in-out infinite alternate;
    }
    @keyframes speakingGlow {
      from { box-shadow: none; }
      to   { box-shadow: 0 0 12px color-mix(in srgb, var(--danger) 20%, transparent); }
    }

    /* ── ESTADO EMOCIONAL DO PACIENTE ───────────────── */
    .sim-page .estado-paciente {
      display: none;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--text) 6%, transparent);
      background: color-mix(in srgb, var(--text) 2%, transparent);
      margin-bottom: 10px;
      transition: all .4s ease;
    }
    .sim-page .estado-paciente.visible { display: flex; }

    .sim-page .estado-icon { width: 12px; height: 12px; flex-shrink: 0; border-radius: 999px; background: var(--text-faint); transition: background-color .4s; }

    .sim-page .estado-info { flex: 1; }
    .sim-page .estado-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .1em;
      text-transform: uppercase;
      color: var(--text-faint);
      margin-bottom: 2px;
    }
    .sim-page .estado-valor {
      font-size: 13px;
      font-weight: 700;
      transition: color .4s;
    }
    .sim-page .estado-barra-wrap {
      width: 80px;
      height: 4px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--text) 8%, transparent);
      overflow: hidden;
    }
    .sim-page .estado-barra {
      height: 100%;
      border-radius: 999px;
      transition: width .6s ease, background .4s;
    }

    /* ── BOAS-VINDAS ─────────────────────────────────── */
    .sim-page .boas-vindas-bar {
      display: none;
      padding: 14px 18px;
      border-radius: 14px;
      border: 1px solid color-mix(in srgb, var(--cyan) 15%, transparent);
      background: color-mix(in srgb, var(--cyan) 5%, transparent);
      margin-bottom: 16px;
      animation: fadeSlideIn .4s ease;
    }
    .sim-page .boas-vindas-bar.visible { display: block; }
    @keyframes fadeSlideIn {
      from { opacity: 0; transform: translateY(-8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .sim-page .boas-vindas-eyebrow {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--cyan);
      margin-bottom: 6px;
    }
    .sim-page .boas-vindas-texto {
      font-size: 14px;
      color: var(--text-soft);
      line-height: 1.65;
      font-style: italic;
    }

    /* ── PRONTUÁRIO ──────────────────────────────────── */
    .sim-page .prontuario-btn {
      width: 100%;
      padding: 12px 16px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--gold) 20%, transparent);
      background: color-mix(in srgb, var(--gold) 6%, transparent);
      color: var(--gold);
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      cursor: pointer;
      transition: background .18s;
      display: none;
    }
    .sim-page .prontuario-btn.visible { display: block; }
    .sim-page .prontuario-btn:hover { background: color-mix(in srgb, var(--gold) 12%, transparent); }

    /* Modal prontuário */
    .sim-page .prontuario-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.82);
      backdrop-filter: blur(8px);
      z-index: 9999;
      place-items: center;
      padding: 20px;
      overflow-y: auto;
    }
    .sim-page .prontuario-overlay.visible { display: grid; }

    .sim-page .prontuario-modal {
      width: 100%;
      max-width: 680px;
      background: #fff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 32px 64px rgba(0,0,0,0.4);
      animation: popIn .2s ease;
      color: #241f18;
    }

    .sim-page .prontuario-header {
      background: linear-gradient(135deg, #120f0b, #1b160f);
      padding: 24px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .sim-page .prontuario-logo {
      font-size: 13px;
      font-weight: 800;
      color: #f7f4ee;
      letter-spacing: .1em;
      text-transform: uppercase;
    }

    .sim-page .prontuario-logo small {
      display: block;
      font-size: 10px;
      color: #bdb096;
      font-weight: 400;
      letter-spacing: .05em;
      margin-top: 2px;
    }

    .sim-page .prontuario-tipo {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--gold);
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
    }

    .sim-page .prontuario-body {
      padding: 28px;
    }

    .sim-page .prontuario-titulo {
      font-size: 22px;
      font-weight: 800;
      color: #241f18;
      margin-bottom: 4px;
    }

    .sim-page .prontuario-subtitulo {
      font-size: 13px;
      color: #6b6152;
      margin-bottom: 24px;
    }

    .sim-page .prontuario-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 20px;
    }

    .sim-page .prontuario-campo {
      border-left: 3px solid #1f6b63;
      padding-left: 12px;
    }

    .sim-page .prontuario-campo-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .1em;
      text-transform: uppercase;
      color: #8f8574;
      margin-bottom: 3px;
    }

    .sim-page .prontuario-campo-valor {
      font-size: 13px;
      color: #241f18;
      font-weight: 600;
    }

    .sim-page .prontuario-secao {
      margin-bottom: 18px;
    }

    .sim-page .prontuario-secao-titulo {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .1em;
      text-transform: uppercase;
      color: #1f6b63;
      margin-bottom: 8px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e6ddc8;
    }

    .sim-page .prontuario-secao-texto {
      font-size: 13px;
      color: #3a3226;
      line-height: 1.7;
      white-space: pre-wrap;
      font-family: Georgia, serif;
      max-height: 200px;
      overflow-y: auto;
    }

    .sim-page .prontuario-resultado {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
    }

    .sim-page .prontuario-resultado.aprovado { background: #e3ecd8; color: #33531f; }
    .sim-page .prontuario-resultado.reprovado { background: #f6e2db; color: #7a2e1c; }

    .sim-page .prontuario-footer {
      padding: 16px 28px;
      background: #f7f3ea;
      border-top: 1px solid #e6ddc8;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .sim-page .prontuario-nota-num {
      font-size: 28px;
      font-weight: 800;
      color: #1f6b63;
    }

    .sim-page .prontuario-action-btns { display: flex; gap: 8px; }

    .sim-page .pron-btn-fechar {
      padding: 8px 16px;
      border-radius: 8px;
      border: 1px solid #e6ddc8;
      background: #fff;
      color: #3a3226;
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .sim-page .pron-btn-imprimir {
      padding: 8px 16px;
      border-radius: 8px;
      border: none;
      background: #1f6b63;
      color: #fff;
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
</style>
