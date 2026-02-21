import { describe, it, expect } from 'vitest';
import { readVarInt } from '../../src/core/parser/varint';

describe('readVarInt', () => {
  it('should read single-byte values (0x00 to 0xfc)', () => {
    const buf = Buffer.from([0x00]);
    expect(readVarInt(buf, 0)).toEqual({ value: 0, bytesRead: 1 });

    const buf2 = Buffer.from([0x0a]);
    expect(readVarInt(buf2, 0)).toEqual({ value: 10, bytesRead: 1 });

    const buf3 = Buffer.from([0xfc]);
    expect(readVarInt(buf3, 0)).toEqual({ value: 252, bytesRead: 1 });
  });

  it('should read 2-byte values with 0xfd prefix', () => {
    const buf = Buffer.alloc(3);
    buf[0] = 0xfd;
    buf.writeUInt16LE(0x00fd, 1);
    expect(readVarInt(buf, 0)).toEqual({ value: 253, bytesRead: 3 });

    const buf2 = Buffer.alloc(3);
    buf2[0] = 0xfd;
    buf2.writeUInt16LE(0xffff, 1);
    expect(readVarInt(buf2, 0)).toEqual({ value: 65535, bytesRead: 3 });
  });

  it('should read 4-byte values with 0xfe prefix', () => {
    const buf = Buffer.alloc(5);
    buf[0] = 0xfe;
    buf.writeUInt32LE(0x00010000, 1);
    expect(readVarInt(buf, 0)).toEqual({ value: 65536, bytesRead: 5 });
  });

  it('should read 8-byte values with 0xff prefix', () => {
    const buf = Buffer.alloc(9);
    buf[0] = 0xff;
    buf.writeUInt32LE(1, 1);
    buf.writeUInt32LE(0, 5);
    expect(readVarInt(buf, 0)).toEqual({ value: 1, bytesRead: 9 });
  });

  it('should read from a non-zero offset', () => {
    const buf = Buffer.from([0x00, 0x00, 0x05]);
    expect(readVarInt(buf, 2)).toEqual({ value: 5, bytesRead: 1 });
  });
});
