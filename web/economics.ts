// Editable examples only. Heat price is per kWh delivered, after boiler/COP losses.
export const defaults = {
  before: 35,
  after: 18,
  electric: 6,
  heat: 6,
  flow: 110,
  reduced: 70,
  efficiency: 85,
  days: 200,
  delta: 15,
};
// Estimated average input power pending measurements of the complete setup.
export const controllerWatts = 3;
export const sensorWatts = 1;

export function savings(
  v: typeof defaults,
  investment: number,
  sensorCount = 1,
) {
  const addedWatts = controllerWatts + sensorCount * sensorWatts;
  const electricity = ((v.before - v.after - addedWatts) * 8760) / 1000;
  const thermal =
    (0.34 *
      (v.flow - v.reduced) *
      24 *
      v.days *
      v.delta *
      (1 - v.efficiency / 100)) /
    1000;
  const powerCost = electricity * v.electric,
    heatCost = thermal * v.heat;
  const total = powerCost + heatCost;
  return {
    addedWatts,
    electricity,
    thermal,
    powerCost,
    heatCost,
    total,
    years: total > 0 ? investment / total : null,
  };
}
// AESTECHNO's lab fees for connected products with one pre-certified radio module.
export const labRangeEUR = { low: 12000, high: 15000 };
export const plan = {
  budgetEUR: (labRangeEUR.low + labRangeEUR.high) / 2,
  pledged: 0,
};
export function target(v: typeof plan, contribution: number, eur: number) {
  const budget = Math.round(v.budgetEUR * eur);
  const remaining = Math.max(0, budget - v.pledged);
  const units = Math.ceil(remaining / contribution);
  const preorders = Math.ceil(units / 2);
  const fromOrders = Math.min(
    remaining,
    Math.round(preorders * contribution * 100) / 100,
  );
  const fromVeetr = Math.round((remaining - fromOrders) * 100) / 100;
  return { budget, remaining, units, preorders, fromOrders, fromVeetr };
}

export const hardware = {
  // RC2 web estimate plus a provisional allowance for five J6 holders and assembly.
  rc2USD: 297.13,
  holdersUSD: 5,
  battery: 10.6,
  // Keep the proposed retail price and lab contribution independent of the pending RC3 quote.
  controllerNet: 5661.86,
  certification: 1887.81,
  usd: 22,
  eur: 25,
  converter: 241.11,
  connector: 2.45 + 8.03,
  displayEUR: 16.9 / 1.21,
  antenna: 150,
  printing: 50,
  wiring: 35,
  pcbShipping: 500,
  partsShipping: 300,
  importFees: 150,
  packaging: 25,
  delivery: 90,
  vat: 21,
};
export const sensorPrice = 699;
export const buttonPrice = 129;

export function pricing(v: typeof hardware) {
  const cents = (x: number) => Math.round(x * 100) / 100;
  const batch = cents((v.rc2USD + v.holdersUSD) * v.usd);
  const display = cents(v.displayEUR * v.eur);
  const perUnit = {
    board: cents(batch / 5),
    battery: v.battery,
    converter: cents(v.converter),
    connector: cents(v.connector),
    display,
    antenna: cents(v.antenna),
    printing: cents(v.printing),
    wiring: cents(v.wiring),
    pcbShipping: cents(v.pcbShipping / 5),
    partsShipping: cents(v.partsShipping / 5),
    importFees: cents(v.importFees / 5),
  };
  const cost = cents(Object.values(perUnit).reduce((a, b) => a + b, 0));
  const gross = (net: number) => cents(net * (1 + v.vat / 100));
  const shared = gross(cost);
  // One DIY builder pays all inbound freight and finishes just one board.
  const diy = gross(
    batch +
      v.pcbShipping +
      v.partsShipping +
      v.importFees +
      perUnit.battery +
      perUnit.converter +
      perUnit.connector +
      display +
      perUnit.antenna +
      perUnit.printing +
      perUnit.wiring,
  );
  const labour = cents(v.controllerNet - cost - v.certification);
  const net = cents(v.controllerNet + cents(v.packaging) + cents(v.delivery));
  const tax = cents((net * v.vat) / 100);
  const sale = cents(net + tax);
  return {
    batch,
    display,
    perUnit,
    cost,
    labour,
    shared,
    diy,
    net,
    tax,
    sale,
    difference: cents(diy - sale),
  };
}
