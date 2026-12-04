<template>
  <router-view></router-view>
</template>

<script>
import { getDatabase, ref } from 'firebase/database';
export default {
  data() {
    return {
      quotes: [],
    };
  },
  mounted() {
    this.getQuotes();
  },
  methods: {
    async getQuotes() {
      await this.$rtdbBind('quotes', ref(getDatabase(), 'quotes'));
      localStorage.setItem(
        'quotes',
        JSON.stringify(this.quotes.map((quote) => quote.text))
      );
    },
  },
};
</script>
