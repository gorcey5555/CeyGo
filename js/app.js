(function () {
  const cfg = window.CEYGO_CONFIG || { defaultCenter: [39.0, 35.2], defaultZoom: 6 };
  const seed = Array.isArray(window.CEYGO_SEED_STATIONS) ? window.CEYGO_SEED_STATIONS : [];
  let osmStations = [];
  let userLoc = null;
  let routeLayer = null;
  let selectedType = 'all';
  let favOnly = false;
  let favorites = new Set(JSON.parse(localStorage.getItem('ceygo_favs') || '[]'));

  const savedTheme = localStorage.getItem('ceygo_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  const map = L.map('map').setView(cfg.defaultCenter, cfg.defaultZoom);
  const baseTiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, USGS',
    maxZoom: 19
  }).addTo(map);

  const cluster = (typeof L.markerClusterGroup === 'function')
    ? L.markerClusterGroup()
    : L.layerGroup();
  map.addLayer(cluster);

  const cities = [
    { name: 'İstanbul', lat: 41.0082, lng: 28.9784, zoom: 11 },
    { name: 'Ankara', lat: 39.9334, lng: 32.8597, zoom: 11 },
    { name: 'İzmir', lat: 38.4237, lng: 27.1428, zoom: 11 },
    { name: 'Samsun', lat: 41.2867, lng: 36.3300, zoom: 12 },
    { name: 'Antalya', lat: 36.8969, lng: 30.7133, zoom: 11 },
    { name: 'Bursa', lat: 40.1885, lng: 29.0610, zoom: 11 },
    { name: 'Çorum', lat: 40.5499, lng: 34.9537, zoom: 12 }
  ];

  const cityStrip = document.getElementById('city-strip');
  const cityDatalist = document.getElementById('city-datalist');
  cities.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'city-pill';
    b.textContent = c.name;
    b.addEventListener('click', () => map.setView([c.lat, c.lng], c.zoom));
    cityStrip.appendChild(b);
    const opt = document.createElement('option');
    opt.value = c.name;
    cityDatalist.appendChild(opt);
  });

  function toast(msg) {
    const box = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function powerColor(kw) {
    if (!kw) return '#64748b';
    if (kw >= 150) return '#7c3aed';
    if (kw >= 50) return '#0d9488';
    return '#2563eb';
  }

  function makeIcon(kw) {
    const color = powerColor(kw);
    return L.divIcon({
      className: 'ceygo-pin',
      html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  }

  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function allStations() {
    const includeSeed = document.getElementById('input-include-seed')?.checked !== false;
    return [...(includeSeed ? seed : []), ...osmStations];
  }

  function openDrawer(st) {
    const drawer = document.getElementById('detail-drawer');
    const content = document.getElementById('drawer-content');
    const isFav = favorites.has(st.id);
    const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}`;
    content.innerHTML = '';
    const title = document.createElement('h3');
    title.style.margin = '0 28px 6px 0';
    title.textContent = st.name;

    const badge = document.createElement('span');
    badge.className = 'operator-badge';
    badge.textContent = st.operator || 'Diğer';

    const meta = document.createElement('p');
    meta.style.fontSize = '13px';
    meta.style.color = 'var(--muted)';
    meta.textContent = `${st.powerKw ? st.powerKw + ' kW' : 'Güç belirtilmemiş'} · ${st.type || 'AC/DC'} · ${(st.sockets || []).join(', ') || 'Soket bilgisi yok'}`;

    const addr = document.createElement('p');
    addr.style.fontSize = '12px';
    addr.textContent = st.address || st.city || `${st.lat.toFixed(4)}, ${st.lng.toFixed(4)}`;

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '8px';
    actions.style.flexWrap = 'wrap';

    const navBtn = document.createElement('a');
    navBtn.className = 'btn btn-primary btn-sm';
    navBtn.href = gmaps;
    navBtn.target = '_blank';
    navBtn.rel = 'noopener noreferrer';
    navBtn.textContent = 'Google Haritalar Rota';

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'btn btn-sm';
    favBtn.textContent = isFav ? '★ Favoriden Çıkar' : '☆ Favoriye Ekle';
    favBtn.addEventListener('click', () => {
      if (favorites.has(st.id)) favorites.delete(st.id); else favorites.add(st.id);
      localStorage.setItem('ceygo_favs', JSON.stringify([...favorites]));
      render();
      openDrawer(st);
    });

    actions.append(navBtn, favBtn);
    content.append(title, badge, meta, addr, actions);
    drawer.hidden = false;
  }

  function render() {
    const opFilter = document.getElementById('filter-operator').value;
    const minPow = Number(document.getElementById('filter-power').value || 0);
    const sockFilter = document.getElementById('filter-socket').value;
    const sortBy = document.getElementById('sort-by').value;
    const inBounds = document.getElementById('filter-in-bounds').checked;
    const bounds = map.getBounds();
    const ref = userLoc || map.getCenter();

    let list = allStations().filter((st) => {
      if (inBounds && !bounds.contains([st.lat, st.lng])) return false;
      if (favOnly && !favorites.has(st.id)) return false;
      if (selectedType !== 'all' && st.type !== selectedType) return false;
      if (opFilter !== 'all' && !(st.operator || '').toLowerCase().includes(opFilter.toLowerCase())) return false;
      if (minPow > 0 && (st.powerKw || 0) < minPow) return false;
      if (sockFilter !== 'all' && !(st.sockets || []).some((s) => s.toLowerCase().includes(sockFilter.toLowerCase()))) return false;
      return true;
    }).map((st) => ({
      ...st,
      dist: haversine(ref.lat, ref.lng, st.lat, st.lng)
    }));

    if (sortBy === 'distance') list.sort((a, b) => a.dist - b.dist);
    else if (sortBy === 'power') list.sort((a, b) => (b.powerKw || 0) - (a.powerKw || 0));
    else list.sort((a, b) => a.name.localeCompare(b.name, 'tr'));

    document.getElementById('visible-count').textContent = list.length;
    document.getElementById('mobile-list-count').textContent = list.length;
    document.getElementById('fav-count').textContent = favorites.size;
    document.getElementById('stat-seed').textContent = seed.length;
    document.getElementById('stat-osm').textContent = osmStations.length;

    cluster.clearLayers();
    const listEl = document.getElementById('station-list');
    listEl.innerHTML = '';

    list.forEach((st) => {
      const m = L.marker([st.lat, st.lng], { icon: makeIcon(st.powerKw) });
      m.on('click', () => openDrawer(st));
      cluster.addLayer(m);

      const card = document.createElement('article');
      card.className = 'station-card';
      card.innerHTML = `
        <div class="station-top">
          <div>
            <h3></h3>
            <span class="operator-badge"></span>
          </div>
          <span class="power-pill"></span>
        </div>
        <div class="station-meta"></div>
      `;
      card.querySelector('h3').textContent = st.name;
      card.querySelector('.operator-badge').textContent = st.operator || 'Diğer';
      card.querySelector('.power-pill').textContent = st.powerKw ? `${st.powerKw} kW` : (st.type || 'EV');
      card.querySelector('.station-meta').textContent = `${st.city || st.address || ''} · ${st.dist.toFixed(1)} km`;
      card.addEventListener('click', () => {
        map.setView([st.lat, st.lng], Math.max(map.getZoom(), 14));
        openDrawer(st);
      });
      listEl.appendChild(card);
    });
  }

  async function scanArea() {
    const b = map.getBounds();
    const spinner = document.getElementById('scan-spinner');
    const icon = document.getElementById('scan-icon');
    spinner.hidden = false; icon.style.display = 'none';
    document.getElementById('source-status').textContent = 'Canlı OpenStreetMap istasyonları taranıyor...';
    const q = `[out:json][timeout:15];node["amenity"="charging_station"](${b.getSouth()},${b.getWest()},${b.getNorth()},${b.getEast()});out 120;`;
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: q });
      const data = await res.json();
      osmStations = (data.elements || []).map((el) => {
        const t = el.tags || {};
        const op = t.operator || t.brand || t.network || 'Diğer';
        const kwMatch = String(t['socket:type2_combo:output'] || t['socket:ccs:output'] || t['socket:type2:output'] || '').match(/(\d+)/);
        const kw = kwMatch ? Number(kwMatch[1]) : 0;
        const sockets = [];
        if (t['socket:type2_combo'] || t['socket:ccs']) sockets.push('CCS2');
        if (t['socket:type2']) sockets.push('Type 2');
        if (t['socket:chademo']) sockets.push('CHAdeMO');
        return {
          id: 'osm-' + el.id,
          name: t.name || `${op} Şarj İstasyonu`,
          operator: op,
          city: t['addr:city'] || '',
          address: t['addr:street'] || '',
          lat: el.lat, lng: el.lon,
          powerKw: kw,
          type: kw >= 40 ? 'DC' : (kw > 0 ? 'AC' : 'DC'),
          sockets
        };
      });
      document.getElementById('source-status').textContent = `Canlı tarama tamamlandı: ${osmStations.length} OSM noktası bulundu.`;
      render();
    } catch (e) {
      document.getElementById('source-status').textContent = 'Canlı tarama şu an yanıt vermedi; başlangıç dizini gösteriliyor.';
    } finally {
      spinner.hidden = true; icon.style.display = '';
    }
  }

  document.getElementById('btn-scan-area').addEventListener('click', scanArea);
  map.on('moveend', render);

  document.querySelectorAll('.chip[data-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.chip[data-type]').forEach((x) => x.classList.remove('active'));
      btn.classList.add('active');
      selectedType = btn.dataset.type;
      render();
    });
  });

  document.getElementById('btn-filter-fav').addEventListener('click', (e) => {
    favOnly = !favOnly;
    e.currentTarget.classList.toggle('active', favOnly);
    e.currentTarget.setAttribute('aria-pressed', String(favOnly));
    render();
  });

  ['filter-operator', 'filter-power', 'filter-socket', 'sort-by', 'filter-in-bounds'].forEach((id) => {
    document.getElementById(id).addEventListener('change', render);
  });

  document.getElementById('btn-reset-filters').addEventListener('click', () => {
    selectedType = 'all'; favOnly = false;
    document.querySelectorAll('.chip[data-type]').forEach((x) => x.classList.toggle('active', x.dataset.type === 'all'));
    document.getElementById('btn-filter-fav').classList.remove('active');
    document.getElementById('filter-operator').value = 'all';
    document.getElementById('filter-power').value = '0';
    document.getElementById('filter-socket').value = 'all';
    document.getElementById('sort-by').value = 'distance';
    document.getElementById('filter-in-bounds').checked = true;
    render();
  });

  document.getElementById('btn-theme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('ceygo_theme', next);
    // Koyu tema harita filtresi CSS ile otomatik uygulanır.
  });

  document.getElementById('btn-locate').addEventListener('click', () => {
    if (!navigator.geolocation) return toast('Tarayıcınız konum özelliğini desteklemiyor.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        L.circleMarker([userLoc.lat, userLoc.lng], { radius: 8, color: '#0d9488', fillOpacity: 0.9 }).addTo(map).bindPopup('Konumunuz').openPopup();
        map.setView([userLoc.lat, userLoc.lng], 13);
        render();
        toast('Konumunuz bulundu.');
      },
      () => toast('Konum izni alınamadı.')
    );
  });

  document.getElementById('search-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = document.getElementById('search-input').value.trim();
    if (!q) return;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const d = await r.json();
      if (d[0]) {
        map.setView([Number(d[0].lat), Number(d[0].lon)], 12);
        if (document.getElementById('toggle-auto-scan').checked) scanArea();
      } else toast('Konum bulunamadı.');
    } catch { toast('Arama servisine ulaşılamadı.'); }
  });

  document.getElementById('drawer-close').addEventListener('click', () => {
    document.getElementById('detail-drawer').hidden = true;
  });

  document.getElementById('btn-settings').addEventListener('click', () => {
    document.getElementById('settings-modal').hidden = false;
  });
  document.getElementById('settings-close').addEventListener('click', () => {
    document.getElementById('settings-modal').hidden = true;
  });
  document.getElementById('btn-save-settings').addEventListener('click', () => {
    document.getElementById('settings-modal').hidden = true;
    render();
    toast('Ayarlar uygulandı.');
  });

  document.getElementById('tab-stations').addEventListener('click', () => {
    document.getElementById('tab-stations').classList.add('active');
    document.getElementById('tab-route').classList.remove('active');
    document.getElementById('panel-stations').hidden = false;
    document.getElementById('panel-route').hidden = true;
  });
  document.getElementById('tab-route').addEventListener('click', () => {
    document.getElementById('tab-route').classList.add('active');
    document.getElementById('tab-stations').classList.remove('active');
    document.getElementById('panel-route').hidden = false;
    document.getElementById('panel-stations').hidden = true;
  });

  document.getElementById('route-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const s = document.getElementById('route-start').value.trim();
    const en = document.getElementById('route-end').value.trim();
    const resBox = document.getElementById('route-results');
    resBox.innerHTML = '<div class="empty-state">Rota hesaplanıyor...</div>';
    try {
      const [r1, r2] = await Promise.all([
        fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(s)}`).then(r => r.json()),
        fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(en)}`).then(r => r.json())
      ]);
      if (!r1[0] || !r2[0]) { resBox.innerHTML = '<div class="empty-state">Şehir bulunamadı.</div>'; return; }
      const osrm = await fetch(`https://router.project-osrm.org/route/v1/driving/${r1[0].lon},${r1[0].lat};${r2[0].lon},${r2[0].lat}?overview=full&geometries=geojson`).then(r => r.json());
      const rt = osrm.routes?.[0];
      if (!rt) { resBox.innerHTML = '<div class="empty-state">Rota oluşturulamadı.</div>'; return; }
      if (routeLayer) map.removeLayer(routeLayer);
      routeLayer = L.geoJSON(rt.geometry, { style: { color: '#0d9488', weight: 5 } }).addTo(map);
      map.fitBounds(routeLayer.getBounds(), { padding: [30, 30] });
      const km = (rt.distance / 1000).toFixed(0);
      const hr = Math.floor(rt.duration / 3600);
      const min = Math.round((rt.duration % 3600) / 60);
      resBox.innerHTML = `<div class="station-card"><h3>${s} → ${en}</h3><div class="station-meta">Mesafe: <strong>${km} km</strong> · Tahmini süre: <strong>${hr} sa ${min} dk</strong></div></div>`;
    } catch {
      resBox.innerHTML = '<div class="empty-state">Rota servisine ulaşılamadı.</div>';
    }
  });

  document.getElementById('btn-clear-route').addEventListener('click', () => {
    if (routeLayer) { map.removeLayer(routeLayer); routeLayer = null; }
    document.getElementById('route-results').innerHTML = '';
  });

  document.getElementById('mobile-show-map').addEventListener('click', () => {
    document.getElementById('app-workspace').classList.remove('show-list');
    document.getElementById('mobile-show-map').classList.add('active');
    document.getElementById('mobile-show-list').classList.remove('active');
    setTimeout(() => map.invalidateSize(), 100);
  });
  document.getElementById('mobile-show-list').addEventListener('click', () => {
    document.getElementById('app-workspace').classList.add('show-list');
    document.getElementById('mobile-show-list').classList.add('active');
    document.getElementById('mobile-show-map').classList.remove('active');
  });

  render();
  setTimeout(() => map.invalidateSize(), 200);
})();
