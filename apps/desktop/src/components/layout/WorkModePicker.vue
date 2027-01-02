<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { Check, Code2, Database, ShieldCheck, Sparkles } from "@lucide/vue";
import { getWorkMode, selectWorkMode, workModes, type WorkMode } from "@/lib/workMode";

defineProps<{ canNewQuery: boolean }>();
const emit = defineEmits<{
  studio: [];
  query: [];
  connect: [];
  backups: [];
  ai: [];
}>();
const { t } = useI18n();
const selected = ref(getWorkMode());
const icons = { beginner: Database, developer: Code2, enterprise: ShieldCheck };

function choose(mode: WorkMode) {
  selectWorkMode(mode);
  selected.value = mode;
}
</script>

<template>
  <section class="@container min-w-0">
    <h2 class="mb-3 text-sm font-semibold">{{ t("projectStudio.workMode.title") }}</h2>
    <div class="grid gap-2 @2xl:grid-cols-3" role="group" :aria-label="t('projectStudio.workMode.title')">
      <button
        v-for="mode in workModes" :key="mode" type="button"
        :aria-pressed="selected === mode"
        class="rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary"
        :class="selected === mode ? 'border-primary bg-primary/10' : 'bg-background hover:bg-muted'"
        @click="choose(mode)"
      >
        <span class="flex items-center gap-2 text-sm font-semibold">
          <component :is="icons[mode]" class="size-4 text-primary" />
          {{ t('projectStudio.workMode.' + mode) }}
          <Check v-if="selected === mode" class="ml-auto size-4 text-primary" />
        </span>
        <span class="mt-2 block text-xs leading-5 text-muted-foreground">{{ t('projectStudio.workMode.' + mode + 'Hint') }}</span>
      </button>
    </div>
    <div v-if="selected" class="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium">
      <button v-if="selected === 'enterprise'" type="button" class="rounded-md bg-primary px-3 py-2 text-primary-foreground" @click="emit('backups')">{{ t("projectStudio.workMode.backups") }}</button>
      <button v-if="selected !== 'enterprise'" type="button" class="rounded-md bg-primary px-3 py-2 text-primary-foreground" @click="emit('studio')">{{ t("projectStudio.open") }}</button>
      <button v-if="selected === 'developer' && canNewQuery" type="button" class="rounded-md border px-3 py-2 hover:bg-muted" @click="emit('query')">{{ t("toolbar.newQuery") }}</button>
      <button v-if="selected === 'enterprise' || (selected === 'developer' && !canNewQuery)" type="button" class="rounded-md border px-3 py-2 hover:bg-muted" @click="emit('connect')">{{ t("projectStudio.workMode.connect") }}</button>
      <button type="button" class="inline-flex items-center gap-2 rounded-md border px-3 py-2 hover:bg-muted" @click="emit('ai')"><Sparkles class="size-4" />{{ t("projectStudio.workMode.ai") }}</button>
    </div>
    <p class="mt-2 text-xs text-muted-foreground">{{ t("projectStudio.workMode.note") }}</p>
  </section>
</template>
