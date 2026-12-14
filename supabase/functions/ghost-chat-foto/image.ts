import jpeg from "npm:jpeg-js@0.4.4";

export const LIMIT = 5 * 1024 * 1024;
export const MAX_SIDE = 1600;

/** Solo una imagen JPEG realmente decodificable, sin metadatos ni contenido extra. */
export function validateJpeg(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes.length > LIMIT ||
      bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    throw new Error("Formato o tamaño inválido");
  }
  const decoded = jpeg.decode(bytes, {
    useTArray: true, formatAsRGBA: true, tolerantDecoding: false,
    maxResolutionInMP: 3, maxMemoryUsageInMB: 64,
  });
  if (decoded.width < 1 || decoded.height < 1 || decoded.width > MAX_SIDE || decoded.height > MAX_SIDE) {
    throw new Error("Dimensiones inválidas");
  }
  const result = jpeg.encode({ data: decoded.data, width: decoded.width, height: decoded.height }, 85).data;
  if (!result.length || result.length > LIMIT) throw new Error("Tamaño de salida inválido");
  return new Uint8Array(result);
}
