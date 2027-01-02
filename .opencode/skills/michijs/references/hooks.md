# Hooks Reference

All hooks live in `src/domain/use-cases/hooks/` and may be called at **module scope** (singleton state) or inside components/functions.

## `useObserve`

```ts
useObserve<T>(item: T, useProxied: true):  ObservableProxyPort<T>;
useObserve<T>(item: T, useProxied?: false): CallableReactiveValuePort<T>;
```

Lightweight (default) is a TC39-style signal:

```tsx
const count = useObserve(0);
count();                       // read
count(5);                      // write
count.subscribe(v => …);       // listen
count.compute(v => v + 1);     // derived observable
```

Deep-proxy (for objects/arrays/maps/sets/dates):

```tsx
const state = useObserve({ todos: [] as string[] }, true);
state.todos.push("buy milk");  // triggers reactivity
state.todos.length;            // observable
```

For non-supported complex objects (File, Blob, etc.) cast as `ObservableComplexObject<File>`.

**Gotcha:** A function stored on an observable should never mutate the observable that holds it.

## `useComputedObserve`

```ts
interface UseComputedObservePortOptions {
  onBeforeUpdate?(): void;
  onAfterUpdate?(): void;
  deps?: any[];            // omit to auto-track
  useProxied?: false;
}
// same shape with `useProxied: true` (required) → deep proxy

useComputedObserve<T>(callback: () => T, options?: UseComputedObservePortOptions): CallableReactiveValuePort<T>;
useComputedObserve<T>(callback: () => T, options: { useProxied: true; deps?: any[]; … }): ObservableProxyPort<T>;
```

Dependencies are **not** a positional argument: pass `{ deps: [a, b] }`. When `deps` is omitted, dependencies are auto-detected by tracking observable reads while the callback runs (`startTracking()/stopTracking()`); the tracker re-detects deps on each recomputation and only subscribes/unsubscribes deltas.

```tsx
const a = useObserve(2), b = useObserve(3);
const sum     = useComputedObserve(() => a() + b());                   // auto
const labeled = useComputedObserve(() => `${a()}+${b()}`, { deps: [a, b] });
const list    = useComputedObserve(() => [a(), b()], { useProxied: true }); // for List
```

## `useAsyncComputedObserve`

```ts
useAsyncComputedObserve<T>(
  callback: (signal: AbortSignal) => Promise<T>,
  initialValue: T,
  options?: UseComputedObservePortOptions,       // { deps?, onBeforeUpdate?, onAfterUpdate?, useProxied? }
): CallableReactiveValuePort<T>;                 // ObservableProxyPort<T> with useProxied: true
```

Old form `useAsyncComputedObserve(cb, init, [a, b], opts)` no longer exists: use `{ deps: [a, b], useProxied: true }`. A newer invocation aborts the older one (the `signal` aborts). With auto-tracking, only **synchronous** reads before the first `await` are tracked.

```tsx
const userId = useObserve(1);
const user = useAsyncComputedObserve<User | null>(
  async (signal) => (await fetch(`/api/users/${userId()}`, { signal })).json(),
  null,
);
```

## `useWatch`

```ts
useWatch<T>(callback: () => T, deps?: any[]): void;   // positional deps array
```

Subscribes a callback to each dep. **Does not fire initially.**

```tsx
useWatch(() => console.log("changed:", count()), [count]);
```

## `usePromise`

```ts
usePromise<R>(
  callback: () => Promise<R>,
  shouldWait?: CallableReactiveOrConst<Promise<any>>[],   // promises (or observables of promises) to await first
): { promise: CallableReactiveValuePort<Promise<R>>; recall(): void };
```

`recall()` is ignored while a call is in flight; it re-runs after the previous one settled. It is also triggered when a `shouldWait` observable changes. Rejections are delivered through `promise()`.

```tsx
const { promise, recall } = usePromise(async () => (await fetch("/api/data")).json());
promise().then(data => …);
recall();   // re-run
```

## `usePureFunction`

```ts
usePureFunction<T>(callback: () => T, deps: any[]): () => T;   // deps are required
```

Memoized closure that recomputes only after any dep notified.

## `useStringTemplate`

```tsx
const a = useObserve(3);
const greeting = useStringTemplate`Hello ${a}!`;   // observable string "Hello 3!"
```

## Observable instance methods (commonly used)

- `obs()` — read.
- `obs(value)` — write (only on `CallableReactiveValuePort` / `ObservableProxyPort`).
- `obs.subscribe(fn)` — listen, returns unsubscribe.
- `obs.compute(fn)` — derived observable.
- `obs.valueOf()` / `obs.toString()` — implicit conversions (used by JSX text nodes).
