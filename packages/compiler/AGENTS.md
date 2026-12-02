# The compiler

`compile()` runs these passes: parse, analyse and lower into IR, the `ir` plugin hook, the
capability check for each target, each target's `emit`, the `output` plugin hook, then oxfmt. It is
a pure function of its input.
