"""Texturas del puente colgante, hechas con números: 6 tablas viejas (anillos, nudos, grietas, clavos), sillares de torre y cuerda trenzada.
Cada una sale en dos imágenes: color, y relieve (x e y de la normal + hueco). Uso: python3 fabricas/objetos/texturas_puente.py [carpeta]
Solo necesita numpy y ffmpeg. Con la misma semilla sale siempre lo mismo."""
import subprocess, sys
from pathlib import Path
import numpy as np
R = np.random.default_rng(1000)
def campo(h, w, ax=1., ay=1., beta=1.6, corte=0.):
    """Ruido que encaja consigo mismo. ax, ay: cuánto se estira en cada sentido. Media 0, desviación 1."""
    fy, fx = np.meshgrid(np.fft.fftfreq(h) * h * ay, np.fft.rfftfreq(w) * w * ax, indexing='ij'); f = np.hypot(fx, fy); f[0, 0] = 1
    k = f ** -beta * (f > corte); k[0, 0] = 0; z = np.fft.irfft2(np.fft.rfft2(R.normal(size=(h, w))) * k, s=(h, w)); return (z - z.mean()) / z.std()
def linea(n, beta=1.5): z = np.fft.irfft(np.fft.rfft(R.normal(size=n)) * np.r_[0, np.arange(1, n // 2 + 1.) ** -beta], n); return z / z.std()
def borroso(a, s):
    fy, fx = np.meshgrid(np.fft.fftfreq(a.shape[0]), np.fft.rfftfreq(a.shape[1]), indexing='ij'); return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), s=a.shape)
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mez(a, b, k): k = np.asarray(k)[..., None]; return np.asarray(a) * (1 - k) + np.asarray(b) * k
def relieve(alt, px, hueco):
    """alt en metros, px metros por punto."""
    gy, gx = np.gradient(alt, px); n = np.sqrt(1 + gx ** 2 + gy ** 2); return np.stack([-gx / n * .5 + .5, gy / n * .5 + .5, np.clip(hueco, 0, 1)], -1)
def guarda(f, a):
    h, w, _ = a.shape; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-i', '-', '-pix_fmt', 'yuvj444p', '-q:v', '2', '-bitexact', str(f)], input=(np.clip(a, 0, 1) * 255 + .5).astype(np.uint8).tobytes(), check=True)

W, H, LARGO = 2048, 336, 2.0; PX = LARGO / W
def tabla(i):
    x, y = np.meshgrid((np.arange(W) + .5) * PX - 1, (np.arange(H) + .5) * PX - H * PX / 2); ond = campo(H, W, 5., 1., 1.9)
    hondo = .05 + .05 * R.random() + .045 * linea(W, 1.9)[None] * .35 + R.uniform(-.03, .03) * x; y0 = R.uniform(-.09, .09); yy = y - y0 + .007 * ond; r = np.hypot(yy, hondo); oscuro = np.zeros_like(x); nudo = np.zeros_like(x)
    for _ in range([2, 1, 0, 2, 1, 3][i]):
        kx, ky, a = R.uniform(-.75, .75), R.uniform(-.11, .11), R.uniform(.010, .020); d = np.hypot((x - kx) / 1.5, y - ky) * (1 + .08 * ond); r += .030 * np.exp(-(np.hypot((x - kx) / 2.8, y - ky) / (a * 2.3)) ** 2); nudo = np.maximum(nudo, paso(a * 1.15, a * .8, d)); oscuro += .8 * paso(a * .35, 0, np.abs(d - a)) + .5 * nudo * (.5 + .5 * np.sin(d / a * 19))
    fase = r * R.uniform(85, 120) + .12 * campo(H, W, 9., 1., 1.5); an = fase % 1.; tarde = paso(.30, .86, an) * paso(1., .93, an); fibra = campo(H, W, 90., 1., .75); fina = campo(H, W, 160., 1., .25); mancha = campo(H, W, 2.5, 1., 1.7)
    grieta = np.zeros_like(x); borde = np.zeros_like(x)
    for k in range([4, 6, 3, 5, 7, 4][i]):   # grietas que siguen la veta, muchas salen de las puntas
        punta = k < 3; L = R.uniform(.15, .55); s = R.choice([-1, 1]); cx = s * (1 - L * .5) if punta else R.uniform(-.6, .6); u = (x - cx) / (L * .5 + .02 * punta); c = R.uniform(-.13, .13) + .006 * linea(W, 1.7)[None] + .007 * ond * .6
        an_ = (R.uniform(.0016, .0042) * (np.clip(1 - np.abs(u), 0, 1) ** .6 if not punta else np.clip((1 + s * u) / 2, 0, 1) ** .8 * (np.abs(u) < 1.1))) * (1 + .25 * linea(W, .9)[None]); d = np.abs(y - c); fin = paso(.0002, .0013, an_); grieta = np.maximum(grieta, paso(an_ + .0008, an_ * .35, d) * fin); borde = np.maximum(borde, paso(an_ + .010, an_, d) * fin)
    lim = np.minimum(H * PX / 2 - np.abs(y), 1 - np.abs(x)) + .004 * campo(H, W, 3., 1., 1.2); gasto = paso(.016, .0, lim); clavo = np.zeros_like(x); cab = np.zeros_like(x); oxido = np.zeros_like(x); golpe = np.zeros_like(x)
    for sx in (-1, 1):
        for sy in (-1, 1):
            if R.random() < .1: continue   # falta alguno: queda el agujero
            cx, cy = sx * (.875 + R.uniform(-.012, .012)), sy * (.085 + R.uniform(-.014, .014)); d = np.hypot(x - cx, y - cy); rr = .0105; clavo = np.maximum(clavo, paso(rr + .0008, rr - .0008, d)); cab += .0032 * np.sqrt(np.clip(1 - (d / (rr * 1.15)) ** 2, 0, 1)); golpe += np.exp(-(d / .021) ** 2)
            oxido += np.exp(-(np.abs(y - cy) / (.010 + .05 * np.abs(x - cx))) ** 2) * np.exp(-np.abs(x - cx) / R.uniform(.03, .09)) * (d > rr * .8)
    marcas = sum(paso(.0016, 0, np.abs((x - R.uniform(-.9, .9)) * np.cos(a) + (y - R.uniform(-.1, .1)) * np.sin(a))) * paso(.07, .03, np.hypot(x - R.uniform(-.9, .9), y)) for a in R.uniform(-.6, .6, 5))
    alt = .0011 * tarde + .00033 * fibra + .00014 * fina + .0006 * mancha - .012 * grieta - .0022 * borde * .5 - .006 * gasto ** 2 - .0018 * golpe - .0008 * np.clip(marcas, 0, 1) + .0010 * nudo; alt = alt * (1 - clavo) + (cab - .0008) * clavo
    hue = np.clip(1 + (alt - borroso(alt, 7)) * 240, .25, 1.15) * (1 - .92 * grieta) * (1 - .30 * gasto)
    tono = [(.50, .315, .185), (.44, .285, .175), (.56, .36, .21), (.47, .28, .155), (.41, .285, .195), (.53, .33, .185)][i]; c = mez(np.array(tono) * 1.12, np.array(tono) * (.50, .44, .40), .78 * tarde); c = c * (1 + .13 * fibra + .07 * fina + .09 * mancha)[..., None]
    c = mez(c, (.60, .53, .44), np.clip(.13 + .15 * campo(H, W, 6., 1., 1.5) + .22 * gasto, 0, .5)); c = mez(c, (.16, .085, .045), np.clip(oscuro * .8, 0, .9)); c = mez(c, (.30, .125, .045), np.clip(oxido * .85, 0, .8)); c = mez(c, (.035, .024, .018), grieta * .95); c = mez(c, c * .55, borde * .45); c = mez(c, c * .6, np.clip(marcas, 0, 1) * .5)
    hierro = (.20, .165, .145) * (1 + .16 * campo(H, W, 1., 1., 1.))[..., None]; c = mez(c, hierro, clavo); c *= np.clip(.45 + .6 * hue, 0, 1.1)[..., None]
    return c, relieve(alt, PX, np.clip(hue, 0, 1))
def piedra(n=1024, lado=4.):
    px = lado / n; x, y = np.meshgrid((np.arange(n) + .5) * px, (np.arange(n) + .5) * px); bx, by = .006 * campo(n, n, 1, 1, 1.5), .006 * campo(n, n, 1, 1, 1.5); hs = np.array([.62, .74, .56, .70, .66, .72]); hs *= lado / hs.sum(); d = np.full_like(x, 9.); tono = np.zeros_like(x); incl = np.zeros_like(x); y0 = 0
    for k, h in enumerate(hs):
        ws = R.uniform(.75, 1.45, 4 if k % 2 else 3); ws *= lado / ws.sum(); x0 = R.uniform(0, 1)
        for w in ws:
            u = (x + bx - x0) % lado; v = (y + by - y0 + lado / 2) % lado - lado / 2; dentro = (u < w) & (v >= 0) & (v < h); e = np.minimum(np.minimum(u, w - u), np.minimum(v, h - v)); d = np.where(dentro, e, d); tono = np.where(dentro, R.uniform(-1, 1), tono); gx, gy = R.uniform(-.012, .012, 2); incl = np.where(dentro, gx * (u / w - .5) + gy * (v / h - .5), incl); x0 += w
        y0 += h
    d = np.where(d > 5, 0, d); g, f, m = campo(n, n, 1, 1, 1.5), campo(n, n, 1, 1, .8), campo(n, n, .6, 1.8, 1.6); esq = paso(0, .045, d + .006 * g); pico = paso(1.1, 2.2, campo(n, n, 1, 1, .9)) * paso(.03, .07, d); llaga = paso(.014, .004, d); raja = paso(.035, .0, np.abs(campo(n, n, 1, 1, 1.9))) * paso(.4, 1.1, campo(n, n, 1, 1, 1.9))
    alt = .030 * esq + incl + .0055 * g * esq + .0016 * f - .010 * pico - .012 * raja * esq; hue = np.clip(1 + (alt - borroso(alt, 9)) * 26, .2, 1.1) * (1 - .55 * llaga) * (1 - .5 * raja)
    c = np.array([.50, .455, .395]) * (1 + .17 * tono + .10 * g + .06 * f)[..., None]; c = mez(c, (.36, .345, .33), paso(.2, 1.6, m) * .55); c = mez(c, (.62, .55, .44), paso(.5, 1.8, campo(n, n, 1, 1, 1.5)) * .4); c = mez(c, (.25, .27, .15), paso(.5, 1.5, campo(n, n, 1, 1, 1.3) + .8 * paso(.10, .0, d)) * .55); c = mez(c, (.20, .18, .155), llaga * .8); c *= np.clip(.35 + .7 * hue, 0, 1.1)[..., None]; return c, relieve(alt, px, np.clip(hue, 0, 1))
def cuerda(n=256):
    u, v = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); f = (u * 3 + v * 4) % 1; s = np.sin(np.pi * f); q = campo(n, n, 1, 1, .6); h = np.sin(2 * np.pi * (u * 21 - v * 38) + 1.2 * campo(n, n, 1, 1, 1.5)) * .5 + .5; alt = .0085 * np.sqrt(s) + .0011 * h * s + .0006 * q; hue = np.clip(.25 + 1.0 * s ** .6, 0, 1)
    c = mez((.34, .24, .135), (.66, .52, .33), np.clip(.25 + .5 * s + .28 * (h - .5) + .10 * q, 0, 1)); return c * (.35 + .65 * hue)[..., None], relieve(alt, .16 / n, hue)
if __name__ == '__main__':
    sal = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parents[2] / 'biblioteca/texturas/puente'); sal.mkdir(parents=True, exist_ok=True)
    for n, (c, r) in {'tablas': [np.concatenate(z) for z in zip(*(tabla(i) for i in range(6)))], 'piedra': piedra(), 'cuerda': cuerda()}.items(): guarda(sal / f'{n}-color.jpg', c); guarda(sal / f'{n}-relieve.jpg', r); print(n, c.shape)
