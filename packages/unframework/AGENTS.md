# The umbrella

`@uxfront/unframework`: the authoring stubs, the JSX types and the `unframework` bin.

```sh
pnpm --filter @uxfront/unframework vendor:jsx    # re-vendor the JSX types after a bump of @vue/runtime-dom
pnpm --filter @uxfront/unframework probes        # the JSX type probes (they also run in its tests)
```

Never hand-edit `src/vendor/`: `vendor:jsx` writes it.
