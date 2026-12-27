<template>
  <div>
    <router-view></router-view>
  </div>
</template>

<script lang="ts">
import { Component, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'SQR',
})
class SQR extends Vue {}
export default toNative(SQR);
</script>

<style scoped></style>
