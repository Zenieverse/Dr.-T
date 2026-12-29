import assert from "node:assert/strict";
import test from "node:test";
import { PartnerApp, PartnerDirectoryData } from "../js/partner-data.js";
import { registerActions } from "../site-actions.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";

function collectActions(fn) {
  const map = new Map();
  fn({
    register(def) {
      map.set(def.name, def);
    },
  });
  return map;
}

test("partner registers 3 read-only actions on page and bridge", () => {
  const pageActions = collectActions(registerActions);
  const bridgeActions = collectActions(registerBridgeActions);
  const names = ["get_directory_capabilities", "get_service_hours", "search_demo_services"];
  assert.deepEqual([...pageActions.keys()].sort(), names);
  assert.deepEqual([...bridgeActions.keys()].sort(), names);
  for (const def of bridgeActions.values()) {
    assert.equal(def.effect, "read");
    assert.equal(def.availability, "bridge");
    assert.deepEqual(def.callerOrigins, ["*"]);
  }
});

test("capabilities clearly label synthetic demonstration partner status", () => {
  const caps = PartnerApp.page.getCapabilities();
  assert.equal(caps.ok, true);
  assert.equal(caps.isDemonstrationPartner, true);
  assert.equal(caps.isRealHealthcareProvider, false);
  assert.equal(caps.totalListings, 4);
});

test("search_demo_services filters accurately and rejects invalid values", () => {
  const viEvening = PartnerDirectoryData.searchServices({
    language: "vi",
    requireEveningHours: true,
    requireStepFree: true,
  });
  assert.equal(viEvening.ok, true);
  assert.equal(viEvening.matchCount, 2);
  assert.ok(viEvening.listings.every((l) => l.isDemoFixture === true));

  const badType = PartnerDirectoryData.searchServices({ serviceType: "surgery" });
  assert.equal(badType.ok, false);
  assert.equal(badType.field, "serviceType");

  const badLang = PartnerDirectoryData.searchServices({ language: "xx" });
  assert.equal(badLang.ok, false);
  assert.equal(badLang.field, "language");
});

test("get_service_hours validates listingId", () => {
  const all = PartnerDirectoryData.getServiceHours();
  assert.equal(all.ok, true);
  assert.equal(all.entries.length, 4);

  const one = PartnerDirectoryData.getServiceHours("DEMO-CLINIC-01");
  assert.equal(one.ok, true);
  assert.equal(one.entries.length, 1);

  const bad = PartnerDirectoryData.getServiceHours("NOPE-99");
  assert.equal(bad.ok, false);
  assert.equal(bad.field, "listingId");
});
