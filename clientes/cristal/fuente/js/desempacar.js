/** El modelo viaja tal cual sale de empacar.py; aquí solo se asegura de que los números queden alineados. */
export function desempacar(b) { const u = b instanceof Uint8Array ? b : new Uint8Array(b); return u.byteOffset % 4 ? new Uint8Array(u) : u; }
