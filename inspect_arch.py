import h5py, json

with h5py.File('keras_model.h5', 'r') as f:
    raw = f.attrs['model_config']
    if isinstance(raw, bytes): raw = raw.decode()
    cfg = json.loads(raw)

# Find all class_names in config
def find_classes(obj, found=None):
    if found is None: found = set()
    if isinstance(obj, dict):
        if 'class_name' in obj:
            found.add(obj['class_name'])
        for v in obj.values():
            find_classes(v, found)
    elif isinstance(obj, list):
        for item in obj:
            find_classes(item, found)
    return found

classes = find_classes(cfg)
print("Layer types found:", sorted(classes))

# Check for normalization hints
text = json.dumps(cfg)
for kw in ['scale', 'offset', 'mean', 'variance', 'rescal', 'normali', 'Lambda']:
    if kw.lower() in text.lower():
        print(f"Keyword found: {kw}")

# Print top-level structure
print("\nTop-level class_name:", cfg.get('class_name'))
layers = cfg.get('config', {}).get('layers', [])
print(f"Number of top-level layers: {len(layers)}")
for l in layers[:5]:
    print(" -", l.get('class_name'), l.get('config',{}).get('name',''))
