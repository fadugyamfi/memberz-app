declare module '@paystack/inline-js' {
  interface PaystackTransactionConfig {
    key?: string;
    email: string;
    amount: number;
    ref: string;
    currency?: string;
    channels?: string[];
    onSuccess?: (transaction: unknown) => void;
    onCancel?: () => void;
  }

  class PaystackPop {
    newTransaction(config: PaystackTransactionConfig): void;
  }

  export default PaystackPop;
}
