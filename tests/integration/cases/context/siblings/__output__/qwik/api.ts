// The loader the swatches await: deterministic, so the server and the client resolve to the same
// values. It resolves after `ticks` microtasks, so two swatches that wait different counts settle
// in the other order than they render in.
export async function loadShade(name: string, ticks: number): Promise<string> {
  for (let tick = 0; tick < ticks; tick += 1) {
    await Promise.resolve();
  }
  return name.toUpperCase();
}
