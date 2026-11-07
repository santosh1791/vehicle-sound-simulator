import math

# Target specifications for all models
vehicles = [
    # 2-WHEELERS
    {"id": "yamaha-r1", "name": "YZF-R1", "redline": 14200, "gears": [2.25, 1.80, 1.50, 1.30, 1.15, 1.02], "fd": 2.65, "pr": 2.15, "r": 0.32, "target_g1": 135, "target_top": 299},
    {"id": "yamaha-m1", "name": "YZR-M1 (MotoGP)", "redline": 17800, "gears": [2.35, 1.95, 1.65, 1.40, 1.22, 1.08], "fd": 2.50, "pr": 2.22, "r": 0.32, "target_g1": 165, "target_top": 358},
    {"id": "ducati-v4r", "name": "Panigale V4 R", "redline": 16500, "gears": [2.35, 1.88, 1.55, 1.32, 1.14, 1.00], "fd": 2.65, "pr": 2.28, "r": 0.32, "target_g1": 140, "target_top": 329},
    {"id": "ducati-916", "name": "916 SP", "redline": 10500, "gears": [2.45, 1.85, 1.48, 1.25, 1.08, 0.95], "fd": 2.40, "pr": 2.05, "r": 0.32, "target_g1": 105, "target_top": 270},
    {"id": "kawasaki-h2r", "name": "Ninja H2R", "redline": 14000, "gears": [2.45, 1.90, 1.55, 1.30, 1.10, 0.92], "fd": 2.55, "pr": 1.85, "r": 0.32, "target_g1": 148, "target_top": 395},
    {"id": "kawasaki-zx10rr", "name": "Ninja ZX-10RR", "redline": 14700, "gears": [2.35, 1.85, 1.52, 1.30, 1.14, 1.02], "fd": 2.70, "pr": 2.15, "r": 0.32, "target_g1": 135, "target_top": 310},
    {"id": "harley-fatboy", "name": "Fat Boy 114", "redline": 5600, "gears": [3.35, 2.30, 1.70, 1.35, 1.10, 0.90], "fd": 2.45, "pr": 1.65, "r": 0.32, "target_g1": 50, "target_top": 185},
    {"id": "honda-fireblade", "name": "CBR1000RR-R Fireblade SP", "redline": 14500, "gears": [2.15, 1.75, 1.48, 1.28, 1.12, 1.00], "fd": 2.50, "pr": 2.22, "r": 0.32, "target_g1": 147, "target_top": 315},

    # 4-WHEELERS
    {"id": "ferrari-f2004", "name": "F2004 (F1 V10)", "redline": 19000, "gears": [3.60, 2.75, 2.20, 1.80, 1.52, 1.32, 1.18], "fd": 5.50, "pr": 1.00, "r": 0.33, "target_g1": 119, "target_top": 363},
    {"id": "ferrari-458", "name": "458 Italia", "redline": 9000, "gears": [3.08, 2.19, 1.63, 1.29, 1.03, 0.84, 0.72], "fd": 4.40, "pr": 1.00, "r": 0.34, "target_g1": 85, "target_top": 363},
    {"id": "ferrari-laferrari", "name": "LaFerrari", "redline": 9250, "gears": [3.10, 2.15, 1.60, 1.26, 1.02, 0.85, 0.74], "fd": 4.20, "pr": 1.00, "r": 0.35, "target_g1": 94, "target_top": 392},
    {"id": "porsche-gt3rs", "name": "911 GT3 RS", "redline": 9000, "gears": [3.75, 2.38, 1.72, 1.34, 1.11, 0.96, 0.84], "fd": 4.40, "pr": 1.00, "r": 0.34, "target_g1": 70, "target_top": 311},
    {"id": "porsche-carreragt", "name": "Carrera GT", "redline": 8400, "gears": [3.15, 2.05, 1.52, 1.22, 1.00, 0.82], "fd": 4.20, "pr": 1.00, "r": 0.34, "target_g1": 81, "target_top": 312},
    {"id": "lambo-svj", "name": "Aventador SVJ", "redline": 8700, "gears": [3.40, 2.19, 1.60, 1.27, 1.03, 0.84, 0.71], "fd": 4.30, "pr": 1.00, "r": 0.35, "target_g1": 78, "target_top": 375},
    {"id": "dodge-hellcat", "name": "Challenger Hellcat", "redline": 6400, "gears": [4.71, 3.14, 2.10, 1.67, 1.29, 1.00, 0.84, 0.67], "fd": 3.09, "pr": 1.00, "r": 0.35, "target_g1": 58, "target_top": 408},
    {"id": "mazda-787b", "name": "787B (4-Rotor)", "redline": 9000, "gears": [2.70, 1.95, 1.50, 1.20, 0.82], "fd": 4.00, "pr": 1.00, "r": 0.33, "target_g1": 104, "target_top": 341},
]

print(f"{'NAME':<25} | {'Calc G1':<8} | {'Target G1':<10} | {'Calc Top':<9} | {'Target Top':<10}")
print("-" * 75)
for v in vehicles:
    g1_ratio = v['gears'][0] * v['fd'] * v['pr']
    top_ratio = v['gears'][-1] * v['fd'] * v['pr']
    calc_g1 = (v['redline'] * 60 * 2 * math.pi * v['r']) / (g1_ratio * 1000)
    calc_top = (v['redline'] * 60 * 2 * math.pi * v['r']) / (top_ratio * 1000)
    print(f"{v['name']:<25} | {round(calc_g1, 1):<8} | {v['target_g1']:<10} | {round(calc_top, 1):<9} | {v['target_top']:<10}")
