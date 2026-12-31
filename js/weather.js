/* Forecast for the visitor's city. The city is estimated from the IP address by GeoJS (ipwho.is as backup),
   the forecast comes from Open-Meteo. Fills the weather card and sets the global `weather`,
   which js/city3d.js reads to drive the scene. */
(() => {
  const card = document.querySelector('.weather');
  const HOME = { city: 'Montreal', lat: 45.5, lon: -73.6, guess: true }; // used when the visitor cannot be located
  const find = s => card.querySelector(s);

  async function getJSON(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error(response.status);
    return response.json();
  }
  async function locate() {
    try {
      const saved = JSON.parse(sessionStorage.getItem('place'));
      if (saved) return saved;
    } catch { /* storage unavailable */ }
    for (const url of ['https://get.geojs.io/v1/ip/geo.json', 'https://ipwho.is/']) {
      try {
        const j = await getJSON(url), lat = parseFloat(j.latitude), lon = parseFloat(j.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        // One decimal (about 10 km) is enough for a city forecast
        const place = { city: j.city || j.region || j.country || 'Your area', lat: +lat.toFixed(1), lon: +lon.toFixed(1), backup: url.includes('ipwho') };
        try { sessionStorage.setItem('place', JSON.stringify(place)); } catch { /* storage unavailable */ }
        return place;
      } catch { /* try the next service */ }
    }
    return HOME;
  }

  // WMO weather codes: [first, last, description, icon]
  const CODES = [[0, 0, 'Clear', 'sun'], [1, 1, 'Mostly clear', 'sun'], [2, 2, 'Partly cloudy', 'partly'], [3, 3, 'Overcast', 'cloud'],
    [45, 48, 'Fog', 'fog'], [51, 57, 'Drizzle', 'rain'], [61, 61, 'Light rain', 'rain'], [62, 67, 'Rain', 'rain'], [71, 71, 'Light snow', 'snow'],
    [72, 77, 'Snow', 'snow'], [80, 82, 'Rain showers', 'rain'], [85, 86, 'Snow showers', 'snow'], [95, 99, 'Thunderstorm', 'storm']];
  const describe = code => CODES.find(([a, b]) => code >= a && code <= b) || [0, 0, 'Unknown', 'cloud'];
  const CLOUD = '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 11.1 3.5 3.5 0 0 0 7 18z" fill="#dfe8f7"/>';
  const LOW = `<g transform="translate(0 -4)">${CLOUD}</g>`;
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4.5" fill="#ffd27a"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="#ffd27a" stroke-width="1.8" stroke-linecap="round"/>',
    moon: '<path d="M19 14.5A8 8 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" fill="#ffe9b8"/>',
    partlyNight: `<path d="M20.5 9.5A5 5 0 0 1 14.5 3.5a4.7 4.7 0 1 0 6 6z" fill="#ffe9b8"/>${CLOUD}`,
    partly: `<circle cx="16" cy="8" r="4" fill="#ffd27a"/>${CLOUD}`,
    cloud: CLOUD,
    fog: `${LOW}<path d="M5 17.5h14M7 21h10" stroke="#dfe8f7" stroke-width="1.8" stroke-linecap="round"/>`,
    rain: `${LOW}<path d="M8.5 17l-1 3.5M12.5 17l-1 3.5M16.5 17l-1 3.5" stroke="#7cc8ff" stroke-width="1.8" stroke-linecap="round"/>`,
    snow: `${LOW}<g fill="#fff"><circle cx="8" cy="18" r="1.3"/><circle cx="12" cy="20.5" r="1.3"/><circle cx="16" cy="18" r="1.3"/></g>`,
    storm: `${LOW}<path d="M13 14.5l-3 4h3l-1.5 4" fill="none" stroke="#ffd27a" stroke-width="1.8" stroke-linejoin="round"/>`
  };
  const icon = name => `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">${ICONS[name]}</svg>`;
  const degrees = t => `${Math.round(t)}°`.replace('-0°', '0°').replace('-', '−');
  const compass = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8];

  function parse(data) {
    const { hourly, daily, current } = data;
    const clock = s => { const t = /T(\d+):(\d+)/.exec(s); return t ? +t[1] + t[2] / 60 : NaN; };
    // Falling rain and snow, 0 to 1, from the weather code
    const falling = code => ({
      rain: code >= 95 ? 1 : code >= 80 && code <= 82 ? .8 : code >= 62 && code <= 67 ? .85 : code === 61 ? .55 : code >= 51 && code <= 57 ? .4 : 0,
      snow: code === 71 || code === 85 ? .55 : (code >= 72 && code <= 77) || code === 86 ? 1 : 0
    });
    const state = (temp, feels, code, cloud, wind, from, depth) =>
      ({ temp, feels, code, cloud: Math.max(cloud / 100, code === 45 || code === 48 ? 1 : 0), wind, from, ground: Math.min(1, (depth || 0) / .05), ...falling(code) });
    const day = daily.daylight_duration[0] / 3600, rise = clock(daily.sunrise[0]), set = clock(daily.sunset[0]);
    return {
      day, noon: day > .5 && day < 23.5 ? rise + day / 2 : 12, // solar noon; polar day and night have no sunrise
      isDark(hour) { return (hour - this.noon + this.day / 2 + 48) % 24 > this.day; },
      now: () => (Date.now() / 3.6e6 + data.utc_offset_seconds / 3600 + 24) % 24,
      current: state(current.temperature_2m, current.apparent_temperature, current.weather_code, current.cloud_cover,
        current.wind_speed_10m, current.wind_direction_10m, hourly.snow_depth?.[Math.floor(clock(current.time))]),
      at(hour) { // forecast for today at a decimal hour
        const i = Math.floor(hour), f = hour - i, near = Math.round(hour);
        const mix = key => hourly[key][i] + (hourly[key][i + 1] - hourly[key][i]) * f;
        return state(mix('temperature_2m'), mix('apparent_temperature'), hourly.weather_code[near], mix('cloud_cover'),
          mix('wind_speed_10m'), hourly.wind_direction_10m[near], hourly.snow_depth?.[near]);
      }
    };
  }
  function showNow(w, when, dark) {
    const [, , words, symbol] = describe(w.code);
    find('.weather-icon').innerHTML = icon(dark ? { sun: 'moon', partly: 'partlyNight' }[symbol] || symbol : symbol);
    find('.weather-temp').textContent = degrees(w.temp) + 'C';
    find('.weather-when').textContent = when;
    find('.weather-text').textContent = `${words}, feels like ${degrees(w.feels)}, wind ${Math.round(w.wind)} km/h ${compass(w.from)}`;
  }
  function showDays(daily) {
    find('.weather-days').replaceChildren(...daily.time.map((date, i) => {
      const item = document.createElement('li'), [, , words, symbol] = describe(daily.weather_code[i]);
      const name = i ? new Date(date + 'T12:00').toLocaleDateString('en', { weekday: 'short' }) : 'Today';
      item.title = words;
      item.innerHTML = `<b>${name}</b>${icon(symbol)}<span class="sr">${words}, </span><span>${degrees(daily.temperature_2m_max[i])} <i>${degrees(daily.temperature_2m_min[i])}</i></span>`;
      return item;
    }));
  }

  async function load() {
    const place = await locate();
    const data = await getJSON('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
      latitude: place.lat, longitude: place.lon, timezone: 'auto', forecast_days: 5,
      current: 'temperature_2m,apparent_temperature,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m',
      hourly: 'temperature_2m,apparent_temperature,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,snow_depth',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,daylight_duration'
    }));
    const next = parse(data);
    find('.weather-city').textContent = place.city;
    if (place.guess) find('.weather-place').textContent = 'Your location could not be estimated, so this is Montreal.';
    if (place.backup) Object.assign(find('.weather-place a'), { href: 'https://ipwho.is/', textContent: 'ipwho.is' });
    showDays(data.daily);
    next.show = hour => hour == null ? showNow(next.current, 'now', next.isDark(next.now())) : showNow(next.at(hour), `at ${String(Math.floor(hour)).padStart(2, '0')}:00`, next.isDark(hour));
    next.show();
    card.hidden = false;
    weather = next;
    dispatchEvent(new Event('weatherready'));
  }
  load().catch(() => {}); // without a forecast the card stays hidden and the scene uses the visitor's clock
  setInterval(() => load().catch(() => {}), 30 * 60 * 1000);
})();
