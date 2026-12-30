<template>
  <router-view />
</template>

<script setup>
import { onMounted } from 'vue'
import { useAccessibility } from './composables/useAccessibility'

// A preferência de tema e acessibilidade é do aluno, não de cada tela.
// Aplicar uma vez na abertura do app, sem limpar ao trocar de rota, faz o
// tema claro, o alto contraste e o reduzir movimento valerem no Dashboard,
// no Simulador, no Ranking, no Desafio e em todas as outras views.
const { carregarPreferencias } = useAccessibility()

onMounted(() => {
  carregarPreferencias()
})
</script>
