import { later } from "./later";

export default async function Late({ name, link }: { name: string; link?: boolean }) {
  const text = await later(name);
  return <component is={link ? "a" : "button"}>{text}</component>;
}
