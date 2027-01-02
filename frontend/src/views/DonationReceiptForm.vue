<template>
  <v-container>
    <div class="px-1 pb-3">
      <h2>{{ pageTitle }}</h2>
    </div>
    <!-- Programmatic clearing after submit must not trigger input validation. -->
    <v-form
      ref="form"
      validate-on="invalid-input lazy"
      @submit.prevent="submitForm"
    >
      <v-row>
        <!-- Date -->
        <v-col
          cols="12"
          sm="5"
          class="d-flex pa-1 pl-0"
          :style="{ flexDirection: 'column', flexWrap: 'wrap' }"
        >
          <v-row no-gutters>
            <v-col cols="12" class="pa-0">
              <v-text-field
                v-model="form.date"
                variant="outlined"
                :prepend-inner-icon="$icons.event"
                label="Date"
                @click:prepend-inner="menu = !menu"
              />
            </v-col>
            <v-col cols="7" class="pa-0">
              <v-menu
                ref="menu"
                v-model="menu"
                :style="{ height: '100%', width: '100%' }"
                :close-on-content-click="false"
              >
                <v-date-picker v-model="form.date" hide-header>
                  <template #actions>
                    <v-spacer />
                    <v-btn variant="text" color="primary" @click="menu = false">
                      Cancel
                    </v-btn>
                    <v-btn variant="text" color="primary" @click="menu = false">
                      OK
                    </v-btn>
                  </template>
                </v-date-picker>
              </v-menu>
            </v-col>
          </v-row>
        </v-col>
        <!-- End Date -->

        <!-- Currency information -->
        <v-col class="d-flex pa-0" cols="12" sm="7">
          <v-row no-gutters>
            <v-col cols="4" sm="4" md="3" lg="2" class="py-1">
              <v-combobox
                v-model="form.sum.currency"
                class="currency"
                variant="outlined"
                label="Currency"
                :items="currencies"
              />
            </v-col>
            <v-col cols="8" sm="8" md="9" lg="10" class="py-1 pr-1">
              <v-text-field
                v-model="form.sum.amount"
                class="amount"
                :rules="amountRules"
                variant="outlined"
                label="Amount"
              />
            </v-col>
          </v-row>
        </v-col>
        <!-- End Currency information -->

        <v-col cols="12" lg="6" class="pa-0 pr-lg-2">
          <v-row>
            <!-- Name -->
            <v-col cols="12" sm="5" lg="6" class="py-0 pr-lg-1">
              <v-text-field
                v-model="form.donor.name"
                :rules="rules"
                variant="outlined"
                label="Name"
              />
            </v-col>
            <!-- Email -->
            <v-col cols="12" sm="7" lg="6" class="py-0 pl-lg-2 pr-lg-2">
              <v-text-field
                v-model="form.donor.emailAddress"
                :rules="emailRules"
                variant="outlined"
                label="Email Address"
              />
            </v-col>
          </v-row>
        </v-col>

        <!-- Phone information -->
        <v-col cols="12" lg="6" class="pa-0">
          <v-row no-gutters>
            <v-col cols="5" sm="4" md="3" lg="4" class="pr-sm-0 py-0">
              <v-text-field
                v-model="phoneData.countryCode"
                class="currency country-code"
                variant="outlined"
                label="Country code"
              />
            </v-col>
            <v-col cols="7" sm="8" md="9" lg="8" class="pl-0 py-0">
              <v-text-field
                v-model="phoneData.phoneNumber"
                class="amount"
                variant="outlined"
                label="Phone number"
              />
            </v-col>
          </v-row>
        </v-col>
        <!-- End Phone information -->

        <!-- Collected by -->
        <v-col cols="12" class="pa-0">
          <v-text-field
            v-model="form.collectedBy"
            :rules="rules"
            variant="outlined"
            label="Collected By"
          />
        </v-col>

        <!-- Comment -->
        <v-col cols="12" class="pa-0">
          <v-textarea
            v-model="form.comment"
            variant="outlined"
            label="Comment"
          />
        </v-col>

        <v-btn
          :loading="isSubmitting"
          :disabled="isSubmitting"
          type="submit"
          color="success"
          class="ml-1"
        >
          Submit
        </v-btn>

        <span
          :style="{ color: submissionStatus === 'success' ? '#4caf50' : 'red' }"
          class="d-flex align-center ml-1"
        >
          {{ submissionMessage }}
        </span>
      </v-row>
    </v-form>
  </v-container>
</template>

<script lang="ts">
import { Component, Vue, toNative } from 'vue-facing-decorator';
import {
  getDatabase,
  push,
  ref,
  serverTimestamp,
  set,
} from 'firebase/database';

@Component({
  name: 'DonationReceiptForm',
  options: {
    // The `title` option is consumed by the global page-title mixin.
    title: 'Donation Receipt Form',
  },
})
class DonationForm extends Vue {
  currencies = ['INR', 'USD', 'EUR', 'RUB', 'AUD', 'YEN', 'BRL'];
  menu = false;
  amountRules = [(v: string) => (v && !!v.match(/^\d*$/)) || 'Numbers only'];
  emailRules = [
    (value: string) => {
      if (value && value.length > 0) {
        const pattern =
          /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
        return pattern.test(value) || 'Invalid e-mail';
      }
      return 'Required email';
    },
  ];
  rules = [(v: string) => (v && v.length > 0) || 'Required'];
  form = {
    date: new Date().toISOString().substr(0, 10),
    donor: {
      name: '',
      phoneNumber: '',
      emailAddress: '',
    },
    sum: {
      currency: 'INR',
      amount: '',
    },
    collectedBy: '',
    comment: '',
  };
  phoneData = {
    countryCode: '',
    phoneNumber: '',
  };
  isSubmitting = false;
  submissionStatus = '';

  getSubmissionData() {
    return {
      ...this.form,
      donor: {
        ...this.form.donor,
        phoneNumber: this.phoneNumber,
      },
      timestamp: serverTimestamp(),
      token: this.$route.params.token,
    };
  }

  get phoneNumber() {
    return `+${this.phoneData.countryCode} ${this.phoneData.phoneNumber}`;
  }

  get submissionMessage() {
    let message = '';
    if (this.submissionStatus === 'success') {
      message = 'Submission successful';
    } else if (this.submissionStatus === 'error') {
      message = 'Submission error';
    }
    return message;
  }

  clearForm() {
    if (this.submissionStatus === 'success') {
      (this.$refs.form as any).resetValidation();
      this.form = {
        ...this.form,
        donor: {
          name: '',
          phoneNumber: '',
          emailAddress: '',
        },
        sum: {
          currency: 'INR',
          amount: '',
        },
        comment: '',
      };
      this.phoneData = {
        countryCode: '',
        phoneNumber: '',
      };
    }
  }

  async submitForm() {
    if (this.isSubmitting) return;
    this.submissionStatus = '';
    const data = this.getSubmissionData();
    // VForm.validate() is asynchronous in Vuetify 3+.
    const { valid } = await (this.$refs.form as any).validate();
    if (valid) {
      this.isSubmitting = true;
      await set(push(ref(getDatabase(), '/donations/cash')), data).catch(() => {
        this.submissionStatus = 'error';
      });
      if (!this.submissionStatus) this.submissionStatus = 'success';
      this.clearForm();
    }
    this.isSubmitting = false;
  }
}
export default toNative(DonationForm);
</script>

<style scoped>
.phone-error-message {
  min-height: 16px;
  color: #ff5252;
  margin-bottom: 8px;
  padding: 0 12px;
  font-size: 12px;
}

:deep(.field .field-input) {
  border: 2px solid rgba(0, 0, 0, 0.54);
  min-height: 60px;
}

:deep(.phone-error .field .field-input) {
  border: 2px solid #ff5252;
}

:deep(.v-input__slot) {
  min-height: 60px !important;
}

:deep(.country-code .v-label) {
  max-width: 100%;
}

:deep(.amount .v-input__slot) {
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
}

:deep(.currency .v-input__slot) {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
  border-right: none;
}

@media screen and (max-width: 371px) {
  :deep(.country-code .v-label) {
    font-size: 14px;
  }
}
</style>
