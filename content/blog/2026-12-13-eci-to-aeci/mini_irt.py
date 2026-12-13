"""Fit the fictional score matrices in Figure 5. Requires Python 3 and NumPy.

Run with python3 mini_irt.py. Scores are percentages. Use np.nan for missing
cells. Estimates are for this teaching example, not published ECI or AECI values.
"""

import numpy as np


BASE = np.array([
    [62, 34, 14, np.nan, np.nan, np.nan],
    [84, 56, 28, np.nan, 8, np.nan],
    [95, 78, 50, 34, 18, 6],
    [np.nan, 91, 74, 56, 37, 14],
    [np.nan, np.nan, 98, 96, 92, 78],
])
LOWS = BASE.copy()
LOWS[:2, 3] = [1, 2]
WEAK = BASE.copy()
WEAK[:2, 2:] = np.nan
WEAK[2, 3:] = np.nan
WEAK[3, 1] = np.nan
WEAK[4, 2] = np.nan
SPLIT = WEAK.copy()
SPLIT[2, 2] = np.nan


def fit(scores):
    """Fit a 5 x 6 matrix, returning abilities, difficulties, slopes and RMSE."""
    scores = np.asarray(scores, dtype=float)
    if scores.shape != (5, 6) or np.any((scores < 0) | (scores > 100)):
        raise ValueError("Use five rows and six columns of scores between 0 and 100.")
    m, n = scores.shape
    dim = m + 2 * n
    i, j = np.where(~np.isnan(scores))
    y = scores[i, j] / 100
    graph = [set() for _ in range(m + n)]
    for row, col in zip(i, j):
        graph[row].add(m + col)
        graph[m + col].add(row)
    if not all(graph):
        raise ValueError("A row or column has no observations.")
    seen, todo = {0}, [0]
    while todo:
        new = graph[todo.pop()] - seen
        seen.update(new)
        todo.extend(new)
    if len(seen) < len(graph):
        raise ValueError("Disconnected groups.")
    if len(y) < dim - 2:
        raise ValueError(f"Only {len(y)} observations for {dim - 2} free parameters.")

    # Raw parameters are abilities, difficulties and log slopes, in that order.
    x = np.array([-1, -.5, 0, .5, 1.5, -.8, -.3, .2, .6, 1, 1.6] + [.4] * n)
    first = np.zeros(dim)
    second = np.zeros(dim)

    def predictions_and_jacobian():
        a = np.exp(x[m + n + j])
        diff = x[i] - x[m + j]
        p = 1 / (1 + np.exp(-a * diff))
        deriv = a * p * (1 - p)
        jac = np.zeros((len(y), dim))
        cells = np.arange(len(y))
        jac[cells, i] = deriv
        jac[cells, m + j] = -deriv
        jac[cells, m + n + j] = deriv * diff
        return p, jac

    # Adam on mean squared error plus quadratic penalties. The log slopes
    # shrink toward 0.4, the abilities and difficulties toward zero.
    for t in range(1, 901):
        p, jac = predictions_and_jacobian()
        grad = 2 * jac.T @ (p - y) / len(y)
        grad[:m] += .0005 * x[:m]
        grad[m:m+n] += .00025 * x[m:m+n]
        grad[m+n:] += .002 * (x[m+n:] - .4)
        first = .9 * first + .1 * grad
        second = .999 * second + .001 * grad**2
        x -= .04 * (first / (1 - .9**t)) / (np.sqrt(second / (1 - .999**t)) + 1e-8)

    gap = x[3] - x[1]
    if not np.isfinite(gap) or gap < .05:
        raise ValueError("Tied, nearly tied or reversed anchors.")
    p, jac = predictions_and_jacobian()
    if np.linalg.matrix_rank(jac, tol=1e-8) < dim - 2:
        raise ValueError("Insufficient independent observations.")
    scale = 20 / gap
    theta = 130 + scale * (x[:m] - x[1])
    b = 130 + scale * (x[m:m+n] - x[1])
    a = np.exp(x[m+n:]) / scale
    np.testing.assert_allclose(1 / (1 + np.exp(-a[j] * (theta[i] - b[j]))), p)
    return theta, b, a, np.sqrt(np.mean((p - y)**2)) * 100


if __name__ == "__main__":
    for name, data in (("Baseline", BASE), ("Early lows", LOWS),
                       ("Weak overlap", WEAK), ("Disconnected", SPLIT)):
        try:
            theta, b, a, rmse = fit(data)
        except ValueError as error:
            print(f"{name} — {error}")
            continue
        early, late = np.diff(theta[::2])
        ratio = f"{late / early:.2f}×" if early > .1 and late > 0 else "undefined"
        print(f"{name} — abilities {theta.round(1)}, RMSE {rmse:.2f} pp, ratio {ratio}")
