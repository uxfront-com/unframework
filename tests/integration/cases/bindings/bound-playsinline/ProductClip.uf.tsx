export interface ProductClipProps {
  inline: boolean;
}

export default function ProductClip({ inline }: ProductClipProps) {
  return (
    <figure class="product-clip">
      <video playsinline={inline} width="320" height="180" aria-label="Product clip"></video>
      <figcaption>The desk, assembled in two minutes.</figcaption>
    </figure>
  );
}
