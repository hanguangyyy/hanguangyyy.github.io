// Places on the Life page, oldest first. Going back to a city is simply another entry.
// Photos go in images/travel/. Only city, country, lat and lon are required.
window.TRIPS = [
  {
    city: 'Beijing', country: 'China', lat: 39.9, lon: 116.4, zone: 'Asia/Shanghai', date: '2018 – 2025',
    note: 'Seven years of student life, from my first day as an undergraduate to the end of my master’s.',
    photos: [],
  },
  {
    city: 'Montreal', country: 'Canada', lat: 45.5, lon: -73.57, zone: 'America/Toronto', date: '2025 – now',
    note: 'Home these days, and the place where I do my PhD.',
    photos: [],
  },
  {
    city: 'San Francisco', country: 'United States', lat: 37.77, lon: -122.42, zone: 'America/Los_Angeles', date: '',
    note: 'The same bridge, twice. The second time, I brought the first visit along on a T-shirt.',
    photos: [
      { src: 'images/hanguang-yu-2.jpg', width: 1500, height: 2000, alt: 'Hanguang Yu in front of the Golden Gate Bridge on a clear day' },
      { src: 'images/hanguang-yu.webp', width: 2000, height: 1500, alt: 'Hanguang Yu at the same spot at dusk, holding a T-shirt printed with the earlier photo' },
    ],
  },
];
