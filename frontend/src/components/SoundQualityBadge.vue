<template>
  <v-chip
    size="small"
    :color="soundQualityRatingColor[item.soundQualityRating]"
  >
    <span class="text-white">{{ item.soundQualityRating }}</span>
  </v-chip>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'SoundQualityBadge',
})
class SoundQualityBadge extends Vue {
  @Prop() item!: any;

  soundQualityRatingColor: { [key: string]: string } = {
    Bad: 'red',
    Average: 'yellow',
    Good: 'green',
  };
}
export default toNative(SoundQualityBadge);
</script>

<style scoped></style>
