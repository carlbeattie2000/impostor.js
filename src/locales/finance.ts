import Base from "../core/base.js";

import type {
  CardTemplate,
  Finance,
  TransactionObject,
} from "../types/locales.js";

const DEFAULT_MAX_ACCOUNT_BALANCE = 40000;
const DEFAULT_REFUND_WEIGHT = 10;
// Leave enough precision for cent rounding even if refunds double the balance.
const MAX_OPENING_BALANCE = 2 ** 44;

export default class FinanceLocale extends Base {
  financeData: Finance;

  constructor(financeData: Finance) {
    super();

    this.financeData = financeData;
  }

  bank(): string {
    return this.randomArrayElement<string>(this.financeData.banks);
  }

  cardNumber(): number {
    const cardTemplate = this.randomArrayElement<CardTemplate>(
      this.financeData.cardTemplates,
    );
    const numberTemplate = this.randomArrayElement<string>(
      cardTemplate.cardNumberTemplates,
    );

    return parseInt(this.randomStringFormatter(numberTemplate), 10);
  }

  cvv(): number {
    const cardTemplate = this.randomArrayElement<CardTemplate>(
      this.financeData.cardTemplates,
    );

    return parseInt(this.randomStringFormatter(cardTemplate.cvvTemplate), 10);
  }

  expiryDateObject({
    min = 2022,
    max = 2028,
  }: {
    min: number;
    max: number;
  }): Date {
    if (min > 9999 || max < 1000) {
      throw new Error("Range must be between 1000, 9999!");
    }

    const month = this.randomInt({ max: 11 });
    const year = this.randomInt({ min, max });

    const date = new Date();
    date.setFullYear(year);
    date.setMonth(month);

    return date;
  }

  expiryDateString({
    min = 2022,
    max = 2028,
  }: {
    min: number;
    max: number;
  }): string {
    if (min > 9999 || max < 1000) {
      throw new Error("Range must be between 1000, 9999!");
    }

    const month = this.randomInt({ max: 11 });
    const year = this.randomInt({ min, max });

    return `${month < 10 ? `0${month.toString()}` : month.toString()}/${year
      .toString()
      .slice(2)}`;
  }

  sortCode(): number {
    const cardTemplate = this.randomArrayElement<CardTemplate>(
      this.financeData.cardTemplates,
    );

    return parseInt(
      this.randomStringFormatter(cardTemplate.sortNumberTemplate),
      10,
    );
  }

  accountNumber(): number {
    const cardTemplate = this.randomArrayElement<CardTemplate>(
      this.financeData.cardTemplates,
    );

    return parseInt(
      this.randomStringFormatter(cardTemplate.accountNumberTemplate),
      10,
    );
  }

  currencyValueString({ max = 500 }: { max: number }): string {
    return this.randomFloat(max).toLocaleString(
      this.financeData.currency.countryCode,
      { style: "currency", currency: this.financeData.currency.shorthand },
    );
  }

  balance(max = 5000): number {
    return this.randomFloat(max);
  }

  private createTransaction(
    oldBalance: number,
    refundWeight: number,
    maxAmount = oldBalance,
  ): TransactionObject {
    const refundChance = this.randomInt({ max: 100 });
    const isRefund = refundWeight >= 100 ? true : refundChance <= refundWeight;
    const amount = this.balance(maxAmount);

    return {
      date: this.randomStringFormatter("MM/DD/YYYY"),
      description: this.randomArrayElement<string>(
        this.financeData.transactionDescriptions,
      ),
      oldBalance,
      newBalance: isRefund
        ? parseFloat((oldBalance + amount).toFixed(2))
        : parseFloat((oldBalance - amount).toFixed(2)),
      IN: isRefund ? amount : 0,
      OUT: isRefund ? 0 : amount,
    };
  }

  transactionObject(
    refundWeight = DEFAULT_REFUND_WEIGHT,
    maxAccountBalance = DEFAULT_MAX_ACCOUNT_BALANCE,
  ): TransactionObject {
    return this.createTransaction(
      this.balance(maxAccountBalance),
      refundWeight,
    );
  }

  transactionString(): string {
    return this.randomArrayElement<string>(
      this.financeData.transactionDescriptions,
    );
  }

  /** Generate a statement from one supplied or randomly chosen opening balance. */
  transactionObjects(size = 10, openingBalance?: number): TransactionObject[] {
    const transactions = new Array<TransactionObject>(size);
    if (size === 0) return transactions;

    const initial = openingBalance ?? this.balance(DEFAULT_MAX_ACCOUNT_BALANCE);
    if (
      !Number.isFinite(initial) ||
      initial < 0 ||
      initial > MAX_OPENING_BALANCE
    ) {
      throw new RangeError(
        `Opening balance must be between 0 and ${MAX_OPENING_BALANCE}`,
      );
    }

    // Round down in cents so even a statement of maximum debits cannot overdraw.
    const cents = Math.round(initial * 100);
    const maxAmount = Math.floor(cents / size) / 100;
    let balance = cents / 100;
    for (let i = 0; i < size; i += 1) {
      const transaction = this.createTransaction(
        balance,
        DEFAULT_REFUND_WEIGHT,
        maxAmount,
      );
      transactions[i] = transaction;
      balance = transaction.newBalance;
    }
    return transactions;
  }

  transactionStrings(size = 10): string[] {
    return new Array<string>(size)
      .fill("")
      .map((_) => this.transactionString());
  }
}
