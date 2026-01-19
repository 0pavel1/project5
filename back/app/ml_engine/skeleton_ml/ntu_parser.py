import os
import re
import numpy as np
from typing import Tuple

def parse_ntu_filename(fname: str) -> Tuple[int, int, int, int, int]:
    """Parse NTU RGB+D filename: S001C001P001R001A001.skeleton"""
    m = re.match(r"S(\d+)C(\d+)P(\d+)R(\d+)A(\d+)\.skeleton$", os.path.basename(fname))
    if not m:
        raise ValueError(f"Unexpected NTU file name: {fname}")
    return tuple(map(int, m.groups()))

def read_skeleton_file(path: str, max_persons: int = 2, joints: int = 25) -> np.ndarray:
    """
    Reads an NTU .skeleton file and returns frames array of shape [T, P, J, 2] (x,y only).
    We intentionally ignore z to train a 2D model.
    """
    with open(path, "r", encoding="utf-8") as f:
        lines = [ln.strip() for ln in f.readlines()]

    idx = 0
    num_frames = int(lines[idx]); idx += 1
    data = np.zeros((num_frames, max_persons, joints, 2), dtype=np.float32)

    for t in range(num_frames):
        num_bodies = int(lines[idx]); idx += 1
        bodies = []
        for _ in range(num_bodies):
            idx += 1  # skip body info line
            num_joints = int(lines[idx]); idx += 1
            coords = np.zeros((joints, 2), dtype=np.float32)

            for j in range(num_joints):
                parts = lines[idx].split()
                idx += 1
                coords[j, 0] = float(parts[0])  # x
                coords[j, 1] = float(parts[1])  # y
            bodies.append(coords)

        for p in range(min(max_persons, len(bodies))):
            data[t, p] = bodies[p]

    return data

def select_main_person(frames: np.ndarray) -> np.ndarray:
    """Select main actor among up to 2 persons using motion energy."""
    T, P, J, C = frames.shape
    if P == 1:
        return frames[:, 0]

    energies = []
    for p in range(P):
        x = frames[:, p].reshape(T, -1)
        if T < 2:
            energies.append(0.0)
        else:
            v = np.diff(x, axis=0)
            energies.append(float(np.abs(v).sum()))
    main = int(np.argmax(energies))
    return frames[:, main]
