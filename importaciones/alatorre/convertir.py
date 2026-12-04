"""
Convierte los destinos de A La Torre GT (extraídos de destinos-data.js) al formato
de experiencias de INVITÁ, con las fotos incluidas (data URL JPEG optimizado).

Uso: python3 -I convert.py destinos.json salida.json
"""
import base64, datetime, io, json, re, sys, unicodedata, urllib.request
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
RAW = 'https://raw.githubusercontent.com/dxnnix16/a-la-torre-gt/main/'
HOST_ID = 'host-alatorre'
TODAY = datetime.date(2026, 12, 4)

# Coordenadas aproximadas de cada destino (cumbre o lugar principal)
DESTINOS = {
    'fuego': (14.4747, -90.8806), 'acatenango': (14.5009, -90.8762), 'pacaya': (14.3814, -90.6011),
    'agua': (14.4650, -90.7430), 'santa-maria': (14.7570, -91.5510), 'tacana': (15.1320, -92.1090),
    'atitlan': (14.5833, -91.1860), 'toliman': (14.6120, -91.1890), 'san-pedro': (14.6570, -91.2660),
    'santo-tomas': (14.7100, -91.4800), 'siete-orejas': (14.8170, -91.6170), 'zunil': (14.7230, -91.4500),
    'quemado': (14.7990, -91.5160), 'chicabal': (14.7860, -91.6560), 'cuxliquel': (14.9120, -91.3600),
    'lacandon': (14.8150, -91.7130), 'san-antonio': (14.9650, -91.7600), 'tecuamburro': (14.1560, -90.4070),
    'tajumulco': (15.0430, -91.9030), 'rostro-maya': (14.7150, -91.2620), 'chuiraxamolo': (14.7160, -91.3000),
    'tikal': (17.2220, -89.6237), 'semuc-champey': (15.5333, -89.9600),
}

# Coordenadas aproximadas de los puntos de recogida
PUNTOS = {
    'Russ Mall': (14.6297, -90.5565), 'Interplaza Chimaltenango': (14.6611, -90.8197),
    'Antigua Guatemala': (14.5572, -90.7339), 'La Soledad (faldas del volcán)': (14.5190, -90.8462),
    'San Francisco de Sales (faldas del volcán)': (14.3955, -90.6202),
    'Santa María de Jesús (faldas del volcán)': (14.4930, -90.7100), 'Interplaza Xela': (14.8500, -91.5180),
    'Llanos del Pinal (faldas del volcán)': (14.8020, -91.5300),
    'Santiago Atitlán / San Lucas Tolimán (faldas del volcán)': (14.6380, -91.2300),
    'San Lucas Tolimán / Santiago Atitlán (faldas del volcán)': (14.6330, -91.1430),
    'San Pedro La Laguna (faldas del volcán)': (14.6950, -91.2700),
    'Finca La Chingada (faldas del volcán)': (14.4810, -90.8330),
    'Llanos del Pinal / Concepción Chiquirichapa (faldas del volcán)': (14.8300, -91.5800),
    'Cantón Cantonel / Almolonga (faldas del volcán)': (14.8120, -91.4950),
    'San Martín Sacatepéquez (faldas del volcán)': (14.8240, -91.6440),
    'Totonicapán (faldas del cerro)': (14.9110, -91.3610),
    'Ostuncalco / Concepción Chiquirichapa (faldas del volcán)': (14.8680, -91.6210),
    'San Antonio Sacatepéquez (faldas del volcán)': (14.9650, -91.7300),
    'Pueblo Nuevo Viñas / Barberena (faldas del volcán)': (14.2300, -90.4700),
    'Base 4x4 Tajumulco (faldas del volcán)': (15.0200, -91.8900),
    'Villa Nueva': (14.5250, -90.5880), 'Zaragoza': (14.6500, -90.8900), 'Patzicía': (14.6320, -90.9270),
    'Ciudad de Guatemala': (14.6349, -90.5069),
}

ELEMENTOS = {
    'rostro-maya': ['Tierra', 'Espíritu'], 'chuiraxamolo': ['Tierra', 'Agua'],
    'tikal': ['Espíritu', 'Tierra'], 'semuc-champey': ['Agua', 'Tierra'],
}

warnings = []


def slug(text):
    t = unicodedata.normalize('NFD', text.lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')[:40]


def norm(t):
    return slug(t or '').replace('-', ' ')


def to24(h):
    m = re.match(r'\s*(\d{1,2}):(\d{2})\s*(am|pm)', (h or '').lower())
    if not m:
        return None
    hh, mm, ap = int(m.group(1)), int(m.group(2)), m.group(3)
    if ap == 'pm' and hh != 12:
        hh += 12
    if ap == 'am' and hh == 12:
        hh = 0
    return f'{hh:02d}:{mm:02d}'


def image_data_url(path, cache={}):
    if not path:
        return ''
    if path in cache:
        return cache[path]
    url = RAW + path.lstrip('./')
    try:
        raw = urllib.request.urlopen(url, timeout=60).read()
        img = Image.open(io.BytesIO(raw)).convert('RGB')
        img.thumbnail((1400, 1400))
        buf = io.BytesIO()
        img.save(buf, 'JPEG', quality=80, optimize=True, progressive=True)
        out = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()
    except Exception as e:  # foto que no existe en el repositorio
        pass  # nombres listados en destinos-data.js que no existen en el repositorio
        out = ''
    cache[path] = out
    return out


EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'JPG', 'JPEG', 'PNG', 'WEBP']


def exists(path):
    req = urllib.request.Request(RAW + path, method='HEAD')
    try:
        return urllib.request.urlopen(req, timeout=30).status == 200
    except Exception:
        return False


def find_with_ext(base):
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(10) as ex:
        hits = list(ex.map(lambda e: exists(f'{base}.{e}'), EXTS))
    for e, ok in zip(EXTS, hits):
        if ok:
            return f'{base}.{e}'
    return None


def discover_photos(d):
    """Igual que imagenes.js del sitio: base, base1, base2… con cualquier extensión."""
    base = d.get('fotoBase') or re.sub(r'\.[A-Za-z0-9]+$', '', d.get('imagen') or '')
    if not base:
        return []
    found, gaps, n = [], 0, 1
    cover = find_with_ext(base)
    if cover:
        found.append(cover)
    while gaps <= 2 and n <= 40:
        hit = find_with_ext(f'{base}{n}')
        if hit:
            found.append(hit)
            gaps = 0
        else:
            gaps += 1
        n += 1
    return found


def pick_tier(precios):
    """Precio por punto: grupo abierto si existe, si no grupo privado, si no individual."""
    for tier in ('grupal', 'grupo', 'individual'):
        t = (precios or {}).get(tier)
        if isinstance(t, dict) and t:
            return tier, t
    return None, {}


TIER_TO_TIPO = {'individual': 'individual', 'grupo': 'privado', 'grupal': 'publico'}


def precios_por_tipo(precios):
    """{individual|privado|publico: {punto_id: precio}} desde las tablas del sitio."""
    out = {}
    for tier, tipo in TIER_TO_TIPO.items():
        t = (precios or {}).get(tier)
        if isinstance(t, dict) and t:
            out[tipo] = {slug(k): int(v) for k, v in t.items() if isinstance(v, (int, float))}
    return out


def bloque(d, titulo):
    for b in d.get('infoBloques') or []:
        if norm(b.get('titulo', '')).startswith(norm(titulo)):
            return [str(i) for i in b.get('items') or []]
    return []


def proximos_sabados(n=8):
    d = TODAY + datetime.timedelta(days=(5 - TODAY.weekday()) % 7 or 7)
    return [(d + datetime.timedelta(weeks=i)).isoformat() for i in range(n)]


def convert(d):
    did = d['id']
    mods_src = d.get('modalidades') or {}
    default_key = d.get('modalidadPorDefecto') if d.get('modalidadPorDefecto') in mods_src else next(iter(mods_src), None)

    # Puntos de recogida (en orden de aparición)
    point_names = []
    for m in mods_src.values():
        _, t = pick_tier(m.get('precios'))
        for name in t:
            if name not in point_names:
                point_names.append(name)
    dlat, dlng = DESTINOS[did]
    puntos = []
    for name in point_names:
        lat, lng = PUNTOS.get(name, (None, None))
        if lat is None:  # "Faldas del volcán" genérico: cerca del destino
            lat, lng = dlat - 0.012, dlng + 0.008
            if name != 'Faldas del volcán':
                warnings.append(f'{did}: punto sin coordenadas "{name}"')
        puntos.append({'id': slug(name), 'nombre': name, 'lat': lat, 'lng': lng})

    # Hora de cada punto: la del itinerario de la modalidad principal
    if default_key:
        eventos = [e for dia in mods_src[default_key].get('itinerario') or [] for e in dia.get('eventos') or []]
        for p in puntos:
            base = norm(p['nombre'].split('(')[0])
            for e in eventos:
                lugar = norm(e.get('lugar'))
                if base and (base in lugar or lugar in base):
                    p['hora'] = to24(e.get('hora'))
                    break

    modalidades = []
    for key, m in mods_src.items():
        _, t = pick_tier(m.get('precios'))
        extra = ' · '.join(x for x in [
            f"{m['horasCaminata']} de caminata" if m.get('horasCaminata') else '',
            f"desnivel {m['desnivel']}" if m.get('desnivel') else '',
        ] if x)
        modalidades.append({
            'id': slug(key),
            'nombre': m.get('nombre') or key,
            'desc': extra,
            'duracion': m.get('duracionTexto') or (f"{m.get('duracionDias')} días" if m.get('duracionDias') else ''),
            'precios': {slug(k): int(v) for k, v in t.items() if isinstance(v, (int, float))},
            'preciosTipo': precios_por_tipo(m.get('precios')),
            'itinerario': [
                {
                    'dia': int(dia.get('dia') or i + 1),
                    'titulo': dia.get('titulo') or '',
                    'eventos': [[e.get('hora') or '', e.get('lugar') or '', e.get('descripcion') or ''] for e in dia.get('eventos') or []],
                }
                for i, dia in enumerate(m.get('itinerario') or [])
            ],
        })

    # Precio "desde": el menor de la modalidad principal
    dm = mods_src.get(default_key) if default_key else None
    _, tdef = pick_tier(dm.get('precios') if dm else d.get('precios'))
    precio = min([v for v in tdef.values() if isinstance(v, (int, float))] or [d.get('precioDesde') or 0])

    # Fechas: salidas grupales que aún no pasan; si no hay, los próximos sábados (a convenir)
    fechas, cupos = [], 12
    for m in mods_src.values():
        for f in m.get('fechasGrupales') or []:
            if f.get('fecha') and f['fecha'] >= TODAY.isoformat():
                fechas.append(f['fecha'])
                cupos = int(f.get('cupos') or cupos)
    # Sin fechas inventadas: si no hay salidas próximas, queda sin fecha (botón "Me interesa")
    fechas = sorted(set(fechas))

    dias = int((dm or {}).get('duracionDias') or 0)
    if not dias:
        mm = re.search(r'(\d+)\s*d', d.get('duracion') or '')
        dias = int(mm.group(1)) if mm else 1
    duracion = (dm or {}).get('duracionTexto') or d.get('duracion') or f'{dias} días'

    exig = d.get('exigencia')
    score = max(0, min(100, int(exig) * 10)) if isinstance(exig, (int, float)) else 50
    dificultad = 'Principiante' if score < 34 else 'Intermedio' if score < 67 else 'Exigente'

    descubiertas = discover_photos(d)
    explicitas = [d.get('imagen')] + list(d.get('fotos') or [])
    fotos = []
    for f in descubiertas + explicitas:
        if f and f not in fotos:
            fotos.append(f)
    fotos = [image_data_url(f) for f in fotos[:12]]
    fotos = [f for f in fotos if f]
    nombre = d.get('nombre') or did
    lugar = nombre.split(':')[0].strip()

    tipos = {}
    for m in mods_src.values():
        for tipo, tabla in precios_por_tipo(m.get('precios')).items():
            vals = [v for v in tabla.values() if v > 0]
            if vals:
                tipos[tipo] = min(vals + ([tipos[tipo]] if tipo in tipos else []))
    if not tipos and d.get('precioDesde'):
        tipos = {'publico': int(d['precioDesde'])}

    exp = {
        'id': f'alatorre-{did}',
        'oculta': True,
        'tiposReserva': tipos,
        'titulo': nombre,
        'destino': d.get('region') or lugar,
        'lugar': lugar,
        'destinoCoord': {'lat': dlat, 'lng': dlng},
        'elemento': (ELEMENTOS.get(did) or ['Fuego'])[0],
        'elementos': ELEMENTOS.get(did) or (['Fuego', 'Tierra'] if d.get('categoria') == 'volcanes' else ['Tierra']),
        'precioGTQ': min(tipos.values()) if tipos else (int(precio) or 100),
        'fechaSalida': fechas[0] if fechas else '',
        'seRepite': len(fechas) > 1,
        'fechasRepeticion': fechas if len(fechas) > 1 else [],
        'esMenorAUnDia': False,
        'horariosDisponibles': [],
        'duracion': duracion,
        'duracionDias': dias,
        'cuposTotales': cupos,
        'cuposDisponibles': cupos,
        'dificultad': dificultad,
        'exigencia': score,
        'edadMin': d.get('edadMinima'),
        'imagenPrincipal': fotos[0] if fotos else '',
        'galeriaImagenes': fotos[1:],
        'descripcion': d.get('descripcion') or '',
        'incluye': [str(x) for x in d.get('incluye') or []],
        'llevar': [str(x) for x in d.get('queLlevar') or []],
        'noIncluye': [str(x) for x in d.get('noIncluye') or []],
        'destacados': bloque(d, 'La experiencia'),
        'restricciones': bloque(d, 'Restricciones'),
        'cancelacion': d.get('cancelacion') or None,
        'idiomas': d.get('guiaIdiomas') or None,
        'incluyeTransporte': bool(puntos),
        'puntosSalida': puntos,
        'modalidadesDetalle': modalidades,
        'anfitrionesIds': [HOST_ID],
        'invitacionesPendientesIds': [],
        'rating': d.get('calificacion'),
        'resenas': d.get('numeroResenas') or 0,
    }
    return {k: v for k, v in exp.items() if v is not None}


src = json.load(open(SRC))
out = [convert(d) for d in src]
json.dump({
    'tipo': 'invita-experiencias',
    'origen': 'https://alatorregt.pages.dev',
    'anfitrionId': HOST_ID,
    'generado': TODAY.isoformat(),
    'experiencias': out,
}, open(OUT, 'w'), ensure_ascii=False)
for e in out:
    print(f"{e['id']:<28} Q{e['precioGTQ']:<5} fotos {1 + len(e['galeriaImagenes']) if e['imagenPrincipal'] else 0:<3} "
          f"mods {len(e['modalidadesDetalle'])} puntos {len(e['puntosSalida'])} "
          f"fechas {e['fechasRepeticion'] or ([e['fechaSalida']] if e['fechaSalida'] else 'ninguna')} "
          f"tipos {e['tiposReserva']}")
print('\n'.join(warnings) or 'sin avisos')
