import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clampStopCost, DEFAULT_STOP_COST, estimateDriveCost, splitBeatsDrive } from "./driveCost";
import {
  clampStopCost as shopperClampStopCost,
  driveCostHtml,
  estimateDriveCost as shopperDrive,
  readStopCost,
  saveStopCost,
  splitBeatsDrive as shopperBeats,
} from "../../public/shopper/driveCost.js";

const HOME: [number, number] = [39.1067, -84.5042];
const NEAR: [number, number] = [39.128, -84.491];
const FAR: [number, number] = [39.9612, -82.9988];

describe("drive cost and extra stops", () => {
  it("reports about zero extra miles when both stops share the shopper point", () => {
    const estimate = estimateDriveCost({
      home: HOME,
      stops: [
        { storeName: "Kroger", lat: HOME[0], lng: HOME[1] },
        { storeName: "Walmart", lat: HOME[0], lng: HOME[1] },
      ],
      baselineStops: [{ storeName: "Kroger", lat: HOME[0], lng: HOME[1] }],
    });
    assert.equal(estimate.milesKnown, true);
    assert.equal(estimate.extraMiles, 0);
    assert.equal(estimate.tripMiles, 0);
    assert.equal(estimate.extraStops, 1);
    assert.equal(estimate.extraStopCost, DEFAULT_STOP_COST);
  });

  it("leaves miles blank when a stop has no coordinates", () => {
    const estimate = estimateDriveCost({
      home: HOME,
      stops: [{ storeName: "Kroger" }, { storeName: "Walmart", lat: NEAR[0], lng: NEAR[1] }],
      baselineStops: [{ storeName: "Kroger" }],
    });
    assert.equal(estimate.milesKnown, false);
    assert.equal(estimate.tripMiles, null);
    assert.equal(estimate.extraMiles, null);
    assert.deepEqual(estimate.missingStops, ["Kroger"]);
    assert.match(estimate.note, /store location is missing/);
  });

  it("adds miles for a second stop and none for a single store", () => {
    const one = estimateDriveCost({
      home: HOME,
      stops: [{ storeName: "Kroger", lat: NEAR[0], lng: NEAR[1] }],
    });
    assert.equal(one.extraStops, 0);
    assert.equal(one.extraStopCost, 0);
    assert.equal(one.extraMiles, 0);
    assert.ok((one.tripMiles || 0) > 0);

    const two = estimateDriveCost({
      home: HOME,
      stops: [
        { storeName: "Kroger", lat: NEAR[0], lng: NEAR[1] },
        { storeName: "Walmart", lat: FAR[0], lng: FAR[1] },
      ],
      baselineStops: [{ storeName: "Kroger", lat: NEAR[0], lng: NEAR[1] }],
    });
    assert.equal(two.extraStops, 1);
    assert.ok((two.extraMiles || 0) > 50);
    assert.ok((two.tripMiles || 0) > (one.tripMiles || 0));
    assert.equal(splitBeatsDrive(3, two), false);
    assert.equal(splitBeatsDrive(12, two), true);
  });

  it("uses a custom per-stop cost and the shopper ZIP fallback", () => {
    assert.equal(clampStopCost(7.456), 7.46);
    assert.equal(clampStopCost(-2), DEFAULT_STOP_COST);
    assert.equal(clampStopCost(""), DEFAULT_STOP_COST);
    assert.equal(clampStopCost("   "), DEFAULT_STOP_COST);
    assert.equal(clampStopCost(null), DEFAULT_STOP_COST);
    assert.equal(clampStopCost(undefined), DEFAULT_STOP_COST);
    assert.equal(clampStopCost(0), 0);
    assert.equal(clampStopCost("0"), 0);
    assert.equal(shopperClampStopCost(""), DEFAULT_STOP_COST);
    assert.equal(shopperClampStopCost("   "), DEFAULT_STOP_COST);
    assert.equal(shopperClampStopCost(null), DEFAULT_STOP_COST);
    assert.equal(shopperClampStopCost(undefined), DEFAULT_STOP_COST);
    assert.equal(shopperClampStopCost(0), 0);
    assert.equal(shopperClampStopCost("0"), 0);
    const custom = estimateDriveCost({
      home: HOME,
      stops: [
        { storeName: "Kroger", lat: NEAR[0], lng: NEAR[1] },
        { storeName: "Aldi", lat: FAR[0], lng: FAR[1] },
        { storeName: "Target", lat: HOME[0], lng: HOME[1] },
      ],
      stopCost: 6.5,
    });
    assert.equal(custom.extraStops, 2);
    assert.equal(custom.extraStopCost, 13);

    const sameZip = shopperDrive({
      zip: "45202",
      stops: [
        { storeName: "Kroger", zip: "45202" },
        { storeName: "Walmart", zip: "45202" },
      ],
      baselineStops: [{ storeName: "Kroger", zip: "45202" }],
    });
    assert.equal(sameZip.milesKnown, true);
    assert.equal(sameZip.extraMiles, 0);

    const missing = shopperDrive({
      zip: "45202",
      stops: [{ storeName: "Kroger" }, { storeName: "Walmart" }],
    });
    assert.equal(missing.milesKnown, false);
    assert.equal(missing.extraMiles, null);

    const storage = {
      value: "",
      getItem() {
        return this.value;
      },
      setItem(_key: string, value: string) {
        this.value = value;
      },
    };
    assert.equal(readStopCost(storage), DEFAULT_STOP_COST);
    assert.equal(saveStopCost(storage, 2.25), 2.25);
    assert.equal(readStopCost(storage), 2.25);
    assert.equal(saveStopCost(storage, ""), DEFAULT_STOP_COST);
    assert.equal(readStopCost(storage), DEFAULT_STOP_COST);
    assert.equal(saveStopCost(storage, "0"), 0);
    assert.equal(readStopCost(storage), 0);
    const html = driveCostHtml(custom);
    assert.match(html, /data-drive-cost/);
    assert.match(html, /estimate you can change|ZIP centers/);
    assert.equal(shopperBeats(20, custom), true);
  });
});
