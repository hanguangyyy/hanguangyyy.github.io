// Places on the Life page, oldest first. Going back to a city is simply another entry.
// Photos are in images/travel/ (name-s.webp is the small one on the map, name-m.webp the one on the photo wall); the first is the one on the map.
// A return without photos of its own shows the ones from the first visit.
// "by" is how the place was reached from the one before: car, train or plane.
// Only city, country, lat and lon are required.
window.TRIPS = [
  {
    city: 'Beijing', country: 'China', lat: 39.9, lon: 116.4, zone: 'Asia/Shanghai', date: '2018 – 2025',
    photos: [
      { src: 'images/travel/m20250703-204703759.webp', width: 1000, height: 1500, alt: 'Hanguang Yu in a graduation gown on a tree-lined campus road' },
      { src: 'images/travel/m20250703-210747238.webp', width: 844, height: 1500, alt: 'Three graduation shots of Hanguang Yu on a white staircase' },
      { src: 'images/travel/i20240531-162712.webp', width: 1500, height: 1125, alt: 'Campus, sports field and city towers under scattered clouds' },
      { src: 'images/travel/i20241104-173939.webp', width: 1067, height: 1500, alt: 'Crescent moon above an orange horizon' },
      { src: 'images/travel/i20240527-201801.webp', width: 1500, height: 1125, alt: 'Rooftops and lit windows at dusk' },
    ],
  },
  {
    city: 'Mount Tai', country: 'China', lat: 36.25, lon: 117.1, zone: 'Asia/Shanghai', date: 'Jun 2024', by: 'train',
    photos: [
      { src: 'images/travel/m20260413-232941137.webp', width: 1024, height: 995, alt: 'Hanguang Yu on Mount Tai at night above the city lights' },
      { src: 'images/travel/i20240601-211706.webp', width: 1500, height: 1125, alt: 'City lights seen from the mountain' },
      { src: 'images/travel/i20240601-213424.webp', width: 1125, height: 1500, alt: 'Carved stone near the summit at night' },
    ],
  },
  {
    city: 'Zibo', country: 'China', lat: 36.81, lon: 118.05, zone: 'Asia/Shanghai', date: 'Jun 2024', by: 'train',
    photos: [
      { src: 'images/travel/i20240602-192216.webp', width: 1125, height: 1500, alt: 'Tall tower at dusk' },
    ],
  },
  {
    city: 'Wuhan', country: 'China', lat: 30.59, lon: 114.3, zone: 'Asia/Shanghai', date: 'Jun 2024', by: 'train',
    photos: [
      { src: 'images/travel/i20240620-144528.webp', width: 1500, height: 1125, alt: 'Lotus root soup restaurant' },
    ],
  },
  {
    city: 'Changsha', country: 'China', lat: 28.2, lon: 112.97, zone: 'Asia/Shanghai', date: 'Jun 2024', by: 'train',
    photos: [
      { src: 'images/travel/i20240622-012552.webp', width: 1500, height: 1202, alt: 'Hanguang Yu by a window above the city at night, having a drink' },
      { src: 'images/travel/i20240622-220557.webp', width: 1500, height: 1125, alt: 'Wet street and a tower in the clouds at night' },
      { src: 'images/travel/i20240621-215403.webp', width: 1125, height: 1500, alt: 'Old cable car and neon signs inside a retro-style mall' },
    ],
  },
  {
    city: 'Qinhuangdao', country: 'China', lat: 39.9, lon: 119.55, zone: 'Asia/Shanghai', date: 'Aug 2024', by: 'train',
    photos: [
      { src: 'images/travel/i20240814-115138.webp', width: 1125, height: 1500, alt: 'Waves coming in under a grey sky' },
    ],
  },
  {
    city: 'Tianjin', country: 'China', lat: 39.12, lon: 117.2, zone: 'Asia/Shanghai', date: 'Feb 2025', by: 'car',
    photos: [
      { src: 'images/travel/i20250205-163135.webp', width: 1500, height: 1125, alt: 'TV tower and skyline reflected in a lake' },
    ],
  },
  {
    city: 'Guangzhou', country: 'China', lat: 23.11, lon: 113.3, zone: 'Asia/Shanghai', date: 'Jun 2025', by: 'train',
    photos: [
      { src: 'images/travel/m20250605-180115296.webp', width: 1023, height: 1500, alt: 'Canton Tower lit in gold and green' },
      { src: 'images/travel/m20250605-153043074.webp', width: 1500, height: 1125, alt: 'Night cruise boats on the Pearl River' },
      { src: 'images/travel/m20250605-174807952.webp', width: 1500, height: 1125, alt: 'Arched bridge reflected in dark water' },
    ],
  },
  {
    city: 'Shunde', country: 'China', lat: 22.8, lon: 113.29, zone: 'Asia/Shanghai', date: 'Jun 2025', by: 'car',
    photos: [
      { src: 'images/travel/i20250603-171118.webp', width: 1500, height: 1125, alt: 'Plate of roast goose with plum sauce' },
    ],
  },
  {
    city: 'Zhuhai', country: 'China', lat: 22.35, lon: 113.59, zone: 'Asia/Shanghai', date: 'Jun 2025', by: 'car',
    photos: [
      { src: 'images/travel/m20250605-191147399.webp', width: 1500, height: 1228, alt: 'Campus and hills at sunset' },
      { src: 'images/travel/m20250605-184529259.webp', width: 1500, height: 1063, alt: 'Lake with flowers along the shore' },
    ],
  },
  {
    city: 'Jilin', country: 'China', lat: 43.72, lon: 127.34, zone: 'Asia/Shanghai', date: 'Aug 2025', by: 'plane',
    photos: [
      { src: 'images/travel/i20250813-182314.webp', width: 1500, height: 1125, alt: 'Sunset over a lake with a small boat' },
    ],
  },
  {
    city: 'Toronto', country: 'Canada', lat: 43.65, lon: -79.38, zone: 'America/Toronto', date: 'Aug 2025', by: 'plane',
    photos: [
      { src: 'images/travel/i20250826-200324.webp', width: 1125, height: 1500, alt: 'CN Tower between glass buildings at dusk' },
      { src: 'images/travel/i20250826-193227.webp', width: 1125, height: 1500, alt: 'Seagull and a tall ship at the harbour' },
    ],
  },
  {
    city: 'Montreal', country: 'Canada', lat: 45.5, lon: -73.57, zone: 'America/Toronto', date: 'Aug 2025 – now', by: 'car',
    photos: [
      { src: 'images/travel/m20260203-220137906.webp', width: 1125, height: 1500, alt: 'Ski trail through a snowy forest' },
      { src: 'images/travel/i20250829-121002.webp', width: 1500, height: 1125, alt: 'McGill Arts Building' },
      { src: 'images/travel/i20250914-160529.webp', width: 1125, height: 1500, alt: 'Maple tree turning orange beside the water' },
      { src: 'images/travel/i20251010-163537.webp', width: 1500, height: 1125, alt: 'Downtown seen from Mount Royal in autumn' },
      { src: 'images/travel/i20251111-161419.webp', width: 1500, height: 1125, alt: 'Beaver Lake in the snow at sunset' },
      { src: 'images/travel/i20250914-153919.webp', width: 1500, height: 1125, alt: 'Sailing boat on the St. Lawrence near the Jacques Cartier Bridge' },
    ],
  },
  {
    city: 'Knoxville', country: 'United States', lat: 35.96, lon: -83.92, zone: 'America/New_York', date: 'Dec 2025', by: 'plane',
    photos: [
      { src: 'images/travel/i20251218-163834.webp', width: 1500, height: 1125, alt: 'Hanguang Yu on a bench facing a lake' },
      { src: 'images/travel/i20251220-162320.webp', width: 1500, height: 1125, alt: 'Grassy lakeshore in low sun' },
      { src: 'images/travel/i20251220-170414.webp', width: 1500, height: 1125, alt: 'Entrance of the Burchfiel Geography Building' },
      { src: 'images/travel/i20251220-170318.webp', width: 1500, height: 1125, alt: 'University of Tennessee campus at sunset' },
    ],
  },
  {
    city: 'Shenandoah', country: 'United States', lat: 38.5, lon: -78.45, zone: 'America/New_York', date: 'Dec 2025', by: 'car',
    photos: [
      { src: 'images/travel/i20251227-171511.webp', width: 1500, height: 1125, alt: 'Red sky over the mountains' },
      { src: 'images/travel/i20251227-171657.webp', width: 1500, height: 1125, alt: 'Road along the ridge at sunset' },
    ],
  },
  {
    city: 'Washington, D.C.', country: 'United States', lat: 38.9, lon: -77.03, zone: 'America/New_York', date: 'Dec 2025', by: 'car',
    photos: [
      { src: 'images/travel/m20251231-215934514.webp', width: 1500, height: 1125, alt: 'Hanguang Yu sitting on the National Mall with the Capitol behind' },
      { src: 'images/travel/m20251231-215035065.webp', width: 1125, height: 1500, alt: 'Hanguang Yu in front of the White House' },
      { src: 'images/travel/i20251229-134638.webp', width: 1500, height: 1125, alt: 'Hanguang Yu on the National Mall with the Washington Monument behind' },
      { src: 'images/travel/i20251229-164516.webp', width: 1125, height: 1500, alt: 'Monet’s Woman with a Parasol in its gold frame' },
    ],
  },
  {
    city: 'San Francisco', country: 'United States', lat: 37.79, lon: -122.42, zone: 'America/Los_Angeles', date: 'Mar 2026', by: 'plane',
    photos: [
      { src: 'images/travel/m20260322-200309851.webp', width: 1125, height: 1500, alt: 'Hanguang Yu in front of the Golden Gate Bridge' },
      { src: 'images/travel/m20260322-202137143.webp', width: 1125, height: 1500, alt: 'Hanguang Yu in a park with the Transamerica Pyramid behind' },
      { src: 'images/travel/m20260322-211718625.webp', width: 1125, height: 1500, alt: 'Silhouette of Hanguang Yu looking over the bay' },
      { src: 'images/travel/m20260322-205026877.webp', width: 1125, height: 1500, alt: 'Golden Gate Bridge behind purple flowers' },
      { src: 'images/travel/m20260322-205746469.webp', width: 1125, height: 1500, alt: 'Cable car tracks on a steep street' },
      { src: 'images/travel/m20260322-212842803.webp', width: 1500, height: 1125, alt: 'Blue water of the bay under thin clouds' },
    ],
  },
  {
    city: 'Toronto', country: 'Canada', lat: 43.65, lon: -79.38, zone: 'America/Toronto', date: 'May 2026', by: 'plane',
    photos: [
      { src: 'images/travel/m20260609-170025113.webp', width: 1500, height: 1125, alt: 'Skyline seen from the Toronto Islands' },
      { src: 'images/travel/m20260609-170245916.webp', width: 1500, height: 1125, alt: 'City Hall and the Toronto sign' },
      { src: 'images/travel/m20260609-172253556.webp', width: 1500, height: 1125, alt: 'Streetcar downtown' },
      { src: 'images/travel/m20260609-172459564.webp', width: 1500, height: 1125, alt: 'Shark in the aquarium' },
    ],
  },
  {
    city: 'Québec City', country: 'Canada', lat: 46.81, lon: -71.21, zone: 'America/Toronto', date: 'May 2026', by: 'car',
    photos: [
      { src: 'images/travel/m20260609-091308655.webp', width: 1125, height: 1500, alt: 'Hanguang Yu sitting on a grassy slope above the river' },
      { src: 'images/travel/m20260609-091617677.webp', width: 1125, height: 1500, alt: 'Hanguang Yu walking down steps towards the river' },
      { src: 'images/travel/m20260609-170633633.webp', width: 1500, height: 1125, alt: 'Old port and river from above' },
      { src: 'images/travel/m20260609-092405556.webp', width: 1500, height: 1125, alt: 'Hanguang Yu on the grass with the Château Frontenac behind' },
    ],
  },
  {
    city: 'Niagara Falls', country: 'Canada', lat: 43.08, lon: -79.08, zone: 'America/Toronto', date: 'May 2026', by: 'car',
    photos: [
      { src: 'images/travel/m20260609-165457099.webp', width: 1500, height: 1125, alt: 'Waterfall with a rainbow' },
      { src: 'images/travel/m20260609-165122907.webp', width: 1500, height: 1125, alt: 'Fireworks over the illuminated falls' },
      { src: 'images/travel/i20260529-161557.webp', width: 1500, height: 1125, alt: 'Both falls from above' },
      { src: 'images/travel/i20260530-083454.webp', width: 1500, height: 1125, alt: 'Both falls from above in the morning' },
    ],
  },
  {
    city: 'Denver', country: 'United States', lat: 39.74, lon: -104.99, zone: 'America/Denver', date: 'Jun 2026', by: 'car',
    photos: [
      { src: 'images/travel/m20260609-141520092.webp', width: 1500, height: 1125, alt: 'Valley seen from Red Rocks' },
    ],
  },
  {
    city: 'Rocky Mountain National Park', country: 'United States', lat: 40.34, lon: -105.68, zone: 'America/Denver', date: 'Jun 2026', by: 'car',
    photos: [
      { src: 'images/travel/m20260609-074012640.webp', width: 1125, height: 1500, alt: 'Hanguang Yu below snowy peaks' },
      { src: 'images/travel/m20260609-074529366.webp', width: 1500, height: 844, alt: 'Hanguang Yu facing a mountain lake' },
      { src: 'images/travel/m20260609-140909549.webp', width: 1500, height: 1125, alt: 'Lake below a rocky summit' },
      { src: 'images/travel/m20260609-140348378.webp', width: 1500, height: 1008, alt: 'Snow-streaked ridge' },
      { src: 'images/travel/m20260609-140958757.webp', width: 1500, height: 1125, alt: 'Stream running through a pine valley' },
      { src: 'images/travel/i20260605-164636.webp', width: 1500, height: 1125, alt: 'A young elk crossing open tundra below the road' },
    ],
  },
  {
    city: 'Pikes Peak', country: 'United States', lat: 38.84, lon: -105.04, zone: 'America/Denver', date: 'Jun 2026', by: 'car',
    photos: [
      { src: 'images/travel/i20260606-145036.webp', width: 1500, height: 1125, alt: 'Red cog railway train near the summit' },
      { src: 'images/travel/m20260609-140526308.webp', width: 1500, height: 1125, alt: 'Road climbing through the clouds' },
    ],
  },
  {
    city: 'Hangzhou', country: 'China', lat: 30.27, lon: 120.15, zone: 'Asia/Shanghai', date: 'Jul 2026', by: 'plane',
    photos: [
      { src: 'images/travel/i20260710-220130.webp', width: 1500, height: 1125, alt: 'Canal at night' },
    ],
  },
  {
    city: 'Shenzhen', country: 'China', lat: 22.54, lon: 114.06, zone: 'Asia/Shanghai', date: 'Jul 2026', by: 'train',
    photos: [
      { src: 'images/travel/i20260713-193254.webp', width: 1500, height: 1125, alt: 'Ping An Finance Centre at dusk' },
    ],
  },
  {
    city: 'Hong Kong', country: 'China', lat: 22.29, lon: 114.17, zone: 'Asia/Hong_Kong', date: 'Jul 2026', by: 'car',
    photos: [
      { src: 'images/travel/i20260715-124619.webp', width: 1500, height: 1125, alt: 'Victoria Harbour skyline under dark clouds' },
    ],
  },
  {
    city: 'Shidu', country: 'China', lat: 39.64, lon: 115.6, zone: 'Asia/Shanghai', date: 'Aug 2026', by: 'plane',
    photos: [
      { src: 'images/travel/i20260807-181928.webp', width: 1125, height: 1500, alt: 'White horse grazing below steep cliffs' },
    ],
  },
  {
    city: 'Tokyo', country: 'Japan', lat: 35.69, lon: 139.75, zone: 'Asia/Tokyo', date: 'Aug 2026', by: 'plane',
    photos: [
      { src: 'images/travel/m20260822-191630357.webp', width: 1500, height: 1125, alt: 'Train curving through Ueno' },
      { src: 'images/travel/m20260822-193510453.webp', width: 1500, height: 1125, alt: 'Tokyo Skytree across the river' },
      { src: 'images/travel/m20260822-191752486.webp', width: 1125, height: 1500, alt: 'Street of neon signs' },
      { src: 'images/travel/m20260822-191907424.webp', width: 1500, height: 1125, alt: 'Looking up through green treetops' },
      { src: 'images/travel/m20260822-193622668.webp', width: 1500, height: 1125, alt: 'Cars and a train passing at night' },
    ],
  },
  {
    city: 'Kamakura', country: 'Japan', lat: 35.31, lon: 139.53, zone: 'Asia/Tokyo', date: 'Aug 2026', by: 'train',
    photos: [
      { src: 'images/travel/m20260822-192923519.webp', width: 1500, height: 1125, alt: 'Enoden train beside the sea road' },
      { src: 'images/travel/m20260822-192739283.webp', width: 1500, height: 1125, alt: 'White bus stop facing the sea' },
      { src: 'images/travel/m20260822-193206805.webp', width: 1500, height: 1125, alt: 'Steps leading into the waves' },
      { src: 'images/travel/m20260822-193349381.webp', width: 1500, height: 1125, alt: 'Level crossing in the late sun' },
    ],
  },
  { city: 'Montreal', country: 'Canada', lat: 45.5, lon: -73.57, zone: 'America/Toronto', date: 'Aug 2026', by: 'plane' },
  {
    city: 'Knoxville', country: 'United States', lat: 35.96, lon: -83.92, zone: 'America/New_York', date: 'Oct 2026', by: 'plane',
    photos: [
      { src: 'images/travel/i20261001-225008.webp', width: 1500, height: 1125, alt: 'City lights on the horizon at night' },
      { src: 'images/travel/i20261009-191622.webp', width: 1500, height: 1125, alt: 'Purple and orange sunset sky' },
    ],
  },
  {
    city: 'Atlanta', country: 'United States', lat: 33.75, lon: -84.39, zone: 'America/New_York', date: 'Oct 2026', by: 'car',
    photos: [
      { src: 'images/travel/i20261003-185514.webp', width: 1500, height: 1125, alt: 'Downtown skyline' },
    ],
  },
  {
    city: 'Great Smoky Mountains', country: 'United States', lat: 35.6, lon: -83.6, zone: 'America/New_York', date: 'Oct 2026', by: 'car',
    photos: [
      { src: 'images/travel/i20261018-165007.webp', width: 1500, height: 1125, alt: 'Autumn valley in low sun' },
      { src: 'images/travel/i20261018-184243.webp', width: 1125, height: 1500, alt: 'Yellow and orange trees' },
      { src: 'images/travel/i20261018-124513.webp', width: 1500, height: 1125, alt: 'Horses grazing below the mountains' },
    ],
  },
  {
    city: 'Nashville', country: 'United States', lat: 36.16, lon: -86.78, zone: 'America/Chicago', date: 'Oct 2026', by: 'car',
    photos: [
      { src: 'images/travel/i20261020-183141.webp', width: 1500, height: 1125, alt: 'Evening traffic heading downtown' },
      { src: 'images/travel/i20261020-220141.webp', width: 1500, height: 1125, alt: 'Neon signs on Broadway' },
    ],
  },
  { city: 'Montreal', country: 'Canada', lat: 45.5, lon: -73.57, zone: 'America/Toronto', date: 'Oct 2026', by: 'plane' },
  {
    city: 'San Francisco', country: 'United States', lat: 37.79, lon: -122.42, zone: 'America/Los_Angeles', date: 'Dec 2026', by: 'plane',
    photos: [
      { src: 'images/travel/m20261214-100650094.webp', width: 1500, height: 1125, alt: 'Hanguang Yu by the Golden Gate Bridge at dusk, holding a T-shirt printed with the earlier photo' },
      { src: 'images/travel/m20261214-095900822.webp', width: 1500, height: 1125, alt: 'Footbridge in evening light' },
      { src: 'images/travel/m20261214-183646946.webp', width: 1500, height: 1125, alt: 'City lights from a hill at night' },
    ],
  },
  {
    city: 'Half Moon Bay', country: 'United States', lat: 37.46, lon: -122.43, zone: 'America/Los_Angeles', date: 'Dec 2026', by: 'car',
    photos: [
      { src: 'images/travel/m20261214-094425674.webp', width: 1500, height: 1125, alt: 'Waves rolling into a rocky bay' },
      { src: 'images/travel/m20261214-094737093.webp', width: 1500, height: 1125, alt: 'Someone playing with a dog on the beach' },
    ],
  },
  {
    city: 'Los Angeles', country: 'United States', lat: 34.05, lon: -118.25, zone: 'America/Los_Angeles', date: 'Dec 2026', by: 'car',
    photos: [
      { src: 'images/travel/m20261214-172355611.webp', width: 1125, height: 1500, alt: 'Hanguang Yu walking down a street towards the sea' },
      { src: 'images/travel/m20261215-183220055.webp', width: 1500, height: 1125, alt: 'City lights after sunset' },
      { src: 'images/travel/m20261214-173138299.webp', width: 1500, height: 1125, alt: 'Santa Monica beach from the pier' },
      { src: 'images/travel/m20261215-182941378.webp', width: 1125, height: 1500, alt: 'Hollywood sign above the hills' },
      { src: 'images/travel/m20261214-172907773.webp', width: 1500, height: 1125, alt: 'Brick building with a painted mural' },
    ],
  },
  { city: 'Montreal', country: 'Canada', lat: 45.5, lon: -73.57, zone: 'America/Toronto', date: 'Dec 2026', by: 'plane' },
  {
    city: 'Ottawa', country: 'Canada', lat: 45.42, lon: -75.7, zone: 'America/Toronto', date: 'Dec 2026', by: 'car',
    photos: [
      { src: 'images/travel/i20261227-160211.webp', width: 1500, height: 1125, alt: 'Sunset over the river' },
    ],
  },
  { city: 'Montreal', country: 'Canada', lat: 45.5, lon: -73.57, zone: 'America/Toronto', date: 'Dec 2026', by: 'car' },
];
