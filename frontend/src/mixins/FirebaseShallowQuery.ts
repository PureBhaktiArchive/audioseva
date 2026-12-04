import { getApp } from 'firebase/app';
import { Component, Vue } from 'vue-facing-decorator';

@Component
export default class FirebaseShallowQuery extends Vue {
  lists: string[] | null = null;
  listsBasePath: string = 'original';

  async getLists() {
    const response: any = await this.$http.get(
      `${getApp().options.databaseURL}/${this.listsBasePath}.json?shallow=true`
    );
    this.lists = response.body ? Object.keys(response.body) : [];
  }
}
