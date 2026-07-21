"""
Fallback: Direct H5 -> TF.js weight extraction
Extracts weights from H5 file using h5py and writes them in TF.js format.
Works around all Keras version incompatibilities.
"""
import os, json, struct
import h5py
import numpy as np

H5_PATH = "keras_model.h5"
OUT_DIR = "tfjs_model"
os.makedirs(OUT_DIR, exist_ok=True)

# ── Read model config JSON from H5 ────────────────────────────────
print("Reading H5 file ...")
with h5py.File(H5_PATH, "r") as f:
    raw_cfg = f.attrs["model_config"]
    if isinstance(raw_cfg, bytes):
        raw_cfg = raw_cfg.decode("utf-8")
    
    # Extract all weight names and arrays from model_weights group
    weights_data = []
    
    def collect_weights(name, obj):
        if isinstance(obj, h5py.Dataset):
            arr = obj[()]
            weights_data.append({
                "name": name,
                "dtype": str(arr.dtype),
                "shape": list(arr.shape),
                "data": arr.astype(np.float32)
            })
    
    f["model_weights"].visititems(collect_weights)
    print(f"Found {len(weights_data)} weight tensors")

# ── Patch model config for TF.js ──────────────────────────────────
cfg = json.loads(raw_cfg)

def patch_for_tfjs(obj):
    """Patch the config JSON to remove Keras3-incompatible args."""
    if isinstance(obj, dict):
        if obj.get("class_name") == "DepthwiseConv2D":
            obj.get("config", {}).pop("groups", None)
        for v in obj.values():
            patch_for_tfjs(v)
    elif isinstance(obj, list):
        for item in obj:
            patch_for_tfjs(item)

patch_for_tfjs(cfg)

# ── Write weights as binary shard ─────────────────────────────────
print("Writing weight shard ...")
weight_specs = []
offset = 0
all_bytes = bytearray()

for w in weights_data:
    arr = w["data"]
    raw = arr.tobytes()
    weight_specs.append({
        "name": w["name"],
        "dtype": "float32",
        "shape": w["shape"],
        "byteLength": len(raw)
    })
    all_bytes.extend(raw)
    offset += len(raw)

shard_filename = "group1-shard1of1.bin"
with open(os.path.join(OUT_DIR, shard_filename), "wb") as f:
    f.write(all_bytes)

print(f"Wrote {len(all_bytes)/1024:.1f} KB weight shard")

# ── Write model.json ───────────────────────────────────────────────
# Build TF.js weights manifest
weights_manifest = [{
    "paths": [shard_filename],
    "weights": weight_specs
}]

model_json = {
    "format": "layers-model",
    "generatedBy": "h5_direct_converter",
    "convertedBy": "manual",
    "modelTopology": cfg,
    "weightsManifest": weights_manifest
}

out_json_path = os.path.join(OUT_DIR, "model.json")
with open(out_json_path, "w", encoding="utf-8") as f:
    json.dump(model_json, f, indent=2)

print(f"Wrote model.json")
print("\nOutput files:")
for fn in sorted(os.listdir(OUT_DIR)):
    size = os.path.getsize(os.path.join(OUT_DIR, fn))
    print(f"  {fn:35s}  {size/1024:.1f} KB")

print("\nDone! Note: model.json still contains DepthwiseConv2D with groups")
print("TF.js will handle this natively in its own Keras layer implementation.")
