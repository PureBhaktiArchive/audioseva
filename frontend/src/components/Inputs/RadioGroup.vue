<template>
  <v-radio-group
    :model-value="formData()"
    v-bind="$attrs"
    density="compact"
    @update:model-value="handleRadioSelect"
  >
    <v-radio
      v-for="(field, index) in normalizedFields"
      :key="index"
      :value="field.value"
    >
      <template #label>
        <span>
          <template v-if="field.description">
            <strong>{{ field.label }}</strong> - {{ field.description }}
          </template>
          <template v-else>{{ field.label }}</template>
        </span>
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

  get normalizedFields() {
    return this.fields.map((field) =>
      typeof field === 'string' ? { label: field, value: field } : field
    );
  }

  formData() {
    return _.get(this.form, this.updatePath);
  }
}
export default toNative(RadioGroup);
</script>

<style scoped></style>
