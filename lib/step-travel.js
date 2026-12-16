'use strict';

const ID = 'step-power-transformers-2027';
const HOTEL_EN = 'https://www.ihg.com/intercontinental/hotels/us/en/medellin/mdeha/hoteldetail/directions';
const HOTEL_ES = 'https://www.ihg.com/intercontinental/hotels/us/es/medellin/mdeha/hoteldetail/directions';
const AIRPORT = 'https://www.aeropuertorionegro.co/';
const FLIGHTS = '/events/' + ID + '/#tp-travel';

function travelIntro(language) {
  if (language === 'es') {
    return '<section aria-labelledby="step-viaje"><h2 id="step-viaje">Viaje a Medellín para STEP 2027</h2>' +
      '<p>El aeropuerto internacional José María Córdova (MDE) está en Rionegro. ' +
      'La sede está en la Variante Las Palmas, Medellín. Confirma la inscripción y la sede antes de reservar.</p>' +
      '<ul><li><a href="' + AIRPORT + '">Información oficial del aeropuerto MDE</a></li>' +
      '<li><a href="' + HOTEL_ES + '">Cómo llegar al hotel sede (IHG)</a></li>' +
      '<li><a href="' + FLIGHTS + '" hreflang="en">Buscador de vuelos y traslados de TransformerPath (en inglés)</a>. ' +
      'El buscador incluye enlaces de afiliados; no son parte de la inscripción a STEP.</li></ul></section>';
  }
  return '<p style="font-size:.84rem;line-height:1.55">José María Córdova International Airport (MDE) is in Rionegro. The venue is on Variante Las Palmas in Medellín. ' +
    'Confirm your registration and venue before booking travel. ' +
    '<a href="' + AIRPORT + '">Official MDE airport information</a> · ' +
    '<a href="' + HOTEL_EN + '">Venue hotel directions (IHG)</a>.</p>';
}

module.exports = { ID, travelIntro };
