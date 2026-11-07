import re, math

with open('C:/Users/Santosh/.gemini/antigravity-ide/scratch/vehicle-sound-simulator/vehicles.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's extract each vehicle block
# Models are enclosed inside objects with id, name, etc.
blocks = re.findall(r'\{\s*id:\s*["\']([^"\']+)["\'],\s*name:\s*["\']([^"\']+)["\'].*?\}', content, re.DOTALL)

# Let's do a more robust vehicle parser
vehicle_chunks = content.split('id: "')
results = []

for chunk in vehicle_chunks[1:]:
    lines = chunk.split('\n')
    v_id = lines[0].split('"')[0]
    
    # Check if this is a model (has redlineRpm)
    if 'redlineRpm:' not in chunk:
        continue
        
    name_match = re.search(r'name:\s*["\']([^"\']+)["\']', chunk)
    v_name = name_match.group(1) if name_match else v_id
    
    redline_match = re.search(r'redlineRpm:\s*(\d+)', chunk)
    redline = int(redline_match.group(1)) if redline_match else 8000
    
    is_cvt = 'isCvt: true' in chunk
    
    gears_match = re.search(r'gearRatios:\s*\[([^\]]+)\]', chunk)
    if gears_match:
        gears = [float(x.strip()) for x in gears_match.group(1).split(',')]
    else:
        gears = [1.0]
        
    fd_match = re.search(r'finalDrive:\s*([\d\.]+)', chunk)
    fd = float(fd_match.group(1)) if fd_match else 3.0
    
    pr_match = re.search(r'primaryReduction:\s*([\d\.]+)', chunk)
    pr = float(pr_match.group(1)) if pr_match else 1.0
    
    r_wheel = 0.32
    
    if is_cvt:
        gear1_speed = 0
        top_speed = 85
    else:
        # Gear 1 speed at redline
        total_ratio_g1 = gears[0] * fd * pr
        gear1_speed = (redline * 60 * 2 * math.pi * r_wheel) / (total_ratio_g1 * 1000)
        
        # Top gear speed at redline
        total_ratio_top = gears[-1] * fd * pr
        top_speed = (redline * 60 * 2 * math.pi * r_wheel) / (total_ratio_top * 1000)
        
    results.append({
        'id': v_id,
        'name': v_name,
        'redline': redline,
        'gears': gears,
        'finalDrive': fd,
        'primaryReduction': pr,
        'isCvt': is_cvt,
        'gear1_speed': round(gear1_speed, 1),
        'top_speed': round(top_speed, 1)
    })

print(f"{'ID':<20} | {'NAME':<28} | {'G1 km/h':<8} | {'Top km/h':<8} | {'PR':<5} | {'FD':<5} | {'G1':<5} | {'GTop':<5}")
print("-" * 95)
for r in results:
    print(f"{r['id']:<20} | {r['name']:<28} | {r['gear1_speed']:<8} | {r['top_speed']:<8} | {r['primaryReduction']:<5} | {r['finalDrive']:<5} | {r['gears'][0]:<5} | {r['gears'][-1]:<5}")
