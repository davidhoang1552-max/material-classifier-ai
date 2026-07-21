import json, functools

d = json.load(open('tfjs_model/model.json'))
weights = d['weightsManifest'][0]['weights']
print('First 5 weight names:')
for w in weights[:5]:
    print(' ', w['name'], w['shape'], w['dtype'])
print('...')
print('Last 3:')
for w in weights[-3:]:
    print(' ', w['name'], w['shape'], w['dtype'])
print()
print('Total weights:', len(weights))

total_params = 0
for w in weights:
    s = w['shape']
    if not s:
        total_params += 1
    else:
        p = 1
        for dim in s:
            p *= dim
        total_params += p
print(f'Total parameters: {total_params:,}')

# Check that the binary file exists and has the right size
import os
bin_path = 'tfjs_model/group1-shard1of1.bin'
bin_size = os.path.getsize(bin_path)
expected_bytes = total_params * 4  # float32 = 4 bytes
print(f'Binary size: {bin_size:,} bytes (expected ~{expected_bytes:,} bytes)')
print('Size match:', abs(bin_size - expected_bytes) < 1000)
