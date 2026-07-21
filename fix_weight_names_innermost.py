import json

json_path = 'tfjs_model/model.json'
with open(json_path, 'r') as f:
    model_json = json.load(f)

# Collect all layer names from topology
layer_names = set()
def get_layer_names(obj):
    if isinstance(obj, dict):
        if 'config' in obj and 'name' in obj['config']:
            layer_names.add(obj['config']['name'])
        for v in obj.values():
            get_layer_names(v)
    elif isinstance(obj, list):
        for item in obj:
            get_layer_names(item)

get_layer_names(model_json.get('modelTopology', {}))

weights = model_json['weightsManifest'][0]['weights']

# Rename weights to JUST layer_name/weight_type
for w in weights:
    old_name = w['name']
    
    # It might be e.g. sequential_11/dense_Dense5/bias
    # We want to find the part that matches a layer, prioritizing the INNERMOST layer.
    parts = old_name.split('/')
    
    # Go backwards to find the innermost layer name
    matched = False
    for i in range(len(parts)-2, -1, -1):
        if parts[i] in layer_names:
            # Found the innermost layer name!
            new_name = '/'.join(parts[i:])
            print(f"Renaming {old_name} -> {new_name}")
            w['name'] = new_name
            matched = True
            break
            
    if not matched:
        print(f"WARNING: Could not match {old_name}")

with open(json_path, 'w') as f:
    json.dump(model_json, f, separators=(',', ':'))

print("model.json updated with innermost layer names.")
