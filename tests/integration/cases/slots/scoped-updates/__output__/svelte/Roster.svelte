<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLFormAttributes } from "svelte/elements";

  interface Member {
    id: string;
    name: string;
    note: string | null;
  }

  type Props = Omit<HTMLFormAttributes, "member" | "children" | "class" | "style" | "ref"> & {
    member?: Snippet<[{ member: Member; note: string | null; index: number; kind: "a" | "b" }]>;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["form"] | null;
  };

  let {
    member: memberSnippet,
    class: className,
    style,
    ref = $bindable(null),
    onsubmit,
    ...attributes
  }: Props = $props();

  let members = $state.raw<Array<Member>>([
    { id: "x", name: "Xray", note: null },
    { id: "y", name: "Yankee", note: "Away" },
  ]);

  function update(event: SubmitEvent) {
    event.preventDefault();
    members = members.map((member) =>
      member.id === "x" ? { id: "x", name: "Xenon", note: "Back" } : member,
    );
  }
</script>

<form
  class={["roster", className]}
  aria-label="Roster"
  onsubmit={(event) => {
    update(event);
    onsubmit?.(event);
  }}
  {style}
  bind:this={ref}
  {...attributes}
>
  <ul aria-label="Members">
    {#each members as member, index (member.id)}
      <li>{@render memberSnippet?.({ member, note: member.note, index, kind: member.note ? "a" : "b" })}</li>
    {/each}
  </ul
  ><button type="submit">Update member</button>
</form>
