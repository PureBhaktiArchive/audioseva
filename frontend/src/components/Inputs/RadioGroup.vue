<template>
  <v-radio-group
    :model-value="formData()"
    v-bind="$attrs"
    @update:model-value="handleRadioSelect"
  >
    <v-radio
      v-for="(field, index) in fields"
      :key="index"
      :value="getValue(field)"
    >
      <template #label>
        <template v-if="getDescription(field)">
          <strong>{{ getLabel(field) }}</strong> - {{ getDescription(field) }}
        </template>
        <template v-else>{{ getLabel(field) }}</template>
      </template>
    </v-radio>
  </v-radio-group>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import _ from 'lodash';

@Component({
  name: 'RadioGroup',
})
class RadioGroup extends Vue {
  @Prop() updateForm!: any;
  @Prop() fields!: any[];
  @Prop() updatePath!: string;
  @Prop() form!: any;

  handleRadioSelect(value: any) {
    this.updateForm(this.updatePath, value);
  }

  getLabel(field: any) {
    return typeof field === 'string' ? field : field.label;
  }

  getDescription(field: any) {
    return typeof field === 'string' ? undefined : field.description;
  }

  getValue(field: any) {
    return typeof field === 'string' ? field : field.value;
  }

  formData() {
    return _.get(this.form, this.updatePath);
  }
}
export default toNative(RadioGroup);
</script>

<style scoped></style>
