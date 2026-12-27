---
"@unframework.dev/compiler": patch
"@unframework.dev/unplugin": patch
---

Read and parse each file once in a one-off `vite build`. Before, the plugin read every file a component reaches again on each request for it, and the compiler parsed a shared `.ts` module again for every component that imports it. Qwik builds slowed down the most, since Qwik splits each component into many modules. Now a one-off build compares each file with the disk once, and `createProject` keeps what each shared module imports until its text changes. The output stays the same. A one-off build may now miss an edit made to a source file while it runs, and the next build sees it. Dev servers, Vitest and watch builds still check for edits on every request.
