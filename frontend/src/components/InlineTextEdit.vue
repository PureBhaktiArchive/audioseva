<template>
  <div>
    <span class="inline-text-edit__activator" @click="open">
      <slot>
        <span>{{ textArea }}</span>
      </slot>
    </span>
    <v-dialog v-model="isEditing" max-width="600">
      <v-card>
        <v-card-text>
          <v-textarea
            ref="editTextArea"
            v-model="textAreaValue"
            v-bind="textProps"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="cancel">Cancel</v-btn>
          <v-btn color="primary" @click="save">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import _ from 'lodash';

@Component({
  name: 'InlineTextEdit',
})
class InlineTextEdit extends Vue {
  @Prop({ default: () => ({}) })
  item!: any;
  @Prop() value!: any;
  @Prop() keyPath!: string;
  @Prop({ default: () => ({}) })
  textAreaProps!: { [key: string]: any };

  isEditing = false;
  textAreaValue: any = '';
  defaultTextProps: any = { label: 'Edit here...', counter: true };

  get editPath() {
    const path: any = {};
    path.itemPath = this.value ? this.value.split('.').join('/') : '';
    return path;
  }

  get textArea() {
    return _.get(this.item, this.value);
  }

  open() {
    this.textAreaValue = _.get(this.item, this.value, '');
    this.isEditing = true;
    setTimeout(() => (this.$refs.editTextArea as any)?.focus(), 100);
  }

  cancel() {
    this.isEditing = false;
    this.$emit('cancel');
  }

  save() {
    this.isEditing = false;
    this.$emit('save', this.item, this.editPath, this.textAreaValue, {
      itemPath: this.value,
      newValue: this.textAreaValue,
    });
  }

  get textProps() {
    return { ...this.defaultTextProps, ...this.textAreaProps };
  }
}

export default toNative(InlineTextEdit);
</script>

<style scoped>
.inline-text-edit__activator {
  cursor: pointer;
}
</style>
