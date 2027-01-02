import test from "node:test";
import assert from "node:assert/strict";
import {
  hardware,
  pricing,
  defaults,
  savings,
  plan,
  target,
} from "../web/economics.ts";
test("annual electricity includes controller and sensors", () => {
  const v = savings(defaults, 4989);
  assert.ok(
    Math.abs(savings({ ...defaults, heat: 2 }, 4989).total - 977.04) < 1e-8,
  );
  assert.ok(
    Math.abs(savings({ ...defaults, heat: 4 }, 4989).heatCost - 587.52) < 1e-8,
  );
  assert.equal(v.electricity, 113.88);
  assert.ok(Math.abs(v.thermal - 146.88) < 1e-8);
  assert.ok(Math.abs(v.total - 1564.56) < 1e-8);
  assert.equal(savings({ ...defaults, efficiency: 100 }, 4989).thermal, 0);
  assert.equal(savings({ ...defaults, before: 10, days: 0 }, 4989).years, null);
  assert.equal(savings({ ...defaults, flow: 70 }, 4989).thermal, 0);
});
test("funding rounds up and counts funding once", () => {
  assert.deepEqual(target(plan, 1663, 25), {
    budget: 337500,
    remaining: 337500,
    units: 203,
    preorders: 102,
    fromOrders: 169626,
    fromVeetr: 167874,
  });
  assert.deepEqual(target({ ...plan, pledged: 322999 }, 1000, 24), {
    budget: 324000,
    remaining: 1001,
    units: 2,
    preorders: 1,
    fromOrders: 1000,
    fromVeetr: 1,
  });
  assert.equal(target({ ...plan, pledged: 400000 }, 1663, 25).units, 0);
});
test("one finished controller vs sharing or buying the full batch", () => {
  const p = pricing(hardware);
  assert.equal(p.batch, 5175.28);
  assert.equal(p.perUnit.board, 1035.06);
  assert.equal(p.labour, 1542.63);
  assert.equal(p.cost, 2071.42);
  assert.equal(p.shared, 2506.42);
  assert.equal(p.sale, 6990);
  assert.equal(p.tax, 1213.14);
  assert.equal(p.diy, 8435.68);
  assert.equal(p.difference, 1445.68);
  const goal = target(plan, hardware.certification, hardware.eur);
  assert.equal(goal.units, 179);
  assert.equal(goal.preorders, 90);
  assert.equal(goal.fromOrders, 169902.9);
  assert.equal(goal.fromVeetr, 167597.1);
  assert.equal(goal.fromOrders + goal.fromVeetr, goal.budget);
  assert.equal(pricing({ ...hardware, antenna: 350 }).labour, p.labour - 200);
  const net = pricing({ ...hardware, vat: 0 });
  assert.equal(net.shared, p.cost);
  assert.equal(net.sale, p.net);
  const freight = pricing({ ...hardware, vat: 0, pcbShipping: 600 });
  assert.equal(freight.cost, net.cost + 20);
  assert.equal(freight.diy, net.diy + 100);
  const postage = pricing({ ...hardware, vat: 0, delivery: 90 });
  assert.equal(postage.sale, net.sale);
  assert.equal(p.net, 5776.86);
  assert.equal(hardware.delivery, 250);
  assert.equal(postage.labour, net.labour + 160);
  assert.equal(postage.diy, net.diy);
});
test("controller runs without sensors and each sensor reduces net savings", () => {
  const bare = savings(defaults, 6990, 0);
  const three = savings(defaults, 6990, 3);
  assert.equal(bare.addedWatts, 3);
  assert.equal(three.addedWatts, 6);
  assert.equal(three.electricity, 96.36);
  assert.equal(bare.thermal, three.thermal);
  assert.ok(three.years > bare.years);
});
