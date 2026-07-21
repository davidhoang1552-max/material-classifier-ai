import tensorflow as tf
import json

model = tf.keras.models.load_model('keras_model.h5', compile=False)
model.summary()
print("\nInput shape:", model.input_shape)
print("Output shape:", model.output_shape)
