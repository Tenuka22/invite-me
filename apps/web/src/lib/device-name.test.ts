import { expect, test } from "bun:test";

import { deviceName } from "./device-name";

test("names the browser and the system, whatever else they claim to be", () => {
  const edge = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0";
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  const samsung = "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36";
  expect(deviceName(edge)).toEqual({ name: "Edge on Windows", phone: false });
  expect(deviceName(iphone)).toEqual({ name: "Safari on iPhone", phone: true });
  expect(deviceName(samsung)).toEqual({ name: "Samsung Internet on Android", phone: true });
  expect(deviceName(null)).toEqual({ name: "Unknown device", phone: false });
});
