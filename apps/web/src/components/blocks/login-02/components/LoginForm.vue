<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'

defineProps<{
  class?: HTMLAttributes['class']
  error?: string | null
}>()
</script>

<template>
  <form method="post" :class="cn('flex flex-col gap-6', $props.class)">
    <FieldGroup>
      <div class="flex flex-col items-center gap-1 text-center">
        <h1 class="text-2xl font-bold">
          Masuk ke akun Anda
        </h1>
        <p class="text-muted-foreground text-sm text-balance">
          Masukkan email di bawah untuk masuk ke akun Anda
        </p>
      </div>
      <Field>
        <FieldLabel for="email">
          Email
        </FieldLabel>
        <Input id="email" name="email" type="email" placeholder="nama@perusahaan.id" autocomplete="email" required />
      </Field>
      <Field>
        <FieldLabel for="password">
          Kata sandi
        </FieldLabel>
        <Input id="password" name="password" type="password" autocomplete="current-password" required />
      </Field>
      <Field>
        <Button type="submit">
          Masuk
        </Button>
        <FieldDescription v-if="error" class="text-center text-destructive">
          {{ error }}
        </FieldDescription>
      </Field>
    </FieldGroup>
  </form>
</template>
