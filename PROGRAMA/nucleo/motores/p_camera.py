"""Câmera de uma foto: onde estava, para onde olhava e o zoom. Eixos da peça: X direita, Y cima, Z para quem olha."""
import math
import numpy as np
def rot(r):
    t = float(np.linalg.norm(r))
    if t < 1e-12: return np.eye(3)
    k = np.asarray(r) / t; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def vetor(R):
    c = min(1, max(-1, (np.trace(R) - 1) / 2)); t = math.acos(c); a = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if t < 1e-9: return a / 2
    if math.pi - t < 1e-4: M = (R + np.eye(3)) / 2; i = int(np.argmax(np.diag(M))); v = M[i] / math.sqrt(max(M[i, i], 1e-12)); return v * t
    return a * t / (2 * math.sin(t))
def giro(gy, gx): a, b = math.radians(gy), math.radians(gx); return np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]) @ np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
def projeta(R, t, f, cx, cy, P): q = P @ R.T + t; d = np.maximum(-q[:, 2], 1e-6); return np.stack([cx + f * q[:, 0] / d, cy - f * q[:, 1] / d], 1), d
def achar(P, uv, W, H, foco=None):
    """P (n,3) na peça, uv (n,2) na foto. Levenberg-Marquardt com 26 partidas."""
    P, uv = np.asarray(P, float), np.asarray(uv, float); cx, cy = W / 2, H / 2; o = P.mean(0); Q = P - o; tam = np.sqrt((Q ** 2).sum(1).mean()); L = max(W, H); cen = uv.mean(0); esp = np.sqrt(((uv - cen) ** 2).sum(1).mean()); mel = None
    def res(x):
        f = foco or math.exp(x[6]); q, d = projeta(rot(x[:3]), x[3:6] * tam, f, cx, cy, Q); return (q - uv).ravel() / L * 100
    def lm(x, it):
        r = res(x); c = r @ r; lam = 1e-2
        for _ in range(it):
            J = np.stack([(res(x + h) - r) / 1e-6 for h in np.eye(len(x)) * 1e-6], 1); A = J.T @ J; g = J.T @ r; ant = c
            for _ in range(8):
                try: y = x - np.linalg.solve(A + lam * np.diag(np.diag(A) + 1e-9), g)
                except np.linalg.LinAlgError: lam *= 8; continue
                s = res(y); k = s @ s
                if k < c: x, r, c = y, s, k; lam = max(lam / 5, 1e-12); break
                lam *= 4
            if ant - c <= 1e-14 * (1 + ant): break
        return x, c
    can = []
    for gy in range(0, 360, 45):
        for gx in (-60, -15, 15, 60):
            f = foco or 1.6 * L; z = f * tam / max(esp, 1e-6) / tam * .85; x = np.r_[vetor(giro(gy, gx)), (cen[0] - cx) / f * z, -(cen[1] - cy) / f * z, -z]; x = x if foco else np.r_[x, math.log(f)]; can.append(lm(x, 12))
    can.sort(key=lambda k: k[1]); mel = min((lm(x, 120) for x, _ in can[:4]), key=lambda k: k[1]); x = mel[0]; R = rot(x[:3]); f = foco or math.exp(x[6]); t = x[3:6] * tam - R @ o
    uv2, _ = projeta(R, t, f, cx, cy, P); return R, t, f, np.hypot(*(uv2 - uv).T)
