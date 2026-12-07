<template>
  <v-chip size="small" :color="isRestored ? '#388E3C' : '#2196F3'">
    {{ isRestored ? 'SEd' : 'Non-SEd' }}
  </v-chip>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'RestoredChip',
})
class RestoredChip extends Vue {
  @Prop({ default: false }) isRestored!: boolean;
}
export default toNative(RestoredChip);
</script>

<style scoped></style>
