// The look of Google's map in Metz, shared by the main screen's strip and the place picker in New
// meeting (both Android only).

// Google's style rules: soft pastel colours (the owner's pick of 18 December), and no shops, sights
// or transit, so the map stays as quiet as the rest of Metz. Parks stay, as a pale green.
export const PASTEL = JSON.stringify([
  { elementType: 'geometry', stylers: [{ color: '#F6F3FB' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6B6B78' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ visibility: 'on' }, { color: '#DDF1E1' }],
  },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#FBE3EA' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CDE7F5' }] },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#D9D4E7' }],
  },
]);
