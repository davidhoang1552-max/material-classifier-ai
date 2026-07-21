"""
Post-process the generated model.json to ensure TF.js compatibility:
1. Remove 'groups' from DepthwiseConv2D configs
2. Fix any other known incompatibilities
"""
import json, os

json_path = "tfjs_model/model.json"

with open(json_path, "r", encoding="utf-8") as f:
    model_json = json.load(f)

def patch_tfjs_config(obj):
    if isinstance(obj, dict):
        if obj.get("class_name") == "DepthwiseConv2D":
            cfg = obj.get("config", {})
            removed = cfg.pop("groups", None)
            if removed is not None:
                print(f"  Removed 'groups' from DepthwiseConv2D: {cfg.get('name', '?')}")
        for v in obj.values():
            patch_tfjs_config(v)
    elif isinstance(obj, list):
        for item in obj:
            patch_tfjs_config(item)

print("Patching model.json ...")
patch_tfjs_config(model_json.get("modelTopology", {}))

# Write back
with open(json_path, "w", encoding="utf-8") as f:
    json.dump(model_json, f, separators=(",", ":"))  # compact JSON

size = os.path.getsize(json_path)
print(f"Patched model.json written ({size/1024:.1f} KB)")
print("Done!")
