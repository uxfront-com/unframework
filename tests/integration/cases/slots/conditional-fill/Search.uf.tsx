import Results from "./Results.uf.tsx";

export default function Search({ filled, searching }: { filled: boolean; searching: boolean }) {
  return (
    <main>
      {filled ? (
        <Results searching={searching} emptyLabel="No rows">
          {{ empty: () => <>Add a row</> }}
        </Results>
      ) : (
        <Results searching={searching} emptyLabel="No rows" />
      )}
    </main>
  );
}
