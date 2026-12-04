<template>
  <v-menu
    location="bottom"
    :style="{ height: '100%', width: '100%', display: 'inherit' }"
  >
    <template #activator="{ props }">
      <p
        v-bind="props"
        class="ma-0 text-no-wrap"
        :style="{ height: '25px', width: '40px' }"
      >
        {{ status }}
      </p>
    </template>
    <div>
      <v-list>
        <v-list-item
          v-for="(item, index) in statusItems"
          :key="index"
          @click="handleChange(item)"
        >
          <v-list-item-title>{{ item }}</v-list-item-title>
        </v-list-item>
      </v-list>
    </div>
  </v-menu>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import _ from 'lodash';

@Component({
  name: 'InlineStatusEdit',
})
class InlineStatusEdit extends Vue {
  @Prop() item!: any;
  @Prop() statusItems!: string[];
  @Prop() keyPath!: string;
  @Prop() value!: string;

  get status() {
    return _.get(this.item, this.value);
  }

  handleChange(e: string) {
    const { item } = this;

    //Object that is use in making of firebase path URL to save data in database.
    const path: any = {};
    path['itemPath'] = this.value ? this.value.split('.').join('/') : '';
    this.$emit('save', item, path, e, { newValue: e, itemPath: this.value });
  }
}
export default toNative(InlineStatusEdit);
</script>

<style scoped>
.v-menu__activator {
  height: 100%;
  width: 100%;
}
</style>
