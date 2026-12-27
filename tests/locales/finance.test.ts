import { expect, expectTypeOf, test, vi } from "vitest";

import data from "../../src/data/locales/en_GB.js";
import FinanceLocale from "../../src/locales/finance.js";

import type { TransactionObject } from "../../src/types/locales.js";

const testFinance = new FinanceLocale(data.finance);

test("select random bank from banks list", () => {
  const bank = testFinance.bank();

  expectTypeOf(bank).toBeString();
  expect(bank.length).toBeGreaterThan(0);
});

test("generates random card number", () => {
  const cardNumber = testFinance.cardNumber();
  const minCardNumber = 2000000000000000;

  expectTypeOf(cardNumber).toBeNumber();
  expect(cardNumber).toBeGreaterThan(minCardNumber);
});

test("generates random card cvv", () => {
  const cvv = testFinance.cvv();
  const minCvv = 100;

  expectTypeOf(cvv).toBeNumber();
  expect(cvv).toBeGreaterThan(minCvv);
});

test("generate random expiry date given min and max year", () => {
  const minYear = 2022;
  const maxYear = 2028;

  const expiryDateObject = testFinance.expiryDateObject({
    min: minYear,
    max: maxYear,
  });
  const expiryDateString = testFinance.expiryDateString({
    min: minYear,
    max: maxYear,
  });

  expect(expiryDateObject.getFullYear()).toBeLessThanOrEqual(maxYear);
  expect(expiryDateObject.getFullYear()).toBeGreaterThanOrEqual(minYear);

  expectTypeOf(expiryDateString).toBeString();
  expect(expiryDateString.length).toBeGreaterThan(0);
  expect(expiryDateString).toMatch(/\d{2}\/\d{2}/gm);
});

test("generate random sort code", () => {
  const sortCode = testFinance.sortCode();

  expectTypeOf(sortCode).toBeNumber();
});

test("generate random account number", () => {
  const accountNumber = testFinance.accountNumber();

  expectTypeOf(accountNumber).toBeNumber();
});

test("generate random currency value string", () => {
  const value = testFinance.currencyValueString({ max: 500 });

  expectTypeOf(value).toBeString();
  expect(value).contains("£");
});

test("generate random balance", () => {
  const balance = testFinance.balance(500);

  expectTypeOf(balance).toBeNumber();
  expect(balance).toBeGreaterThan(0);
  expect(balance).toBeLessThanOrEqual(500);
});

test("generate random transaction object", () => {
  const transactionObject: TransactionObject = testFinance.transactionObject();

  expectTypeOf(transactionObject).toMatchTypeOf<TransactionObject>();
  expect(
    transactionObject.newBalance > 0 || transactionObject.oldBalance > 0,
  ).toBeTruthy();
});

test("generate random transaction string", () => {
  const transactionString = testFinance.transactionString();

  expectTypeOf(transactionString).toBeString();
  expect(transactionString.length).toBeGreaterThan(0);
});

test("generate random list of transaction objects", () => {
  const transactionObjects = testFinance.transactionObjects();

  expectTypeOf(transactionObjects).toMatchTypeOf<TransactionObject[]>();
  expect(transactionObjects).toHaveLength(10);
  expect(transactionObjects[0]).toHaveProperty("date");
  transactionObjects.slice(1).forEach((transaction, index) => {
    expect(transaction.oldBalance).toBe(transactionObjects[index]?.newBalance);
  });
});

test("carry a refund and subsequent debits through the same statement", () => {
  const finance = new FinanceLocale(data.finance);
  vi.spyOn(finance, "balance").mockImplementation((max = 0) => max);
  vi.spyOn(finance, "randomInt")
    .mockReturnValueOnce(0)
    .mockImplementation(({ max = 0 } = {}) => (max === 100 ? 99 : 0));

  expect(finance.transactionObjects(3, 10.01)).toMatchObject([
    { oldBalance: 10.01, IN: 3.33, OUT: 0, newBalance: 13.34 },
    { oldBalance: 13.34, IN: 0, OUT: 3.33, newBalance: 10.01 },
    { oldBalance: 10.01, IN: 0, OUT: 3.33, newBalance: 6.68 },
  ]);
});

test("handle empty statements and balances smaller than one cent per entry", () => {
  expect(testFinance.transactionObjects(0)).toEqual([]);
  expect(testFinance.transactionObjects(1, 0)).toMatchObject([
    { oldBalance: 0, newBalance: 0 },
  ]);
  testFinance.transactionObjects(3, 0.02).forEach((transaction) => {
    expect(transaction).toMatchObject({ oldBalance: 0.02, newBalance: 0.02 });
  });
});

test.each([-1, NaN, Infinity, Number.MAX_SAFE_INTEGER])(
  "reject an invalid opening balance of %s",
  (balance) => {
    expect(() => testFinance.transactionObjects(2, balance)).toThrow(
      RangeError,
    );
  },
);

test("generate random list of transaction string", () => {
  const transactionStrings = testFinance.transactionStrings();

  expectTypeOf(transactionStrings).toMatchTypeOf<string[]>();
  expect(transactionStrings.length).toBeGreaterThan(0);
  expect(transactionStrings[0]?.length).toBeGreaterThan(0);
});
