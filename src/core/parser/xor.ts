export function xorDecode(data: Buffer, key: Buffer): Buffer {
  const allZero = key.every(b => b === 0);
  if (allZero) return data;

  // Decode in-place to avoid doubling memory usage for large files
  for (let i = 0; i < data.length; i++) {
    data[i] = data[i] ^ key[i % key.length];
  }
  return data;
}
