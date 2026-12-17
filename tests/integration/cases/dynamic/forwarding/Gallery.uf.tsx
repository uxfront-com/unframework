import Frame from "./Frame.uf.tsx";

export default function Gallery() {
  return (
    <div>
      <Frame label="Card" wide={false}>
        {{ title: () => <>Sunset</>, default: () => <p>Warm light.</p> }}
      </Frame>
      <Frame label="Panel" wide={true}>
        {{ title: () => <>Dawn</>, default: () => <p>First light.</p> }}
      </Frame>
      <Frame label="Empty" wide={true} />
      <Frame label="Bare" wide={false} />
    </div>
  );
}
