"""La voz de un video: lee su guion y dice cuándo suena cada palabra.

    MODELOS=carpeta python voz.py data/guion-proceso.json salida/     deja salida/voz.wav y salida/tiempos.json

El guion trae una sola voz («voz») o varias («voces»), y en ese caso cada escena dice cuál habla.
Donde dice {bots-1} va el precio de esa opción en data/catalogo.json: se dice en palabras y se ve en cifras.

Las frases ya dichas quedan guardadas en salida/frases: al cambiar el texto solo se graban las nuevas.

Funciona sin internet. En MODELOS van, descomprimidos, dos modelos abiertos que publica
https://github.com/k2-fsa/sherpa-onnx/releases: la voz (sherpa-onnx-supertonic-3-tts-int8,
etiqueta tts-models) y el oído (sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8, etiqueta
asr-models). El oído escucha cada toma: elige la que se entiende mejor y ubica cada palabra.

Necesita: pip install sherpa-onnx numpy scipy soundfile
"""

import difflib
import hashlib
import json
import os
import re
import sys
import unicodedata
from functools import cache
from pathlib import Path

import numpy as np
import sherpa_onnx as s
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

RAIZ = Path(__file__).resolve().parents[2]
GUION = json.loads(Path(sys.argv[1]).read_text())
MODELOS = Path(os.environ["MODELOS"])
SR = 48000
CPS = 30  # cuadros por segundo del video
RITMO = {"pulso": 16, "calce": 2, "antes": 13, "despues": 12, "cola": 64, "pausa": 0.3, **GUION.get("ritmo", {})}
PULSO = RITMO["pulso"]  # cuadros: con 16 son 112,5 pulsos por minuto, como la música
TOMAS = int(os.environ.get("TOMAS", 3))
PAUSA = RITMO["pausa"]  # segundos entre una frase y otra
ANTES, DESPUES = RITMO["antes"], RITMO["despues"]  # cuadros de aire al entrar y al salir de una escena
COLA = RITMO["cola"]  # un compás más al final: el golpe de cierre, sin voz


def modelo(nombre):
    return next(MODELOS.glob(f"**/{nombre}")).parent


@cache
def boca():
    v = modelo("vocoder.int8.onnx")
    return s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=3, supertonic=s.OfflineTtsSupertonicModelConfig(
        duration_predictor=f"{v}/duration_predictor.int8.onnx", text_encoder=f"{v}/text_encoder.int8.onnx",
        vector_estimator=f"{v}/vector_estimator.int8.onnx", vocoder=f"{v}/vocoder.int8.onnx",
        tts_json=f"{v}/tts.json", unicode_indexer=f"{v}/unicode_indexer.bin", voice_style=f"{v}/voice.bin"))))


@cache
def oido():
    o = modelo("joiner.int8.onnx")
    return s.OfflineRecognizer.from_transducer(encoder=f"{o}/encoder.int8.onnx", decoder=f"{o}/decoder.int8.onnx", joiner=f"{o}/joiner.int8.onnx",
                                               tokens=f"{o}/tokens.txt", num_threads=3, model_type="nemo_transducer")


CIFRAS = {n: str(i) for i, n in enumerate("cero uno dos tres cuatro cinco seis siete ocho nueve diez".split())}
HASTA_29 = "cero un dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiún veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split()
DECENAS = "treinta cuarenta cincuenta sesenta setenta ochenta noventa".split()
CIENTOS = "ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split()


def en_palabras(precio):
    """17000 → «diecisiete mil». Los precios del estudio van de mil en mil."""
    n, resto = divmod(precio, 1000)
    if resto or not 0 < n < 1000:
        raise SystemExit(f"No sé decir {precio}: tiene que ser un número redondo de miles, menor que un millón.")
    if n == 1:
        return "mil"
    dicho = ["cien"] if n == 100 else [CIENTOS[n // 100 - 1]] * (n > 100)
    n %= 100
    if n >= 30:
        dicho += [DECENAS[n // 10 - 3]] + ["y", HASTA_29[n % 10]] * (n % 10 > 0)
    elif n:
        dicho.append(HASTA_29[n])
    return " ".join(dicho) + " mil"


MILES = {f"{i}000": en_palabras(i * 1000).split() for i in range(2, 1000)}
PRECIOS = {o["id"]: o["precio"] for x in json.loads((RAIZ / "data/catalogo.json").read_text())["servicios"] for o in x["opciones"]}


def con_precios(texto):
    return re.sub(r"\{([\w-]+)\}", lambda m: f"[{en_palabras(PRECIOS[m[1]])}|${PRECIOS[m[1]]:,}]".replace(",", "."), texto)


def pelar(palabra):
    """'¿Partimos?' → 'partimos', para comparar lo escrito con lo oído (que anota «uno» como 1)."""
    t = unicodedata.normalize("NFD", palabra.lower().replace("ñ", "~"))
    t = re.sub(r"[^a-z0-9~]", "", "".join(c for c in t if not unicodedata.combining(c)))
    return CIFRAS.get(t, t)


def como_suena(texto):
    """La voz pronuncia la z y la c como en España: se le escribe con s, como se habla en Chile."""
    texto = re.sub(r"(?i)(?<=x)c(?=[eiéí])", "", texto)
    texto = re.sub(r"(?i)sc(?=[eiéí])", "s", texto)
    return re.sub(r"c(?=[eiéí])|z", "s", re.sub(r"C(?=[eiéíEIÉÍ])|Z", "S", texto))


def recortar(x, sr):
    """Quita el silencio de las puntas."""
    n = int(0.01 * sr)
    e = np.sqrt(np.convolve(x**2, np.ones(n) / n, "same"))
    hay = np.flatnonzero(e > e.max() * 0.012)
    return x[max(0, hay[0] - int(0.03 * sr)) : hay[-1] + int(0.09 * sr)]


def escuchar(x, sr):
    """Lo que se entiende, palabra por palabra: [(texto pelado, desde, hasta)] en segundos."""
    margen = 0.4  # Sin un poco de silencio alrededor, se come la primera palabra.
    silencio = np.zeros(int(margen * 16000))
    t = oido().create_stream()
    t.accept_waveform(16000, np.concatenate([silencio, resample_poly(x, 16000, sr), silencio]).astype(np.float32))
    oido().decode_stream(t)
    oidas, aparte = [], True
    fichas = [(f.replace("▁", " "), c - margen) for f, c in zip(t.result.tokens, t.result.timestamps)]
    for i, (ficha, cuando) in enumerate(fichas):
        # Una dirección la anota «aurorastudios.shop», pero ese punto se dijo: son tres palabras.
        punto = ficha == "." and i + 1 < len(fichas) and fichas[i + 1][0][:1].isalpha()
        if aparte or punto or ficha.startswith(" "):
            oidas.append(["punto" if punto else ficha.strip(), cuando, cuando])
        else:
            oidas[-1][0] += ficha
        oidas[-1][2] = cuando + 0.08
        aparte = punto
    # «70.000» son dos palabras dichas, y «35.000», cuatro.
    sueltas = [(q, a + (b - a) * i / len(dichas), a + (b - a) * (i + 1) / len(dichas)) for p, a, b in oidas for dichas in [MILES.get(pelar(p), [p])] for i, q in enumerate(dichas)]
    return [(pelar(p), a, b) for p, a, b in sueltas if pelar(p)]


def parecido(texto, oidas):
    """De 0 a 1, cuánto de lo escrito se oyó."""
    return difflib.SequenceMatcher(None, [pelar(p) for p in texto.split()], [p for p, _, _ in oidas], autojunk=False).ratio()


def ubicar(palabras, oidas, dura):
    """Le pone hora a cada palabra escrita. Las que el oído escribió distinto se reparten en su hueco."""
    escritas = [pelar(p) for p in palabras]
    horas = [None] * len(palabras)
    for i, j, n in difflib.SequenceMatcher(None, escritas, [p for p, _, _ in oidas], autojunk=False).get_matching_blocks():
        for k in range(n):
            horas[i + k] = oidas[j + k][1]
    i = 0
    while i < len(horas):
        if horas[i] is not None:
            i += 1
            continue
        j = i
        while j < len(horas) and horas[j] is None:
            j += 1
        a = horas[i - 1] if i else 0.0
        b = horas[j] if j < len(horas) else dura
        # Dentro del hueco, cada palabra ocupa según su largo.
        pesos = np.array([len(escritas[k]) + 1 for k in range(max(0, i - 1), j)], float)
        corte = a + (b - a) * np.cumsum(pesos)[:-1] / pesos.sum() if i else (b * np.cumsum(np.r_[0, pesos])[:-1] / pesos.sum())
        for k in range(i, j):
            horas[k] = float(corte[k - i])
        i = j
    return horas


def afinar(horas, x, sr):
    """El oído adelanta las palabras que siguen a una pausa: su hora es cuando de verdad vuelve a sonar."""
    n = int(0.01 * sr)
    e = np.sqrt(np.add.reduceat(x**2, np.arange(0, len(x) - n, n)) / n)
    calla = e < np.percentile(e, 90) * 0.07
    pausas, i = [], 0
    while i < len(calla):
        j = i
        while j < len(calla) and calla[j]:
            j += 1
        if j - i >= 6 or (i == 0 and j):
            pausas.append((i * 0.01, j * 0.01))
        i = max(j, i + 1)
    afinadas = []
    for k, h in enumerate(horas):
        # La pausa más cercana que termina justo después (o apenas antes) de donde la oyó.
        fines = [b for a, b in pausas if a - 0.06 <= h <= b + 0.05 and (k + 1 == len(horas) or b < horas[k + 1] - 0.05) and b not in afinadas]
        afinadas.append(fines[0] if fines else max(h, afinadas[-1] + 0.07 if afinadas else 0.0))
    return afinadas


def grabar(texto, se_dice, voz):
    """La mejor de varias tomas de una frase: (cuánto se entiende, sonido, frecuencia, lo que se oye)."""
    guardada = FRASES / (hashlib.sha1(json.dumps([se_dice, voz]).encode()).hexdigest()[:16] + ".npz")
    if guardada.exists():
        g = np.load(guardada)
        return float(g["igual"]), g["x"], int(g["sr"]), json.loads(str(g["oidas"]))
    mejor = None
    for _ in range(TOMAS):
        g = s.GenerationConfig()
        g.sid, g.num_steps, g.speed, g.extra = voz["quien"], 14, voz["ritmo"], {"lang": "es"}
        a = boca().generate(como_suena(se_dice), g)
        x = recortar(np.array(a.samples), a.sample_rate)
        oidas = escuchar(x, a.sample_rate)
        igual = max(parecido(texto, oidas), parecido(se_dice, oidas))
        if mejor is None or igual > mejor[0]:
            mejor = (igual, x, a.sample_rate, oidas)
        if igual == 1:
            break
    np.savez(guardada, igual=mejor[0], x=mejor[1].astype(np.float32), sr=mejor[2], oidas=json.dumps(mejor[3]))
    return mejor


def decir(texto, se_dice, voz):
    """Una frase y la hora de cada una de sus palabras escritas."""
    if len(texto.split()) != len(se_dice.split()):
        raise SystemExit(f"En «se_lee», cada cambio tiene que conservar el número de palabras: {texto}")
    igual, x, sr, oidas = grabar(texto, se_dice, voz)
    aviso = "" if igual > 0.97 else "   ← se oye: " + " ".join(p for p, _, _ in oidas)
    print(f"  {igual:4.0%}  {len(x) / sr:4.1f} s  {texto}{aviso}", flush=True)
    # «V Región» se lee «Quinta Región», y el oído puede anotarlo de cualquiera de las dos formas.
    como = max((se_dice, texto), key=lambda t: parecido(t, oidas))
    horas = afinar(ubicar(como.split(), oidas, len(x) / sr), x, sr)
    return resample_poly(x, SR, sr), list(zip(texto.split(), horas))


def compas(cuadros):
    """El siguiente cuadro que cae en pulso (o en pulso par, si «calce» es 2): así cada escena entra a tiempo con la música."""
    paso = RITMO["calce"] * PULSO
    return -(-cuadros // paso) * paso


MUNDOS = ["azul", "amarillo", "rojo", "verde", "naranja", "celeste"]
for e in GUION["escenas"]:
    e["dice"] = con_precios(e["dice"])
    if e.get("mundo") not in MUNDOS:
        sys.exit(f"«{e['capitulo']}»: el mundo tiene que ser uno de estos colores: {', '.join(MUNDOS)}.")
    if not re.search(r"\[[^\]]*\w[^\]]*\]", e["dice"]):
        sys.exit(f"«{e['capitulo']}»: falta marcar entre [corchetes] lo que se dibuja.")

salida = Path(sys.argv[2])
FRASES = salida / "frases"
FRASES.mkdir(parents=True, exist_ok=True)

pistas, escenas, n0 = [], [], 0
for e in GUION["escenas"]:
    print(e["capitulo"], flush=True)
    limpio = re.sub(r"\|[^\]]*\]|[\[\]]", "", e["dice"])
    # Las marcas [así] son lo que aparece en pantalla justo cuando se dice; con [dicho|escrito] se muestra otra cosa.
    marcas, k = [], 0
    for trozo in re.split(r"(\[[^\]]+\])", e["dice"]):
        dicho, _, escrito = trozo.strip("[]").partition("|")
        n = len(re.findall(r"\S*\w\S*", dicho))
        if trozo.startswith("["):
            marcas.append((k, n, re.sub(r"^[\s.,;:]+|[\s.,;:]+$", "", escrito or dicho)))
        k += n
    en = e.get("antes", ANTES) / CPS  # Una escena puede pedir más aire al entrar.
    palabras = []
    for frase in re.split(r"(?<=[.?!])\s+", limpio):
        se_dice = frase
        for escrito, leido in GUION["se_lee"].items():
            se_dice = se_dice.replace(escrito, leido)
        x, dichas = decir(frase, se_dice, GUION["voces"][e["voz"]] if "voces" in GUION else GUION["voz"])
        if "voces" in GUION:  # Dos personas que se turnan tienen que sonar igual de fuerte.
            fuerte = x[np.abs(x) > 0.1 * np.abs(x).max()]
            x = x * 0.12 / np.sqrt((fuerte**2).mean())
        if "reparte" in e:  # Una lista dicha de corrido: cada parte marcada se corre a su propio sitio, cada tantos cuadros.
            cortes = [0, *(int(max(0, dichas[k][1] - 0.04) * SR) for k, _, _ in marcas[1:]), len(x)]
            corre = [j * e["reparte"] / CPS - a / SR for j, a in enumerate(cortes[:-1])]
            for (a, b), c in zip(zip(cortes, cortes[1:]), corre):
                trozo, m = x[a:b].copy(), int(0.012 * SR)
                trozo[:m] *= np.linspace(0, 1, m)
                trozo[-m:] *= np.linspace(1, 0, m)
                pistas.append((n0 / CPS + en + c + a / SR, trozo))
            dichas = [(p, h + next(c for (k, _, _), c in zip(marcas[::-1], corre[::-1]) if i >= k or k == marcas[0][0])) for i, (p, h) in enumerate(dichas)]
            x = x[: int((corre[-1] + len(x) / SR) * SR)] if corre[-1] <= 0 else np.pad(x, (0, int(corre[-1] * SR)))
        else:
            pistas.append((n0 / CPS + en, x))
        palabras += [{"t": p, "en": round((n0 / CPS + en + h) * CPS, 2), "frase": len(pistas) - 1} for p, h in dichas]
        en += len(x) / SR
        fin = en
        en += PAUSA
    dura = compas(max(round(fin * CPS) + DESPUES, e.get("minimo", 0))) + (COLA if e is GUION["escenas"][-1] else 0)
    escenas.append({**{c: e[c] for c in e if c != "dice"}, "desde": n0, "dura": dura, "calla": round((n0 / CPS + fin) * CPS, 2), "palabras": palabras,
                    "marcas": [{"t": t, "en": palabras[k]["en"], "palabra": k, "cuantas": n} for k, n, t in marcas]})
    n0 += dura

N = n0 * SR // CPS
voz = np.zeros(N)
for en, x in pistas:
    i = int(en * SR)
    voz[i : i + len(x)] += x[: N - i]
# Sin retumbe, con algo de presencia para el parlante de un celular y los golpes más fuertes contenidos.
voz = sosfilt(butter(2, 75, "high", fs=SR, output="sos"), voz)
voz = voz + 0.22 * sosfilt(butter(1, [2600, 6500], "band", fs=SR, output="sos"), voz)
ataque, suelta = np.exp(-1 / (0.004 * SR)), np.exp(-1 / (0.13 * SR))
paso = 48
nivel = np.sqrt(np.add.reduceat(voz**2, np.arange(0, N, paso)) / paso)
env, e1 = np.zeros(len(nivel)), 0.0
for i, x in enumerate(nivel):
    c = (ataque if x > e1 else suelta) ** paso
    e1 = c * e1 + (1 - c) * x
    env[i] = e1
umbral = np.percentile(env[env > env.max() * 0.05], 55)
gana = np.minimum(1, (np.maximum(env, 1e-6) / umbral) ** -0.45)
voz *= np.interp(np.arange(N), np.arange(len(gana)) * paso, gana)
voz *= 0.82 / np.abs(voz).max()

# Cuánto suena la voz en cada cuadro (0 a 1): es lo que mueve a la grada.
cuadros = np.sqrt(np.add.reduceat(voz**2, np.arange(n0) * (SR // CPS)) / (SR // CPS))
fuerza = np.clip(cuadros / np.percentile(cuadros[cuadros > 0.01], 92), 0, 1) ** 0.8

sf.write(salida / "voz.wav", voz.astype(np.float32), SR)
(salida / "tiempos.json").write_text(json.dumps({"cuadros": n0, "remate": n0 - COLA, "musica": GUION.get("musica", {}), "escenas": escenas, "fuerza": [round(float(f), 3) for f in fuerza]}, ensure_ascii=False))
print(f"voz: {n0 / CPS:.1f} s")
