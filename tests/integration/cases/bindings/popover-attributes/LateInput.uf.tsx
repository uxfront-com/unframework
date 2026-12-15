import { later } from "./later";

export default async function LateInput({ hint }: { hint: string }) {
  const text = await later(hint);
  return <input type="button" value={text} />;
}
