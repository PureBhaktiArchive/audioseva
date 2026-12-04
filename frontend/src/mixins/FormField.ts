import { Component, Prop, Vue } from 'vue-facing-decorator';

@Component
export default class FormField extends Vue {
  @Prop() updateForm!: any;
  @Prop() removeField!: any;
  @Prop() form!: any;
}
