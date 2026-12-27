<template>
  <div>
    <v-card
      v-for="(item, index) in items"
      :key="form.unwantedParts[item].id"
      class="my-3"
    >
      <v-card-title class="d-flex align-center justify-space-between">
        <h3 class="ma-0">Unwanted part #{{ index + 1 }}</h3>
        <delete-button v-bind="getFieldProps('actions', item)" />
      </v-card-title>
      <v-divider></v-divider>
      <v-card-text>
        <v-row density="compact">
          <v-col cols="12" md="6">
            <v-row density="compact">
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
      Add Unwanted Part
    </v-btn>
  </div>
</template>

<script lang="ts">
import { Component, mixins, toNative } from 'vue-facing-decorator';
import TextField from '@/components/Inputs/TextField.vue';
import TextArea from '@/components/Inputs/TextArea.vue';
import DeleteButton from '@/components/SQRForm/DeleteButton.vue';
import SoundIssuesMixin from '@/components/SQRForm/SoundIssuesMixin';
import SoundTypeRadioGroup from '@/components/SQRForm/SoundTypeRadioGroup.vue';

@Component({
  name: 'UnwantedParts',
  components: {
    TextField,
    TextArea,
    DeleteButton,
    SoundTypeRadioGroup,
  },
})
class UnwantedParts extends mixins(SoundIssuesMixin) {
  updatePath = 'unwantedParts';

  get customData(): any {
    return {
      ...this.componentData,
      type: {
        ...this.componentData.type,
        props: {
          ...this.componentData.type.props,
          fields: [
            { label: 'Blank space', value: 'blank space' },
            { label: 'Glitch', value: 'glitch' },
            { label: 'Irrelevant part', value: 'irrelevant' },
            { label: 'Other...', value: 'other' },
          ],
        },
      },
    };
  }

  get items() {
    return Object.keys(this.form.unwantedParts || {});
  }
}
export default toNative(UnwantedParts);
</script>

<style scoped></style>
