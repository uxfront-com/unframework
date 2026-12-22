import { AsyncLocalStorage } from "node:async_hooks";

type Context = ReadonlyMap<string, unknown>;

const key: unique symbol = Symbol.for("unframework.astro-context@1");
const shared = globalThis as typeof globalThis & { [key]?: AsyncLocalStorage<Context> };
const scope = (shared[key] ??= new AsyncLocalStorage<Context>());

/** Runs `render` with `entries` provided, over what its ancestors provide. */
export function provideContext<T>(
  entries: ReadonlyArray<readonly [string, unknown]>,
  render: () => T,
): T {
  return scope.run(new Map([...(scope.getStore() ?? []), ...entries]), render);
}

/** The value the nearest provider gives `key`, or `fallback` where none does. */
export function injectContext(key: string, fallback?: unknown): unknown {
  const context = scope.getStore();
  return context?.has(key) ? context.get(key) : fallback;
}
