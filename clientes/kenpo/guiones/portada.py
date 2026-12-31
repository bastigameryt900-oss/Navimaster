"""La portada viva: la clase en las dunas sobre un cielo rojo plano, con KENPO plantado detrás de la duna.
Los cuadros vienen del reel de la academia. Se fija el horizonte, se separa a la gente del cielo y se vuelve a entintar.

  python portada.py cuadros/ letras.png salida/ [--solo N] [--desde 11 --hasta 93]
letras.png: KENPO en blanco sobre negro, 1080 x 1620."""
import argparse, glob, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_closing, binary_fill_holes, binary_opening, label

AN, AL = 1080, 1620
CRESTA = 1118                       # altura de la duna en el cuadro final
ROJO, CREMA = np.array([226, 22, 26.]), np.array([255, 240, 214.])
ARENA_LUZ, ARENA_SOMBRA = np.array([255, 158, 42.]), np.array([120, 16, 14.])


def lee(f):
    return np.asarray(Image.open(f).convert("RGB")).astype(np.float32)


def cresta(a):
    """Altura del borde de la duna a la izquierda y a la derecha."""
    w = a[..., 0] - a[..., 2]
    sal = []
    for x0 in (2, 500):
        c = w[:, x0:x0 + 36].mean(axis=1)
        k = np.where(np.convolve((c > 18).astype(float), np.ones(12) / 12, "valid") > 0.95)[0]
        sal.append(float(k[0]) if len(k) else np.nan)
    return sal


def endereza(a, izq, der):
    """Lleva la cresta a una recta fija: agranda al doble, gira por columna y sube."""
    im = Image.fromarray(a.astype(np.uint8)).resize((AN, 1920), Image.LANCZOS)
    m = (der - izq) / 500 * 1.0                      # pendiente en píxeles por píxel
    # y_origen = y + desplazamiento + m * (x - 540)
    d = 2 * (izq + (der - izq) * (270 - 20) / 500) - CRESTA
    return np.asarray(im.transform((AN, AL), Image.AFFINE, (1, 0, 0, m, 1, d - m * 540), Image.BICUBIC, fillcolor=(0, 0, 0))).astype(np.float32), d


def silueta(a):
    """Dónde empieza la arena en cada columna; nan donde la tapa alguien."""
    L, w = a.mean(axis=2), a[..., 0] - a[..., 2]
    f = slice(CRESTA - 60, CRESTA + 60); w, L = w[f], L[f]
    s = np.cumsum((w > 16).astype(np.float32), 0); m = np.zeros_like(s); m[:-14] = (s[14:] - s[:-14]) / 14
    y = np.argmax(m > 0.93, axis=0).astype(np.float32) + CRESTA - 60
    y[(m > 0.93).sum(0) == 0] = np.nan
    y[gaussian_filter((L < 62).any(0).astype(np.float32), 12) > 0.02] = np.nan
    return y


def compone(a, letras, y_perfil):
    L = a @ np.array([0.30, 0.59, 0.11], np.float32)
    calor = a[..., 0] - a[..., 2]
    yy = np.arange(AL)[:, None]
    # --- cielo: superficie suave ajustada a los píxeles claros y fríos ---
    arriba = yy < y_perfil[None, :] - 2
    cielo = arriba & (L > 88) & (calor < 6)
    xs = np.linspace(-1, 1, AN, dtype=np.float32)[None, :] * np.ones((AL, 1), np.float32); ys = np.linspace(-1, 1, AL, dtype=np.float32)[:, None] * np.ones((1, AN), np.float32)
    B = np.stack([np.ones_like(xs), xs, ys, xs * ys, xs ** 2, ys ** 2, ys ** 3, xs ** 2 * ys], -1)
    s = cielo[::6, ::6]; c, *_ = np.linalg.lstsq(B[::6, ::6][s], L[::6, ::6][s], rcond=None)
    S = np.maximum(B @ c.astype(np.float32), 60)
    oscuro = np.clip((S * 0.86 - L) / (S * 0.40), 0, 1)          # ropa y pelo
    piel = np.clip((calor - 7) / 14, 0, 1) * (L < S * 1.15)       # manos y caras
    ropa_cerca = gaussian_filter((oscuro[::4, ::4] > 0.6).astype(np.float32), 9).repeat(4, 0).repeat(4, 1)[:AL, :AN]
    piel *= np.where(yy > y_perfil[None, :] - 26, np.clip(ropa_cerca * 6 - 0.8, 0, 1), 1)     # junto a la duna, solo si hay alguien
    g = np.maximum(oscuro, piel); g[~arriba] = 0
    nucleo = binary_closing(binary_opening(g > 0.5, iterations=2), iterations=4)
    huecos, n = label(binary_fill_holes(nucleo) & ~nucleo)          # se tapan los agujeros de la ropa, no el cielo entre los brazos
    if n:
        tam = np.bincount(huecos.ravel(), minlength=n + 1).astype(np.float32)
        aire = np.bincount(huecos.ravel(), weights=(L > S * 0.80).ravel().astype(np.float32), minlength=n + 1) / np.maximum(tam, 1)
        tapar = (tam < 260) | (aire < 0.45); tapar[0] = False
        nucleo |= tapar[huecos]
    lab, n = label(nucleo)
    if n:
        tam = np.bincount(lab.ravel()); chicos = np.where(tam < 2600)[0]; nucleo[np.isin(lab, chicos)] = False
    cerca = gaussian_filter(nucleo.astype(np.float32), 5) > 0.02
    gente = np.where(nucleo, 1.0, g) * cerca
    pegado = yy > y_perfil[None, :] - 30                             # el cielo que asoma pegado a la duna no es gente
    gente *= np.where(pegado, np.maximum(np.clip((S * 0.80 - L) / (S * 0.18), 0, 1), np.clip((calor - 12) / 10, 0, 1) * np.clip(ropa_cerca * 6 - 0.8, 0, 1)), 1)
    junto = np.abs(yy - y_perfil[None, :]) < 9                        # las piernas cruzan el borde de la duna sin cortarse
    gente = np.where(junto & (yy > y_perfil[None, :] - 4), np.clip((S * 0.56 - L) / (S * 0.20), 0, 1), gente)
    gente = np.clip((gaussian_filter(gente, 1.1) - 0.30) / 0.42, 0, 1)
    # --- arena: su dibujo sobre una tinta nueva, que se apaga hacia abajo ---
    chico = np.where(L > 45, L, np.median(L[~arriba]))[::6, ::6]
    base = np.asarray(Image.fromarray(gaussian_filter(chico, (10, 15))).resize((AN, AL), Image.BICUBIC))
    rel = np.clip(L / np.maximum(base, 20), 0, 1.7)
    hondo = np.clip((yy - y_perfil[None, :]) / (AL - CRESTA), 0, 1)
    claro = np.clip((rel - 0.55) / 0.75, 0, 1) * (1 - 0.92 * hondo ** 0.72)
    arena = ARENA_SOMBRA * (1 - 0.72 * hondo[..., None]) + (ARENA_LUZ - ARENA_SOMBRA) * claro[..., None]
    oscura_en_arena = np.clip((0.62 - rel) / 0.30, 0, 1)[..., None]
    arena = arena * (1 - oscura_en_arena) + np.array([16, 6, 8.]) * oscura_en_arena
    # --- se arma ---
    grano = np.random.default_rng(3).normal(0, 1, (AL, AN)).astype(np.float32)
    fondo = ROJO + (CREMA - ROJO) * letras[..., None]
    ropa = np.clip((a - 18) * 1.12, 0, 255) * np.array([1.0, 0.94, 0.94])
    borde = np.clip((yy - y_perfil[None, :]) / 2.4 + 0.5, 0, 1)[..., None]
    sal = fondo * (1 - borde) + arena * borde
    ga = gente[..., None]
    sal = sal * (1 - ga) + ropa * ga
    sal += (gaussian_filter(grano, 0.7) * 5.0 * (0.35 + 0.65 * borde[..., 0]))[..., None]
    recorte = np.dstack([np.clip(np.where(ga > 0.5, ropa, np.where(borde > 0.02, arena, ropa)), 0, 255), np.clip(np.maximum(ga[..., 0], borde[..., 0]), 0, 1) * 255])
    return np.clip(sal, 0, 255).astype(np.uint8), recorte.astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cuadros"); ap.add_argument("letras"); ap.add_argument("salida")
    ap.add_argument("--desde", type=int, default=11); ap.add_argument("--hasta", type=int, default=93); ap.add_argument("--solo", default=""); ap.add_argument("--parte", default="0/1")
    a = ap.parse_args(); os.makedirs(a.salida, exist_ok=True)
    fs = sorted(glob.glob(os.path.join(a.cuadros, "*.png")))[a.desde:a.hasta]
    c = np.array([cresta(lee(f)) for f in fs]); t = np.arange(len(fs))
    lisas = []
    for k in (0, 1):
        ok = ~np.isnan(c[:, k])
        for _ in range(4):
            p = np.polyfit(t[ok], c[ok, k], 4); r = np.abs(np.polyval(p, t) - c[:, k]); ok = r < max(2.5, 2.2 * np.nanmedian(r))
        lisas.append(np.polyval(p, t))
    letras = np.asarray(Image.open(a.letras).convert("L")).astype(np.float32) / 255
    x = np.arange(AN)
    ys = np.array([silueta(endereza(lee(fs[i]), lisas[0][i], lisas[1][i])[0]) for i in range(0, len(fs), 5)])
    med = np.nanmedian(ys, axis=0); ok = ~np.isnan(med)
    perfil = gaussian_filter(np.interp(x, x[ok], med[ok]), 5, mode="nearest") + 1.5
    print("cresta", perfil.min().round(), perfil.max().round(), "columnas a la vista", ok.mean().round(2))
    lista = [int(v) for v in a.solo.split(",")] if a.solo else range(int(a.parte.split("/")[0]), len(fs), int(a.parte.split("/")[1]))
    for i in lista:
        q, _ = endereza(lee(fs[i]), lisas[0][i], lisas[1][i])
        im, rec = compone(q, letras, perfil.astype(np.float32))
        Image.fromarray(im).save(os.path.join(a.salida, f"{i:03d}.png"), compress_level=1)
        if i == 0: Image.fromarray(rec, "RGBA").save(os.path.join(a.salida, "recorte.png"))
    print(len(fs), "cuadros; hechos", len(list(lista)))


if __name__ == "__main__":
    main()
