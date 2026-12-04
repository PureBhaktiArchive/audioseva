<template>
  <div>
    <router-view></router-view>
  </div>
</template>

<script lang="ts">
import { Component, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'TE',
})
class TE extends Vue {}
export default toNative(TE);
</script>

<style scoped></style>
