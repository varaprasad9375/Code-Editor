declare module 'fengari-web' {
  export const lua: Record<string, any>;
  export const lauxlib: Record<string, any>;
  export const lualib: Record<string, any>;
  export function to_luastring(str: string): Uint8Array;
  export function to_jsstring(value: Uint8Array | string): string;
  export function load(source: string, chunkname?: string): (...args: any[]) => any;
}
