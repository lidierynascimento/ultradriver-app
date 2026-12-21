/** Decode Google Routes' encoded polyline (precision 5). */
export function decodePolyline(encoded: string): { latitude: number; longitude: number }[] {
  const points: { latitude: number; longitude: number }[] = [];
  let index = 0, lat = 0, lng = 0;
  const read = () => {
    let result = 0, shift = 0, byte: number;
    do {
      if (index >= encoded.length || shift > 30) throw new Error("Polyline inválida");
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32);
    return (result & 1) ? ~(result >> 1) : result >> 1;
  };
  try {
    while (index < encoded.length) {
      lat += read(); lng += read();
      points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }
  } catch { return []; }
  return points;
}
