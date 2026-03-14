import copy
import numpy as np
import torch


class HEEngine:
    def __init__(self):
        try:
            import tenseal as ts
            self.ts = ts

            self.ctx = ts.context(
                ts.SCHEME_TYPE.CKKS,
                poly_modulus_degree=8192,
                coeff_mod_bit_sizes=[60, 40, 40, 60],
            )
            self.ctx.generate_galois_keys()
            self.ctx.global_scale = 2**40
            self.available = True

            # ✅ chunk size for safe CKKS packing
            self.chunk_size = 4096

        except Exception as e:
            print("WARNING: TenSEAL not available, HE aggregation will fallback. Reason:", e)
            self.available = False
            self.ts = None
            self.ctx = None
            self.chunk_size = None

    def _plaintext_avg(self, states):
        avg = copy.deepcopy(states[0])
        for k in avg:
            for i in range(1, len(states)):
                avg[k] += states[i][k]
            avg[k] = avg[k] / len(states)
        return avg

    def secure_aggregate(self, client_states):
        # If HE engine unavailable -> safe fallback
        if not self.available or self.ts is None or self.ctx is None:
            print("⚠️ HE unavailable -> plaintext avg")
            return self._plaintext_avg(client_states)

        try:
            # ---- flatten each state ----
            keys = list(client_states[0].keys())
            shapes = [client_states[0][k].shape for k in keys]
            sizes = [int(np.prod(s)) for s in shapes]

            flat_states = []
            for st in client_states:
                flat = torch.cat([st[k].reshape(-1) for k in keys]).detach().cpu().numpy()
                flat_states.append(flat)

            total_len = len(flat_states[0])
            chunk_size = self.chunk_size

            # ✅ split each client flat vector into chunks
            client_chunks = []
            for flat in flat_states:
                chunks = [
                    flat[i:i + chunk_size]
                    for i in range(0, total_len, chunk_size)
                ]
                client_chunks.append(chunks)

            num_chunks = len(client_chunks[0])

            # ✅ aggregate chunk by chunk under HE
            agg_chunks = []
            for c in range(num_chunks):
                enc_sum = None

                for client_idx in range(len(client_chunks)):
                    chunk = client_chunks[client_idx][c]
                    enc_vec = self.ts.ckks_vector(self.ctx, chunk)

                    if enc_sum is None:
                        enc_sum = enc_vec
                    else:
                        enc_sum += enc_vec

                dec_chunk = np.array(enc_sum.decrypt()) / len(client_states)
                agg_chunks.append(dec_chunk)

            # ✅ rebuild full flat vector
            dec = np.concatenate(agg_chunks, axis=0)

            # safety trim in case concatenation slightly exceeds original length
            dec = dec[:total_len]

            # ✅ rebuild state dict
            splits = np.cumsum(sizes[:-1]).astype(int)
            parts = np.split(dec, splits)

            new_state = {}
            for k, arr, shape in zip(keys, parts, shapes):
                new_state[k] = torch.tensor(arr.reshape(shape), dtype=torch.float32)

            print("✅ HE aggregation used (chunked)")
            return new_state

        except Exception as e:
            print("⚠️ HE secure_aggregate failed -> plaintext avg:", str(e))
            return self._plaintext_avg(client_states)