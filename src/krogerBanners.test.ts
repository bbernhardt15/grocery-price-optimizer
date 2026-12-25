import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bannerById,
  bannerForZip,
  bannerFromChain,
  cartUrlForBanner,
  groceryLocations,
  isGroceryKrogerLocation,
  isNonGroceryKrogerChain,
  oauthBannerParam,
  pickGroceryLocation,
} from "./kroger/banners";
import { buildKrogerAuthorizeUrl } from "./krogerCartAuth";
import {
  bannerFromChain as clientBannerFromChain,
  cartUrlForBanner as clientCartUrl,
  isNonGroceryKrogerChain as clientNonGrocery,
} from "../public/shopper/krogerBanners.js";

describe("Kroger-family banner mapping", () => {
  it("maps major grocery chains and falls back to Kroger", () => {
    assert.equal(bannerFromChain("RALPHS").name, "Ralphs");
    assert.equal(bannerFromChain("HART").name, "Harris Teeter");
    assert.equal(bannerFromChain("KING SOOPERS").oauth, "kingsoopers");
    assert.equal(bannerFromChain("FRYS").cartUrl, "https://www.frysfood.com/cart");
    assert.equal(bannerFromChain("FRED MEYER").name, "Fred Meyer");
    assert.equal(bannerFromChain("SMITHS").cartUrl, "https://www.smithsfoodanddrug.com/cart");
    assert.equal(bannerFromChain("MARIANOS").oauth, "marianos");
    assert.equal(bannerFromChain("PICK N SAVE").name, "Pick 'n Save");
    assert.equal(bannerFromChain("METRO MARKET").cartUrl, "https://www.metromarket.net/cart");
    assert.equal(bannerFromChain("DILLONS").oauth, "dillons");
    assert.equal(bannerFromChain("QFC").cartUrl, "https://www.qfc.com/cart");
    assert.equal(bannerFromChain("FOOD 4 LESS").oauth, "food4less");
    assert.equal(bannerFromChain("FOODSCO").cartUrl, "https://www.foodsco.net/cart");
    assert.equal(bannerFromChain("CITY MARKET").oauth, "citymarket");
    assert.equal(bannerFromChain("BAKERS").cartUrl, "https://www.bakersplus.com/cart");
    assert.equal(bannerFromChain("GERBES").oauth, "gerbes");
    assert.equal(bannerFromChain("JAY C").oauth, "jaycfoods");
    assert.equal(bannerFromChain("PAY LESS").cartUrl, "https://www.pay-less.com/cart");
    assert.equal(bannerFromChain("RULER FOODS").oauth, "rulerfoods");
    assert.equal(bannerFromChain("COPPS").name, "Copps");
    assert.equal(bannerFromChain("COPPS").cartUrl, "https://www.picknsave.com/cart");
    assert.equal(bannerFromChain("OWENS").name, "Owen's");
    assert.equal(bannerFromChain("OWENS").cartUrl, "https://www.kroger.com/cart");
    assert.equal(bannerFromChain("UNKNOWN BANNER").name, "Kroger");
    assert.equal(bannerById("jaycfoods").name, "Jay C");
  });

  it("filters SHELL COMPANY and fuel-only locations", () => {
    assert.equal(isNonGroceryKrogerChain("SHELL COMPANY"), true);
    assert.equal(isNonGroceryKrogerChain("KROGER FUEL"), true);
    assert.equal(isNonGroceryKrogerChain("TURKEY HILL"), true);
    assert.equal(isNonGroceryKrogerChain("LOAF N JUG"), true);
    assert.equal(isNonGroceryKrogerChain("KWIK SHOP"), true);
    assert.equal(isNonGroceryKrogerChain("QUIK STOP"), true);
    assert.equal(isNonGroceryKrogerChain("SMITHS EXPRESS"), true);
    assert.equal(isGroceryKrogerLocation({ chain: "SHELL COMPANY", name: "Shell", locationId: "01400999" }), false);
    assert.equal(
      isGroceryKrogerLocation({
        chain: "KROGER",
        name: "Kroger Pharmacy",
        locationId: "01400998",
        departments: [{ id: "09", name: "Pharmacy" }],
      }),
      false
    );
    assert.equal(isGroceryKrogerLocation({ chain: "UNKNOWN MART", name: "Corner", locationId: "1" }), false);
    assert.equal(isGroceryKrogerLocation({ chain: "KROGER", name: "Kroger Batavia", locationId: "01400441" }), true);
    assert.equal(isNonGroceryKrogerChain("HART", "Harris Teeter Express"), false);
    assert.equal(
      isGroceryKrogerLocation({
        chain: "HART",
        name: "Harris Teeter Express",
        locationId: "09700123",
        departments: [
          { id: "01", name: "Grocery" },
          { id: "09", name: "Pharmacy" },
        ],
      }),
      true
    );
    const picked = pickGroceryLocation([
      { locationId: "111", chain: "SHELL COMPANY", name: "Shell" },
      { locationId: "01400441", chain: "KROGER", name: "Kroger" },
    ]);
    assert.equal(picked?.locationId, "01400441");
    assert.deepEqual(
      groceryLocations([
        { locationId: "111", chain: "SHELL COMPANY" },
        { locationId: "222", chain: "RALPHS" },
      ]).map((row) => row.locationId),
      ["222"]
    );
  });

  it("uses ZIP fallbacks for demo banners", () => {
    assert.equal(bannerForZip("45103").name, "Kroger");
    assert.equal(bannerForZip("90012").name, "Ralphs");
    assert.equal(bannerForZip("80202").name, "King Soopers");
    assert.equal(bannerForZip("98101").name, "QFC");
  });

  it("builds cart URLs and OAuth banner params", () => {
    assert.equal(cartUrlForBanner("ralphs"), "https://www.ralphs.com/cart");
    assert.equal(oauthBannerParam("Harris Teeter"), "harristeeter");
    const url = buildKrogerAuthorizeUrl(
      {
        clientId: "client-id",
        clientSecret: "secret",
        redirectUri: "https://grocery-price-optimizer-production.up.railway.app/api/kroger/oauth/callback",
        scope: "cart.basic:write",
      },
      "state-1",
      "ralphs"
    );
    assert.match(url, /banner=ralphs/);
    assert.match(url, /redirect_uri=https%3A%2F%2Fgrocery-price-optimizer-production\.up\.railway\.app%2Fapi%2Fkroger%2Foauth%2Fcallback/);
    assert.doesNotMatch(url, /redirect_uri=https%3A%2F%2Fwww\.ralphs/);
  });

  it("keeps the browser banner helper aligned with the server map", () => {
    assert.equal(clientBannerFromChain("RALPHS").name, "Ralphs");
    assert.equal(clientCartUrl("harristeeter"), "https://www.harristeeter.com/cart");
    assert.equal(clientNonGrocery("SHELL COMPANY"), true);
    assert.equal(clientNonGrocery("HART", "Harris Teeter Express"), false);
  });
});
