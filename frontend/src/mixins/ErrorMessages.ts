import { Component, toNative, Vue } from 'vue-facing-decorator';

@Component
export default class ErrorMessages extends Vue {
  errors: { [key: string]: any } = {};

  addErrorMessage(errorKey: string) {
    return (e: any) => {
      this.errors[errorKey] = e.message;
    };
  }
}

export const ErrorMessagesOptions = toNative(ErrorMessages);
