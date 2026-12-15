export function later(value: string): Promise<string> {
  return Promise.resolve(value);
}
