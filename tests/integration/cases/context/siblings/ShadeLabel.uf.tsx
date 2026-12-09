import { inject } from "@uxfront/unframework";

import { ShadeKey } from "./Swatch.uf.tsx";

export default function ShadeLabel({ place }: { place: string }) {
  const shade = inject(ShadeKey, "none");
  return (
    <p>
      {place}: {shade}
    </p>
  );
}
