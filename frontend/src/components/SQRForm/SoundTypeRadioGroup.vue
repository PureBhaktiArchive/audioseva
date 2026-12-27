<template>
  <v-radio-group
    :model-value="selectedField"
    v-bind="fieldProps"
    density="compact"
    @update:model-value="handleRadioSelect"
  >
    <template v-for="(field, index) in fields" :key="index">
      <div
        v-if="isOtherOption(field)"
        :key="`${index}-other`"
        class="other-option"
      >
        <v-radio
          :disabled="otherField === 0"
          :value="getFieldValue(field)"
          label="Other..."
        >
        </v-radio>
        <v-expand-transition>
          <div v-show="otherField === 0">
            <v-text-field
              variant="outlined"
              :disabled="fieldProps.disabled"
              :model-value="otherTextField"
              placeholder="Other"
              :rules="otherTextFieldRules"
              @update:model-value="handleTextInput"
            />
          </div>
        </v-expand-transition>
      </div>
      <v-radio v-else :key="`${index}-option`" :value="getFieldValue(field)">
        <template #label>{{ getLabel(field) }}</template>
      </v-radio>
    </template>
  </v-radio-group>
</template>

<script lang="ts">
import { Component, mixins, Prop, toNative } from 'vue-facing-decorator';
import _ from 'lodash';
import ItemPath from '@/mixins/ItemPath';
import { required } from '@/validation';

const statuses = [
  'blank space',
  'glitch',
  'irrelevant',
  'Background noise',
  'Volume',
  'Reverberation',
];

type Field = { label: string; value: string } | string;

@Component({
  name: 'SoundTypeRadioGroup',
})
class SoundTypeRadioGroup extends mixins(ItemPath) {
  @Prop({ default: () => ({}) })
  fieldProps!: any;
  @Prop() fields!: Field[];
  otherField: any = 1;
  otherTextField = '';
  selectedField: any = null;

  mounted() {
    const fieldValue = _.get(this.form, this.itemPath);
    if (fieldValue === undefined) return;
    this.handleRadioSelect(fieldValue, true);
  }

  handleRadioSelect(value: any, mount = false) {
    if (statuses.includes(value)) {
      this.otherField = 2;
      this.updateForm(this.itemPath, value, !mount);
      this.selectedField = value;
    } else {
      this.selectedField = 'other';
      this.otherField = 0;
      if (mount) {
        this.otherTextField = value;
        this.updateForm(this.itemPath, value, !mount);
      } else {
        this.updateForm(this.itemPath, this.otherTextField || '');
      }
    }
  }

  handleTextInput(e: any) {
    this.otherTextField = e;
    this.updateForm(this.itemPath, e);
  }

  getLabel(field: Field) {
    return typeof field === 'string' ? field : field.label;
  }

  getFieldValue(field: Field) {
    return typeof field === 'string' ? field : field.value;
  }

  isOtherOption(field: Field) {
    if (typeof field === 'string') return false;
    return field.value === 'other';
  }

  formData() {
    return _.get(this.form, this.itemPath);
  }

  get otherTextFieldRules() {
    return this.selectedField === 'other' && this.fieldProps.rules.length
      ? [required]
      : [];
  }
}
export default toNative(SoundTypeRadioGroup);
</script>

<style scoped>
:deep(.other-option ul.v-expansion-panel) {
  -webkit-box-shadow: none;
  box-shadow: none;
}

:deep(.other-option .v-expansion-panel__header) {
  padding: 0;
  min-height: auto;
}

:deep(.other-option .v-expansion-panel__container) {
  background-color: rgba(0, 0, 0, 0);
}
</style>
