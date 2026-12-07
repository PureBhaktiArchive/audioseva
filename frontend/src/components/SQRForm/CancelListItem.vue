<template>
  <v-list-group v-bind="$attrs">
    <template #activator="{ props }">
      <v-list-item
        v-bind="props"
        :style="styles"
        :title="header"
        @click="$emit('click')"
      />
    </template>
    <div :style="{ border: styles.border }" class="pa-1">
      <v-checkbox
        class="pa-2"
        :model-value="selected"
        :label="label"
        @update:model-value="handleChange"
      >
      </v-checkbox>
      <div v-if="selected">
        <v-textarea
          :placeholder="placeholder"
          label="Comment"
          variant="outlined"
          class="pa-2"
          :rules="rules"
          :model-value="modelValue"
          @update:model-value="handleTextChange"
        >
        </v-textarea>
        <v-btn type="submit">Confirm</v-btn>
      </div>
    </div>
  </v-list-group>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'CancelListItem',
})
class CancelListItem extends Vue {
  @Prop() header!: string;
  @Prop() label!: string;
  @Prop() styles!: { [key: string]: any };
  @Prop() placeholder!: string;
  @Prop() selected!: boolean;
  @Prop({ default: () => [] })
  rules!: any[];
  @Prop() modelValue!: any;

  handleChange(selected: boolean | null) {
    this.$emit('update:selected', selected === true);
  }

  handleTextChange(text: string) {
    this.$emit('update:modelValue', text);
  }
}
export default toNative(CancelListItem);
</script>

<style scoped></style>
