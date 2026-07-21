import json
import re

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

# Rename weights
for w in weights:
    old_name = w['name']
    
    # Strip :0
    new_name = old_name
    if new_name.endswith(':0'):
        new_name = new_name[:-2]
        
    # TF.js expects layer_name/weight_type.
    # We want to keep only the part of the path that starts with a known layer name.
    # e.g. sequential_11/dense_Dense5/bias -> dense_Dense5/bias
    parts = new_name.split('/')
    
    # Find which part is a known layer name
    for i, p in enumerate(parts):
        if p in layer_names:
            new_name = '/'.join(parts[i:])
            break
            
    # Some weights like batch normalization have names like 
    # expanded_conv_project_BN/gamma.
    # If the layer name is 'expanded_conv_project_BN', it will match.
    
    print(f"Renaming {old_name} -> {new_name}")
    w['name'] = new_name

with open(json_path, 'w') as f:
    json.dump(model_json, f, separators=(',', ':'))

print("model.json updated with corrected weight names.")
