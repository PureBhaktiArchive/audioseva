<template>
  <div>
    <v-card
      v-for="(item, index) in items"
      :key="form.soundIssues[item].id"
      class="my-3"
    >
      <v-card-title class="d-flex align-center justify-space-between">
        <h3 class="ma-0">Sound issue #{{ index + 1 }}</h3>
        <delete-button v-bind="getFieldProps('actions', item)" />
      </v-card-title>
      <v-divider></v-divider>
      <v-card-text>
        <v-row density="compact">
          <v-col cols="12" md="6">
            <checkbox v-bind="getFieldProps('entireFile', item)"></checkbox>
            <v-row v-if="!hideField('beginning', item)" density="compact">
              <v-col cols="6">
                <text-field
                  v-bind="getFieldProps('beginning', item)"
                ></text-field>
              </v-col>
              <v-col cols="6">
                <text-field v-bind="getFieldProps('ending', item)"></text-field>
              </v-col>
            </v-row>
          </v-col>

          <v-col cols="12" md="6">
            <sound-type-radio-group
              v-bind="getFieldProps('type', item)"
            ></sound-type-radio-group>
          </v-col>

          <v-col cols="12">
            <text-area v-bind="getFieldProps('description', item)"></text-area>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>
    <v-btn
      class="ma-0"
      :color="disabled ? undefined : 'success'"
      :disabled="disabled"
      @click="addField"
    >
      Add Sound Issue
    </v-btn>
  </div>
</template>

<script lang="ts">
import { Component, mixins, toNative } from 'vue-facing-decorator';
import TextField from '@/components/Inputs/TextField.vue';
import TextArea from '@/components/Inputs/TextArea.vue';
import DeleteButton from '@/components/SQRForm/DeleteButton.vue';
import Checkbox from '@/components/Inputs/Checkbox.vue';
import SoundIssuesMixin from '@/components/SQRForm/SoundIssuesMixin';
import SoundTypeRadioGroup from '@/components/SQRForm/SoundTypeRadioGroup.vue';
import _ from 'lodash';

@Component({
  name: 'SoundIssues',
  components: {
    DeleteButton,
    Checkbox,
    TextArea,
    SoundTypeRadioGroup,
    TextField,
  },
})
class SoundIssues extends mixins(SoundIssuesMixin) {
  updatePath = 'soundIssues';

  hideField(value: any, item: any) {
    return _.get(this.form, `${this.updatePath}.${item}.entireFile`, false);
  }

  get customData(): any {
    return {
      ...this.componentData,
      entireFile: {
        props: {
          ...this.formProps,
          form: this.form,
          fieldProps: {
            label: 'Entire file',
            hideDetails: true,
          },
        },
      },
      type: {
        ...this.componentData.type,
        props: {
          ...this.componentData.type.props,
          fields: [
            'Background noise',
            { label: 'Low/changing volume', value: 'Volume' },
            'Reverberation',
            { label: 'Other...', value: 'other' },
          ],
        },
      },
    };
  }

  get items() {
    return Object.keys(this.form.soundIssues || {});
  }

  get mappedHeaders(): any[] {
    return [
      { text: 'Entire file', value: 'entireFile', width: '10%' },
      ...this.headers,
    ].map((header: any) => ({ ...header, sortable: false }));
  }
}
export default toNative(SoundIssues);
</script>

<style></style>
