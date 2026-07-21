import json

with open('tfjs_model/model.json', 'r') as f:
    d = json.load(f)

print("Weights in manifest:")
manifest_weights = [w['name'] for w in d['weightsManifest'][0]['weights']]
for w in manifest_weights[:5]:
    print("  ", w)

print("\nLooking for dense layers in topology...")
def find_layers(obj):
    if isinstance(obj, dict):
        if 'class_name' in obj and obj['class_name'] == 'Dense':
            print("Found Dense layer config:")
            print("  name:", obj.get('config', {}).get('name'))
        for v in obj.values():
            find_layers(v)
    elif isinstance(obj, list):
        for item in obj:
            find_layers(item)

find_layers(d['modelTopology'])
