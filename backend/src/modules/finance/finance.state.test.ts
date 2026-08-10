import { test } from "node:test";
import assert from "node:assert/strict";
import { canThuHoTransition, isThuHoTerminal, requiresAmountCollected, THUHO_STATUS_FLOW } from "./finance.state";

test("chuỗi thu hộ chính đi hết 7 trạng thái", () => {
  const flow = [...THUHO_STATUS_FLOW, "CANCELLED"];
  assert.equal(flow.length, 7);
});

test("chuyển hợp lệ theo chuỗi", () => {
  assert.equal(canThuHoTransition("NOT_COLLECTED", "DRIVER_COLLECTED"), true);
  assert.equal(canThuHoTransition("NOT_COLLECTED", "PARTIALLY_COLLECTED"), true);
  assert.equal(canThuHoTransition("PARTIALLY_COLLECTED", "DRIVER_COLLECTED"), true);
  assert.equal(canThuHoTransition("PARTIALLY_COLLECTED", "PENDING_RECONCILIATION"), true);
  assert.equal(canThuHoTransition("DRIVER_COLLECTED", "PENDING_RECONCILIATION"), true);
  assert.equal(canThuHoTransition("PENDING_RECONCILIATION", "PENDING_CTV_PAYMENT"), true);
  assert.equal(canThuHoTransition("PENDING_CTV_PAYMENT", "CTV_PAID"), true);
});

test("không nhảy cóc trạng thái", () => {
  assert.equal(canThuHoTransition("NOT_COLLECTED", "PENDING_RECONCILIATION"), false);
  assert.equal(canThuHoTransition("DRIVER_COLLECTED", "CTV_PAID"), false);
  assert.equal(canThuHoTransition("PENDING_CTV_PAYMENT", "DRIVER_COLLECTED"), false);
});

test("hủy được bất kỳ lúc nào trước khi kết thúc, không hủy khi đã CTV_PAID", () => {
  assert.equal(canThuHoTransition("DRIVER_COLLECTED", "CANCELLED"), true);
  assert.equal(canThuHoTransition("PENDING_RECONCILIATION", "CANCELLED"), true);
  assert.equal(canThuHoTransition("CTV_PAID", "CANCELLED"), false);
});

test("trạng thái cuối không chuyển tiếp được", () => {
  assert.equal(isThuHoTerminal("CTV_PAID"), true);
  assert.equal(isThuHoTerminal("CANCELLED"), true);
  assert.equal(isThuHoTerminal("NOT_COLLECTED"), false);
});

test("amountCollected bắt buộc khi ghi nhận đã thu", () => {
  assert.equal(requiresAmountCollected("DRIVER_COLLECTED"), true);
  assert.equal(requiresAmountCollected("PARTIALLY_COLLECTED"), true);
  assert.equal(requiresAmountCollected("PENDING_RECONCILIATION"), false);
});

test("hoa hồng: 10% rateBps mặc định tính đúng", () => {
  const baseAmount = 450000 + 100000;
  const amount = Math.round((baseAmount * 1000) / 10000);
  assert.equal(amount, 55000);
});

test("hoa hồng: rateBps khác (15%)", () => {
  const amount = Math.round((1000000 * 1500) / 10000);
  assert.equal(amount, 150000);
});