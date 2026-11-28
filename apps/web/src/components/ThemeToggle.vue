<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'

const isDark = ref(false)

function apply(dark: boolean) {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
  try {
    localStorage.setItem('gmaps-theme', dark ? 'dark' : 'light')
  } catch { /* abaikan */ }
}

onMounted(() => {
  let dark = false
  try {
    const saved = localStorage.getItem('gmaps-theme')
    dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  } catch { /* default terang */ }
  apply(dark)
})
</script>

<template>
  <Button variant="ghost" size="icon" type="button" aria-label="Ganti tema" @click="apply(!isDark)">
    <Moon v-if="!isDark" class="size-4" />
    <Sun v-else class="size-4" />
  </Button>
</template>
