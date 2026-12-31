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
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2.500 2.500 0 1 1-2.500 2.500" fill="none" stroke="#dfe8f7" stroke-width="1.8" stroke-linecap="round"/>',
    cold: '<path d="M10 13.500V5a2 2 0 1 1 4 0v8.500a4 4 0 1 1-4 0z" fill="none" stroke="#dfe8f7" stroke-width="1.8"/><circle cx="12" cy="17" r="2" fill="#7cc8ff"/>',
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

  // One line of advice for the next three days, most important level first, then the earliest day.
  // [icon, level (2 dangerous, 1 a change ahead, 0 steady conditions), applies to day d (i = 0 is today), text]
  const ADVICE = [
    ['storm', 2, d => d.has(95, 99) && d.chance >= 40, (d, when) => `Thunderstorms expected ${when}. If you hear it, kindly take the show indoors.`],
    ['rain', 2, d => (d.has(56, 57) || d.has(66, 67)) && d.chance >= 40, (d, when) => `Freezing rain expected ${when}. Please walk like a penguin.`],
    ['snow', 2, d => d.snow >= 10, (d, when) => `Heavy snow expected ${when}, about ${Math.round(d.snow)} cm. Please leave early and befriend your shovel.`],
    ['sun', 2, (d, i, days) => i === 0 && days.every(x => x.high >= 30 && x.low >= 20), () => 'Heat wave: three hot days, and the city forgot to cool down at night. Please find some shade and rest.'],
    ['sun', 2, d => d.feelsHigh >= 35, (d, when) => `Extreme heat ${when}, feeling like ${degrees(d.feelsHigh)}. Please drink water and let the midday sun shine without you.`],
    ['snow', 2, d => d.feelsLow <= -27, (d, when) => `Extreme cold ${when}, feeling like ${degrees(d.feelsLow)}. Please cover up, noses included.`],
    ['wind', 2, d => d.gust >= 70, (d, when) => `Strong winds ${when}, gusts up to ${Math.round(d.gust)} km/h. Please tie down anything that dreams of flying.`],
    ['rain', 2, d => d.rain >= 25, (d, when) => `Heavy rain expected ${when}, about ${Math.round(d.rain)} mm. Umbrellas may file a complaint, and please avoid flooded streets.`],
    ['cold', 1, (d, i, days) => i > 0 && days[0].mean - d.mean >= (d.high < 5 ? 4 : 6), (d, when) => `Turning colder ${when}, down to ${degrees(d.low)}. Your warmest coat would love to be invited.`],
    ['snow', 1, d => d.snow >= 1 && d.chance >= 40, (d, when) => `Snow expected ${when}, about ${Math.round(d.snow)} cm. Good boots first, snowman second.`],
    ['rain', 1, d => d.rain >= 1 && d.chance >= 50, (d, when) => `Rain expected ${when}. Your umbrella would like to come along, please.`],
    ['cold', 0, d => d.feelsLow <= -15, (d, when) => `Very cold ${when}, feeling like ${degrees(d.feelsLow)}. Hat, gloves, and a hot drink are warmly recommended.`],
    ['sun', 0, d => d.feelsHigh >= 30, (d, when) => `Hot ${when}, feeling like ${degrees(d.feelsHigh)}. Water first, ice cream a close second.`],
    ['wind', 1, d => d.gust >= 50, (d, when) => `Windy ${when}, gusts up to ${Math.round(d.gust)} km/h. Kindly hold on to your hat, and to your hairstyle.`],
    ['fog', 1, d => d.foggy >= 3, (d, when) => `Fog expected ${when}. The city is still there, so please go slowly.`],
    ['sun', 0, d => d.uv >= 8, (d, when) => `Very strong sun ${when}, UV index ${Math.round(d.uv)}. Sunscreen, please. Your future self says thanks.`],
    ['sun', 1, (d, i, days) => i > 0 && d.mean - days[0].mean >= 6, (d, when) => `Warming up ${when}, reaching ${degrees(d.high)}. Your heavy coat may request a day off.`]
  ];
  function advise({ hourly, daily }, now) {
    const days = [0, 1, 2].map(i => {
      // Only the hours still to come count for today
      const hours = [...Array(24).keys()].map(h => i * 24 + h).filter(h => h >= Math.floor(now));
      const values = key => hours.map(h => hourly[key]?.[h]).filter(v => v != null);
      const most = key => Math.max(...values(key)), sum = key => values(key).reduce((a, b) => a + b, 0), codes = values('weather_code');
      const high = daily.temperature_2m_max[i], low = daily.temperature_2m_min[i];
      return {
        high, low, mean: (high + low) / 2, feelsHigh: most('apparent_temperature'), feelsLow: Math.min(...values('apparent_temperature')),
        snow: sum('snowfall'), rain: sum('rain') + sum('showers'), gust: most('wind_gusts_10m'), uv: most('uv_index'),
        chance: values('precipitation_probability').length ? most('precipitation_probability') : 100,
        foggy: codes.filter(c => c === 45 || c === 48).length, has: (a, b) => codes.some(c => c >= a && c <= b)
      };
    });
    const found = days.flatMap((d, i) => ADVICE.map((rule, order) => ({ d, i, rule, order })))
      .filter(({ d, i, rule }) => rule[2](d, i, days))
      .sort((a, b) => b.rule[1] - a.rule[1] || a.i - b.i || a.order - b.order)[0];
    if (!found) {
      const mild = days.every(d => d.high >= 15 && d.high <= 27);
      return mild ? ['sun', 0, 'Mild and calm for the next few days. The outdoors would be delighted to see you.'] : ['partly', 0, 'No weather drama in the next few days. Please carry on.'];
    }
    const { d, i, rule } = found;
    const when = i === 0 ? (now >= 18 ? 'tonight' : 'today') : i === 1 ? 'tomorrow' : 'on ' + new Date(daily.time[i] + 'T12:00').toLocaleDateString('en', { weekday: 'long' });
    return [rule[0], rule[1], rule[3](d, when)];
  }
  function showAdvice([symbol, level, text]) {
    const line = find('.weather-advice');
    line.innerHTML = icon(symbol);
    line.append(text);
    line.classList.toggle('danger', level === 2);
  }

  async function load() {

    const place = await locate();
    const data = await getJSON('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
      latitude: place.lat, longitude: place.lon, timezone: 'auto', forecast_days: 5,
      current: 'temperature_2m,apparent_temperature,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m',
      hourly: 'temperature_2m,apparent_temperature,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,snow_depth,rain,showers,snowfall,precipitation_probability,wind_gusts_10m,uv_index',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,daylight_duration'
    }));
    const next = parse(data);
    find('.weather-city').textContent = place.city;
    if (place.guess) find('.weather-place').textContent = 'Your location could not be estimated, so this is Montreal.';
    if (place.backup) Object.assign(find('.weather-place a'), { href: 'https://ipwho.is/', textContent: 'ipwho.is' });
    showDays(data.daily);
    showAdvice(advise(data, next.now()));
    next.show = hour => hour == null ? showNow(next.current, 'now', next.isDark(next.now())) : showNow(next.at(hour), `at ${String(Math.floor(hour)).padStart(2, '0')}:00`, next.isDark(hour));
    next.show();
    card.hidden = false;
    weather = next;
    dispatchEvent(new Event('weatherready'));
  }
  load().catch(() => {}); // without a forecast the card stays hidden and the scene uses the visitor's clock
  setInterval(() => load().catch(() => {}), 30 * 60 * 1000);
})();
