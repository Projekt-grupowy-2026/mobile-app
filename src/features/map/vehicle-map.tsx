import { Camera, Layer, LayerAnnotation, Map } from '@maplibre/maplibre-react-native';
import { StyleSheet } from 'react-native';

import { MAP_STYLE_URL } from './map-style';

const POLAND: [number, number] = [19.4, 52.1];

type VehicleMapProps = {
  /** Pozycja pojazdu w kolejności [długość, szerokość]. */
  position: [number, number] | null;
  /** Odstęp między odczytami. Ruch trwa tyle samo, więc znacznik nie staje i nie skacze. */
  updateIntervalMs: number;
};

export function VehicleMap({ position, updateIntervalMs }: VehicleMapProps) {
  return (
    <Map style={styles.map} mapStyle={MAP_STYLE_URL}>
      {position ? (
        <Camera center={position} zoom={15} duration={updateIntervalMs} easing="linear" />
      ) : (
        <Camera initialViewState={{ center: POLAND, zoom: 5 }} />
      )}
      {position && (
        <LayerAnnotation id="vehicle" lngLat={position} animated animationDuration={updateIntervalMs}>
          <Layer
            type="circle"
            id="vehicle-dot"
            paint={{
              'circle-radius': 9,
              'circle-color': '#1d4ed8',
              'circle-stroke-width': 3,
              'circle-stroke-color': '#ffffff',
            }}
          />
        </LayerAnnotation>
      )}
    </Map>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
