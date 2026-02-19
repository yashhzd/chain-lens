export function readVarInt(buf: Buffer, offset: number): { value: number; bytesRead: number } {
  const first = buf[offset];

  if (first < 0xfd) {
    return { value: first, bytesRead: 1 };
  }

  if (first === 0xfd) {
    const value = buf.readUInt16LE(offset + 1);
    return { value, bytesRead: 3 };
  }

  if (first === 0xfe) {
    const value = buf.readUInt32LE(offset + 1);
    return { value, bytesRead: 5 };
  }

  // 0xff: 8 bytes LE
  const lo = buf.readUInt32LE(offset + 1);
  const hi = buf.readUInt32LE(offset + 5);
  const value = hi * 0x100000000 + lo;
  return { value, bytesRead: 9 };
}
