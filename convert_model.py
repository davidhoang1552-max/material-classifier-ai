"""
Convert Teachable Machine H5 -> TF.js using tf_keras (legacy Keras 2).
This bypasses the Keras 3 incompatibility.
"""
import os, sys

os.environ["TF_USE_LEGACY_KERAS"] = "1"   # force TF to use tf_keras

import tensorflow as tf
import tf_keras

print(f"TF:       {tf.__version__}")
print(f"tf_keras: {tf_keras.__version__}")

# ── Patch DepthwiseConv2D to drop 'groups' kwarg ────────────────────
_orig_init = tf_keras.layers.DepthwiseConv2D.__init__
def _patched_init(self, *args, **kwargs):
    kwargs.pop("groups", None)
    _orig_init(self, *args, **kwargs)
tf_keras.layers.DepthwiseConv2D.__init__ = _patched_init

_orig_fc = tf_keras.layers.DepthwiseConv2D.from_config.__func__
@classmethod
def _patched_fc(cls, config):
    config = dict(config)
    config.pop("groups", None)
    return cls(**config)
tf_keras.layers.DepthwiseConv2D.from_config = _patched_fc

# ── Load model ────────────────────────────────────────────────────
print("\nLoading keras_model.h5 with tf_keras ...")
try:
    model = tf_keras.models.load_model(
        "keras_model.h5",
        compile=False,
        custom_objects={"DepthwiseConv2D": tf_keras.layers.DepthwiseConv2D}
    )
    print("Model loaded OK")
    print(f"  Input  shape: {model.input_shape}")
    print(f"  Output shape: {model.output_shape}")
except Exception as e:
    import traceback; traceback.print_exc()
    sys.exit(1)

# ── Convert to TF.js ────────────────────────────────────────────────
print("\nConverting to TF.js ...")
import tensorflowjs as tfjs
out_dir = "tfjs_model"
os.makedirs(out_dir, exist_ok=True)
try:
    tfjs.converters.save_keras_model(model, out_dir)
    print("Done! Output files:")
    for fn in sorted(os.listdir(out_dir)):
        size = os.path.getsize(os.path.join(out_dir, fn))
        print(f"  {fn:35s}  {size/1024:.1f} KB")
except Exception as e:
    import traceback; traceback.print_exc()
    sys.exit(1)
