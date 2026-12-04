<template>
  <router-view></router-view>
</template>

<script lang="ts">
import { Component, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'SE',
})
class SE extends Vue {}
export default toNative(SE);
</script>

<style scoped></style>
