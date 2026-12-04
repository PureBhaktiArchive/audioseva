<template>
  <div>
    {{ item.phoneNumber }}
    <v-chip v-if="item.isAvailableOnWhatsApp" size="small" color="green">
      <span class="text-white">WhatsApp</span>
    </v-chip>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'PhoneNumber',
})
class PhoneNumber extends Vue {
  @Prop() item!: any;
}
export default toNative(PhoneNumber);
</script>

<style scoped></style>
