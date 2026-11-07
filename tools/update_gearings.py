import re

def update_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()

    # Yamaha R1
    content = re.sub(
        r'(id:\s*"yamaha-r1".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[2.25, 1.80, 1.50, 1.30, 1.15, 1.02]\2 2.65\3 2.15,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Yamaha M1
    content = re.sub(
        r'(id:\s*"yamaha-m1".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[2.35, 1.95, 1.65, 1.40, 1.22, 1.08]\2 2.50\3 2.22,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Ducati V4R
    content = re.sub(
        r'(id:\s*"ducati-v4r".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[2.35, 1.88, 1.55, 1.32, 1.14, 1.00]\2 2.65\3 2.28,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Ducati 916
    content = re.sub(
        r'(id:\s*"ducati-916".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[2.45, 1.85, 1.48, 1.25, 1.08, 0.95]\2 2.40\3 2.05,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Kawasaki H2R
    content = re.sub(
        r'(id:\s*"kawasaki-h2r".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[2.45, 1.90, 1.55, 1.30, 1.10, 0.92]\2 2.55\3 1.85,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Kawasaki ZX-10RR
    content = re.sub(
        r'(id:\s*"kawasaki-zx10rr".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[2.35, 1.85, 1.52, 1.30, 1.14, 1.02]\2 2.70\3 2.15,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Harley Fat Boy
    content = re.sub(
        r'(id:\s*"harley-fatboy".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[3.35, 2.30, 1.70, 1.35, 1.10, 0.90]\2 2.45\3 1.65,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Honda Activa
    content = re.sub(
        r'(id:\s*"honda-activa".*?finalDrive:\s*)[\d\.]+',
        r'\1 3.2,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.25',
        content, flags=re.DOTALL
    )

    # Honda Fireblade
    content = re.sub(
        r'(id:\s*"honda-fireblade".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+(.*?primaryReduction:\s*)[\d\.]+',
        r'\1[2.15, 1.75, 1.48, 1.28, 1.12, 1.00]\2 2.50\3 2.22,\n            wheelRadiusM: 0.32',
        content, flags=re.DOTALL
    )

    # Ferrari F2004
    content = re.sub(
        r'(id:\s*"ferrari-f2004".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[3.60, 2.75, 2.20, 1.80, 1.52, 1.32, 1.18]\2 5.50,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.33',
        content, flags=re.DOTALL
    )

    # Ferrari 458
    content = re.sub(
        r'(id:\s*"ferrari-458".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[3.08, 2.19, 1.63, 1.29, 1.03, 0.84, 0.72]\2 4.40,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.34',
        content, flags=re.DOTALL
    )

    # Ferrari LaFerrari
    content = re.sub(
        r'(id:\s*"ferrari-laferrari".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[3.10, 2.15, 1.60, 1.26, 1.02, 0.85, 0.74]\2 4.20,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.35',
        content, flags=re.DOTALL
    )

    # Porsche GT3RS
    content = re.sub(
        r'(id:\s*"porsche-gt3rs".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[3.75, 2.38, 1.72, 1.34, 1.11, 0.96, 0.84]\2 4.40,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.34',
        content, flags=re.DOTALL
    )

    # Porsche Carrera GT
    content = re.sub(
        r'(id:\s*"porsche-carreragt".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[3.15, 2.05, 1.52, 1.22, 1.00, 0.82]\2 4.20,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.34',
        content, flags=re.DOTALL
    )

    # Lamborghini SVJ
    content = re.sub(
        r'(id:\s*"lambo-svj".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[3.40, 2.19, 1.60, 1.27, 1.03, 0.84, 0.71]\2 4.30,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.35',
        content, flags=re.DOTALL
    )

    # Dodge Hellcat
    content = re.sub(
        r'(id:\s*"dodge-hellcat".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[4.71, 3.14, 2.10, 1.67, 1.29, 1.00, 0.84, 0.67]\2 3.09,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.35',
        content, flags=re.DOTALL
    )

    # Mazda 787B
    content = re.sub(
        r'(id:\s*"mazda-787b".*?gearRatios:\s*)\[[^\]]+\](.*?finalDrive:\s*)[\d\.]+',
        r'\1[2.70, 1.95, 1.50, 1.20, 0.82]\2 4.00,\n            primaryReduction: 1.0,\n            wheelRadiusM: 0.33',
        content, flags=re.DOTALL
    )

    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Updated {path}")

update_file('C:/Users/Santosh/.gemini/antigravity-ide/scratch/vehicle-sound-simulator/vehicles.js')
update_file('C:/Users/Santosh/.gemini/antigravity-ide/scratch/vehicle-sound-app-android/app/src/main/assets/vehicles.js')
