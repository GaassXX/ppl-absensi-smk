import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { addMinutes, lessonCount, minuteOptions, minutesToHhmm, parseHhmm } from "./schedule-time";

describe("input jam jadwal (PU-13)", () => {
  test("membaca dan menulis HH:MM", () => {
    assert.equal(parseHhmm("07:30"), 450);
    assert.equal(parseHhmm("23:59"), 1439);
    assert.equal(parseHhmm("24:00"), null);
    assert.equal(parseHhmm("7:30"), null);
    assert.equal(parseHhmm(""), null);
    assert.equal(minutesToHhmm(450), "07:30");
    assert.equal(minutesToHhmm(0), "00:00");
  });

  test("tombol JP mengisi jam selesai: 07:00 + 2 x 45 menit = 08:30", () => {
    assert.equal(addMinutes("07:00", 2 * 45), "08:30");
    assert.equal(addMinutes("12:50", 45), "13:35");
  });

  test("jam selesai tidak boleh melewati tengah malam", () => {
    assert.equal(addMinutes("23:00", 59), "23:59");
    assert.equal(addMinutes("23:30", 45), null);
    assert.equal(addMinutes("", 45), null);
  });

  test("pilihan menit kelipatan 5, ditambah menit yang sudah ada", () => {
    assert.equal(minuteOptions().length, 12);
    assert.deepEqual(minuteOptions().slice(0, 3), ["00", "05", "10"]);
    const withOld = minuteOptions("21:11", "07:42", "bukan jam", undefined);
    assert.equal(withOld.length, 14);
    assert.deepEqual(withOld.slice(2, 5), ["10", "11", "15"]);
    assert.ok(withOld.includes("42"));
  });

  test("jumlah JP dari jam mulai dan selesai", () => {
    assert.equal(lessonCount("07:00", "08:30", 45), 2);
    assert.equal(lessonCount("07:00", "07:45", 45), 1);
    assert.equal(lessonCount("07:00", "08:00", 45), null);
    assert.equal(lessonCount("08:00", "07:00", 45), null);
    assert.equal(lessonCount("", "07:00", 45), null);
  });
});
