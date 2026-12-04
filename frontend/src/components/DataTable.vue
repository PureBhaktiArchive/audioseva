<template>
  <v-data-table
    :headers="vuetifyHeaders"
    :items="items"
    :item-value="itemValue"
    v-bind="$attrs"
  >
    <template #item="{ item, index: rowIndex }">
      <tr :style="getTableRowStyle(item)" @click="$emit('click:row', item)">
        <td
          v-for="(value, columnIndex) in headers"
          :key="getKey(item, value.value, columnIndex, rowIndex)"
          :class="getClasses(value, item)"
        >
          <slot
            :name="value.value"
            v-bind="{ item, value: value.value, index: rowIndex }"
          >
            {{ getDefaultItem(item, value.value) }}
          </slot>
        </td>
      </tr>
    </template>

    <template #no-data>
      <slot :name="items.length ? 'table-no-results' : 'table-no-data'"></slot>
    </template>

    <template #bottom>
      <slot name="table-footer"></slot>
    </template>
  </v-data-table>
</template>

<script lang="ts">
import { Component, Vue, Prop, toNative } from 'vue-facing-decorator';
import _ from 'lodash';

interface IAnyObject {
  [key: string]: any;
}

@Component({
  name: 'DataTable',
})
class DataTable extends Vue {
  // separator for array.join
  @Prop({ default: ', ' })
  separator!: string;

  @Prop({ default: () => ({}) })
  classes!: { [key: string]: any };

  @Prop({ default: () => ({}), type: Function })
  tableRowStyle!: (item: any) => { [key: string]: string };

  @Prop()
  keyExtractor!: (
    item: any,
    value: any,
    index: number,
    rowIndex: number
  ) => string;

  // Callback for missing value in all columns
  @Prop({ default: () => () => '' })
  missingItemCb!: (_value: any) => any;

  // Items for v-data-table component
  @Prop() items!: any[];

  // Headers for v-data-table component
  @Prop() headers!: IAnyObject[];

  get vuetifyHeaders() {
    return this.headers.map(({ text, value, ...header }) => ({
      ...header,
      key: header.key ?? value,
      title: header.title ?? text,
    }));
  }

  get itemValue() {
    return this.headers?.[0]?.value ?? 'id';
  }

  getClasses({ value }: { value: string }, item: any) {
    if (typeof this.classes[value] === 'function') {
      return this.classes[value](value, item);
    }
    return this.classes[value] || {};
  }

  getTableRowStyle(item: any) {
    return this.tableRowStyle(item);
  }

  getKey(item: any, value: string, columnIndex: number, rowIndex: number) {
    if (this.keyExtractor) {
      return this.keyExtractor(item, value, columnIndex, rowIndex);
    } else if (typeof item === 'string') {
      return `${item}-${value}`;
    } else {
      return `${rowIndex}-${columnIndex}-${value}`;
    }
  }

  getDefaultItem(item: any, value: any) {
    if (Array.isArray(_.get(item, value))) {
      return _.get(item, value).join(this.separator);
    }
    return _.get(item, value, this.missingItemCb(value));
  }
}
export default toNative(DataTable);
</script>

<style scoped>
:deep(tbody td) {
  vertical-align: top;
}
</style>
